# Dragon Radar — App Concept Summary

## What Is It?

Dragon Radar is a **consent-based friend and family location-sharing app** with a futuristic, anime-inspired sci-fi interface. The visual metaphor is the Dragon Radar from Dragon Ball Z — a circular radar scanner that reveals the position of what you're looking for — but the underlying product is a **privacy-safe, trust-first tool** for real people.

Users can choose to share their live location with trusted contacts **only after explicit, voluntary approval**. No one is tracked without their knowledge. No IP geolocation is used. Every sharing session has a clear owner, a visible duration, and a one-tap stop button.

---

## Core Value Proposition

| Traditional "find my friends" apps | Dragon Radar |
|------------------------------------|-------------|
| Passive always-on location sharing | Explicit consent required every time |
| Location data shared by default | Opt-in — off by default |
| Hard to revoke access | One-tap "Stop Sharing" |
| Dry, utilitarian UI | Sci-fi radar aesthetic — exciting to open |
| No audit trail | Full activity log of every request and share |

---

## Who Is It For?

- **Families** — parents and adult children who want to coordinate meetups without surveillance dynamics
- **Friend groups** — at concerts, festivals, or trips where finding each other matters
- **Couples** — who want to share location consensually without it feeling like monitoring
- **Safety-conscious users** — who want emergency location-sharing that's clearly opt-in
- **Privacy advocates** — who want a location app that doesn't compromise their data

---

## Core Concept: The Consent Loop

```
User A wants to find User B
        ↓
A taps "Request Location" on B's contact card
        ↓
B receives a push notification: "A wants to find you"
        ↓
B chooses: Allow Once / Allow 1h / Allow 4h / Until Stopped / Deny
        ↓
If Approved → A sees B's pulsing dot on the radar
If Denied   → A sees a polite "request declined" message
        ↓
Session auto-expires OR B taps "Stop Sharing"
        ↓
B's dot disappears from A's radar
```

**The sharer is always in control.** The viewer can only see a location if the sharer explicitly said yes.

---

## Differentiating Features

1. **Radar UI** — The circular scanner with rotating sweep arm and pulsing coloured dots is visually engaging and immediately communicates the app's purpose. It feels like a game feature brought to real life.

2. **Energy Signatures** — Each user has a unique "energy colour" for their dot. This adds personality and makes contacts distinguishable at a glance on the radar.

3. **Timed Permissions** — You don't have to choose between "always on" and "never". Share for exactly 15 minutes, 1 hour, or until you tap stop.

4. **Emergency Mode** — A hold-to-activate button that instantly shares your location with all trusted contacts simultaneously. Clear activation confirmation, clear status indicator, clear deactivation.

5. **Immutable Audit Log** — Every location request, approval, denial, and share event is timestamped and logged. Users can see exactly who asked for their location and when. This builds trust and helps detect unwanted requests.

6. **Geofenced "Safe Arrival" Alerts** (roadmap) — A contact can set a destination and Dragon Radar will notify their trusted contacts when they arrive.

---

## What Dragon Radar Is Not

- It is not surveillance software
- It is not a tool for tracking people without their consent
- It does not use IP addresses, cell towers, or passive location inference
- It does not share location data with advertisers or third parties
- It does not allow persistent location access without an active approved session
