// Local demo backend (used when Firebase env vars are not set). Data stays in this browser.
const K = (c) => `liftlog-demo-${c}`;
const listeners = {};

function read(coll) {
  try { return JSON.parse(localStorage.getItem(K(coll)) || '[]'); } catch { return []; }
}
function write(coll, arr) {
  try { localStorage.setItem(K(coll), JSON.stringify(arr)); } catch { /* storage unavailable */ }
  (listeners[coll] || []).forEach((cb) => cb(arr));
}

export function createDemoBackend() {
  const user = { uid: 'demo', displayName: 'מתאמן/ת', email: 'demo@local', photoURL: '' };
  let family = { id: 'demo-family', name: 'המשפחה שלי', ownerUid: 'demo', memberUids: ['demo'] };
  let onStateCb = null;
  let signedIn = false;
  try { signedIn = localStorage.getItem(K('signed-in')) === '1'; } catch { /* ignore */ }

  const emit = () => onStateCb && onStateCb(signedIn ? { user, family, members: [user] } : { user: null });

  return {
    mode: 'demo',
    init(cb) { onStateCb = cb; setTimeout(emit, 50); },
    async signIn() { signedIn = true; try { localStorage.setItem(K('signed-in'), '1'); } catch {} emit(); },
    async signOut() { signedIn = false; try { localStorage.removeItem(K('signed-in')); } catch {} emit(); },
    subscribe(coll, cb) {
      (listeners[coll] ||= []).push(cb);
      cb(read(coll));
      return () => { listeners[coll] = listeners[coll].filter((x) => x !== cb); };
    },
    async put(coll, obj) {
      const arr = read(coll).filter((x) => x.id !== obj.id);
      arr.push(obj);
      write(coll, arr);
    },
    async putMany(coll, objs) {
      const ids = new Set(objs.map((o) => o.id));
      write(coll, [...read(coll).filter((x) => !ids.has(x.id)), ...objs]);
    },
    async del(coll, id) { write(coll, read(coll).filter((x) => x.id !== id)); },
    async createInvite() {
      return `${location.origin}${location.pathname}#/join?token=demo-${Math.random().toString(36).slice(2, 12)}`;
    },
    async acceptInvite() { throw new Error('הזמנות עובדות רק כשהאתר מחובר ל-Firebase'); },
    async getProfile() { try { return JSON.parse(localStorage.getItem(K('profile')) || 'null'); } catch { return null; } },
    async saveProfile(pr) { try { localStorage.setItem(K('profile'), JSON.stringify(pr)); } catch {} },
    async renameFamily(name) { family = { ...family, name }; emit(); },
    async leaveFamily() { throw new Error('לא זמין במצב הדגמה'); },
  };
}
