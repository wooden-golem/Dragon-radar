/**
 * Authentication service
 * Handles sign-up, sign-in, sign-out, and user profile management.
 */

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged,
  User as FirebaseUser,
  PhoneAuthProvider,
  signInWithCredential,
} from 'firebase/auth';
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  serverTimestamp,
  query,
  collection,
  where,
  getDocs,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import type { User } from '../types';
import { Colors } from '../constants/theme';

// Assign a deterministic energy colour from the palette
function pickEnergyColor(uid: string): string {
  const palette = Colors.dotColors;
  const index = uid.charCodeAt(0) % palette.length;
  return palette[index];
}

// ─── Sign Up ──────────────────────────────────────────────────────────────────

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName: string,
  username: string,
): Promise<{ user: FirebaseUser | null; error?: string }> {
  try {
    // Check username availability
    const usernameQuery = query(
      collection(db, 'users'),
      where('username', '==', username.toLowerCase()),
    );
    const usernameSnap = await getDocs(usernameQuery);
    if (!usernameSnap.empty) {
      return { user: null, error: 'Username already taken.' };
    }

    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName });

    const userDoc: Omit<User, 'id'> = {
      displayName,
      username: username.toLowerCase(),
      email,
      energyColor: pickEnergyColor(cred.user.uid),
      createdAt: serverTimestamp() as any,
      isDiscoverable: true,
      isLocationSharingEnabled: true,
    };

    await setDoc(doc(db, 'users', cred.user.uid), userDoc);

    return { user: cred.user };
  } catch (err: any) {
    return { user: null, error: mapFirebaseError(err.code) };
  }
}

// ─── Sign In ──────────────────────────────────────────────────────────────────

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<{ user: FirebaseUser | null; error?: string }> {
  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return { user: cred.user };
  } catch (err: any) {
    return { user: null, error: mapFirebaseError(err.code) };
  }
}

// ─── Sign Out ─────────────────────────────────────────────────────────────────

export async function signOut(): Promise<void> {
  await firebaseSignOut(auth);
}

// ─── Password Reset ───────────────────────────────────────────────────────────

export async function requestPasswordReset(email: string): Promise<{ error?: string }> {
  try {
    await sendPasswordResetEmail(auth, email);
    return {};
  } catch (err: any) {
    return { error: mapFirebaseError(err.code) };
  }
}

// ─── User Profile ─────────────────────────────────────────────────────────────

export async function fetchUserProfile(uid: string): Promise<User | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as User;
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<Pick<User, 'displayName' | 'energyColor' | 'isDiscoverable' | 'isLocationSharingEnabled' | 'fcmToken'>>,
): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { ...updates, updatedAt: serverTimestamp() });
}

// ─── Auth State Observer ──────────────────────────────────────────────────────

export function subscribeToAuthState(
  callback: (user: FirebaseUser | null) => void,
): () => void {
  return onAuthStateChanged(auth, callback);
}

// ─── Search Users ─────────────────────────────────────────────────────────────

export async function searchUsersByUsername(
  usernamePrefix: string,
  currentUserId: string,
): Promise<User[]> {
  const q = query(
    collection(db, 'users'),
    where('username', '>=', usernamePrefix.toLowerCase()),
    where('username', '<=', usernamePrefix.toLowerCase() + '\uf8ff'),
    where('isDiscoverable', '==', true),
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() } as User))
    .filter((u) => u.id !== currentUserId);
}

// ─── Error Mapping ────────────────────────────────────────────────────────────

function mapFirebaseError(code: string): string {
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email or password.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please try again later.';
    default:
      return 'Something went wrong. Please try again.';
  }
}
