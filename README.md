# Dragon Radar

A privacy-first, consent-based friend and family location-sharing app — inspired by the iconic Dragon Radar from Dragon Ball Z.

Built with **React Native (Expo)** + **Firebase**, targeting **iOS and Android**.

---

## Screenshots (UI Description)

| Screen | Description |
|--------|-------------|
| **Radar Home** | Full-screen circular scanner on a deep-space dark background. Neon green concentric rings, rotating sweep arm with trailing glow, pulsing contact dots in unique energy colours, cardinal direction labels. Toggle to map view. |
| **Location Request** | Bottom sheet slides up with requester's name, timer-chip selector (15m / 30m / 1h / 4h / Until stopped), privacy notice, Deny / Allow buttons. |
| **Contacts** | Tab-based list with Contacts / Pending / Search. Contact cards show avatar initials in their energy colour, online dot, "Sharing location" live badge, radar request button. |
| **Activity Log** | Chronological audit trail grouped by date. Coloured icons per event type. Immutable — users can export data. |
| **Settings** | Profile card with energy dot. Privacy toggles. Location permission shortcuts. Emergency note. Sign Out / Delete Account. |
| **Sign In / Sign Up** | Minimal radar logo, neon green on dark, letterSpaced uppercase labels. |

---

## Tech Stack

| Layer | Choice | Rationale |
|-------|--------|-----------|
| Framework | **Expo SDK 50** (React Native) | Cross-platform iOS + Android, OTA updates, easy device APIs |
| Language | **TypeScript** | Type safety for location data and permission states |
| Navigation | **expo-router** (file-based) | Clean URL-like routing, deep links, modal support |
| State | **Zustand** | Lightweight, no boilerplate, easy SSR compatibility |
| Auth | **Firebase Authentication** | Email/password + phone/OAuth extensible |
| Database | **Cloud Firestore** | Real-time, offline-capable, security rules |
| Live Location | **Firebase Realtime Database** | Sub-second latency for live location updates |
| Storage | **Firebase Storage** | Avatar uploads |
| Push Notifications | **Expo Notifications + FCM** | Cross-platform, interactive categories |
| Background Location | **expo-location + expo-task-manager** | iOS blue bar + Android foreground service |
| Animations | **React Native Reanimated 3** + **react-native-svg** | 60 fps radar sweep, pulse effects |
| Maps (toggle) | **react-native-maps** | Native Google Maps / Apple Maps |

---

## Quick Start

```bash
# 1. Clone & install
git clone https://github.com/wooden-golem/dragon-radar
cd dragon-radar
npm install

# 2. Configure environment variables
cp .env.example .env
# Fill in your Firebase project values

# 3. Run on iOS simulator
npx expo run:ios

# 4. Run on Android emulator
npx expo run:android
```

### Environment Variables

```
EXPO_PUBLIC_FIREBASE_API_KEY=
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=
EXPO_PUBLIC_FIREBASE_PROJECT_ID=
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
EXPO_PUBLIC_FIREBASE_APP_ID=
EXPO_PUBLIC_FIREBASE_DATABASE_URL=
```

### Firebase Setup

1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
2. Enable **Authentication** (Email/Password)
3. Enable **Cloud Firestore** (production mode)
4. Enable **Realtime Database**
5. Enable **Cloud Storage**
6. Deploy security rules: `firebase deploy --only firestore:rules,storage`
7. Deploy indexes: `firebase deploy --only firestore:indexes`

---

## Project Structure

```
dragon-radar/
├── app/                        # Expo Router screens
│   ├── _layout.tsx             # Root layout, auth observer
│   ├── (tabs)/
│   │   ├── _layout.tsx         # Tab bar
│   │   ├── index.tsx           # Radar home screen
│   │   ├── contacts.tsx        # Contacts management
│   │   ├── activity.tsx        # Audit log
│   │   └── settings.tsx        # Privacy & account settings
│   ├── auth/
│   │   ├── login.tsx
│   │   └── signup.tsx
│   └── modals/
│       ├── location-request.tsx
│       └── contact-detail.tsx
├── components/                 # Reusable UI
│   ├── RadarScanner.tsx        # Circular radar with sweep animation
│   ├── RadarDot.tsx            # Pulsing contact signal
│   ├── ContactCard.tsx
│   ├── LocationRequestModal.tsx
│   ├── SharingStatusBar.tsx
│   └── EmergencyButton.tsx
├── services/                   # Business logic / Firebase
│   ├── firebase.ts             # Firebase app initialisation
│   ├── auth.ts                 # Sign-up, sign-in, user search
│   ├── location.ts             # GPS, upload, sessions, consent
│   ├── contacts.ts             # Invite, accept, block
│   ├── notifications.ts        # Push registration, handlers
│   └── activity.ts             # Audit log
├── store/                      # Zustand stores
│   ├── authStore.ts
│   ├── contactsStore.ts
│   └── locationStore.ts
├── types/
│   └── index.ts                # All shared TypeScript types
├── constants/
│   └── theme.ts                # Design tokens (colours, typography)
├── firestore.rules             # Firestore security rules
├── firestore.indexes.json      # Composite index definitions
├── storage.rules               # Storage security rules
└── firebase.json               # Firebase CLI config
```

---

## Privacy Architecture

See [`docs/privacy-architecture.md`](docs/privacy-architecture.md) for the full writeup.

**TL;DR:**
- No IP-based tracking, ever.
- Location is only uploaded when an active, approved sharing session exists.
- All sharing is explicitly initiated by the sharer.
- Background location stops the moment all sessions end.
- Every event is logged in an immutable audit trail the user can read and export.
- Firestore security rules enforce consent on the server side — a misbehaving client cannot read another user's location without a valid session.

---

## Documentation

| Document | Contents |
|----------|----------|
| [`docs/concept-summary.md`](docs/concept-summary.md) | App concept, value proposition |
| [`docs/user-flow.md`](docs/user-flow.md) | Full user journeys |
| [`docs/database-schema.md`](docs/database-schema.md) | Firestore + RTDB schema |
| [`docs/api-structure.md`](docs/api-structure.md) | Service functions & Cloud Function endpoints |
| [`docs/mvp-roadmap.md`](docs/mvp-roadmap.md) | Phased delivery plan |
| [`docs/privacy-architecture.md`](docs/privacy-architecture.md) | Privacy design decisions |

---

## License

MIT
