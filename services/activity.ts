/**
 * Activity log service
 * Every location-related action is recorded so users can review who requested
 * or received their location and when.
 */

import {
  collection,
  addDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import type { ActivityEvent, ActivityEventType } from '../types';

interface LogParams {
  userId: string;
  type: ActivityEventType;
  actorId: string;
  actorName: string;
  targetId?: string;
  targetName?: string;
  metadata?: Record<string, string | number | boolean>;
}

export async function logActivity(params: LogParams): Promise<void> {
  try {
    await addDoc(collection(db, 'activityLog'), {
      ...params,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    // Activity logging is non-critical; swallow errors silently
    console.warn('[Activity] Failed to log event:', err);
  }
}

export function subscribeToActivityLog(
  userId: string,
  pageSize: number,
  callback: (events: ActivityEvent[]) => void,
): () => void {
  const q = query(
    collection(db, 'activityLog'),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc'),
    limit(pageSize),
  );
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() } as ActivityEvent)));
  });
}
