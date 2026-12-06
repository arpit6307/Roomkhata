import { deleteApp, initializeApp } from 'firebase/app';
import {
  EmailAuthProvider,
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  linkWithCredential,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  enableIndexedDbPersistence,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  where,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId
);

let app = null;
let auth = null;
let db = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);

  setPersistence(auth, browserLocalPersistence).catch((err) => {
    console.warn('Auth persistence setup:', err.message);
  });

  enableIndexedDbPersistence(db).catch((err) => {
    if (err.code === 'failed-precondition') {
      console.warn('Firestore persistence: multiple tabs open, using memory cache.');
    } else if (err.code === 'unimplemented') {
      console.warn('Firestore persistence: browser does not support IndexedDB.');
    }
  });
}

export function subscribeAuthUser(onUser) {
  if (!isFirebaseConfigured || !auth) {
    onUser?.(null);
    return () => {};
  }
  return onAuthStateChanged(auth, (user) => {
    onUser?.(user || null);
  });
}

export async function fetchUserProfile(uid) {
  if (!db || !uid) return null;
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? snap.data() : null;
}

export async function upgradeAnonymousToAdmin({
  email,
  password,
  displayName,
  roomName,
  upiId,
  localCycles = [],
}) {
  if (!auth || !db) throw new Error('Firebase is not configured.');
  let user = auth.currentUser;

  if (user && user.isAnonymous) {
    const cred = EmailAuthProvider.credential(email.trim(), password);
    const result = await linkWithCredential(user, cred);
    user = result.user;
  } else if (!user) {
    const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
    user = result.user;
  }

  const roomId = `room_${user.uid.slice(0, 10)}`;
  const profile = {
    email: email.trim(),
    displayName: displayName.trim() || 'Admin',
    role: 'admin',
    roomId,
    memberName: displayName.trim() || 'Admin',
    upiId: (upiId || '').trim(),
  };

  await setDoc(doc(db, 'users', user.uid), profile, { merge: true });
  await setDoc(
    doc(db, 'rooms', roomId),
    {
      roomName: roomName.trim() || 'My RoomKhata',
      adminUid: user.uid,
      adminName: profile.displayName,
      upiId: profile.upiId,
      createdAt: new Date().toISOString(),
    },
    { merge: true }
  );

  // Migrate any existing top-level Firestore cycles + localCycles into rooms/{roomId}/cycles
  const cyclesMap = new Map();
  localCycles.forEach((c) => {
    if (c?.id) cyclesMap.set(c.id, c);
  });

  try {
    const legacySnap = await getDocs(collection(db, 'cycles'));
    legacySnap.forEach((d) => {
      if (!cyclesMap.has(d.id)) {
        cyclesMap.set(d.id, { id: d.id, ...d.data() });
      }
    });
  } catch {
    // Ignore if legacy collection is empty/inaccessible
  }

  for (const cycle of cyclesMap.values()) {
    await syncCycleToFirestore(cycle, roomId);
  }

  return { user, profile };
}

export async function registerNewRoomAdmin({
  email,
  password,
  displayName,
  roomName,
  upiId,
  initialCycles = [],
}) {
  if (!auth || !db) throw new Error('Firebase is not configured.');
  const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const user = result.user;
  const roomId = `room_${user.uid.slice(0, 10)}`;

  const profile = {
    email: email.trim(),
    displayName: displayName.trim() || 'Admin',
    role: 'admin',
    roomId,
    memberName: displayName.trim() || 'Admin',
    upiId: (upiId || '').trim(),
  };

  await setDoc(doc(db, 'users', user.uid), profile, { merge: true });
  await setDoc(
    doc(db, 'rooms', roomId),
    {
      roomName: roomName.trim() || 'My RoomKhata',
      adminUid: user.uid,
      adminName: profile.displayName,
      upiId: profile.upiId,
      createdAt: new Date().toISOString(),
    },
    { merge: true }
  );

  for (const c of initialCycles) {
    await syncCycleToFirestore(c, roomId);
  }

  return { user, profile };
}

export async function loginWithEmail(email, password) {
  if (!auth) throw new Error('Firebase is not configured.');
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  const profile = await fetchUserProfile(result.user.uid);
  return { user: result.user, profile };
}

export async function logoutUser() {
  if (!auth) return;
  await signOut(auth);
}

export async function createMemberAccount({ roomId, memberName, email, password }) {
  if (!isFirebaseConfigured || !db) throw new Error('Firebase is not configured.');
  const secondaryApp = initializeApp(firebaseConfig, `Provisioner_${Date.now()}`);
  const secondaryAuth = getAuth(secondaryApp);
  try {
    const cred = await createUserWithEmailAndPassword(secondaryAuth, email.trim(), password);
    const memberUid = cred.user.uid;
    await setDoc(doc(db, 'users', memberUid), {
      email: email.trim(),
      displayName: memberName,
      memberName,
      role: 'member',
      roomId,
      savedPassword: password,
      disabled: false,
      createdAt: new Date().toISOString(),
    });
    await signOut(secondaryAuth);
    return { memberUid, email: email.trim(), memberName };
  } finally {
    await deleteApp(secondaryApp).catch(() => {});
  }
}

export function subscribeToRoomMeta(roomId, onMeta) {
  if (!db || !roomId) return () => {};
  return onSnapshot(doc(db, 'rooms', roomId), (snap) => {
    if (snap.exists()) onMeta(snap.data());
  });
}

