import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
} from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase.js';

const ERROR_MESSAGES = {
  'auth/email-already-in-use': 'An account with this email already exists.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/weak-password': 'Password must be at least 6 characters.',
  'auth/invalid-credential': 'Incorrect email or password.',
  'auth/wrong-password': 'Incorrect email or password.',
  'auth/user-not-found': 'No account found with this email.',
  'auth/user-disabled': 'This account has been disabled.',
  'auth/too-many-requests': 'Too many attempts. Please try again later.',
  'auth/network-request-failed': 'Network error. Check your connection and try again.',
};

export function getAuthErrorMessage(error) {
  return ERROR_MESSAGES[error?.code] ?? 'Something went wrong. Please try again.';
}

export async function registerUser({ name, email, password }) {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const displayName = name.trim();
  await updateProfile(cred.user, { displayName });

  // Profile document is non-blocking: registration succeeds even if this write fails.
  try {
    await setDoc(
      doc(db, 'users', cred.user.uid),
      { displayName, email: cred.user.email, currency: 'INR', createdAt: serverTimestamp() },
      { merge: true }
    );
  } catch (error) {
    console.warn('Profile document could not be created:', error);
  }
  return cred.user;
}

export async function loginUser({ email, password }) {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function logoutUser() {
  await signOut(auth);
}

export async function sendPasswordReset(email) {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function updateDisplayName(user, name) {
  const displayName = name.trim();
  await updateProfile(user, { displayName });
  await setDoc(doc(db, 'users', user.uid), { displayName }, { merge: true });
}
