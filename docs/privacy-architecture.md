# Dragon Radar — Privacy-First Architecture

## Principles

Dragon Radar is built on five privacy principles:

1. **No consent, no data** — Location is never captured, stored, or transmitted without the sharing user's explicit approval.
2. **Minimal collection** — Only the data needed to run the feature is collected. Coordinates are stored temporarily in RTDB and are deleted when a session ends.
3. **Transparency** — Every location event is logged in a user-readable audit trail. Users always know who asked for their location and whether it was granted.
4. **User sovereignty** — Every permission can be revoked at any time. Users can block contacts, disable discoverability, and delete all their data.
5. **No passive tracking** — Background location is only used during active, user-initiated sharing sessions. The moment the session ends, background location updates stop.

---

## How Location Data Flows

```
User B approves a request from User A
              ↓
Cloud Function creates locationSession (Firestore)
              ↓
Cloud Function adds User A to RTDB activeViewers/{B's UID}
              ↓
App (on User B's device) starts uploading:
  ExpoLocation.watchPositionAsync → uploadLocation() → RTDB liveLocations/{B's UID}
              ↓
User A's app subscribes to RTDB liveLocations/{B's UID}
  (RTDB rules allow A because they're in activeViewers/{B})
              ↓
Dot appears on A's radar
              ↓
Session ends (timeout / B taps Stop)
              ↓
Cloud Function removes A from activeViewers/{B}
              ↓
Cloud Function calls clearLiveLocation({B}) if no remaining sessions
              ↓
B's device: background task unregistered
              ↓
A's subscription returns null → dot disappears
```

**The RTDB live location entry is ephemeral.** It only exists during active sessions and is explicitly deleted when all sessions end. It is never archived or persisted in Firestore.

---

## What Is Never Done

| Practice | Status |
|----------|--------|
| IP-based geolocation | Never used |
| Passive location collection without active session | Never |
| Storing historical location trails | Never (only current position in RTDB) |
| Sharing location data with advertisers | Never |
| Reading location data without an approved session | Blocked by RTDB rules |
| Silent background location collection | Never (always requires foreground service / blue bar) |
| Cross-user location access without consent | Blocked by Firestore security rules |

---

## Firestore Security Rules Summary

### Users
- Any signed-in user can search discoverable users (read-only, limited fields)
- Only the owner can read sensitive fields (email, FCM token)
- Only the owner can update their own profile
- Deletion handled by Cloud Function only

### Location Requests
- Anyone can create a request (to any user)
- Only the requester and target can read the request
- Only the target can change the status (to approved or denied)

### Location Sessions
- Only Cloud Functions create sessions (no client create)
- Only the sharer can end a session (update isActive/endedAt)
- Both parties can read their own sessions

### Activity Log
- Append-only from the client (userId must match auth.uid)
- No updates, no deletes
- Only the owner can read their log

---

## Permissions Model

### iOS
- **"When in use"** permission — required for all location features
- **"Always"** permission — requested only after user approves a sharing session (for background updates), with clear explanation that it's only used during active sessions
- The iOS blue location bar is always shown during background sessions

### Android
- **`ACCESS_FINE_LOCATION`** — for precise GPS
- **`ACCESS_BACKGROUND_LOCATION`** — only requested when needed for a session, with Android 11+ rationale dialog
- A foreground service notification is shown ("Dragon Radar: Location sharing is active")

### Both platforms
- Permissions are always requested in context, never upfront
- If denied, features gracefully degrade (no crash, clear explanation)

---

## Session Expiry

Sessions can end in three ways:

1. **Timer expiry** — The Cloud Function's scheduled cleanup job marks sessions with `expiresAt < now` as inactive
2. **User-initiated** — The sharer taps "Stop Sharing"
3. **Account action** — Contact blocked, contact removed, or account deleted triggers session cleanup via Cloud Function

In all cases, the RTDB entry is deleted and background location stops.

---

## GDPR / Privacy Compliance Notes

- **Right to Access:** `exportUserData` Cloud Function returns all stored data as JSON
- **Right to Erasure:** `deleteAccount` Cloud Function deletes all Firestore docs, RTDB entries, Storage files, and Firebase Auth account
- **Data Minimisation:** Only current position stored (no history); activity log events contain IDs and names, no coordinates
- **Consent:** Explicit, specific, informed, and freely revocable (any time, one tap)
- **Breach Notification:** Firebase has SOC 2 and ISO 27001 compliance; incident response is Firebase's responsibility for infrastructure, developer's responsibility for application-level data

---

## Threat Model

| Threat | Mitigation |
|--------|-----------|
| User A reads User B's location without consent | Firestore rules block session creation without approval; RTDB rules block reads without active viewer entry |
| User A creates a fake "approved" session | Sessions are created by Cloud Functions only (no client create) |
| User A monitors User B's location after session ends | RTDB viewer entry removed by Cloud Function on session end |
| Stolen credentials allow location access | Active sessions are per-user-pair; a new session still requires B's approval |
| App is exploited to send many location requests | Rate limiting on Cloud Function (`onLocationRequestCreated`) prevents spam |
| Malicious client reads another user's activity log | Firestore rules require `userId == auth.uid` for all activity log reads |
