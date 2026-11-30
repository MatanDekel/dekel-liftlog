// Firebase backend: Google sign-in, families, invites, and family-scoped data.
import { initializeApp } from 'firebase/app';
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult,
  onAuthStateChanged, signOut as fbSignOut,
} from 'firebase/auth';
import {
  getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc, collection, onSnapshot,
  runTransaction, serverTimestamp, arrayUnion, arrayRemove, writeBatch, Timestamp,
} from 'firebase/firestore';

function randomToken(len = 24) {
  const a = new Uint8Array(len);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'[b % 62]).join('');
}

export function createFirebaseBackend(config) {
  const app = initializeApp(config);
  const auth = getAuth(app);
  const db = getFirestore(app);
  let familyId = null;
  let me = null;
  let famUnsub = null;
  let authError = null;

  async function createOwnFamily(u) {
    const famRef = doc(collection(db, 'families'));
    const first = (u.displayName || '').split(' ')[0] || 'שלי';
    await setDoc(famRef, { name: `המשפחה של ${first}`, ownerUid: u.uid, memberUids: [u.uid], createdAt: serverTimestamp() });
    await setDoc(doc(db, 'users', u.uid), { familyId: famRef.id }, { merge: true });
    return famRef.id;
  }

  async function ensureUser(u) {
    const userRef = doc(db, 'users', u.uid);
    const snap = await getDoc(userRef);
    await setDoc(userRef, { displayName: u.displayName || '', email: u.email || '', photoURL: u.photoURL || '' }, { merge: true });
    let fid = snap.exists() ? snap.data().familyId : null;
    if (fid) {
      // Make sure the family still has us (e.g. it was deleted)
      const f = await getDoc(doc(db, 'families', fid)).catch(() => null);
      if (!f || !f.exists() || !(f.data().memberUids || []).includes(u.uid)) fid = null;
    }
    if (!fid) {
      let pending = null;
      try { pending = sessionStorage.getItem('pendingInvite'); } catch {}
      if (pending) {
        try { fid = await joinFamily(u, pending); } catch { fid = null; }
        try { sessionStorage.removeItem('pendingInvite'); } catch {}
      }
      if (!fid) fid = await createOwnFamily(u);
    }
    return fid;
  }

  async function joinFamily(u, token) {
    const invRef = doc(db, 'invites', token);
    const userRef = doc(db, 'users', u.uid);
    return runTransaction(db, async (tx) => {
      const inv = await tx.get(invRef);
      if (!inv.exists()) throw new Error('ההזמנה לא נמצאה');
      const d = inv.data();
      if (d.usedBy) throw new Error('ההזמנה כבר נוצלה');
      if (d.expiresAt && d.expiresAt.toMillis() < Date.now()) throw new Error('פג תוקף ההזמנה');
      const famRef = doc(db, 'families', d.familyId);
      const userSnap = await tx.get(userRef);
      const oldFid = userSnap.exists() ? userSnap.data().familyId : null;
      if (oldFid === d.familyId) return d.familyId;
      if (oldFid) tx.update(doc(db, 'families', oldFid), { memberUids: arrayRemove(u.uid) });
      tx.update(famRef, { memberUids: arrayUnion(u.uid), lastInvite: token });
      tx.set(userRef, { familyId: d.familyId }, { merge: true });
      tx.update(invRef, { usedBy: u.uid, usedAt: serverTimestamp() });
      return d.familyId;
    });
  }

  return {
    mode: 'firebase',
    init(onState) {
      // Surface errors from a fallback redirect sign-in instead of silently returning to the login screen.
      getRedirectResult(auth).catch((err) => {
        authError = 'ההתחברות נכשלה: ' + (err.code || err.message);
        if (!me) onState({ user: null, error: authError });
      });
      onAuthStateChanged(auth, async (u) => {
        if (famUnsub) { famUnsub(); famUnsub = null; }
        if (!u) { me = null; familyId = null; onState({ user: null, error: authError }); return; }
        authError = null;
        me = u;
        try {
          familyId = await ensureUser(u);
        } catch (err) {
          onState({ user: null, error: 'שגיאה בהתחברות: ' + err.message });
          return;
        }
        famUnsub = onSnapshot(doc(db, 'families', familyId), async (snap) => {
          const fam = { id: snap.id, ...snap.data() };
          const members = await Promise.all((fam.memberUids || []).map(async (uid) => {
            try { const s = await getDoc(doc(db, 'users', uid)); return { uid, ...s.data() }; } catch { return { uid }; }
          }));
          onState({ user: { uid: u.uid, displayName: u.displayName, email: u.email, photoURL: u.photoURL }, family: fam, members });
        });
      });
    },
    async signIn() {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      // Popup everywhere — including the iPhone home-screen app, where a redirect loses its result
      // (the home-screen app keeps storage separate from Safari). Redirect is only a fallback.
      try { await signInWithPopup(auth, provider); } catch (e) {
        if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') {
          return signInWithRedirect(auth, provider);
        }
        throw e;
      }
    },
    signOut: () => fbSignOut(auth),
    subscribe(coll, cb) {
      return onSnapshot(collection(db, 'families', familyId, coll), (qs) => cb(qs.docs.map((d) => d.data())));
    },
    put: (coll, obj) => setDoc(doc(db, 'families', familyId, coll, obj.id), JSON.parse(JSON.stringify(obj))),
    async putMany(coll, objs) {
      for (let i = 0; i < objs.length; i += 400) {
        const b = writeBatch(db);
        objs.slice(i, i + 400).forEach((o) => b.set(doc(db, 'families', familyId, coll, o.id), JSON.parse(JSON.stringify(o))));
        await b.commit();
      }
    },
    del: (coll, id) => deleteDoc(doc(db, 'families', familyId, coll, id)),
    async createInvite() {
      const token = randomToken();
      await setDoc(doc(db, 'invites', token), {
        familyId, createdBy: me.uid, createdAt: serverTimestamp(),
        expiresAt: Timestamp.fromMillis(Date.now() + 7 * 24 * 3600 * 1000), usedBy: null,
      });
      return `${location.origin}/join?token=${token}`;
    },
    async acceptInvite(token) {
      familyId = await joinFamily(me, token);
      if (famUnsub) { famUnsub(); famUnsub = null; }
      const f = await getDoc(doc(db, 'families', familyId));
      return f.data().name; // caller copies personal data over, then reloads
    },
    async getProfile() {
      const snap = await getDoc(doc(db, 'users', me.uid));
      return (snap.exists() && snap.data().fitness) || null;
    },
    saveProfile: (pr) => setDoc(doc(db, 'users', me.uid), { fitness: pr }, { merge: true }),
    renameFamily: (name) => updateDoc(doc(db, 'families', familyId), { name }),
    async leaveFamily() {
      await updateDoc(doc(db, 'families', familyId), { memberUids: arrayRemove(me.uid) });
      await createOwnFamily(me);
      location.reload();
    },
  };
}
