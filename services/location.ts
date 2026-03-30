/**
 * Location service
 *
 * Privacy contract:
 *  - Location is only uploaded when the user has at least one ACTIVE sharing session.
 *  - Location is only readable by users who have an approved, non-expired permission.
 *  - All sharing sessions are explicitly initiated by the sharing user.
 *  - Background location task is registered only while a session is active and
 *    is always unregistered when the last active session ends.
 */

import * as ExpoLocation from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import {
  ref,
  set,
  onValue,
  off,
  remove,
  serverTimestamp as rtdbTimestamp,
} from 'firebase/database';
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  getDoc,
  query,
  where,
  onSnapshot,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { rtdb, db, auth } from './firebase';
import { logActivity } from './activity';
import type {
  LiveLocation,
  LocationRequest,
  LocationPermission,
  LocationSession,
  PermissionType,
  SessionTimer,
} from '../types';

export const BACKGROUND_LOCATION_TASK = 'dragon-radar-location';

// ─── Permission Requests ──────────────────────────────────────────────────────

export async function requestForegroundPermission(): Promise<boolean> {
  const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
  return status === 'granted';
}

export async function requestBackgroundPermission(): Promise<boolean> {
  const { status } = await ExpoLocation.requestBackgroundPermissionsAsync();
  return status === 'granted';
}

// ─── Location Requests (consent flow) ────────────────────────────────────────

/** User A sends a location request to User B */
export async function sendLocationRequest(
  requesterId: string,
  requesterName: string,
  requesterUsername: string,
  targetId: string,
): Promise<{ requestId?: string; error?: string }> {
  try {
    // Check for an existing pending request
    const existing = query(
      collection(db, 'locationRequests'),
      where('requesterId', '==', requesterId),
      where('targetId', '==', targetId),
      where('status', '==', 'pending'),
    );
    const snap = await getDocs(existing);
    if (!snap.empty) {
      return { requestId: snap.docs[0].id };
    }

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 h

    const reqData: Omit<LocationRequest, 'id'> = {
      requesterId,
      requesterName,
      requesterUsername,
      targetId,
      status: 'pending',
      createdAt: serverTimestamp() as any,
      expiresAt: Timestamp.fromDate(expiresAt) as any,
    };

    const docRef = await addDoc(collection(db, 'locationRequests'), reqData);

    await logActivity({
      userId: targetId,
      type: 'location_requested',
      actorId: requesterId,
      actorName: requesterName,
      targetId,
    });

    return { requestId: docRef.id };
  } catch {
    return { error: 'Failed to send location request.' };
  }
}

/** User B responds to a location request */
export async function respondToLocationRequest(
  requestId: string,
  responderId: string,
  responderName: string,
  requesterId: string,
  decision: 'approved' | 'denied',
  permissionType?: PermissionType,
  timer?: SessionTimer,
): Promise<{ sessionId?: string; error?: string }> {
  try {
    await updateDoc(doc(db, 'locationRequests', requestId), {
      status: decision,
      respondedAt: serverTimestamp(),
    });

    if (decision === 'denied') {
      await logActivity({
        userId: responderId,
        type: 'location_denied',
        actorId: responderId,
        actorName: responderName,
        targetId: requesterId,
      });
      return {};
    }

    // Create permission + session
    const expiresAt = timer?.seconds
      ? new Date(Date.now() + timer.seconds * 1000)
      : null;

    const permission: Omit<LocationPermission, 'id'> = {
      grantorId: responderId,
      requesterId,
      type: permissionType ?? 'once',
      grantedAt: serverTimestamp() as any,
      expiresAt: expiresAt ? (Timestamp.fromDate(expiresAt) as any) : undefined,
      isActive: true,
    };

    const permRef = await addDoc(collection(db, 'locationPermissions'), permission);

    const session: Omit<LocationSession, 'id'> = {
      sharerId: responderId,
      viewerId: requesterId,
      permissionType: permissionType ?? 'once',
      startedAt: serverTimestamp() as any,
      expiresAt: expiresAt ? (Timestamp.fromDate(expiresAt) as any) : undefined,
      isActive: true,
    };

    const sessionRef = await addDoc(collection(db, 'locationSessions'), session);

    await logActivity({
      userId: responderId,
      type: 'location_approved',
      actorId: responderId,
      actorName: responderName,
      targetId: requesterId,
    });

    return { sessionId: sessionRef.id };
  } catch {
    return { error: 'Failed to respond to location request.' };
  }
}

// ─── Live Location Upload ─────────────────────────────────────────────────────

