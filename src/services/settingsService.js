import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './firebase.js';

export const DEFAULT_SETTINGS = {
  currency: 'INR',
  dailyStudyTarget: 120,
  dailyExerciseTarget: 30,
  monthlyBudget: 0,
};

const settingsRef = (uid) => doc(db, 'users', uid, 'settings', 'preferences');

export async function getSettings(uid) {
  const snap = await getDoc(settingsRef(uid));
  return snap.exists() ? { ...DEFAULT_SETTINGS, ...snap.data() } : DEFAULT_SETTINGS;
}

export async function saveSettings(uid, values) {
  await setDoc(settingsRef(uid), { ...values, updatedAt: serverTimestamp() }, { merge: true });
}
