# Dragon Radar — API Structure

## Client Services (services/)

All client-side business logic lives in `services/`. These call Firebase SDKs directly.
There is no custom REST API — Firebase's security rules enforce access control at the data layer.

---

### `services/auth.ts`

| Function | Description |
|----------|-------------|
| `signUpWithEmail(email, password, displayName, username)` | Creates Firebase Auth + Firestore user doc. Checks username uniqueness. |
| `signInWithEmail(email, password)` | Signs in and returns the Firebase User. |
| `signOut()` | Signs out from Firebase Auth. |
| `requestPasswordReset(email)` | Sends a Firebase password reset email. |
| `fetchUserProfile(uid)` | Reads a user's Firestore doc. |
| `updateUserProfile(uid, updates)` | Updates profile fields (displayName, energyColor, FCM token, etc.). |
| `subscribeToAuthState(callback)` | Listens to Firebase Auth state changes. Returns unsubscribe fn. |
| `searchUsersByUsername(prefix, currentUserId)` | Searches discoverable users by username prefix. |

---

### `services/location.ts`

| Function | Description |
|----------|-------------|
| `requestForegroundPermission()` | Requests foreground location permission. |
| `requestBackgroundPermission()` | Requests background location permission (for active sessions). |
| `sendLocationRequest(requesterId, requesterName, requesterUsername, targetId)` | Creates a `locationRequests` document and logs the event. |
| `respondToLocationRequest(requestId, responderId, ...)` | Updates request status; creates permission + session docs on approval. |
| `uploadLocation(userId, coords)` | Writes to `liveLocations/{userId}` in RTDB. |
| `clearLiveLocation(userId)` | Removes RTDB entry when all sessions end. |
| `subscribeToContactLocation(contactId, callback)` | Real-time listener on `liveLocations/{contactId}`. |
| `endSharingSession(sessionId, sharerId)` | Marks session inactive; clears RTDB if no remaining sessions. |
| `subscribeToActiveSessions(userId, callback)` | Listens to user's active sharing sessions. |
| `subscribeToInboundRequests(targetId, callback)` | Listens to pending location requests targeting this user. |
| `startBackgroundLocationUpdates()` | Registers the Expo background task (only after permission granted). |
| `haversineDistance(lat1, lon1, lat2, lon2)` | Returns distance in metres. |
| `bearing(lat1, lon1, lat2, lon2)` | Returns bearing in degrees (0–360). |
| `formatDistance(metres)` | Returns human-readable distance string. |

---

### `services/contacts.ts`

| Function | Description |
|----------|-------------|
| `sendContactInvite(fromUser, toUser)` | Writes `pending_sent` + `pending_received` docs in both users' contact lists. |
| `acceptContactInvite(currentUserId, contactDocId, ...)` | Updates both sides to `active`. |
| `blockContact(currentUserId, contactDocId, ...)` | Sets status to `blocked`. Logs event. |
| `removeContact(currentUserId, contactDocId)` | Deletes contact doc. |
| `toggleFavourite(currentUserId, contactDocId, newValue)` | Toggles `isFavorite`. |
| `subscribeToContacts(userId, callback)` | Real-time listener on contact list subcollection. |

---

### `services/notifications.ts`

| Function | Description |
|----------|-------------|
| `registerForPushNotifications(userId)` | Requests permission, gets Expo push token, saves to Firestore. |
| `showLocationRequestNotification(requesterName, requestId)` | Schedules an immediate local notification. |
| `showRequestApprovedNotification(contactName)` | Notifies requester that the approval came through. |
| `showEmergencyNotification(senderName)` | High-priority emergency alert. |
| `subscribeToNotificationResponse(handler)` | Handles notification taps (for deep-link routing). |
| `subscribeToForegroundNotifications(handler)` | Handles notifications received while app is open. |
| `registerNotificationCategories()` | Registers iOS interactive notification buttons (Allow Once / Allow 1h / Deny). |

---

### `services/activity.ts`

| Function | Description |
|----------|-------------|
| `logActivity(params)` | Writes an event to `activityLog`. Non-critical — errors swallowed. |
| `subscribeToActivityLog(userId, pageSize, callback)` | Real-time paginated listener on the user's log. |

---

## Cloud Functions (Recommended)

The following operations should be implemented as Firebase Cloud Functions (not included in the client code) to ensure security and atomicity:

| Function | Trigger | Description |
|----------|---------|-------------|
| `onLocationRequestApproved` | Firestore write to `locationRequests/{id}` (status → approved) | Creates `locationPermissions` + `locationSessions` docs; grants RTDB read access to viewer |
| `onLocationSessionEnded` | Firestore write to `locationSessions/{id}` (isActive → false) | Removes RTDB read permission for viewer; clears `liveLocations` entry if no remaining sessions |
| `onContactInviteCreated` | Firestore write to `contacts/{userId}/list/{id}` (pending_received) | Sends push notification to target user |
| `onEmergencyActivated` | Firestore write to `emergencySessions` | Creates sessions for all trusted contacts; sends push to all of them |
| `deleteAccount` | HTTPS callable | Deletes all user data (Firestore docs, RTDB, Storage), then deletes Firebase Auth account |
| `exportUserData` | HTTPS callable | Aggregates and returns all user data for GDPR export |
| `cleanupExpiredRequests` | Pub/Sub scheduled (every hour) | Marks expired `locationRequests` as `expired`; ends expired sessions |

---

## Push Notification Payload Shapes

```typescript
// Location request received
{
  type: 'location_request',
  fromUserId: string,
  fromUserName: string,
  requestId: string,
}

// Request approved (sent to the requester)
{
  type: 'request_approved',
  fromUserId: string,
  fromUserName: string,
  sessionId: string,
}

// Request denied
{
  type: 'request_denied',
  fromUserId: string,
  fromUserName: string,
}

// Emergency
{
  type: 'emergency',
  fromUserId: string,
  fromUserName: string,
}

// Contact invite
{
  type: 'contact_invite',
  fromUserId: string,
  fromUserName: string,
}
```
