# Dragon Radar — MVP Roadmap

## Guiding Philosophy

Build the consent loop first. Everything else is secondary. A location app that ships without iron-clad privacy mechanics is worse than not shipping at all.

---

## Phase 1 — Foundation (Weeks 1–3)

**Goal:** Authenticated users can add contacts and send/receive location requests.

### Tasks
- [ ] Firebase project setup (Auth, Firestore, RTDB, Storage)
- [ ] Deploy Firestore security rules and indexes
- [ ] Login / Sign Up screens
- [ ] User profile creation (displayName, @username, energyColor)
- [ ] Contact invite flow (search → invite → accept/decline)
- [ ] Location request flow (send → push notification → modal → approve/deny)
- [ ] Basic radar screen (static, no animation) showing approved contacts

### Exit Criteria
- Two users can add each other as contacts
- User A can request User B's location
- User B receives a notification and can approve or deny
- If approved, a session document is created

---

## Phase 2 — Live Radar (Weeks 4–6)

**Goal:** The radar is live. Approved contacts appear as pulsing dots.

### Tasks
- [ ] GPS foreground tracking
- [ ] Live location upload to RTDB (10s interval during active session)
- [ ] RTDB real-time subscription for contact locations
- [ ] RadarScanner component (rings, sweep arm, SVG animation)
- [ ] RadarDot component (pulsing, entrance animation, colour)
- [ ] Distance + bearing calculation (haversine)
- [ ] Radar dot positions computed from distance/bearing
- [ ] SharingStatusBar with countdown and Stop button
- [ ] Session expiry (timer-based + manual stop)
- [ ] RTDB entry cleared on session end

### Exit Criteria
- Approved contact's dot appears on radar within 15 seconds of approval
- Dot disappears within 15 seconds of session end
- Stop button immediately ends session and clears dot

---

## Phase 3 — Polish & Safety (Weeks 7–9)

**Goal:** The app feels trustworthy and complete. Safety features are solid.

### Tasks
- [ ] Activity log (full audit trail)
- [ ] Background location (iOS + Android) during active sessions
- [ ] Emergency mode (hold to activate, share with all contacts)
- [ ] Block contact flow
- [ ] Disable discoverability setting
- [ ] Map view toggle (react-native-maps)
- [ ] Push notification interactive categories (iOS: Allow Once / Allow 1h / Deny)
- [ ] Favourites and quick radar access
- [ ] Settings screen (privacy toggles, sign out, delete account)

### Exit Criteria
- Activity log shows all location events
- Emergency mode shares with all trusted contacts within 5 seconds
- Background location works correctly on both platforms
- All privacy settings behave as documented

---

## Phase 4 — Cloud Functions & Hardening (Weeks 10–11)

**Goal:** Move sensitive operations server-side. Production-ready security.

### Tasks
- [ ] `onLocationRequestApproved` Cloud Function
- [ ] `onLocationSessionEnded` Cloud Function
- [ ] RTDB `activeViewers` management via Cloud Functions
- [ ] `cleanupExpiredRequests` scheduled function (hourly)
- [ ] `deleteAccount` callable function (GDPR right to erasure)
- [ ] `exportUserData` callable function (GDPR right to access)
- [ ] Rate limiting on location request creation
- [ ] Firebase App Check (prevent abuse from unofficial clients)

### Exit Criteria
- Sessions created/ended entirely server-side
- No client can directly write to locationSessions or locationPermissions
- Account deletion removes all user data within 60 seconds

---

## Phase 5 — Optional Features (Post-MVP)

**Goal:** Delight users with features that enhance the Dragon Radar experience.

| Feature | Description | Priority |
|---------|-------------|----------|
| Geofenced Safe Arrival | Contact sets a destination; trusted contacts notified on arrival | High |
| Group Mode | Create a temporary shared radar for events/trips | High |
| Custom Energy Colours | User picks their radar dot colour | Medium |
| Sound effects | Subtle ping when a contact appears on radar | Medium |
| Animated map markers | Custom Dragon Radar-style pins on map view | Medium |
| Apple Watch complication | Show nearest contact distance | Low |
| Widget | Distance to nearest contact on home screen | Low |
| QR code contact add | Scan QR at events to add contacts | Low |

---

## Key Metrics for Success

| Metric | Target |
|--------|--------|
| Time from request to dot appearing on radar | < 15 seconds |
| Time from "Stop Sharing" to dot disappearing | < 10 seconds |
| Location update frequency during active session | Every 10 seconds or 20 m |
| Battery impact during 1-hour session | < 3% additional drain |
| Push notification delivery rate | > 95% |
| Crash-free users | > 99.5% |
| User-reported consent violations | 0 |
