import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase.js';

// All user data lives under users/{uid}/{name}. Callers always pass the signed-in
// user's uid, and the Firestore security rules enforce the same restriction.
export const userCollection = (uid, name) => collection(db, 'users', uid, name);
export const userDoc = (uid, name, id) => doc(db, 'users', uid, name, id);

const toRecords = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));

export async function fetchByDateRange(uid, name, startKey, endKey) {
  const q = query(userCollection(uid, name), where('date', '>=', startKey), where('date', '<=', endKey));
  return toRecords(await getDocs(q));
}

export async function fetchRecent(uid, name, count = 5) {
  const q = query(userCollection(uid, name), orderBy('createdAt', 'desc'), limit(count));
  return toRecords(await getDocs(q));
}

export async function listDocuments(uid, name, { max = 500, field = 'date', direction = 'desc' } = {}) {
  const q = query(userCollection(uid, name), orderBy(field, direction), limit(max));
  return toRecords(await getDocs(q));
}

export async function createDocument(uid, name, data) {
  const ref = await addDoc(userCollection(uid, name), {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateDocument(uid, name, id, data) {
  await updateDoc(userDoc(uid, name, id), { ...data, updatedAt: serverTimestamp() });
}

export async function deleteDocument(uid, name, id) {
  await deleteDoc(userDoc(uid, name, id));
}

export function createCrudService(name, listOptions = {}) {
  return {
    list: (uid) => listDocuments(uid, name, listOptions),
    create: (uid, data) => createDocument(uid, name, data),
    update: (uid, id, data) => updateDocument(uid, name, id, data),
    remove: (uid, id) => deleteDocument(uid, name, id),
  };
}
