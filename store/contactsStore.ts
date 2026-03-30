/**
 * Contacts store (Zustand)
 */

import { create } from 'zustand';
import type { Contact } from '../types';

interface ContactsStore {
  contacts: Contact[];
  pendingInvites: Contact[];
  isLoading: boolean;
  setContacts: (contacts: Contact[]) => void;
  setLoading: (loading: boolean) => void;
  updateContact: (id: string, updates: Partial<Contact>) => void;
  removeContact: (id: string) => void;
}

export const useContactsStore = create<ContactsStore>((set) => ({
  contacts: [],
  pendingInvites: [],
  isLoading: false,

  setContacts: (contacts) =>
    set({
      contacts: contacts.filter((c) => c.status === 'active' || c.status === 'blocked'),
      pendingInvites: contacts.filter(
        (c) => c.status === 'pending_received' || c.status === 'pending_sent',
      ),
    }),

  setLoading: (isLoading) => set({ isLoading }),

  updateContact: (id, updates) =>
    set((state) => ({
      contacts: state.contacts.map((c) => (c.id === id ? { ...c, ...updates } : c)),
    })),

  removeContact: (id) =>
    set((state) => ({
      contacts: state.contacts.filter((c) => c.id !== id),
    })),
}));
