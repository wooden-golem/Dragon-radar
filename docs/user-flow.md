# Dragon Radar — User Flows

## 1. Onboarding & Sign Up

```
App opens
  └─ Splash screen (radar animation)
       └─ Not signed in?
            ├─ Login screen
            │    ├─ Email + password → home
            │    └─ Forgot password → reset email
            └─ Sign Up screen
                 ├─ Name, @username, email, password
                 ├─ Username uniqueness check (live)
                 ├─ Privacy consent notice displayed
                 └─ Account created → Radar home
```

---

## 2. Adding a Trusted Contact

```
Contacts tab → Search tab
  └─ Type @username
       └─ Results appear (only discoverable users)
            └─ Tap "+ Add"
                 └─ Invite sent
                      └─ Target user sees notification
                           └─ Contacts tab → Pending tab
                                └─ "Accept" or "Decline"
                                     └─ If Accepted → both users see each other in Contacts
```

---

## 3. Requesting a Contact's Location (Core Flow)

```
User A — Contacts tab
  └─ Tap contact card (or tap 📡 button)
       └─ "Request Location" button
            └─ Request sent to Firebase
                 └─ User B receives push notification:
                      "User A wants to find you on Dragon Radar"
                           └─ B taps notification → in-app modal appears
                                ├─ Timer chip selector (15m / 30m / 1h / 4h / Until stopped)
                                ├─ "Allow" button
                                ├─ "Deny" button
                                └─ Privacy note
                                     ├─ Deny → B sees "request declined", A sees "Location not shared"
                                     └─ Allow →
                                          ├─ B sees SharingStatusBar with countdown + Stop button
                                          ├─ B's location uploads to RTDB every 10s
                                          └─ A sees B's pulsing dot on radar
                                               └─ Session expires OR B taps "Stop"
                                                    └─ Dot disappears, RTDB entry deleted
```

---

## 4. Stopping a Sharing Session

```
SharingStatusBar (top of radar screen)
  └─ Shows "Sharing Location · N contacts · [time left]"
       └─ Tap "Stop"
            └─ Alert: "Stop sharing your location with all contacts?"
                 └─ Confirm → all sessions ended, RTDB entry cleared
                              background task unregistered
```

---

## 5. Emergency Mode

```
Radar screen → Emergency Mode button (bottom)
  └─ Hold for 2 seconds (progress fill animation + haptic feedback)
       └─ Alert: "Your live location will be shared with all trusted contacts"
            └─ Confirm → Emergency session created
                          Location shared with ALL active contacts (no individual request)
                          Red "EMERGENCY ACTIVE" banner replaces emergency button
                          All trusted contacts receive push notification
            └─ Tap "EMERGENCY ACTIVE" to deactivate
```

---

## 6. Viewing the Activity Log

```
Activity tab
  └─ Grouped by date, newest first
       └─ Events:
            - 📡 A requested your location (pending)
            - ✅ You approved A's request (approved)
            - 📴 Sharing session ended
            - 🚫 B denied your location request
            - 👥 New contact added
            - 🆘 Emergency mode activated
```

---

## 7. Privacy & Account Management

```
Settings tab
  ├─ Toggle "Discoverable" → others cannot find by username
  ├─ Toggle "Location Sharing" → blocks all future requests
  ├─ Location Permissions → opens system settings
  ├─ Export My Data → download activity log
  ├─ Sign Out
  └─ Delete Account → triggers server-side cleanup (Cloud Function)
```

---

## 8. Blocking a Contact

```
Contact detail modal
  └─ "Block Contact"
       └─ Confirm → contact status set to "blocked"
                    blocked user cannot send location requests
                    blocked user cannot see your online status
                    event logged in activity log
```

---

## Screen List

| Screen | Route | Type |
|--------|-------|------|
| Login | `/auth/login` | Full screen |
| Sign Up | `/auth/signup` | Full screen |
| Radar Home | `/(tabs)/` | Tab |
| Contacts | `/(tabs)/contacts` | Tab |
| Activity Log | `/(tabs)/activity` | Tab |
| Settings | `/(tabs)/settings` | Tab |
| Location Request | `/modals/location-request` | Modal |
| Contact Detail | `/modals/contact-detail` | Modal |

---

## Key UX Principles

1. **Consent is never implicit.** Every sharing action requires a deliberate tap.
2. **Stopping is always one tap.** The Stop button is always visible when sharing.
3. **Every action has a confirmation.** Destructive actions (block, delete, stop all) get an alert.
4. **The radar only shows what's been approved.** Empty radar ≠ broken app; it means no approved sessions.
5. **Status is always visible.** The SharingStatusBar ensures users know when they're being tracked.
