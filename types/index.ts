/**
 * Dragon Radar — shared TypeScript types
 */

// ─── Auth ────────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  displayName: string;
  username: string;          // unique @handle
  email: string;
  phoneNumber?: string;
  avatarUrl?: string;
  energyColor: string;       // radar dot color chosen by user
  createdAt: Timestamp;
  isDiscoverable: boolean;   // can others find/invite them?
  isLocationSharingEnabled: boolean;
  fcmToken?: string;         // push notification token
}

export interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

// ─── Contacts ────────────────────────────────────────────────────────────────

export type ContactStatus =
  | 'pending_sent'      // current user sent invite
  | 'pending_received'  // current user received invite
  | 'active'            // bidirectional trusted contact
  | 'blocked';

export interface Contact {
  id: string;
  userId: string;           // the other person's user ID
  displayName: string;
  username: string;
  avatarUrl?: string;
  energyColor: string;
  status: ContactStatus;
  isFavorite: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  // Current location permission this contact has granted US
  outboundPermission?: LocationPermission;
  // Current location permission WE have granted this contact
  inboundPermission?: LocationPermission;
}

// ─── Location & Permissions ───────────────────────────────────────────────────

export type PermissionType = 'once' | 'timed' | 'always' | 'denied';

export interface LocationPermission {
  id: string;
  grantorId: string;    // who is sharing their location
  requesterId: string;  // who is receiving the location
  type: PermissionType;
  grantedAt: Timestamp;
  expiresAt?: Timestamp;  // only for 'timed' permissions
  revokedAt?: Timestamp;
  isActive: boolean;
}

export interface LocationRequest {
  id: string;
  requesterId: string;
  requesterName: string;
  requesterUsername: string;
  requesterAvatarUrl?: string;
  targetId: string;
  status: 'pending' | 'approved' | 'denied' | 'expired';
  createdAt: Timestamp;
  respondedAt?: Timestamp;
  expiresAt: Timestamp;  // request expires if not answered
}

export interface LiveLocation {
  userId: string;
  latitude: number;
  longitude: number;
  accuracy?: number;
  heading?: number;
  speed?: number;
  altitude?: number;
  updatedAt: Timestamp;
}

export interface LocationSession {
  id: string;
  sharerId: string;      // who is sharing
  viewerId: string;      // who can see
  permissionType: PermissionType;
  startedAt: Timestamp;
  expiresAt?: Timestamp;
  endedAt?: Timestamp;
  isActive: boolean;
}

// ─── Radar / Map ──────────────────────────────────────────────────────────────

export interface RadarContact {
  contact: Contact;
  location: LiveLocation;
  distance: number;      // metres from current user
  bearing: number;       // degrees from north (0-360)
  radarX: number;        // normalised -1..1 for radar display
  radarY: number;        // normalised -1..1 for radar display
}

export type RadarViewMode = 'radar' | 'map';

// ─── Activity / Audit Log ────────────────────────────────────────────────────

export type ActivityEventType =
  | 'location_requested'
  | 'location_approved'
  | 'location_denied'
  | 'location_revoked'
  | 'sharing_started'
  | 'sharing_ended'
  | 'contact_added'
  | 'contact_blocked'
  | 'emergency_activated';

export interface ActivityEvent {
  id: string;
  userId: string;
  type: ActivityEventType;
  actorId: string;
  actorName: string;
  targetId?: string;
  targetName?: string;
  metadata?: Record<string, string | number | boolean>;
  createdAt: Timestamp;
}

// ─── Emergency Mode ──────────────────────────────────────────────────────────

export interface EmergencySession {
  id: string;
  userId: string;
  message?: string;
  sharedWithIds: string[];   // all trusted contacts auto-approved
  startedAt: Timestamp;
  endedAt?: Timestamp;
  isActive: boolean;
}

// ─── Notifications ───────────────────────────────────────────────────────────

export interface PushNotificationPayload {
  type: 'location_request' | 'request_approved' | 'request_denied' | 'emergency' | 'contact_invite';
  fromUserId: string;
  fromUserName: string;
  requestId?: string;
  sessionId?: string;
}

// ─── Utility ─────────────────────────────────────────────────────────────────

export type Timestamp = {
  seconds: number;
  nanoseconds: number;
  toDate: () => Date;
};

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  success: boolean;
}

export interface SessionTimer {
  label: string;       // "15 minutes", "1 hour", "Until stopped"
  seconds: number | null;  // null = indefinite
}

export const SESSION_TIMERS: SessionTimer[] = [
  { label: '15 minutes', seconds: 900 },
  { label: '30 minutes', seconds: 1800 },
  { label: '1 hour', seconds: 3600 },
  { label: '4 hours', seconds: 14400 },
  { label: 'Until stopped', seconds: null },
];
