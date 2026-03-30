/**
 * Location store (Zustand)
 * Tracks the current user's own location, active sharing sessions,
 * incoming location requests, and live contact locations.
 */

import { create } from 'zustand';
import type {
  LiveLocation,
  LocationRequest,
  LocationSession,
  RadarContact,
  RadarViewMode,
} from '../types';

interface LocationStore {
  // Own position
  myLocation: LiveLocation | null;
  setMyLocation: (loc: LiveLocation | null) => void;

  // Active outbound sharing sessions (I am sharing)
  activeSessions: LocationSession[];
  setActiveSessions: (sessions: LocationSession[]) => void;

  // Inbound location requests (someone wants my location)
  inboundRequests: LocationRequest[];
  setInboundRequests: (requests: LocationRequest[]) => void;

  // Live locations of contacts I can view
  contactLocations: Record<string, LiveLocation>;
  setContactLocation: (userId: string, loc: LiveLocation | null) => void;

  // Radar view
  radarContacts: RadarContact[];
  setRadarContacts: (contacts: RadarContact[]) => void;

  viewMode: RadarViewMode;
  setViewMode: (mode: RadarViewMode) => void;

  isSharingLocation: boolean;
  setIsSharingLocation: (sharing: boolean) => void;
}

export const useLocationStore = create<LocationStore>((set) => ({
  myLocation: null,
  activeSessions: [],
  inboundRequests: [],
  contactLocations: {},
  radarContacts: [],
  viewMode: 'radar',
  isSharingLocation: false,

  setMyLocation: (myLocation) => set({ myLocation }),

  setActiveSessions: (activeSessions) =>
    set({ activeSessions, isSharingLocation: activeSessions.length > 0 }),

  setInboundRequests: (inboundRequests) => set({ inboundRequests }),

  setContactLocation: (userId, loc) =>
    set((state) => {
      if (loc === null) {
        const updated = { ...state.contactLocations };
        delete updated[userId];
        return { contactLocations: updated };
      }
      return { contactLocations: { ...state.contactLocations, [userId]: loc } };
    }),

  setRadarContacts: (radarContacts) => set({ radarContacts }),

  setViewMode: (viewMode) => set({ viewMode }),

  setIsSharingLocation: (isSharingLocation) => set({ isSharingLocation }),
}));