/** Write the current user's location to Realtime Database */
export async function uploadLocation(
  userId: string,
  coords: ExpoLocation.LocationObjectCoords,
): Promise<void> {
  const payload: Omit<LiveLocation, 'updatedAt'> & { updatedAt: object } = {
    userId,
    latitude: coords.latitude,
    longitude: coords.longitude,
    accuracy: coords.accuracy ?? undefined,
    heading: coords.heading ?? undefined,
    speed: coords.speed ?? undefined,
    altitude: coords.altitude ?? undefined,
    updatedAt: rtdbTimestamp(),
  };
  await set(ref(rtdb, `liveLocations/${userId}`), payload);
}

/** Remove the user's live location from RTDB (called when all sessions end) */
export async function clearLiveLocation(userId: string): Promise<void> {
  await remove(ref(rtdb, `liveLocations/${userId}`));
}

// ─── Live Location Subscription ───────────────────────────────────────────────

export function subscribeToContactLocation(
  contactId: string,
  callback: (loc: LiveLocation | null) => void,
): () => void {
  const locationRef = ref(rtdb, `liveLocations/${contactId}`);
  const handler = onValue(locationRef, (snap) => {
    callback(snap.exists() ? (snap.val() as LiveLocation) : null);
  });
  return () => off(locationRef, 'value', handler);
}

// ─── Session Management ───────────────────────────────────────────────────────

export async function endSharingSession(
  sessionId: string,
  sharerId: string,
): Promise<void> {
  await updateDoc(doc(db, 'locationSessions', sessionId), {
    isActive: false,
    endedAt: serverTimestamp(),
  });

  // If no more active sessions, clear live location
  const activeSessions = await getDocs(
    query(
      collection(db, 'locationSessions'),
      where('sharerId', '==', sharerId),
      where('isActive', '==', true),
    ),
  );

  if (activeSessions.empty) {
    await clearLiveLocation(sharerId);
    await TaskManager.unregisterTaskAsync(BACKGROUND_LOCATION_TASK).catch(() => {});
  }

  await logActivity({
    userId: sharerId,
    type: 'sharing_ended',
    actorId: sharerId,
    actorName: '',
  });
}

export function subscribeToActiveSessions(
  userId: string,
  callback: (sessions: LocationSession[]) => void,
): () => void {
  const q = query(
    collection(db, 'locationSessions'),
    where('sharerId', '==', userId),
    where('isActive', '==', true),
  );
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() } as LocationSession)));
  });
}

export function subscribeToInboundRequests(
  targetId: string,
  callback: (requests: LocationRequest[]) => void,
): () => void {
  const q = query(
    collection(db, 'locationRequests'),
    where('targetId', '==', targetId),
    where('status', '==', 'pending'),
  );
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() } as LocationRequest)));
  });
}

// ─── Background Task Definition ───────────────────────────────────────────────

TaskManager.defineTask(
  BACKGROUND_LOCATION_TASK,
  async ({ data, error }: TaskManager.TaskManagerTaskBody<{ locations: ExpoLocation.LocationObject[] }>) => {
    if (error) {
      console.error('[Dragon Radar] Background location error:', error);
      return;
    }
    const uid = auth.currentUser?.uid;
    if (!uid || !data?.locations?.length) return;

    const latest = data.locations[data.locations.length - 1];
    await uploadLocation(uid, latest.coords);
  },
);

/** Start background location updates. Only call after session is approved. */
export async function startBackgroundLocationUpdates(): Promise<void> {
  const hasBg = await ExpoLocation.getBackgroundPermissionsAsync();
  if (hasBg.status !== 'granted') return;

  const isRegistered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_LOCATION_TASK);
  if (!isRegistered) {
    await ExpoLocation.startLocationUpdatesAsync(BACKGROUND_LOCATION_TASK, {
      accuracy: ExpoLocation.Accuracy.Balanced,
      timeInterval: 10_000,   // every 10 s
      distanceInterval: 20,   // or every 20 m
      showsBackgroundLocationIndicator: true,  // iOS blue bar
      foregroundService: {
        notificationTitle: 'Dragon Radar',
        notificationBody: 'Location sharing is active',
        notificationColor: '#00ff88',
      },
    });
  }
}

// ─── Distance & Bearing Helpers ───────────────────────────────────────────────

const R = 6_371_000; // Earth radius in metres

export function haversineDistance(
  lat1: number, lon1: number,
  lat2: number, lon2: number,
): number {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function bearing(
  lat1: number, lon1: number,
  lat2: number, lon2: number,
): number {
  const dLon = toRad(lon2 - lon1);
  const y = Math.sin(dLon) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLon);
  return ((toDeg(Math.atan2(y, x)) + 360) % 360);
}

function toRad(deg: number) { return (deg * Math.PI) / 180; }
function toDeg(rad: number) { return (rad * 180) / Math.PI; }

export function formatDistance(metres: number): string {
  if (metres < 1000) return `${Math.round(metres)} m`;
  return `${(metres / 1000).toFixed(1)} km`;
}
