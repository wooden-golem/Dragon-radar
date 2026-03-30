/**
 * Contacts service
 * Manages trusted contact relationships and friend requests.
 */

import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  query,
  where,
  onSnapshot,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import { logActivity } from './activity';
import type { Contact, ContactStatus, User } from '../types';

// ─── Send Invite ──────────────────────────────────────────────────────────────

export async function sendContactInvite(
  fromUser: User,
  toUser: User,
): Promise<{ error?: string }> {
  try {
    const batch = writeBatch(db);

    // Outbound record for fromUser
    const outRef = doc(collection(db, 'contacts', fromUser.id, 'list'));
    batch.set(outRef, {
      userId: toUser.id,
      displayName: toUser.displayName,
      username: toUser.username,
      avatarUrl: toUser.avatarUrl ?? null,
      energyColor: toUser.energyColor,
      status: 'pending_sent' as ContactStatus,
      isFavorite: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Inbound record for toUser
    const inRef = doc(collection(db, 'contacts', toUser.id, 'list'));
    batch.set(inRef, {
      userId: fromUser.id,
      displayName: fromUser.displayName,
      username: fromUser.username,
      avatarUrl: fromUser.avatarUrl ?? null,
      energyColor: fromUser.energyColor,
      status: 'pending_received' as ContactStatus,
      isFavorite: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    await logActivity({
      userId: toUser.id,
      type: 'contact_added',
      actorId: fromUser.id,
      actorName: fromUser.displayName,
    });

    return {};
  } catch {
    return { error: 'Failed to send contact invite.' };
  }
}

// ─── Accept Invite ────────────────────────────────────────────────────────────

export async function acceptContactInvite(
  currentUserId: string,
  contactDocId: string,       // doc ID in current user's contacts/list
  otherUserId: string,
  otherUserContactDocId: string, // doc ID in other user's contacts/list
): Promise<{ error?: string }> {
  try {
    const batch = writeBatch(db);

    batch.update(doc(db, 'contacts', currentUserId, 'list', contactDocId), {
      status: 'active' as ContactStatus,
      updatedAt: serverTimestamp(),
    });

    batch.update(doc(db, 'contacts', otherUserId, 'list', otherUserContactDocId), {
      status: 'active' as ContactStatus,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return {};
  } catch {
    return { error: 'Failed to accept invite.' };
  }
}

// ─── Block Contact ────────────────────────────────────────────────────────────

export async function blockContact(
  currentUserId: string,
  contactDocId: string,
  blockerName: string,
  blockedId: string,
): Promise<void> {
  await updateDoc(doc(db, 'contacts', currentUserId, 'list', contactDocId), {
    status: 'blocked' as ContactStatus,
    updatedAt: serverTimestamp(),
  });

  await logActivity({
    userId: currentUserId,
    type: 'contact_blocked',
    actorId: currentUserId,
    actorName: blockerName,
    targetId: blockedId,
  });
}

// ─── Remove Contact ───────────────────────────────────────────────────────────

export async function removeContact(
  currentUserId: string,
  contactDocId: string,
): Promise<void> {
  await deleteDoc(doc(db, 'contacts', currentUserId, 'list', contactDocId));
}

// ─── Toggle Favourite ─────────────────────────────────────────────────────────

export async function toggleFavourite(
  currentUserId: string,
  contactDocId: string,
  newValue: boolean,
): Promise<void> {
  await updateDoc(doc(db, 'contacts', currentUserId, 'list', contactDocId), {
    isFavorite: newValue,
    updatedAt: serverTimestamp(),
  });
}

// ─── Subscribe ────────────────────────────────────────────────────────────────

export function subscribeToContacts(
  userId: string,
  callback: (contacts: Contact[]) => void,
): () => void {
  const q = collection(db, 'contacts', userId, 'list');
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Contact)));
  });
}