export async function syncRoomMeta(roomId, patch) {
  if (!db || !roomId) return;
  await setDoc(doc(db, 'rooms', roomId), patch, { merge: true });
}

export function subscribeToCycles(onCycles, roomId = null) {
  if (!db) return () => {};
  const colRef = roomId
    ? collection(db, 'rooms', roomId, 'cycles')
    : collection(db, 'cycles');
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => a.id.localeCompare(b.id));
      onCycles(list);
    },
    (err) => {
      console.warn('Firestore cycles listener error:', err.message);
    }
  );
}

export async function syncUserProfile(uid, profile) {
  if (!db || !uid) return;
  await setDoc(doc(db, 'users', uid), profile, { merge: true });
}

export async function syncCycleToFirestore(cycle, roomId = null) {
  if (!db || !cycle?.id) return;
  const docRef = roomId
    ? doc(db, 'rooms', roomId, 'cycles', cycle.id)
    : doc(db, 'cycles', cycle.id);

  const payload = {
    monthLabel: cycle.monthLabel,
    totalRent: cycle.totalRent,
    splitCount: cycle.splitCount,
    members: cycle.members || [],
    activeMembers: (cycle.members || []).filter((m) => m.active !== false).map((m) => m.name),
    expenses: cycle.expenses || [],
    exitPool: cycle.exitPool || {},
    paymentStatus: cycle.paymentStatus || {},
    partialPayments: cycle.partialPayments || {},
    auditLogs: (cycle.auditLogs || []).slice(0, 50),
  };
  await setDoc(docRef, payload, { merge: true });
}

export async function syncExpenseToFirestore(cycleId, expense, roomId = null) {
  if (!db || !cycleId || !expense) return;
  const docRef = roomId
    ? doc(db, 'rooms', roomId, 'cycles', cycleId, 'expenses', expense.id)
    : doc(db, 'cycles', cycleId, 'expenses', expense.id);

  await setDoc(docRef, {
    type: expense.type,
    source: expense.source || null,
    amount: expense.amount,
    note: expense.note,
    member: expense.member || null,
    paidBy: expense.paidBy || null,
    splitMembers: expense.splitMembers || null,
    addedBy: expense.addedBy || null,
    addedByUid: expense.addedByUid || null,
    createdAt: expense.createdAt,
  });
}

export async function deleteExpenseFromFirestore(cycleId, expenseId, roomId = null) {
  if (!db || !cycleId || !expenseId) return;
  const docRef = roomId
    ? doc(db, 'rooms', roomId, 'cycles', cycleId, 'expenses', expenseId)
    : doc(db, 'cycles', cycleId, 'expenses', expenseId);
  await deleteDoc(docRef);
}

export async function appendAuditLogToFirestore(cycleId, logEntry, roomId = null) {
  if (!db || !cycleId || !logEntry) return;
  const colRef = roomId
    ? collection(db, 'rooms', roomId, 'cycles', cycleId, 'auditLogs')
    : collection(db, 'cycles', cycleId, 'auditLogs');
  await addDoc(colRef, logEntry);
}

// Room Group Chat (rooms/{roomId}/messages)
export function subscribeToRoomMessages(roomId, onMessages) {
  if (!db || !roomId) return () => {};
  const q = query(
    collection(db, 'rooms', roomId, 'messages'),
    orderBy('createdAtMs', 'asc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const msgs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      onMessages(msgs);
    },
    (err) => {
      console.warn('Room chat listener error:', err.message);
    }
  );
}

export async function sendRoomMessage(roomId, { senderUid, senderName, role, text }) {
  if (!db || !roomId || !text.trim()) return;
  await addDoc(collection(db, 'rooms', roomId, 'messages'), {
    senderUid,
    senderName,
    role,
    text: text.trim(),
    createdAtMs: Date.now(),
    createdAt: new Date().toISOString(),
  });
}

export async function fetchRoomMemberProfiles(roomId) {
  if (!db || !roomId) return [];
  const q = query(collection(db, 'users'), where('roomId', '==', roomId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
}

export async function adminSendPasswordReset(email) {
  if (!auth || !email) throw new Error('Valid email is required.');
  await sendPasswordResetEmail(auth, email.trim());
}

export async function uploadDpToCloudinary(file) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', 'Roomkhata');

  const res = await fetch('https://api.cloudinary.com/v1_1/oio2efzd/image/upload', {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) {
    throw new Error('Cloudinary DP upload failed. Check preset "Roomkhata".');
  }
  const data = await res.json();
  return data.secure_url;
}

export async function setMemberDisabledStatus(uid, disabled) {
  if (!db || !uid) return;
  await setDoc(doc(db, 'users', uid), { disabled: Boolean(disabled) }, { merge: true });
}

export async function saveMemberVaultPassword(uid, savedPassword) {
  if (!db || !uid) return;
  await setDoc(doc(db, 'users', uid), { savedPassword }, { merge: true });
}

export async function syncUserPersonalTracker(uid, payload) {
  if (!db || !uid) return;
  await setDoc(doc(db, 'users', uid), payload, { merge: true });
}

export async function deleteMemberProfileDoc(uid) {
  if (!db || !uid) return;
  await deleteDoc(doc(db, 'users', uid));
}

export { auth, db };
