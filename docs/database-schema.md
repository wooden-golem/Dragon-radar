# Dragon Radar — Database Schema

## Overview

Dragon Radar uses two Firebase data stores:

| Store | Purpose |
|-------|---------|
| **Cloud Firestore** | Users, contacts, requests, permissions, sessions, audit log |
| **Firebase Realtime Database** | Live location coordinates (sub-second latency, auto-expiry) |

---

## Cloud Firestore

### `users/{userId}`

| Field | Type | Notes |
|-------|------|-------|
| `displayName` | string | Public display name |
| `username` | string | Unique @handle, lowercase |
| `email` | string | Private — not readable by others |
| `phoneNumber` | string? | Optional |
| `avatarUrl` | string? | Firebase Storage URL |
| `energyColor` | string | Hex colour for radar dot |
| `createdAt` | Timestamp | Immutable |
| `isDiscoverable` | boolean | Appears in username search |
| `isLocationSharingEnabled` | boolean | Master kill switch |
| `fcmToken` | string? | Push notification token — private |

**Security:** Only the owner can read `email`, `fcmToken`. Others can read `displayName`, `username`, `energyColor`, `isDiscoverable` only.

---

### `contacts/{userId}/list/{contactId}` (subcollection)

| Field | Type | Notes |
|-------|------|-------|
| `userId` | string | The other person's UID |
| `displayName` | string | Cached display name |
| `username` | string | Cached username |
| `avatarUrl` | string? | |
| `energyColor` | string | |
| `status` | enum | `pending_sent` / `pending_received` / `active` / `blocked` |
| `isFavorite` | boolean | |
| `createdAt` | Timestamp | |
| `updatedAt` | Timestamp | |

**Security:** Each user can only read/write their own `contacts/{userId}/list/` subcollection.

---

### `locationRequests/{requestId}`

| Field | Type | Notes |
|-------|------|-------|
| `requesterId` | string | User who sent the request |
| `requesterName` | string | Cached for notification display |
| `requesterUsername` | string | |
| `targetId` | string | User being asked |
| `status` | enum | `pending` / `approved` / `denied` / `expired` |
| `createdAt` | Timestamp | |
| `respondedAt` | Timestamp? | Set when target responds |
| `expiresAt` | Timestamp | Request auto-expires in 24h if unanswered |

**Security:** Requester can create; both parties can read; only target can update `status`.

---

### `locationPermissions/{permissionId}`

| Field | Type | Notes |
|-------|------|-------|
| `grantorId` | string | Who is sharing their location |
| `requesterId` | string | Who can see the location |
| `type` | enum | `once` / `timed` / `always` / `denied` |
| `grantedAt` | Timestamp | |
| `expiresAt` | Timestamp? | For `timed` type |
| `revokedAt` | Timestamp? | Set when manually stopped |
| `isActive` | boolean | |

**Security:** Write-only by Cloud Functions. Both parties can read.

---

### `locationSessions/{sessionId}`

| Field | Type | Notes |
|-------|------|-------|
| `sharerId` | string | Who is broadcasting location |
| `viewerId` | string | Who can receive location |
| `permissionType` | enum | mirrors permission type |
| `startedAt` | Timestamp | |
| `expiresAt` | Timestamp? | |
| `endedAt` | Timestamp? | Set when session ends |
| `isActive` | boolean | |

**Security:** Cloud Functions create; sharer can update `isActive`/`endedAt`; both parties can read.

---

### `activityLog/{eventId}`

| Field | Type | Notes |
|-------|------|-------|
| `userId` | string | Owner of this log entry |
| `type` | enum | See `ActivityEventType` in `types/index.ts` |
| `actorId` | string | Who performed the action |
| `actorName` | string | Cached display name |
| `targetId` | string? | If applicable |
| `targetName` | string? | Cached |
| `metadata` | object? | Extra context |
| `createdAt` | Timestamp | Immutable |

**Security:** Users can only read their own events. Create allowed from client (with userId validation). No updates or deletes — immutable audit trail.

---

## Firebase Realtime Database

### `liveLocations/{userId}`

```json
{
  "userId": "abc123",
  "latitude": 35.6762,
  "longitude": 139.6503,
  "accuracy": 15,
  "heading": 245.3,
  "speed": 1.2,
  "altitude": 42.1,
  "updatedAt": { ".sv": "timestamp" }
}
```

**Security (RTDB rules):**

```json
{
  "rules": {
    "liveLocations": {
      "$userId": {
        ".write": "auth != null && auth.uid == $userId",
        ".read": "auth != null && (
          auth.uid == $userId ||
          root.child('activeViewers').child($userId).child(auth.uid).val() == true
        )"
      }
    },
    "activeViewers": {
      "$sharerId": {
        "$viewerId": {
          ".read": "auth != null && (auth.uid == $sharerId || auth.uid == $viewerId)",
          ".write": false
        }
      }
    }
  }
}
```

**Note:** The `activeViewers` sub-tree is managed by Cloud Functions when sessions start/end. This ensures only approved viewers can read live coordinates.

---

## Indexes Required

See `firestore.indexes.json`. Critical composite indexes:

- `locationRequests` by `(targetId, status, createdAt)`
- `locationRequests` by `(requesterId, targetId, status)`
- `locationSessions` by `(sharerId, isActive)`
- `activityLog` by `(userId, createdAt)`
