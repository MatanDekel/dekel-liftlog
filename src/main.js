import './style.css';
import { MUSCLES, EQUIPMENT, BUILTIN_EXERCISES } from './exercises.js';
import { createDemoBackend } from './backend-demo.js';
import { lineChart, barChart } from './charts.js';
import { bodyMap, bodyHeat, targetsFor, REGION_NAMES } from './bodymap.js';
import { CUES } from './cues.js';
import { PROGRAMS, LEVELS, HOME_EQUIPMENT, recommend, adaptWorkout, tipsFor } from './programs.js';

/* ---------------- helpers ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const num = (v) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : null; };
const fmtNum = (n) => (n == null ? '—' : (Math.round(n * 10) / 10).toLocaleString('he-IL'));
const e1rm = (w, r) => (r <= 0 ? 0 : r === 1 ? w : w * (1 + r / 30));
const DAY = 864e5;
const fmtDate = (t) => new Date(t).toLocaleDateString('he-IL', { weekday: 'short', day: 'numeric', month: 'short' });
const fmtDateShort = (t) => new Date(t).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' });
const fmtDur = (ms) => {
  const m = Math.max(0, Math.round(ms / 60000));
  return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} ש׳` : `${m} דק׳`;
};
const clock = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(ss).padStart(2, '0');
};
const weekStart = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - d.getDay()); return d.getTime(); };
const ls = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* ignore */ } },
};
const muscle = (id) => MUSCLES.find((m) => m.id === id) || { id, name: id, color: '#eee' };
const chip = (mid) => { const m = muscle(mid); return `<span class="mchip" style="--c:${m.color}">${esc(m.name)}</span>`; };

/* ---------------- state ---------------- */
const S = {
  user: null, family: null, members: [], ready: false, dataReady: false,
  routines: [], workouts: [], customEx: [],
  active: null, edit: null, modal: null, rest: null,
  progressEx: null, progressMetric: 'e1rm', exFilter: 'all', exSearch: '',
  error: null,
  profile: null, profileLoaded: false, ob: null,
  notes: [], open: new Set(),
};
let backend;
let unsubs = [];

const exL = (x) => `${esc(x.name)}${x.en ? ` <span class="en">(${esc(x.en)})</span>` : ''}`; // HTML label
const exT = (x) => `${x.name}${x.en ? ` (${x.en})` : ''}`; // plain-text label
const allExercises = () => [...BUILTIN_EXERCISES, ...S.customEx];
const exById = (id) => allExercises().find((x) => x.id === id) || { id, name: 'תרגיל שנמחק', muscle: 'core', equipment: 'bodyweight' };
// Workouts actually done (history, counts, volume, streak). Progress records ("manual") are kept apart:
// they document ability and only feed the per-exercise progress charts and records.
const myAll = () => S.workouts.filter((w) => w.uid === S.user?.uid).sort((a, b) => b.startedAt - a.startedAt);
const myWorkouts = () => myAll().filter((w) => !w.manual);
const myRecords = () => myAll().filter((w) => w.manual);
const doneSets = (ex) => (ex.sets || []).filter((s) => s.done);
const workoutVolume = (w) => w.exercises.reduce((t, ex) => t + doneSets(ex).reduce((a, s) => a + (num(s.w) || 0) * (num(s.r) || 0), 0), 0);
const workoutSetCount = (w) => w.exercises.reduce((t, ex) => t + doneSets(ex).length, 0);
const activeKey = () => `liftlog-active-${S.user?.uid}`;
const saveActive = () => (S.active ? ls.set(activeKey(), S.active) : ls.del(activeKey()));
const restDefault = () => ls.get('liftlog-rest', 90);

/** Per-exercise session history for the current user, oldest first. */
function exSessions(exId, workouts = myAll()) {
  const out = [];
  for (const w of workouts) {
    for (const ex of w.exercises) {
      if (ex.exId !== exId) continue;
      const sets = doneSets(ex).map((s) => ({ w: num(s.w) || 0, r: num(s.r) || 0 }));
      if (!sets.length) continue;
      out.push({
        t: w.startedAt, wid: w.id, sets, manual: !!w.manual,
        bestW: Math.max(...sets.map((s) => s.w)),
        bestE1rm: Math.max(...sets.map((s) => e1rm(s.w, s.r))),
        volume: sets.reduce((a, s) => a + s.w * s.r, 0),
        bestReps: Math.max(...sets.map((s) => s.r)),
      });
    }
  }
  return out.sort((a, b) => a.t - b.t);
}
function prevSetsFor(exId, excludeWid) {
  const ws = myWorkouts().filter((w) => w.id !== excludeWid);
  for (const w of ws) {
    const ex = w.exercises.find((e) => e.exId === exId && doneSets(e).length);
    if (ex) return doneSets(ex);
  }
  return [];
}

function muscleCard(ex) {
  const t = targetsFor(ex);
  const names = (arr) => [...new Set(arr.map((r) => REGION_NAMES[r]).filter(Boolean))].join(', ');
  return `<div class="card muscle-card">
    ${bodyMap(t)}
    <div class="legend">
      ${t.p.length ? `<div><span class="sw p"></span><b>מרגישים בעיקר:</b> ${names(t.p)}</div>` : ''}
      ${t.s.length ? `<div><span class="sw s"></span><b>עובדים גם:</b> ${names(t.s)}</div>` : ''}
    </div>
  </div>`;
}
function cuesCard(exId) {
  const c = CUES[exId];
  if (!c) return '';
  const sec = (icon, title, items, cls) => `<div class="cue-sec ${cls}"><h4>${icon} ${title}</h4><ul>${items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
  return `<div class="card cues">
    <h3>דגשים לביצוע נכון</h3>
    ${sec('🧍', 'תנוחת מוצא', c[0], 'setup')}
    ${sec('💪', 'התנועה', c[1], 'move')}
    ${sec('⚠️', 'טעויות נפוצות', c[2], 'avoid')}
  </div>`;
}
const noteFor = (exId) => (S.notes.find((n) => n.exId === exId)?.text || '').trim();
function notesCard(exId) {
  return `<div class="card notes"><h3>📝 ההערות שלי</h3>
    <textarea class="note-input" data-f="note" data-id="${exId}" rows="3" placeholder="לדוגמה: גובה מושב 4, לשמור על מרפקים צמודים, להוסיף 2 ק״ג בפעם הבאה…">${esc(noteFor(exId))}</textarea>
    <p class="muted small">נשמר אוטומטית ומופיע בכל מקום שבו התרגיל מופיע.</p></div>`;
}
/** Inline expandable panel: form cues + personal note (+ link to the exercise page). */
function exPanel(exId, withLink) {
  const c = CUES[exId];
  const li = (arr) => arr.map((x) => `<li>${esc(x)}</li>`).join('');
  return `<div class="ex-panel">
    ${c ? `<div class="cue-sec setup"><h4>🧍 תנוחת מוצא</h4><ul>${li(c[0])}</ul></div>
      <div class="cue-sec move"><h4>💪 התנועה</h4><ul>${li(c[1])}</ul></div>
      <div class="cue-sec avoid"><h4>⚠️ טעויות נפוצות</h4><ul>${li(c[2])}</ul></div>` : '<p class="muted small">אין דגשים לתרגיל הזה — אפשר לכתוב הערות משלך.</p>'}
    <label class="note-label">📝 ההערות שלי
      <textarea class="note-input" data-f="note" data-id="${exId}" rows="2" placeholder="מלל חופשי — מה שחשוב לך לזכור בתרגיל הזה">${esc(noteFor(exId))}</textarea></label>
    ${withLink ? `<button class="btn ghost small-btn" data-a="nav" data-h="#/ex/${exId}">לעמוד התרגיל — מפת שרירים והתקדמות ←</button>` : ''}
  </div>`;
}
const miniMap = (exId) => `<button class="mini-map" data-a="muscles" data-id="${exId}" aria-label="אילו שרירים עובדים">${bodyMap(targetsFor(exById(exId)), { size: 'sm' })}</button>`;

/* ---------------- icons ---------------- */
const I = {
  dumbbell: '<svg viewBox="0 0 24 24"><path d="M6 7v10M18 7v10M3 9.5v5M21 9.5v5M6 12h12" /></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  chart: '<svg viewBox="0 0 24 24"><path d="M4 19h16M6 15l4-4 3 3 5-6"/></svg>',
  list: '<svg viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
  plan: '<svg viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4.5V3h6v1.5M8.5 10h7M8.5 14h7M8.5 18h4"/></svg>',
  trophy: '🏆',
  back: '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
};

/* ---------------- routing ---------------- */
function route() {
  const h = location.hash.replace(/^#\/?/, '') || 'home';
  const [path, query] = h.split('?');
  const parts = path.split('/');
  return { name: parts[0], id: parts[1], query: new URLSearchParams(query || '') };
}
const go = (hash) => { if (location.hash === hash) render(); else location.hash = hash; };

/* ---------------- views ---------------- */
function viewLogin() {
  return `
  <div class="login">
    <img src="/icon.svg" alt="" class="login-icon" onerror="this.style.display='none'">
    <h1>LiftLog</h1>
    <p class="muted">יומן האימונים שלך — בונים אימון, רושמים סטים ומשקלים, ורואים איך מתחזקים.</p>
    ${S.error ? `<p class="err">${esc(S.error)}</p>` : ''}
    <button class="btn google" data-a="signin">
      <svg viewBox="0 0 48 48" width="22" height="22"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
      ${backend.mode === 'demo' ? 'כניסה (מצב הדגמה)' : 'התחברות עם Google'}
    </button>
    ${backend.mode === 'demo' ? '<p class="small muted">מצב הדגמה: הנתונים נשמרים רק בדפדפן הזה. אחרי חיבור Firebase תהיה התחברות עם Google ושיתוף משפחתי.</p>' : ''}
  </div>`;
}

function viewHome() {
  const mine = myWorkouts();
  const wk = mine.filter((w) => w.startedAt >= weekStart(Date.now())).length;
  const lastByRoutine = {};
  mine.forEach((w) => { if (w.routineId && !lastByRoutine[w.routineId]) lastByRoutine[w.routineId] = w.startedAt; });
  const routines = [...S.routines].sort((a, b) => (a.order ?? a.createdAt) - (b.order ?? b.createdAt));
  return `
  <section class="hero">
    <div>
      <div class="hello">שלום${S.user?.displayName ? ', ' + esc(S.user.displayName.split(' ')[0]) : ''} 👋</div>
      <div class="muted">${wk ? `השבוע התאמנת ${wk} ${wk === 1 ? 'פעם' : 'פעמים'} — יופי!` : 'עוד לא התאמנת השבוע. זה הזמן!'}</div>
    </div>
  </section>
  ${(() => { const r = recommend(S.profile)[0]; return r && !S.routines.some((x) => x.programId) ? `
    <div class="card rec-card" data-a="nav" data-h="#/program/${r.program.id}">
      <div><span class="muted small">מומלץ בשבילך</span><div><b>${esc(r.program.name)}</b></div><span class="muted small">${r.program.workouts.length} אימונים · כ־${r.program.minutes} דק׳</span></div>
      <button class="btn">לתוכנית ←</button>
    </div>` : ''; })()}
  ${S.active ? `
    <div class="card active-card" data-a="nav" data-h="#/workout">
      <div><b>אימון בתהליך:</b> ${esc(S.active.name)}<div class="muted small">התחלת לפני <span data-elapsed>${clock(Date.now() - S.active.startedAt)}</span></div></div>
      <button class="btn primary">המשך ←</button>
    </div>` : `
    <button class="btn primary big wide" data-a="start-empty">+ התחלת אימון ריק</button>`}
  <div class="section-head">
    <h2>התבניות שלי</h2>
    <div class="row">
      ${routines.length ? '<button class="btn ghost" data-a="share">📤 שיתוף</button>' : ''}
      <button class="btn ghost" data-a="import-open">📥 ייבוא</button>
      <button class="btn ghost" data-a="nav" data-h="#/routine/new">+ חדשה</button>
    </div>
  </div>
  ${routines.length ? `<div class="grid">${routines.map((r) => {
    const muscles = [...new Set(r.exercises.map((x) => exById(x.exId).muscle))];
    return `
    <div class="card routine" data-a="nav" data-h="#/r/${r.id}">
      <div class="routine-top">
        <h3>${esc(r.name)}</h3>
        <button class="icon-btn" data-a="routine-menu" data-id="${r.id}" aria-label="אפשרויות">⋯</button>
      </div>
      <div class="chips">${muscles.map(chip).join('')}</div>
      <p class="muted small ex-sum">${r.exercises.map((x) => `${x.sets}× ${esc(exById(x.exId).name)}`).join(' · ') || 'אין תרגילים'}</p>
      <div class="routine-foot">
        <span class="muted small">${lastByRoutine[r.id] ? 'לאחרונה: ' + fmtDate(lastByRoutine[r.id]) : 'עוד לא בוצע'}</span>
        <button class="btn primary" data-a="start-routine" data-id="${r.id}">התחל</button>
      </div>
    </div>`;
  }).join('')}</div>` : `
    <div class="card empty">
      <p>עוד אין תבניות. בנה/י אימון משלך, או התחל/י מתבניות מוכנות:</p>
      <div class="row gap">
        <button class="btn primary" data-a="nav" data-h="#/routine/new">בניית אימון</button>
        <button class="btn" data-a="add-presets">הוספת תבניות מוכנות</button>
      </div>
    </div>`}
  `;
}

function viewRoutineEdit() {
  const r = S.edit;
  return `
  <div class="page-head">
    <button class="icon-btn" data-a="nav" data-h="${r.isNew ? '#/home' : '#/r/' + r.id}" aria-label="חזרה">${I.back}</button>
    <h1>${r.isNew ? 'תבנית חדשה' : 'עריכת תבנית'}</h1>
  </div>
  <label class="field"><span>שם האימון</span>
    <input data-f="edit-name" value="${esc(r.name)}" placeholder="לדוגמה: חזה + יד אחורית" maxlength="60"></label>
  <div class="ex-list">
  ${r.exercises.map((x, i) => {
    const ex = exById(x.exId);
    return `
    <div class="card ex-edit">
      <div class="ex-edit-top">
        <div class="ex-title">${miniMap(x.exId)}<div><b>${exL(ex)}</b> ${chip(ex.muscle)}</div></div>
        <div class="row">
          <button class="icon-btn" data-a="edit-move" data-i="${i}" data-d="-1" ${i === 0 ? 'disabled' : ''} aria-label="למעלה">${I.up}</button>
          <button class="icon-btn" data-a="edit-move" data-i="${i}" data-d="1" ${i === r.exercises.length - 1 ? 'disabled' : ''} aria-label="למטה">${I.down}</button>
          <button class="icon-btn danger" data-a="edit-remove" data-i="${i}" aria-label="הסרה">${I.x}</button>
        </div>
      </div>
      <div class="ex-edit-fields">
        <div class="field small-field"><span>סטים</span>
          <div class="stepper">
            <button data-a="edit-sets" data-i="${i}" data-d="-1">−</button>
            <b>${x.sets}</b>
            <button data-a="edit-sets" data-i="${i}" data-d="1">+</button>
          </div></div>
        <label class="field small-field"><span>חזרות</span>
          <input data-f="edit-ex" data-i="${i}" data-k="reps" value="${esc(x.reps ?? '')}" inputmode="numeric" placeholder="10"></label>
        <label class="field small-field"><span>משקל (ק״ג)</span>
          <input data-f="edit-ex" data-i="${i}" data-k="weight" value="${esc(x.weight ?? '')}" inputmode="decimal" placeholder="—"></label>
      </div>
    </div>`;
  }).join('')}
  </div>
  <button class="btn wide" data-a="pick" data-for="edit">+ הוספת תרגילים</button>
  <div class="sticky-actions">
    <button class="btn" data-a="nav" data-h="${r.isNew ? '#/home' : '#/r/' + r.id}">ביטול</button>
    <button class="btn primary" data-a="edit-save">שמירה</button>
  </div>`;
}

function viewWorkout() {
  const a = S.active;
  if (!a) return `<div class="card empty"><p>אין אימון פעיל.</p><button class="btn primary" data-a="start-empty">התחלת אימון</button></div>`;
  const vol = workoutVolume(a), sets = workoutSetCount(a);
  return `
  <div class="workout-head card">
    <input class="title-input" data-f="active-name" value="${esc(a.name)}" aria-label="שם האימון">
    <div class="workout-stats">
      <div><span class="muted small">זמן</span><b data-elapsed>${clock(Date.now() - a.startedAt)}</b></div>
      <div><span class="muted small">נפח</span><b>${fmtNum(vol)} ק״ג</b></div>
      <div><span class="muted small">סטים</span><b>${sets}</b></div>
    </div>
  </div>
  ${a.exercises.map((ex, ei) => {
    const info = exById(ex.exId);
    const prev = prevSetsFor(ex.exId);
    return `
    <div class="card wex">
      <div class="wex-top">
        <div class="ex-title">${miniMap(ex.exId)}<div><b class="link" data-a="nav" data-h="#/ex/${ex.exId}">${exL(info)}</b> ${chip(info.muscle)}
          <button class="tips-btn" data-a="toggle-open" data-k="w-${ei}">💡 דגשים והערות ${S.open.has('w-' + ei) ? '▴' : '▾'}</button></div></div>
        <div class="row">
          <button class="icon-btn" data-a="w-move" data-i="${ei}" data-d="-1" ${ei === 0 ? 'disabled' : ''} aria-label="למעלה">${I.up}</button>
          <button class="icon-btn" data-a="w-move" data-i="${ei}" data-d="1" ${ei === a.exercises.length - 1 ? 'disabled' : ''} aria-label="למטה">${I.down}</button>
          <button class="icon-btn danger" data-a="w-remove-ex" data-i="${ei}" aria-label="הסרת תרגיל">${I.x}</button>
        </div>
      </div>
      ${S.open.has('w-' + ei) ? exPanel(ex.exId) : (noteFor(ex.exId) ? `<p class="note-line">📝 ${esc(noteFor(ex.exId))}</p>` : '')}
      <div class="sets">
        <div class="set head"><span>סט</span><span>קודם</span><span>ק״ג</span><span>חזרות</span><span></span></div>
        ${ex.sets.map((s, si) => {
          const p = prev[si];
          const phW = p ? p.w : (s.tw ?? '');
          const phR = p ? p.r : (s.tr ?? '');
          return `
          <div class="set ${s.done ? 'done' : ''}">
            <button class="set-no" data-a="w-remove-set" data-ei="${ei}" data-si="${si}" title="מחיקת סט">${si + 1}</button>
            <button class="prev" data-a="copy-prev" data-ei="${ei}" data-si="${si}" ${p ? '' : 'disabled'}>${p ? `${fmtNum(num(p.w))}×${fmtNum(num(p.r))}` : '—'}</button>
            <input data-f="set" data-ei="${ei}" data-si="${si}" data-k="w" value="${esc(s.w)}" placeholder="${esc(phW)}" inputmode="decimal" aria-label="משקל">
            <input data-f="set" data-ei="${ei}" data-si="${si}" data-k="r" value="${esc(s.r)}" placeholder="${esc(phR)}" inputmode="numeric" aria-label="חזרות">
            <button class="check" data-a="toggle-set" data-ei="${ei}" data-si="${si}" aria-label="סימון סט">${I.check}</button>
          </div>`;
        }).join('')}
      </div>
      <button class="btn ghost small-btn" data-a="w-add-set" data-i="${ei}">+ הוספת סט</button>
    </div>`;
  }).join('')}
  <button class="btn wide" data-a="pick" data-for="workout">+ הוספת תרגיל</button>
  <div class="sticky-actions">
    <button class="btn danger-soft" data-a="w-cancel">ביטול אימון</button>
    <button class="btn primary" data-a="w-finish">סיום אימון ✓</button>
  </div>`;
}

function viewHistory() {
  const mine = myWorkouts();
  if (!mine.length) return `<h1>היסטוריה</h1><div class="card empty"><p>עוד אין אימונים שמורים. אחרי שתסיים/י אימון הוא יופיע כאן.</p></div>`;
  let lastMonth = '';
  return `<h1>היסטוריה</h1>` + mine.map((w) => {
    const m = new Date(w.startedAt).toLocaleDateString('he-IL', { month: 'long', year: 'numeric' });
    const head = m !== lastMonth ? `<h3 class="month">${m}</h3>` : '';
    lastMonth = m;
    const muscles = [...new Set(w.exercises.filter((x) => doneSets(x).length).map((x) => exById(x.exId).muscle))];
    return `${head}
    <div class="card hist" data-a="nav" data-h="#/w/${w.id}">
      <div class="hist-top"><b>${esc(w.name)}</b><span class="muted small">${fmtDate(w.startedAt)}</span></div>
      <div class="hist-stats muted small">${w.manual ? '✍️ רישום ידני' : `⏱ ${fmtDur((w.endedAt || w.startedAt) - w.startedAt)}`} · 🏋️ ${fmtNum(workoutVolume(w))} ק״ג · ${workoutSetCount(w)} סטים ${w.prs?.length ? `· ${I.trophy} ${w.prs.length}` : ''}</div>
      <div class="chips">${muscles.map(chip).join('')}</div>
      <ul class="hist-ex">${w.exercises.filter((x) => doneSets(x).length).map((x) => {
        const ds = doneSets(x);
        const best = ds.reduce((b, s) => (e1rm(num(s.w) || 0, num(s.r) || 0) > e1rm(num(b.w) || 0, num(b.r) || 0) ? s : b), ds[0]);
        return `<li><span>${ds.length}× ${exL(exById(x.exId))}</span><span class="muted">${fmtNum(num(best.w))}×${fmtNum(num(best.r))}</span></li>`;
      }).join('')}</ul>
    </div>`;
  }).join('');
}

function viewWorkoutDetail(id) {
  const w = S.workouts.find((x) => x.id === id);
  if (!w) return `<div class="card empty"><p>האימון לא נמצא.</p></div>`;
  return `
  <div class="page-head">
    <button class="icon-btn" data-a="nav" data-h="#/history" aria-label="חזרה">${I.back}</button>
    <h1>${esc(w.name)}</h1>
  </div>
  <div class="card workout-stats wide-stats">
    <div><span class="muted small">תאריך</span><b>${fmtDate(w.startedAt)}</b></div>
    <div><span class="muted small">משך</span><b>${w.manual ? 'ידני' : fmtDur((w.endedAt || w.startedAt) - w.startedAt)}</b></div>
    <div><span class="muted small">נפח</span><b>${fmtNum(workoutVolume(w))} ק״ג</b></div>
    <div><span class="muted small">סטים</span><b>${workoutSetCount(w)}</b></div>
  </div>
  ${w.prs?.length ? `<div class="card pr-card">${w.prs.map((p) => `<div>${I.trophy} ${esc(p)}</div>`).join('')}</div>` : ''}
  ${w.exercises.filter((x) => doneSets(x).length).map((x) => {
    const info = exById(x.exId);
    return `<div class="card">
      <div class="wex-top"><b class="link" data-a="nav" data-h="#/ex/${x.exId}">${exL(info)}</b> ${chip(info.muscle)}</div>
      <table class="set-table"><thead><tr><th>סט</th><th>ק״ג</th><th>חזרות</th><th>1RM משוער</th></tr></thead><tbody>
      ${doneSets(x).map((s, i) => `<tr><td>${i + 1}</td><td>${fmtNum(num(s.w))}</td><td>${fmtNum(num(s.r))}</td><td class="muted">${fmtNum(e1rm(num(s.w) || 0, num(s.r) || 0))}</td></tr>`).join('')}
      </tbody></table></div>`;
  }).join('')}
  <div class="row gap wrap">
    <button class="btn primary" data-a="repeat-workout" data-id="${w.id}">לחזור על האימון</button>
    <button class="btn" data-a="save-as-routine" data-id="${w.id}">שמירה כתבנית</button>
    <button class="btn danger-soft" data-a="delete-workout" data-id="${w.id}">מחיקה</button>
  </div>`;
}

const METRICS = {
  e1rm: { name: '1RM משוער', key: 'bestE1rm', unit: 'ק״ג' },
  bestW: { name: 'משקל מקסימלי', key: 'bestW', unit: 'ק״ג' },
  volume: { name: 'נפח', key: 'volume', unit: 'ק״ג' },
  bestReps: { name: 'חזרות מקס׳', key: 'bestReps', unit: 'חזרות' },
};

function exerciseProgress(exId) {
  const sess = exSessions(exId);
  if (!sess.length) return `<div class="card empty"><p>עוד אין נתונים לתרגיל הזה. אחרי שתבצע/י אותו באימון או תתעד/י התקדמות, היא תופיע כאן.</p></div>`;
  const m = METRICS[S.progressMetric];
  const pts = sess.map((s) => ({ x: s.t, y: Math.round(s[m.key] * 10) / 10, manual: s.manual }));
  const hasRec = sess.some((s) => s.manual), hasW = sess.some((s) => !s.manual);
  const first = pts[0].y, last = pts[pts.length - 1].y;
  const diff = last - first;
  const bestW = Math.max(...sess.map((s) => s.bestW));
  const bestE = Math.max(...sess.map((s) => s.bestE1rm));
  const bestV = Math.max(...sess.map((s) => s.volume));
  const bestSet = sess.flatMap((s) => s.sets).reduce((b, s) => (s.w * s.r > b.w * b.r ? s : b), { w: 0, r: 0 });
  return `
  <div class="chips metric-chips">${Object.entries(METRICS).map(([k, v]) => `<button class="fchip ${S.progressMetric === k ? 'on' : ''}" data-a="metric" data-m="${k}">${v.name}</button>`).join('')}</div>
  <div class="card chart-card">
    <div class="chart-title"><b>${m.name}</b>
      ${pts.length > 1 ? `<span class="trend ${diff >= 0 ? 'up' : 'down'}">${diff >= 0 ? '▲' : '▼'} ${fmtNum(Math.abs(diff))} ${m.unit}${first ? ` (${diff >= 0 ? '+' : '−'}${Math.round(Math.abs(diff) / first * 100)}%)` : ''}</span>` : ''}</div>
    ${lineChart(pts, { unit: m.unit })}
    ${hasRec ? `<div class="chart-legend">${hasW ? '<span><i class="lg-dot"></i>אימון</span>' : ''}<span><i class="lg-dot rec"></i>תיעוד התקדמות</span></div>` : ''}
  </div>
  <div class="stat-grid">
    <div class="stat"><span>שיא משקל</span><b>${fmtNum(bestW)}</b><small>ק״ג</small></div>
    <div class="stat"><span>1RM משוער</span><b>${fmtNum(bestE)}</b><small>ק״ג</small></div>
    <div class="stat"><span>סט הכי כבד</span><b>${fmtNum(bestSet.w)}×${fmtNum(bestSet.r)}</b><small>ק״ג × חזרות</small></div>
    <div class="stat"><span>שיא נפח באימון</span><b>${fmtNum(bestV)}</b><small>ק״ג</small></div>
  </div>
  <h3>רישומים אחרונים</h3>
  ${[...sess].reverse().slice(0, 8).map((s) => `
    <div class="card hist small-hist ${s.manual ? 'rec' : ''}" ${s.manual ? '' : `data-a="nav" data-h="#/w/${s.wid}"`}>
      <div class="hist-top"><b>${fmtDate(s.t)}${s.manual ? ' <span class="rec-badge">📏 תיעוד</span>' : ''}</b><span class="muted small">1RM ${fmtNum(s.bestE1rm)}</span></div>
      <div class="muted small">${s.sets.map((x) => `${fmtNum(x.w)}×${fmtNum(x.r)}`).join(' · ')}</div>
    </div>`).join('')}`;
}

function recordsSection() {
  const recs = myRecords();
  if (!recs.length) return '';
  return `<div class="section-head"><h2>📏 התיעודים שלי</h2></div>
    <p class="muted small">תיעודי יכולת לא נספרים כאימונים — הם מופיעים רק בגרף של כל תרגיל.</p>
    ${recs.slice(0, 15).map((w) => `
      <div class="card rec-row">
        <div><b>${w.exercises.map((x) => exL(exById(x.exId))).join(', ')}</b>
          <div class="muted small">${fmtDate(w.startedAt)} · ${w.exercises.map((x) => doneSets(x).map((st) => `${fmtNum(num(st.w))}×${fmtNum(num(st.r))}`).join(', ')).join(' · ')}${w.prs?.length ? ` · ${I.trophy}` : ''}</div></div>
        <button class="icon-btn danger" data-a="del-record" data-id="${w.id}" aria-label="מחיקה">${I.x}</button>
      </div>`).join('')}`;
}

function viewProgress() {
  const mine = myWorkouts();
  const recs = myRecords();
  if (!mine.length && !recs.length) {
    return `<h1>התקדמות</h1><div class="card empty"><p>כאן יופיעו גרפים של ההתקדמות שלך — משקלים, נפח ועבודה לפי שריר. התחל/י לרשום אימונים, או תעד/י מה את/ה מסוגל/ת לעשות היום.</p>
    <div class="row gap wrap"><button class="btn primary" data-a="manual">+ תיעוד התקדמות</button>
    ${backend.mode === 'demo' ? '<button class="btn" data-a="seed">טעינת נתוני דוגמה (6 שבועות)</button>' : ''}</div></div>`;
  }
  const now = Date.now();
  const thisWeek = weekStart(now);
  const weeks = [];
  for (let i = 9; i >= 0; i--) {
    const dd = new Date(thisWeek); dd.setDate(dd.getDate() - i * 7);
    const ws = dd.getTime();
    const list = mine.filter((w) => weekStart(w.startedAt) === ws);
    weeks.push({ label: fmtDateShort(ws), count: list.length, vol: list.reduce((a, w) => a + workoutVolume(w), 0) });
  }
  let streak = 0;
  for (let i = weeks.length - 1; i >= 0; i--) {
    if (weeks[i].count) streak++;
    else if (i === weeks.length - 1) continue; // current week not done yet doesn't break the streak
    else break;
  }
  const month = mine.filter((w) => w.startedAt >= now - 30 * DAY).length;
  // sets per muscle, last 7 days (primary = 1, secondary = 0.5)
  const per = {};
  mine.filter((w) => w.startedAt >= now - 7 * DAY).forEach((w) => w.exercises.forEach((x) => {
    const n = doneSets(x).length; if (!n) return;
    const info = exById(x.exId);
    per[info.muscle] = (per[info.muscle] || 0) + n;
    (info.secondary || []).forEach((s) => { per[s] = (per[s] || 0) + n * 0.5; });
  }));
  const maxPer = Math.max(1, ...Object.values(per));
  const heat = {};
  mine.filter((w) => w.startedAt >= now - 7 * DAY).forEach((w) => w.exercises.forEach((x) => {
    const n = doneSets(x).length; if (!n) return;
    const t = targetsFor(exById(x.exId));
    t.p.forEach((r) => { heat[r] = (heat[r] || 0) + n; });
    t.s.forEach((r) => { heat[r] = (heat[r] || 0) + n * 0.5; });
  }));
  const all = myAll();
  const usedEx = [...new Set(all.flatMap((w) => w.exercises.filter((x) => doneSets(x).length).map((x) => x.exId)))];
  if (!S.progressEx || !usedEx.includes(S.progressEx)) {
    const counts = {};
    all.forEach((w) => w.exercises.forEach((x) => { if (doneSets(x).length) counts[x.exId] = (counts[x.exId] || 0) + 1; }));
    S.progressEx = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];
  }
  return `
  <div class="section-head top"><h1>התקדמות</h1><button class="btn primary" data-a="manual">+ תיעוד התקדמות</button></div>
  ${mine.length ? `<div class="stat-grid">
    <div class="stat"><span>השבוע</span><b>${weeks[weeks.length - 1].count}</b><small>אימונים</small></div>
    <div class="stat"><span>30 יום</span><b>${month}</b><small>אימונים</small></div>
    <div class="stat"><span>נפח השבוע</span><b>${fmtNum(Math.round(weeks[weeks.length - 1].vol))}</b><small>ק״ג</small></div>
    <div class="stat"><span>רצף</span><b>${streak}</b><small>שבועות</small></div>
  </div>
  <div class="card chart-card">
    <div class="chart-title"><b>נפח שבועי (ק״ג)</b></div>
    ${barChart(weeks.map((w) => ({ label: w.label, value: Math.round(w.vol) })))}
  </div>
  <div class="card">
    <div class="chart-title"><b>סטים לפי שריר — 7 ימים אחרונים</b></div>
    ${Object.keys(heat).length ? `<div class="heat-wrap">${bodyHeat(heat)}<div class="heat-legend"><span>פחות</span><i></i><span>יותר</span></div></div>` : ''}
    ${Object.keys(per).length ? MUSCLES.filter((m) => per[m.id]).sort((a, b) => per[b.id] - per[a.id]).map((m) => `
      <div class="hbar"><span class="hbar-label">${m.name}</span>
        <div class="hbar-track"><div class="hbar-fill" style="width:${(per[m.id] / maxPer) * 100}%;background:${m.color}"></div></div>
        <b class="hbar-val">${fmtNum(per[m.id])}</b></div>`).join('') : '<p class="muted small">לא היו אימונים בשבוע האחרון.</p>'}
    <p class="muted small">תרגיל שעובד גם על שריר משני נספר כחצי סט לשריר הזה.</p>
  </div>` : '<div class="card"><p class="muted small">סטטיסטיקות האימונים (כמה התאמנת, נפח שבועי, סטים לפי שריר) יופיעו אחרי האימון הראשון. תיעודי ההתקדמות מופיעים בגרף של כל תרגיל.</p></div>'}
  <div class="section-head"><h2>התקדמות לפי תרגיל</h2></div>
  <select class="select" data-f="progress-ex">
    ${usedEx.map((id) => exById(id)).sort((a, b) => a.name.localeCompare(b.name, 'he')).map((x) => `<option value="${x.id}" ${x.id === S.progressEx ? 'selected' : ''}>${esc(exT(x))}</option>`).join('')}
  </select>
  ${exerciseProgress(S.progressEx)}
  ${recordsSection()}`;
}

function exListHtml(selectable) {
  const q = S.exSearch.trim();
  const list = allExercises()
    .filter((x) => S.exFilter === 'all' || x.muscle === S.exFilter)
    .filter((x) => !q || x.name.includes(q) || (x.en || '').toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name, 'he'));
  const sel = S.modal?.selected || [];
  if (!list.length) return `<p class="muted center">לא נמצאו תרגילים. אפשר להוסיף תרגיל חדש.</p>`;
  const sessionsCount = {};
  myWorkouts().forEach((w) => w.exercises.forEach((x) => { if (doneSets(x).length) sessionsCount[x.exId] = (sessionsCount[x.exId] || 0) + 1; }));
  return list.map((x) => `
    <div class="ex-row ${sel.includes(x.id) ? 'selected' : ''}" data-a="${selectable ? 'pick-toggle' : 'nav'}" data-id="${x.id}" data-h="#/ex/${x.id}">
      <span class="row-map">${bodyMap(targetsFor(x), { size: 'sm' })}</span>
      <div class="ex-row-main"><b>${exL(x)}</b><span class="muted small">${muscle(x.muscle).name} · ${EQUIPMENT[x.equipment] || ''}${sessionsCount[x.id] ? ` · ${sessionsCount[x.id]} אימונים` : ''}${x.builtin ? '' : ' · שלי'}</span></div>
      ${selectable ? `<span class="tick">${sel.includes(x.id) ? sel.indexOf(x.id) + 1 : ''}</span>` : ''}
    </div>`).join('');
}
const filterChips = () => `<div class="chips filter">
  <button class="fchip ${S.exFilter === 'all' ? 'on' : ''}" data-a="ex-filter" data-m="all">הכל</button>
  ${MUSCLES.map((m) => `<button class="fchip ${S.exFilter === m.id ? 'on' : ''}" data-a="ex-filter" data-m="${m.id}" style="--c:${m.color}">${m.name}</button>`).join('')}
</div>`;

function viewExercises() {
  return `
  <div class="section-head"><h1>תרגילים</h1><button class="btn ghost" data-a="new-ex">+ תרגיל חדש</button></div>
  <input class="search" data-f="ex-search" value="${esc(S.exSearch)}" placeholder="חיפוש תרגיל…">
  ${filterChips()}
  <div class="ex-list-wrap" id="ex-list">${exListHtml(false)}</div>`;
}

function viewExerciseDetail(id) {
  const x = exById(id);
  return `
  <div class="page-head">
    <button class="icon-btn" data-a="back" aria-label="חזרה">${I.back}</button>
    <h1>${esc(x.name)}${x.en ? `<div class="en-sub">${esc(x.en)}</div>` : ''}</h1>
  </div>
  <div class="chips">${chip(x.muscle)}${(x.secondary || []).map((s) => `<span class="mchip soft" style="--c:${muscle(s).color}">${muscle(s).name}</span>`).join('')}<span class="mchip plain">${EQUIPMENT[x.equipment] || ''}</span></div>
  ${cuesCard(x.id)}
  ${notesCard(x.id)}
  ${muscleCard(x)}
  <div class="section-head"><h2>ההתקדמות שלך</h2><button class="btn ghost" data-a="manual" data-id="${x.id}">+ תיעוד התקדמות</button></div>
  ${exerciseProgress(id)}
  ${x.builtin ? '' : `<button class="btn danger-soft" data-a="delete-ex" data-id="${x.id}">מחיקת התרגיל</button>`}
`;
}

function viewFamily() {
  const rest = restDefault();
  return `
  <h1>פרופיל והגדרות</h1>
  <div class="card profile">
    ${S.user.photoURL ? `<img src="${esc(S.user.photoURL)}" alt="" class="avatar lg" referrerpolicy="no-referrer">` : `<div class="avatar lg">${esc((S.user.displayName || '?')[0])}</div>`}
    <div><b>${esc(S.user.displayName || '')}</b><div class="muted small">${esc(S.user.email || '')}</div></div>
    <button class="btn ghost" data-a="signout">התנתקות</button>
  </div>
  ${S.profile ? `<div class="card profile-sum">
    <div><span class="muted small">פרטי כושר</span><div><b>${esc(profileSummary(S.profile))}</b></div></div>
    <button class="btn ghost" data-a="ob-edit">עדכון</button>
  </div>` : ''}
  <div class="card">
    <h2>הגדרות</h2>
    <div class="field"><span>זמן מנוחה בין סטים</span>
      <div class="chips">${[0, 60, 90, 120, 180].map((s) => `<button class="fchip ${rest === s ? 'on' : ''}" data-a="rest-default" data-s="${s}">${s ? (s >= 120 ? s / 60 + ' דק׳' : s + ' שנ׳') : 'כבוי'}</button>`).join('')}</div></div>
    <div class="row gap wrap">
      <button class="btn" data-a="export">ייצוא נתונים (JSON)</button>
    </div>
  </div>
  ${backend.mode === 'demo' ? '<p class="muted small center">מצב הדגמה — הנתונים נשמרים רק בדפדפן הזה.</p>' : ''}`;
}


/* ---------------- routine detail ---------------- */
function viewRoutineDetail(id) {
  const r = S.routines.find((x) => x.id === id);
  if (!r) return `<div class="card empty"><p>התבנית לא נמצאה.</p><button class="btn" data-a="nav" data-h="#/home">חזרה</button></div>`;
  const done = myWorkouts().filter((w) => w.routineId === r.id);
  const P = new Set(), Sx = new Set();
  r.exercises.forEach((x) => { const t = targetsFor(exById(x.exId)); t.p.forEach((q) => P.add(q)); t.s.forEach((q) => Sx.add(q)); });
  P.forEach((q) => Sx.delete(q));
  const totalSets = r.exercises.reduce((a, x) => a + (x.sets || 0), 0);
  return `
  <div class="page-head">
    <button class="icon-btn" data-a="nav" data-h="#/home" aria-label="חזרה">${I.back}</button>
    <h1>${esc(r.name)}</h1>
  </div>
  <div class="card workout-stats wide-stats">
    <div><span class="muted small">תרגילים</span><b>${r.exercises.length}</b></div>
    <div><span class="muted small">סטים</span><b>${totalSets}</b></div>
    <div><span class="muted small">בוצע</span><b>${done.length ? done.length + ' פעמים' : 'עוד לא'}</b></div>
    <div><span class="muted small">לאחרונה</span><b>${done.length ? fmtDateShort(done[0].startedAt) : '—'}</b></div>
  </div>
  <div class="row gap actions-row">
    <button class="btn primary big" data-a="start-routine" data-id="${r.id}">▶ התחלת אימון</button>
    <button class="btn big" data-a="nav" data-h="#/routine/${r.id}">✏️ עריכה</button>
  </div>
  <div class="card muscle-card">${bodyMap({ p: [...P], s: [...Sx] })}<p class="muted small center">השרירים שהאימון עובד עליהם</p></div>
  <div class="card">
    <h3>התרגילים</h3>
    ${r.exercises.map((x, i) => {
      const info = exById(x.exId);
      const prev = prevSetsFor(x.exId);
      const target = `${x.sets} × ${x.reps || '—'}${num(x.weight) ? ` · ${fmtNum(num(x.weight))} ק״ג` : ''}`;
      return `
      <div class="ex-row plain" data-a="toggle-open" data-k="r-${i}">
        <span class="ex-num">${i + 1}</span>
        <span class="row-map">${bodyMap(targetsFor(info), { size: 'sm' })}</span>
        <div class="ex-row-main"><b>${exL(info)}</b>
          <span class="muted small">${muscle(info.muscle).name}${prev.length ? ` · בפעם האחרונה: ${prev.map((s) => `${fmtNum(num(s.w))}×${fmtNum(num(s.r))}`).join(', ')}` : ''}</span></div>
        <b class="reps">${target}</b>
        <span class="chev">${S.open.has('r-' + i) ? '▴' : '▾'}</span>
      </div>
      ${S.open.has('r-' + i) ? exPanel(x.exId, true) : (noteFor(x.exId) ? `<p class="note-line">📝 ${esc(noteFor(x.exId))}</p>` : '')}`;
    }).join('') || '<p class="muted">אין תרגילים בתבנית.</p>'}
    <p class="muted small">לחיצה על תרגיל פותחת דגשים לביצוע נכון והערות.</p>
  </div>
  <div class="row gap wrap">
    <button class="btn" data-a="share" data-id="${r.id}">📤 שיתוף</button>
    <button class="btn" data-a="dup-routine" data-id="${r.id}">שכפול</button>
    <button class="btn danger-soft" data-a="del-routine" data-id="${r.id}">מחיקת התבנית</button>
  </div>`;
}

/* ---------------- onboarding & programs ---------------- */
const repsText = (exId, sets, reps) => {
  const n = exById(exId).name;
  if (n.includes('(דקות)')) return `${reps} דק׳`;
  if (n.includes('(שניות)')) return `${sets} × ${reps} שנ׳`;
  return `${sets} × ${reps}`;
};
const profileSummary = (pr) => [
  `גיל ${pr.age}`, LEVELS[pr.level]?.name,
  pr.place === 'gym' ? 'במכון' : 'בבית',
  pr.place === 'home' ? ((pr.equipment || []).length ? pr.equipment.map((e) => HOME_EQUIPMENT[e]?.name).join(', ') : 'בלי ציוד') : '',
].filter(Boolean).join(' · ');

function viewOnboarding() {
  const o = S.ob;
  const total = o.place === 'gym' ? 3 : 4;
  const head = `
    <div class="ob-top">
      ${o.step > 0 ? `<button class="icon-btn" data-a="ob-back" aria-label="חזרה">${I.back}</button>` : '<span></span>'}
      <div class="ob-progress"><div style="width:${((o.step + 1) / total) * 100}%"></div></div>
      ${S.profile ? '<button class="btn ghost" data-a="ob-cancel">ביטול</button>' : '<span class="muted small">' + (o.step + 1) + '/' + total + '</span>'}
    </div>`;
  let body = '';
  if (o.step === 0) {
    body = `
      <h1>${S.profile ? 'עדכון פרטי הכושר' : 'ברוכים הבאים ל‑LiftLog! 👋'}</h1>
      <p class="muted">כמה שאלות קצרות, ונמליץ לך על תוכניות אימון שמתאימות בדיוק לך.</p>
      <label class="field ob-field"><span>בן/בת כמה את/ה?</span>
        <input data-f="ob-age" class="ob-age" value="${esc(o.age ?? '')}" inputmode="numeric" maxlength="3" placeholder="גיל"></label>
      <button class="btn primary big wide" data-a="ob-next" ${validAge(o.age) ? '' : 'disabled'}>המשך</button>`;
  } else if (o.step === 1) {
    body = `<h1>מה רמת הכושר שלך?</h1>
      <div class="ob-options">${Object.entries(LEVELS).map(([k, v]) => `
        <button class="ob-card ${o.level === k ? 'on' : ''}" data-a="ob-pick" data-k="level" data-v="${k}">
          <span class="ob-emoji">${{ beginner: '🌱', intermediate: '🌿', advanced: '🌳' }[k]}</span>
          <span><b>${v.name}</b><small>${v.desc}</small></span></button>`).join('')}</div>`;
  } else if (o.step === 2) {
    body = `<h1>איפה את/ה מתאמן/ת?</h1>
      <div class="ob-options">
        <button class="ob-card ${o.place === 'home' ? 'on' : ''}" data-a="ob-pick" data-k="place" data-v="home"><span class="ob-emoji">🏠</span><span><b>בבית</b><small>עם מה שיש בבית — גם בלי ציוד בכלל</small></span></button>
        <button class="ob-card ${o.place === 'gym' ? 'on' : ''}" data-a="ob-pick" data-k="place" data-v="gym"><span class="ob-emoji">🏋️</span><span><b>במכון כושר</b><small>מכונות, מוטות ומשקולות</small></span></button>
      </div>`;
  } else {
    const eq = o.equipment;
    body = `<h1>איזה ציוד יש לך בבית?</h1>
      <p class="muted">אפשר לבחור כמה. כיסא יציב וקיר יש בכל בית 🙂</p>
      <div class="ob-grid">${Object.entries(HOME_EQUIPMENT).map(([k, v]) => `
        <button class="ob-chip ${eq.includes(k) ? 'on' : ''}" data-a="ob-eq" data-v="${k}"><span>${v.icon}</span>${v.name}</button>`).join('')}
        <button class="ob-chip ${o.noEq ? 'on' : ''}" data-a="ob-eq" data-v="none"><span>🙅</span>אין לי ציוד</button>
      </div>
      <button class="btn primary big wide" data-a="ob-finish" ${eq.length || o.noEq ? '' : 'disabled'}>סיום — להמלצות שלי</button>`;
  }
  return `<div class="onboarding">${head}<div class="ob-body">${body}</div></div>`;
}
const validAge = (a) => { const n = num(a); return n != null && n >= 12 && n <= 100; };

function programCard(r, i) {
  const pr = r.program;
  return `
  <div class="card program ${i === 0 ? 'best' : ''}" data-a="nav" data-h="#/program/${pr.id}">
    ${i === 0 ? '<span class="best-badge">הכי מתאים לך</span>' : ''}
    <h3>${esc(pr.name)}</h3>
    <p class="muted small prog-meta">${pr.days === 6 ? '3–6' : pr.days === 2 ? '2–3' : pr.days} אימונים בשבוע · כ־${pr.minutes} דק׳ · ${pr.workouts.length} אימונים בתוכנית</p>
    <p class="small">${esc(pr.desc)}</p>
    <ul class="reasons">${r.reasons.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
  </div>`;
}

function viewPrograms() {
  const pr = S.profile;
  if (!pr) return '';
  const recs = recommend(pr);
  const recIds = new Set(recs.map((r) => r.program.id));
  const others = PROGRAMS.filter((p) => !recIds.has(p.id));
  return `
  <h1>תוכניות אימון</h1>
  <div class="card profile-sum">
    <div><span class="muted small">הפרטים שלך</span><div><b>${esc(profileSummary(pr))}</b></div></div>
    <button class="btn ghost" data-a="ob-edit">עדכון</button>
  </div>
  <details class="card tips"><summary><b>💡 טיפים בשבילך</b></summary><ul>${tipsFor(pr).map((t) => `<li>${esc(t)}</li>`).join('')}</ul></details>
  <div class="section-head"><h2>מומלץ בשבילך</h2></div>
  ${recs.length ? recs.map(programCard).join('') : `<div class="card empty"><p>לא מצאנו תוכנית שמתאימה בדיוק לפרטים האלה. אפשר לעדכן את הציוד או את הרמה, או לבחור מהרשימה למטה.</p></div>`}
  ${others.length ? `<details class="others"><summary>תוכניות נוספות (${others.length})</summary>
    ${others.map((p) => programCard({ program: p, reasons: [`${p.place === 'gym' ? 'במכון' : 'בבית'} · לרמת ${p.levels.map((l) => LEVELS[l].name).join(' / ')}${p.requires.length ? ' · צריך: ' + p.requires.map((q) => HOME_EQUIPMENT[q].name).join(', ') : ''}`] }, 1)).join('')}
  </details>` : ''}`;
}

function viewProgramDetail(id) {
  const pr = PROGRAMS.find((p) => p.id === id);
  if (!pr) return `<div class="card empty"><p>התוכנית לא נמצאה.</p></div>`;
  const prof = S.profile;
  const adapted = pr.workouts.map((w) => ({ ...w, list: adaptWorkout(w, prof) }));
  const P = new Set(), Sx = new Set();
  adapted.forEach((w) => w.list.forEach((x) => { const t = targetsFor(exById(x.exId)); t.p.forEach((r) => P.add(r)); t.s.forEach((r) => Sx.add(r)); }));
  P.forEach((r) => Sx.delete(r));
  const added = S.routines.some((r) => r.programId === pr.id);
  return `
  <div class="page-head">
    <button class="icon-btn" data-a="nav" data-h="#/programs" aria-label="חזרה">${I.back}</button>
    <h1>${esc(pr.name)}</h1>
  </div>
  <p>${esc(pr.desc)}</p>
  <div class="card workout-stats wide-stats">
    <div><span class="muted small">בשבוע</span><b>${pr.days === 6 ? '3–6' : pr.days === 2 ? '2–3' : pr.days} אימונים</b></div>
    <div><span class="muted small">משך</span><b>~${pr.minutes} דק׳</b></div>
    <div><span class="muted small">רמה</span><b>${pr.levels.map((l) => LEVELS[l].name).join(' / ')}</b></div>
  </div>
  <div class="card muscle-card">${bodyMap({ p: [...P], s: [...Sx] })}<p class="muted small center">השרירים שהתוכנית עובדת עליהם</p></div>
  <p class="muted small">${pr.workouts.length > 1 ? `מחליפים בין האימונים ${pr.workouts.map((w) => w.name).join(' ← ')}, עם יום מנוחה לפחות בין אימון לאימון.` : 'חוזרים על האימון, עם יום מנוחה לפחות ביניהם.'} מנוחה של 45–90 שניות בין סטים.</p>
  ${adapted.map((w, wi) => `
    <div class="card">
      <div class="wex-top"><h3>אימון ${esc(w.name)} — ${esc(w.title)}</h3></div>
      ${w.list.map((x) => `
        <div class="ex-row plain" data-a="toggle-open" data-k="p-${wi}-${x.exId}">
          <span class="row-map">${bodyMap(targetsFor(exById(x.exId)), { size: 'sm' })}</span>
          <div class="ex-row-main"><b>${exL(exById(x.exId))}</b>${x.swappedFrom ? `<span class="muted small">במקום ${esc(exById(x.swappedFrom).name)} (אין מזרן)</span>` : `<span class="muted small">${muscle(exById(x.exId).muscle).name}</span>`}</div>
          <b class="reps">${repsText(x.exId, x.sets, x.reps)}</b>
          <span class="chev">${S.open.has(`p-${wi}-${x.exId}`) ? '▴' : '▾'}</span>
        </div>
        ${S.open.has(`p-${wi}-${x.exId}`) ? exPanel(x.exId, true) : ''}`).join('')}
      <button class="btn primary wide" data-a="prog-start" data-id="${pr.id}" data-w="${wi}">התחלת אימון ${esc(w.name)} עכשיו</button>
    </div>`).join('')}
  <button class="btn wide big" data-a="prog-add" data-id="${pr.id}" ${added ? 'disabled' : ''}>${added ? '✓ התוכנית כבר בתבניות שלך' : '+ הוספת התוכנית לתבניות שלי'}</button>`;
}

/* ---------------- modals ---------------- */
function modalHtml() {
  const m = S.modal;
  if (!m) return '';
  let body = '';
  if (m.type === 'picker') {
    body = `
      <div class="modal-head"><h2>בחירת תרגילים</h2><button class="icon-btn" data-a="close-modal">${I.x}</button></div>
      <input class="search" data-f="ex-search" value="${esc(S.exSearch)}" placeholder="חיפוש…" >
      ${filterChips()}
      <div class="ex-list-wrap scroll" id="ex-list">${exListHtml(true)}</div>
      <div class="modal-foot">
        <button class="btn ghost" data-a="new-ex">+ תרגיל חדש</button>
        <button class="btn primary" data-a="pick-done" ${m.selected.length ? '' : 'disabled'}>הוספה${m.selected.length ? ` (${m.selected.length})` : ''}</button>
      </div>`;
  } else if (m.type === 'new-ex') {
    body = `
      <div class="modal-head"><h2>תרגיל חדש</h2><button class="icon-btn" data-a="close-modal">${I.x}</button></div>
      <label class="field"><span>שם</span><input id="nx-name" placeholder="לדוגמה: לחיצת רגליים צרה" maxlength="60"></label>
      <label class="field"><span>שריר עיקרי</span><select id="nx-muscle" class="select">${MUSCLES.map((x) => `<option value="${x.id}" ${S.exFilter === x.id ? 'selected' : ''}>${x.name}</option>`).join('')}</select></label>
      <label class="field"><span>ציוד</span><select id="nx-eq" class="select">${Object.entries(EQUIPMENT).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
      <div class="modal-foot"><button class="btn" data-a="close-modal">ביטול</button><button class="btn primary" data-a="new-ex-save">שמירה</button></div>`;
  } else if (m.type === 'confirm') {
    body = `<p class="confirm-text">${esc(m.text)}</p>
      <div class="modal-foot"><button class="btn" data-a="close-modal">ביטול</button><button class="btn ${m.danger ? 'danger' : 'primary'}" data-a="confirm-yes">${esc(m.yes || 'אישור')}</button></div>`;
  } else if (m.type === 'summary') {
    const w = m.workout;
    body = `
      <div class="summary">
        <div class="big-emoji">💪</div>
        <h2>כל הכבוד!</h2>
        <p class="muted">${esc(w.name)} · ${fmtDate(w.startedAt)}</p>
        <div class="workout-stats wide-stats">
          <div><span class="muted small">משך</span><b>${fmtDur(w.endedAt - w.startedAt)}</b></div>
          <div><span class="muted small">נפח</span><b>${fmtNum(workoutVolume(w))} ק״ג</b></div>
          <div><span class="muted small">סטים</span><b>${workoutSetCount(w)}</b></div>
        </div>
        ${w.prs?.length ? `<div class="pr-card">${w.prs.map((p) => `<div>${I.trophy} ${esc(p)}</div>`).join('')}</div>` : ''}
      </div>
      <div class="modal-foot">
        ${m.offerRoutine ? '<button class="btn" data-a="summary-save-routine">שמירה כתבנית</button>' : ''}
        ${m.offerUpdate ? '<button class="btn" data-a="summary-update-routine">עדכון התבנית</button>' : ''}
        <button class="btn primary" data-a="close-modal">סגירה</button>
      </div>`;
  } else if (m.type === 'share') {
    const rs = [...S.routines].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    const link = m.selected.length ? shareLink(m.selected) : '';
    const text = `הכנתי לך אימון ב-LiftLog 💪 פותחים את הקישור והוא נכנס לתבניות שלך: ${link}`;
    body = `
      <div class="modal-head"><h2>שיתוף אימונים</h2><button class="icon-btn" data-a="close-modal">${I.x}</button></div>
      <p class="muted small">בוחרים תבניות ושולחים קישור. מי שפותח/ת אותו מתחבר/ת ומקבל/ת עותק משלו/ה של האימונים.</p>
      <div class="share-list">${rs.map((r) => `
        <button class="share-item ${m.selected.includes(r.id) ? 'on' : ''}" data-a="share-toggle" data-id="${r.id}">
          <span class="tick">${m.selected.includes(r.id) ? '✓' : ''}</span>
          <span><b>${esc(r.name)}</b><small class="muted">${r.exercises.length} תרגילים</small></span>
        </button>`).join('')}</div>
      ${link ? `
        <input class="search" readonly dir="ltr" value="${esc(link)}" id="share-url">
        <div class="row gap wrap">
          <button class="btn" data-a="copy-share">העתקה</button>
          ${navigator.share ? '<button class="btn" data-a="native-share">שיתוף</button>' : ''}
          <a class="btn whatsapp" href="https://wa.me/?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">WhatsApp</a>
        </div>` : '<p class="muted center">בחר/י לפחות תבנית אחת</p>'}`;
  } else if (m.type === 'import') {
    const data = m.data;
    body = `
      <div class="modal-head"><h2>📥 קיבלת ${data.routines.length > 1 ? `${data.routines.length} אימונים` : 'אימון'}</h2><button class="icon-btn" data-a="close-modal">${I.x}</button></div>
      ${data.routines.map((r) => `
        <div class="card import-card">
          <h3>${esc(r.name)}</h3>
          <ul class="import-ex">${r.exercises.map((x) => {
            const c = data.custom.find((e) => e.id === x.exId);
            const nt = data.notes.find((n) => n.exId === x.exId);
            return `<li><span>${c ? esc(c.name) : exL(exById(x.exId))}${nt ? `<small class="imp-note">📝 ${esc(nt.text)}</small>` : ''}</span><b>${x.sets} × ${x.reps || '—'}${x.weight ? ` · ${fmtNum(x.weight)} ק״ג` : ''}</b></li>`;
          }).join('')}</ul>
        </div>`).join('')}
      <div class="modal-foot"><button class="btn" data-a="close-modal">לא עכשיו</button><button class="btn primary" data-a="import-yes">הוספה לתבניות שלי</button></div>`;
  } else if (m.type === 'import-paste') {
    body = `
      <div class="modal-head"><h2>ייבוא אימון</h2><button class="icon-btn" data-a="close-modal">${I.x}</button></div>
      <p class="muted small">קיבלת קישור לאימון? מדביקים אותו כאן.</p>
      <textarea id="import-code" class="search import-code" dir="ltr" rows="3" placeholder="https://dekel-liftlog.vercel.app/import?d=..."></textarea>
      <div class="modal-foot"><button class="btn" data-a="close-modal">ביטול</button><button class="btn primary" data-a="import-paste-go">המשך</button></div>`;
  } else if (m.type === 'routine-menu') {
    body = `
      <div class="modal-head"><h2>${esc(S.routines.find((r) => r.id === m.id)?.name || '')}</h2><button class="icon-btn" data-a="close-modal">${I.x}</button></div>
      <div class="menu">
        <button class="btn wide" data-a="nav" data-h="#/routine/${m.id}">עריכה</button>
        <button class="btn wide" data-a="share" data-id="${m.id}">📤 שיתוף</button>
        <button class="btn wide" data-a="dup-routine" data-id="${m.id}">שכפול</button>
        <button class="btn wide danger-soft" data-a="del-routine" data-id="${m.id}">מחיקה</button>
      </div>`;
  } else if (m.type === 'manual') {
    const list = allExercises().filter((x) => !m.muscle || x.muscle === m.muscle).sort((a, b) => a.name.localeCompare(b.name, 'he'));
    const lastSess = m.exId ? exSessions(m.exId).slice(-1)[0] : null;
    const prev = lastSess ? lastSess.sets : [];
    const today = new Date(); const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    body = `
      <div class="modal-head"><h2>📏 תיעוד התקדמות</h2><button class="icon-btn" data-a="close-modal">${I.x}</button></div>
      <p class="muted small">מתעדים מה את/ה מסוגל/ת לעשות עכשיו — זה לא נספר כאימון, ומופיע בגרף ההתקדמות של התרגיל.</p>
      <label class="field"><span>תאריך</span><input type="date" class="date-input" data-f="man-date" value="${esc(m.date)}" max="${todayStr}"></label>
      <div class="field"><span>שריר</span>
        <div class="chips filter">${MUSCLES.map((x) => `<button class="fchip ${m.muscle === x.id ? 'on' : ''}" data-a="man-muscle" data-m="${x.id}" style="--c:${x.color}">${x.name}</button>`).join('')}</div></div>
      <label class="field"><span>תרגיל</span>
        <select class="select" data-f="man-ex">
          <option value="" ${m.exId ? '' : 'selected'} disabled>${m.muscle ? 'בחר/י תרגיל' : 'קודם בוחרים שריר'}</option>
          ${list.map((x) => `<option value="${x.id}" ${x.id === m.exId ? 'selected' : ''}>${esc(exT(x))}</option>`).join('')}
        </select></label>
      ${m.exId ? `
        ${prev.length ? `<p class="muted small">בפעם האחרונה (${fmtDateShort(lastSess.t)}): ${prev.map((st) => `${fmtNum(st.w)}×${fmtNum(st.r)}`).join(', ')}</p>` : ''}
        <div class="sets man-sets">
          <div class="set head man"><span>סט</span><span>ק״ג</span><span>חזרות</span><span></span></div>
          ${m.sets.map((st, i) => `
            <div class="set man">
              <span class="set-no">${i + 1}</span>
              <input data-f="man-set" data-i="${i}" data-k="w" value="${esc(st.w)}" placeholder="${esc(prev[i] ? num(prev[i].w) : '0')}" inputmode="decimal" aria-label="משקל">
              <input data-f="man-set" data-i="${i}" data-k="r" value="${esc(st.r)}" placeholder="${esc(prev[i] ? num(prev[i].r) : '')}" inputmode="numeric" aria-label="חזרות">
              <button class="icon-btn danger" data-a="man-del-set" data-i="${i}" ${m.sets.length === 1 ? 'disabled' : ''} aria-label="מחיקת סט">${I.x}</button>
            </div>`).join('')}
        </div>
        <button class="btn ghost small-btn" data-a="man-add-set">+ הוספת סט</button>` : ''}
      <div class="modal-foot"><button class="btn" data-a="close-modal">ביטול</button><button class="btn primary" data-a="man-save" ${m.exId ? '' : 'disabled'}>שמירה</button></div>`;
  } else if (m.type === 'muscles') {
    const x = exById(m.id);
    body = `<div class="modal-head"><h2>${exL(x)}</h2><button class="icon-btn" data-a="close-modal">${I.x}</button></div>
      ${cuesCard(x.id)}
      ${notesCard(x.id)}
      ${muscleCard(x)}
      <div class="modal-foot"><button class="btn" data-a="nav" data-h="#/ex/${x.id}">לעמוד התרגיל</button><button class="btn primary" data-a="close-modal">סגירה</button></div>`;

  }
  return `<div class="modal-back" data-a="modal-back"><div class="modal ${m.type === 'picker' ? 'tall' : ''}" role="dialog">${body}</div></div>`;
}
function confirmModal(text, onYes, opts = {}) { S.modal = { type: 'confirm', text, onYes, ...opts }; render(); }
function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.classList.add('show'), 10);
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2200);
}

/* ---------------- render ---------------- */
const TABS = [
  { id: 'home', name: 'אימון', icon: I.dumbbell },
  { id: 'history', name: 'היסטוריה', icon: I.clock },
  { id: 'programs', name: 'תוכניות', icon: I.plan },
  { id: 'progress', name: 'התקדמות', icon: I.chart },
  { id: 'exercises', name: 'תרגילים', icon: I.list },
];

function render() {
  const app = $('#app');
  if (!S.ready) return;
  if (!S.user) { app.innerHTML = viewLogin(); return; }
  const r = route();
  if (!S.profileLoaded) return; // wait for the saved fitness profile before drawing pages
  if ((!S.profile || r.name === 'onboarding')) {
    if (!S.ob) S.ob = { step: 0, age: S.profile?.age ?? '', level: S.profile?.level, place: S.profile?.place, equipment: [...(S.profile?.equipment || [])], noEq: S.profile ? !(S.profile.equipment || []).length : false };
    app.innerHTML = viewOnboarding() + modalHtml();
    return;
  }
  let content;
  switch (r.name) {
    case 'history': content = viewHistory(); break;
    case 'progress': content = viewProgress(); break;
    case 'exercises': content = viewExercises(); break;
    case 'ex': content = viewExerciseDetail(r.id); break;
    case 'w': content = viewWorkoutDetail(r.id); break;
    case 'r': content = viewRoutineDetail(r.id); break;
    case 'workout': content = viewWorkout(); break;
    case 'family': content = viewFamily(); break;
    case 'programs': content = viewPrograms(); break;
    case 'program': content = viewProgramDetail(r.id); break;
    case 'routine':
      if (!S.edit || S.edit.routeId !== r.id) {
        const src = r.id !== 'new' && S.routines.find((x) => x.id === r.id);
        S.edit = src ? { ...JSON.parse(JSON.stringify(src)), routeId: r.id } : { id: newId(), name: '', exercises: [], isNew: true, routeId: r.id };
      }
      content = viewRoutineEdit(); break;
    default: content = viewHome();
  }
  const tabFor = { ex: 'exercises', w: 'history', workout: 'home', routine: 'home', r: 'home', family: '', program: 'programs' }[r.name] ?? r.name;
  const scroll = window.scrollY;
  app.innerHTML = `
    <header class="topbar">
      <div class="brand"><img src="/icon.svg" alt="" onerror="this.style.display='none'"><span>LiftLog</span></div>
      <button class="avatar-btn" data-a="nav" data-h="#/family" aria-label="פרופיל והגדרות">
        ${S.user.photoURL ? `<img src="${esc(S.user.photoURL)}" alt="" class="avatar" referrerpolicy="no-referrer">` : `<div class="avatar">${esc((S.user.displayName || '?')[0])}</div>`}
      </button>
    </header>
    <main class="page">${content}</main>
    ${S.active && r.name !== 'workout' && r.name !== 'routine' ? `<button class="active-pill" data-a="nav" data-h="#/workout">🏋️ ${esc(S.active.name)} · <span data-elapsed>${clock(Date.now() - S.active.startedAt)}</span></button>` : ''}
    <div id="rest-bar"></div>
    <nav class="tabbar">${TABS.map((t) => `<button class="tab ${tabFor === t.id ? 'on' : ''}" data-a="nav" data-h="#/${t.id}">${t.icon}<span>${t.name}</span></button>`).join('')}</nav>
    ${modalHtml()}`;
  if (S.keepScroll) window.scrollTo(0, scroll);
  S.keepScroll = false;
  renderRest();
}
const rerender = () => { S.keepScroll = true; render(); };

function renderList() { const el = $('#ex-list'); if (el) el.innerHTML = exListHtml(S.modal?.type === 'picker'); }

/* ---------------- rest timer ---------------- */
function startRest() {
  const sec = restDefault();
  if (!sec) return;
  S.rest = { end: Date.now() + sec * 1000, total: sec * 1000 };
  renderRest();
}
function renderRest() {
  const el = $('#rest-bar');
  if (!el) return;
  if (!S.rest) { el.innerHTML = ''; return; }
  const left = S.rest.end - Date.now();
  if (left <= 0) {
    S.rest = null; el.innerHTML = '';
    try { navigator.vibrate?.([200, 100, 200]); } catch { /* ignore */ }
    toast('המנוחה הסתיימה — לסט הבא! 💪');
    return;
  }
  const pct = Math.min(100, (1 - left / S.rest.total) * 100);
  el.innerHTML = `<div class="rest">
    <div class="rest-fill" style="width:${pct}%"></div>
    <span class="rest-label">מנוחה <b>${clock(left)}</b></span>
    <div class="row"><button data-a="rest-adj" data-d="-15">−15</button><button data-a="rest-adj" data-d="15">+15</button><button data-a="rest-skip">דלג</button></div>
  </div>`;
}
setInterval(() => {
  if (S.active) document.querySelectorAll('[data-elapsed]').forEach((e) => { e.textContent = clock(Date.now() - S.active.startedAt); });
  if (S.rest) renderRest();
}, 1000);

/* ---------------- workout logic ---------------- */
function makeSets(n, reps, weight) {
  return Array.from({ length: Math.max(1, n || 1) }, () => ({ w: '', r: '', tw: weight ?? '', tr: reps ?? '', done: false }));
}
function startWorkout({ name, routineId = null, exercises = [] }) {
  const begin = () => {
    S.active = { id: newId(), name, routineId, startedAt: Date.now(), exercises };
    saveActive(); S.modal = null; go('#/workout');
  };
  if (S.active) confirmModal('יש כבר אימון פעיל. לבטל אותו ולהתחיל חדש?', begin, { yes: 'להתחיל חדש', danger: true });
  else begin();
}
async function saveNote(exId, text) {
  const clean = text.trim().slice(0, 2000);
  if (clean === noteFor(exId)) return;
  const id = 'n-' + exId;
  try {
    if (clean) { const n = { id, exId, text: clean, updatedAt: Date.now() }; S.notes = [...S.notes.filter((x) => x.exId !== exId), n]; await backend.put('notes', n); }
    else { S.notes = S.notes.filter((x) => x.exId !== exId); await backend.del('notes', id); }
    toast('ההערה נשמרה ✓');
  } catch (err) { toast('שגיאה בשמירת ההערה: ' + err.message); }
}
/** Personal records in `exercises` compared with this user's sessions before time `t`. */
function computePRs(exercises, t, excludeId) {
  const prs = [];
  const earlier = myAll().filter((w) => w.startedAt < t && w.id !== excludeId);
  exercises.forEach((ex) => {
    const hist = exSessions(ex.exId, earlier);
    if (!hist.length) return;
    const bestW = Math.max(...hist.map((h) => h.bestW));
    const bestE = Math.max(...hist.map((h) => h.bestE1rm));
    const myW = Math.max(...ex.sets.map((s) => s.w));
    const myE = Math.max(...ex.sets.map((s) => e1rm(s.w, s.r)));
    const name = exById(ex.exId).name;
    if (myW > bestW) prs.push(`${name}: שיא משקל חדש ${fmtNum(myW)} ק״ג`);
    else if (myE > bestE + 0.05) prs.push(`${name}: שיא 1RM משוער ${fmtNum(myE)} ק״ג`);
  });
  return prs;
}
function finishWorkout() {
  const a = S.active;
  const cleaned = a.exercises.map((ex) => ({ exId: ex.exId, sets: ex.sets.filter((s) => s.done).map((s) => ({ w: num(s.w) ?? 0, r: num(s.r) ?? 0, done: true })) })).filter((ex) => ex.sets.length);
  if (!cleaned.length) { confirmModal('לא סומן אף סט. לבטל את האימון?', cancelWorkout, { yes: 'ביטול האימון', danger: true }); return; }
  const w = { id: a.id, uid: S.user.uid, userName: S.user.displayName || '', name: a.name || 'אימון', routineId: a.routineId, startedAt: a.startedAt, endedAt: Date.now(), exercises: cleaned };
  w.prs = computePRs(cleaned, w.startedAt, w.id);
  backend.put('workouts', w).catch((e) => toast('שגיאה בשמירה: ' + e.message));
  const routine = a.routineId && S.routines.find((r) => r.id === a.routineId);
  const changed = routine && JSON.stringify(routine.exercises.map((x) => [x.exId, x.sets])) !== JSON.stringify(a.exercises.map((x) => [x.exId, x.sets.length]));
  S.active = null; S.rest = null; saveActive();
  S.modal = { type: 'summary', workout: w, offerRoutine: !a.routineId, offerUpdate: !!changed };
  S.workouts = [...S.workouts.filter((x) => x.id !== w.id), w];
  go('#/history');
}
function cancelWorkout() { S.active = null; S.rest = null; saveActive(); S.modal = null; go('#/home'); }
function routineFromWorkout(w, name) {
  return {
    id: newId(), name: name || w.name, createdAt: Date.now(), createdBy: S.user.uid,
    exercises: w.exercises.map((ex) => {
      const sets = ex.sets.filter((s) => s.done !== false);
      const last = sets[sets.length - 1] || {};
      return { exId: ex.exId, sets: sets.length || 3, reps: num(last.r) ?? '', weight: num(last.w) ?? '' };
    }),
  };
}

/* ---------------- presets & sample data ---------------- */
const PRESETS = [
  { name: 'Push — חזה, כתפיים, יד אחורית', ex: [['bench', 4, 8], ['incline-db', 3, 10], ['db-shoulder', 3, 10], ['lateral', 3, 15], ['pushdown', 3, 12]] },
  { name: 'Pull — גב ויד קדמית', ex: [['pullup', 3, 8], ['bb-row', 4, 8], ['lat-pulldown', 3, 10], ['face-pull', 3, 15], ['db-curl', 3, 12]] },
  { name: 'Legs — רגליים', ex: [['squat', 4, 6], ['rdl', 3, 8], ['leg-press', 3, 12], ['leg-curl', 3, 12], ['calf-raise', 4, 15]] },
  { name: 'Full Body — כל הגוף', ex: [['squat', 3, 8], ['bench', 3, 8], ['cable-row', 3, 10], ['db-shoulder', 2, 12], ['plank', 3, 45]] },
];
async function addPresets() {
  const now = Date.now();
  const rs = PRESETS.map((p, i) => ({ id: newId() + i, name: p.name, createdAt: now + i, createdBy: S.user.uid, exercises: p.ex.map(([exId, sets, reps]) => ({ exId, sets, reps, weight: '' })) }));
  await backend.putMany('routines', rs);
  toast('נוספו 4 תבניות מוכנות');
}
async function seedSample() {
  if (!S.routines.length) await addPresets();
  const base = { bench: 50, 'incline-db': 16, 'db-shoulder': 14, lateral: 7, pushdown: 20, pullup: 0, 'bb-row': 45, 'lat-pulldown': 45, 'face-pull': 15, 'db-curl': 10, squat: 60, rdl: 55, 'leg-press': 100, 'leg-curl': 30, 'calf-raise': 40 };
  const inc = { bench: 2.5, squat: 2.5, rdl: 2.5, 'bb-row': 2.5, 'leg-press': 5, 'lat-pulldown': 2.5 };
  const ws = [];
  const start = Date.now() - 42 * DAY;
  for (let d = 0, k = 0; d < 42; d += [2, 2, 3][k % 3], k++) {
    const p = PRESETS[k % 3];
    const week = Math.floor(d / 7);
    const t = start + d * DAY + 18 * 3600e3;
    ws.push({
      id: 'sample-' + k, uid: S.user.uid, userName: S.user.displayName, name: p.name, routineId: null, startedAt: t, endedAt: t + (50 + (k % 4) * 6) * 60000,
      exercises: p.ex.map(([exId, sets, reps]) => ({
        exId, sets: Array.from({ length: sets }, (_, i) => ({ w: Math.max(0, (base[exId] || 10) + week * (inc[exId] || 1) - (i === sets - 1 && week % 2 ? 2.5 : 0)), r: reps - (i > 1 ? 1 : 0), done: true })),
      })),
    });
  }
  await backend.putMany('workouts', ws);
  toast('נטענו נתוני דוגמה');
}

/* ---------------- events ---------------- */
document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-a]');
  if (!t || t.disabled) return;
  const a = t.dataset.a, d = t.dataset;
  const A = S.active;
  switch (a) {
    case 'nav': if (S.modal && !t.closest('.modal')) return; S.modal = null; go(d.h); break;
    case 'back': history.length > 1 ? history.back() : go('#/home'); break;
    case 'signin':
      try { S.error = null; await backend.signIn(); } catch (err) {
        if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') break;
        S.error = 'ההתחברות נכשלה: ' + (err.code || err.message); render();
      }
      break;
    case 'signout': confirmModal('להתנתק?', async () => { S.modal = null; unsubs.forEach((u) => u()); unsubs = []; await backend.signOut(); }, { yes: 'התנתקות' }); break;
    case 'modal-back': if (e.target === t) { S.modal = null; render(); } break;
    case 'close-modal': S.modal = null; rerender(); break;
    case 'confirm-yes': { const fn = S.modal.onYes; S.modal = null; await fn(); rerender(); break; }
    case 'start-empty': startWorkout({ name: 'אימון ' + new Date().toLocaleDateString('he-IL', { weekday: 'long' }), exercises: [] }); break;
    case 'start-routine': {
      const r = S.routines.find((x) => x.id === d.id);
      startWorkout({ name: r.name, routineId: r.id, exercises: r.exercises.map((x) => ({ exId: x.exId, sets: makeSets(x.sets, x.reps, x.weight) })) });
      break;
    }
    case 'muscles': e.stopPropagation(); S.modal = { type: 'muscles', id: d.id }; rerender(); break;
    case 'ob-next': if (validAge(S.ob.age)) { S.ob.age = Math.round(num(S.ob.age)); S.ob.step = 1; render(); } break;
    case 'ob-back': S.ob.step = Math.max(0, S.ob.step - 1); render(); break;
    case 'ob-cancel': S.ob = null; go('#/programs'); break;
    case 'ob-edit': S.ob = null; go('#/onboarding'); break;
    case 'ob-pick':
      S.ob[d.k] = d.v; render();
      setTimeout(() => {
        if (d.k === 'place' && d.v === 'gym') finishOnboarding();
        else { S.ob.step++; render(); }
      }, 180);
      break;
    case 'ob-eq': {
      const o = S.ob;
      if (d.v === 'none') { o.noEq = !o.noEq; if (o.noEq) o.equipment = []; }
      else { o.noEq = false; const i = o.equipment.indexOf(d.v); if (i >= 0) o.equipment.splice(i, 1); else o.equipment.push(d.v); }
      render(); break;
    }
    case 'ob-finish': finishOnboarding(); break;
    case 'prog-start': {
      const pr = PROGRAMS.find((p) => p.id === d.id); const w = pr.workouts[+d.w];
      startWorkout({ name: `${pr.short} — ${w.name}`, exercises: adaptWorkout(w, S.profile).map((x) => ({ exId: x.exId, sets: makeSets(x.sets, x.reps, '') })) });
      break;
    }
    case 'prog-add': {
      const pr = PROGRAMS.find((p) => p.id === d.id); const now = Date.now();
      const rs = pr.workouts.map((w, i) => ({
        id: newId() + i, name: `${pr.short} — ${w.name}: ${w.title}`, createdAt: now + i, createdBy: S.user.uid, programId: pr.id,
        exercises: adaptWorkout(w, S.profile).map((x) => ({ exId: x.exId, sets: x.sets, reps: x.reps, weight: '' })),
      }));
      await backend.putMany('routines', rs);
      toast(`נוספו ${rs.length} אימונים לתבניות שלך 💪`); go('#/home'); break;
    }
    case 'manual': {
      const t = new Date();
      const ex = d.id ? exById(d.id) : null;
      S.modal = { type: 'manual', date: `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`, muscle: ex?.muscle || null, exId: ex?.id || null, sets: [{ w: '', r: '' }] };
      rerender(); break;
    }
    case 'man-muscle': {
      const m = S.modal; m.muscle = d.m;
      if (m.exId && exById(m.exId).muscle !== d.m) m.exId = null;
      rerender(); break;
    }
    case 'man-add-set': { const st = S.modal.sets; const last = st[st.length - 1] || {}; st.push({ w: last.w || '', r: last.r || '' }); rerender(); break; }
    case 'man-del-set': S.modal.sets.splice(+d.i, 1); rerender(); break;
    case 'man-save': {
      const m = S.modal;
      const prev = exSessions(m.exId).slice(-1)[0]?.sets || [];
      const sets = m.sets.map((st, i) => {
        const w = num(st.w) ?? (st.w === '' && prev[i] ? num(prev[i].w) : null) ?? 0;
        const r = num(st.r) ?? (st.r === '' && prev[i] ? num(prev[i].r) : null);
        return { w, r, done: true };
      }).filter((st) => st.r != null && st.r > 0);
      if (!sets.length) { toast('צריך למלא חזרות לפחות בסט אחד'); return; }
      const [y, mo, da] = (m.date || '').split('-').map(Number);
      const day = y ? new Date(y, mo - 1, da) : new Date();
      const now = new Date();
      const isToday = day.toDateString() === now.toDateString();
      const t = isToday ? now.getTime() : new Date(day.getFullYear(), day.getMonth(), day.getDate(), 12).getTime();
      if (t > Date.now() + 60000) { toast('אי אפשר לרשום תאריך עתידי'); return; }
      const exercises = [{ exId: m.exId, sets }];
      const w = { id: newId(), uid: S.user.uid, userName: S.user.displayName || '', name: 'תיעוד התקדמות', manual: true, routineId: null, startedAt: t, endedAt: t, exercises };
      w.prs = computePRs(exercises, t, w.id);
      try { await backend.put('workouts', w); } catch (err) { toast('שגיאה בשמירה: ' + err.message); return; }
      S.workouts = [...S.workouts.filter((x) => x.id !== w.id), w];
      S.progressEx = m.exId;
      S.modal = null;
      toast(w.prs.length ? `${I.trophy} ${w.prs[0]}` : 'התיעוד נשמר 📏');
      rerender(); break;
    }
    case 'share': S.modal = { type: 'share', selected: d.id ? [d.id] : S.routines.map((r) => r.id) }; rerender(); break;
    case 'share-toggle': { const sel = S.modal.selected; const i = sel.indexOf(d.id); if (i >= 0) sel.splice(i, 1); else sel.push(d.id); rerender(); break; }
    case 'copy-share': { const inp = $('#share-url'); try { await navigator.clipboard.writeText(inp.value); } catch { inp.select(); document.execCommand?.('copy'); } toast('הקישור הועתק'); break; }
    case 'native-share': try { await navigator.share({ title: 'אימון ב-LiftLog', text: 'הכנתי לך אימון ב-LiftLog 💪', url: $('#share-url').value }); } catch { /* cancelled */ } break;
    case 'import-open': S.modal = { type: 'import-paste' }; rerender(); setTimeout(() => $('#import-code')?.focus(), 50); break;
    case 'import-paste-go': {
      try { S.modal = { type: 'import', data: parseShare($('#import-code').value) }; rerender(); } catch { toast('הקישור לא תקין — בדק/י שהעתקת את כולו'); }
      break;
    }
    case 'import-yes': {
      try {
        const rs = await doImport(S.modal.data);
        S.modal = null; toast(rs.length > 1 ? `נוספו ${rs.length} אימונים לתבניות שלך 💪` : 'האימון נוסף לתבניות שלך 💪');
        go(rs.length === 1 ? `#/r/${rs[0].id}` : '#/home');
      } catch (err) { toast('שגיאה בייבוא: ' + err.message); }
      break;
    }
    case 'del-record': confirmModal('למחוק את התיעוד?', () => backend.del('workouts', d.id), { yes: 'מחיקה', danger: true }); break;
    case 'toggle-open': if (S.open.has(d.k)) S.open.delete(d.k); else S.open.add(d.k); rerender(); break;
    case 'routine-menu': S.modal = { type: 'routine-menu', id: d.id }; rerender(); break;
    case 'dup-routine': {
      const r = S.routines.find((x) => x.id === d.id);
      await backend.put('routines', { ...JSON.parse(JSON.stringify(r)), id: newId(), name: r.name + ' (עותק)', createdAt: Date.now() });
      S.modal = null; rerender(); break;
    }
    case 'del-routine': confirmModal('למחוק את התבנית? אימונים שכבר נשמרו לא יימחקו.', async () => { await backend.del('routines', d.id); if (route().name === 'r') go('#/home'); }, { yes: 'מחיקה', danger: true }); break;
    case 'add-presets': await addPresets(); break;
    case 'seed': await seedSample(); break;
    // routine editor
    case 'edit-move': { const i = +d.i, j = i + +d.d; const arr = S.edit.exercises; [arr[i], arr[j]] = [arr[j], arr[i]]; rerender(); break; }
    case 'edit-remove': S.edit.exercises.splice(+d.i, 1); rerender(); break;
    case 'edit-sets': { const x = S.edit.exercises[+d.i]; x.sets = Math.min(12, Math.max(1, x.sets + +d.d)); rerender(); break; }
    case 'edit-save': {
      const r = S.edit;
      if (!r.name.trim()) { toast('צריך לתת שם לאימון'); $('[data-f="edit-name"]')?.focus(); return; }
      if (!r.exercises.length) { toast('הוסף/י לפחות תרגיל אחד'); return; }
      const { isNew, routeId, ...clean } = r;
      clean.createdAt ||= Date.now(); clean.createdBy ||= S.user.uid;
      clean.exercises = clean.exercises.map((x) => ({ exId: x.exId, sets: x.sets, reps: num(x.reps) ?? '', weight: num(x.weight) ?? '' }));
      await backend.put('routines', clean);
      S.edit = null; toast('התבנית נשמרה'); go(isNew ? '#/home' : `#/r/${clean.id}`); break;
    }
    // picker
    case 'pick': S.exSearch = ''; S.exFilter = 'all'; S.modal = { type: 'picker', for: d.for, selected: [] }; rerender(); setTimeout(() => $('.modal .search')?.focus(), 50); break;
    case 'pick-toggle': {
      const sel = S.modal.selected; const i = sel.indexOf(d.id);
      if (i >= 0) sel.splice(i, 1); else sel.push(d.id);
      renderList();
      const btn = $('[data-a="pick-done"]');
      if (btn) { btn.disabled = !sel.length; btn.textContent = 'הוספה' + (sel.length ? ` (${sel.length})` : ''); }
      break;
    }
    case 'pick-done': {
      const { selected, for: target } = S.modal;
      if (target === 'edit') selected.forEach((id) => S.edit.exercises.push({ exId: id, sets: 3, reps: 10, weight: '' }));
      else selected.forEach((id) => {
        const prev = prevSetsFor(id);
        A.exercises.push({ exId: id, sets: makeSets(prev.length || 3) });
      });
      if (target !== 'edit') saveActive();
      S.modal = null; rerender(); break;
    }
    case 'ex-filter': S.exFilter = d.m; rerender(); break;
    case 'new-ex': S.modal = { type: 'new-ex', back: S.modal }; rerender(); setTimeout(() => $('#nx-name')?.focus(), 50); break;
    case 'new-ex-save': {
      const name = $('#nx-name').value.trim();
      if (!name) { toast('צריך שם לתרגיל'); return; }
      const x = { id: 'c-' + newId(), name, muscle: $('#nx-muscle').value, equipment: $('#nx-eq').value, secondary: [], createdBy: S.user.uid };
      S.customEx = [...S.customEx, x];
      await backend.put('exercises', x);
      const back = S.modal.back;
      if (back?.type === 'picker') { back.selected.push(x.id); S.modal = back; } else S.modal = null;
      toast('התרגיל נוסף'); rerender(); break;
    }
    case 'delete-ex': confirmModal('למחוק את התרגיל? היסטוריה שכבר נרשמה תישאר.', async () => { await backend.del('exercises', d.id); go('#/exercises'); }, { yes: 'מחיקה', danger: true }); break;
    // active workout
    case 'toggle-set': {
      const s = A.exercises[+d.ei].sets[+d.si];
      if (!s.done) {
        const row = t.closest('.set');
        const [iw, ir] = row.querySelectorAll('input');
        if (s.w === '' && iw.placeholder !== '') s.w = iw.placeholder;
        if (s.r === '' && ir.placeholder !== '') s.r = ir.placeholder;
        if (s.r === '' || num(s.r) == null) { row.classList.add('shake'); setTimeout(() => row.classList.remove('shake'), 400); ir.focus(); return; }
        s.done = true; startRest();
      } else s.done = false;
      saveActive(); rerender(); break;
    }
    case 'copy-prev': {
      const ex = A.exercises[+d.ei]; const p = prevSetsFor(ex.exId)[+d.si];
      if (p) { ex.sets[+d.si].w = String(num(p.w)); ex.sets[+d.si].r = String(num(p.r)); saveActive(); rerender(); }
      break;
    }
    case 'w-add-set': {
      const ex = A.exercises[+d.i]; const last = ex.sets[ex.sets.length - 1];
      ex.sets.push({ w: last?.w ?? '', r: last?.r ?? '', tw: last?.tw ?? '', tr: last?.tr ?? '', done: false });
      saveActive(); rerender(); break;
    }
    case 'w-remove-set': {
      const ex = A.exercises[+d.ei];
      if (ex.sets.length === 1) { toast('לפחות סט אחד. אפשר להסיר את כל התרגיל עם ✕'); return; }
      ex.sets.splice(+d.si, 1); saveActive(); rerender(); break;
    }
    case 'w-move': { const i = +d.i, j = i + +d.d; [A.exercises[i], A.exercises[j]] = [A.exercises[j], A.exercises[i]]; saveActive(); rerender(); break; }
    case 'w-remove-ex': confirmModal(`להסיר את ${exById(A.exercises[+d.i].exId).name} מהאימון?`, () => { A.exercises.splice(+d.i, 1); saveActive(); }, { yes: 'הסרה', danger: true }); break;
    case 'w-cancel': confirmModal('לבטל את האימון? כל מה שנרשם בו יימחק.', cancelWorkout, { yes: 'ביטול האימון', danger: true }); break;
    case 'w-finish': {
      const undone = A.exercises.reduce((n, ex) => n + ex.sets.filter((s) => !s.done).length, 0);
      if (undone && workoutSetCount(A)) confirmModal(`${undone} סטים לא סומנו ✓ ולא יישמרו. לסיים את האימון?`, finishWorkout, { yes: 'סיום' });
      else finishWorkout();
      break;
    }
    case 'rest-adj': if (S.rest) { S.rest.end += +d.d * 1000; S.rest.total = Math.max(S.rest.total + +d.d * 1000, 1000); renderRest(); } break;
    case 'rest-skip': S.rest = null; renderRest(); break;
    case 'rest-default': ls.set('liftlog-rest', +d.s); rerender(); break;
    case 'summary-save-routine': {
      const r = routineFromWorkout(S.modal.workout); await backend.put('routines', r);
      S.modal = null; toast('נשמר כתבנית'); rerender(); break;
    }
    case 'summary-update-routine': {
      const w = S.modal.workout; const old = S.routines.find((r) => r.id === w.routineId);
      if (old) await backend.put('routines', { ...routineFromWorkout(w), id: old.id, name: old.name, createdAt: old.createdAt });
      S.modal = null; toast('התבנית עודכנה'); rerender(); break;
    }
    // history
    case 'repeat-workout': {
      const w = S.workouts.find((x) => x.id === d.id);
      startWorkout({ name: w.name, routineId: w.routineId, exercises: w.exercises.map((ex) => ({ exId: ex.exId, sets: makeSets(ex.sets.length) })) });
      break;
    }
    case 'save-as-routine': { const w = S.workouts.find((x) => x.id === d.id); await backend.put('routines', routineFromWorkout(w)); toast('נשמר כתבנית'); break; }
    case 'delete-workout': confirmModal('למחוק את האימון מההיסטוריה?', async () => { await backend.del('workouts', d.id); go('#/history'); }, { yes: 'מחיקה', danger: true }); break;
    case 'metric': S.progressMetric = d.m; rerender(); break;
    // family
    case 'export': {
      const blob = new Blob([JSON.stringify({ routines: S.routines, workouts: myWorkouts(), exercises: S.customEx }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob); const link = document.createElement('a');
      link.href = url; link.download = `liftlog-${new Date().toISOString().slice(0, 10)}.json`; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000); break;
    }
    default: break;
  }
});

document.addEventListener('input', (e) => {
  const t = e.target; const f = t.dataset?.f;
  if (!f) return;
  const d = t.dataset;
  if (f === 'set') { S.active.exercises[+d.ei].sets[+d.si][d.k] = t.value; saveActive(); }
  else if (f === 'active-name') { S.active.name = t.value; saveActive(); }
  else if (f === 'edit-name') S.edit.name = t.value;
  else if (f === 'edit-ex') S.edit.exercises[+d.i][d.k] = t.value;
  else if (f === 'ex-search') { S.exSearch = t.value; renderList(); }
  else if (f === 'man-set') S.modal.sets[+d.i][d.k] = t.value;
  else if (f === 'man-date') S.modal.date = t.value;
  else if (f === 'note') {
    document.querySelectorAll(`[data-f="note"][data-id="${d.id}"]`).forEach((el) => { if (el !== t) el.value = t.value; });
  }
  else if (f === 'ob-age') { S.ob.age = t.value.replace(/\D/g, ''); const b = $('[data-a="ob-next"]'); if (b) b.disabled = !validAge(S.ob.age); }
});
document.addEventListener('change', (e) => {
  if (e.target.dataset?.f === 'progress-ex') { S.progressEx = e.target.value; rerender(); }
  if (e.target.dataset?.f === 'note') saveNote(e.target.dataset.id, e.target.value);
  if (e.target.dataset?.f === 'man-ex') { S.modal.exId = e.target.value; S.modal.sets = [{ w: '', r: '' }]; rerender(); }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && S.modal) { S.modal = null; rerender(); }
  if (e.key === 'Enter' && e.target.dataset?.f === 'ob-age') $('[data-a="ob-next"]')?.click();
  if (e.key === 'Enter' && e.target.dataset?.f === 'set') {
    const row = e.target.closest('.set');
    if (e.target.dataset.k === 'w') row.querySelectorAll('input')[1].focus();
    else row.querySelector('.check').click();
  }
});
window.addEventListener('hashchange', () => { if (route().name !== 'routine') S.edit = null; if (route().name !== 'workout') S.open.clear(); window.scrollTo(0, 0); render(); });

async function finishOnboarding() {
  const o = S.ob;
  const pr = { age: Math.round(num(o.age)), level: o.level, place: o.place, equipment: o.place === 'home' ? [...o.equipment] : [], updatedAt: Date.now() };
  S.profile = pr; S.ob = null;
  try { await backend.saveProfile(pr); } catch (err) { toast('שגיאה בשמירה: ' + err.message); }
  go('#/programs');
  maybeShowImport();
}

/* ---------------- sharing templates by link ---------------- */
// Payload: { v:1, r:[[name, [[exId, sets, reps, weight], ...]], ...], x:[[id, name, muscle, equipment], ...] }
function b64urlEncode(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = ''; bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(s) {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}
function shareLink(routineIds) {
  const rs = routineIds.map((id) => S.routines.find((r) => r.id === id)).filter(Boolean);
  const customIds = new Set(rs.flatMap((r) => r.exercises.map((x) => x.exId)).filter((id) => !BUILTIN_EXERCISES.some((b) => b.id === id)));
  const payload = {
    v: 1,
    r: rs.map((r) => [r.name, r.exercises.map((x) => [x.exId, x.sets, num(x.reps) ?? '', num(x.weight) ?? ''])]),
    x: [...customIds].map((id) => { const e = exById(id); return [e.id, e.name, e.muscle, e.equipment]; }),
    n: [...new Set(rs.flatMap((r) => r.exercises.map((x) => x.exId)))].filter((id) => noteFor(id)).map((id) => [id, noteFor(id)]),
  };
  return `${location.origin}/import?d=${b64urlEncode(JSON.stringify(payload))}`;
}
function parseShare(code) {
  const str = String(code || '').trim();
  const m = str.match(/[?&#]d=([A-Za-z0-9_-]+)/);
  const d = m ? m[1] : str;
  const p = JSON.parse(b64urlDecode(d));
  if (p.v !== 1 || !Array.isArray(p.r) || !p.r.length) throw new Error('bad');
  return {
    routines: p.r.map(([name, ex]) => ({ name: String(name).slice(0, 80), exercises: ex.map(([exId, sets, reps, weight]) => ({ exId: String(exId), sets: Math.min(12, Math.max(1, +sets || 3)), reps: reps === '' ? '' : +reps, weight: weight === '' ? '' : +weight })) })),
    custom: (p.x || []).map(([id, name, muscle, equipment]) => ({ id: String(id), name: String(name).slice(0, 60), muscle: String(muscle), equipment: String(equipment), secondary: [] })),
    notes: (p.n || []).map(([exId, text]) => ({ exId: String(exId), text: String(text).slice(0, 2000) })),
  };
}
function readPendingImport() {
  let d = null;
  if (location.pathname.startsWith('/import')) d = new URLSearchParams(location.search).get('d');
  if (!d && route().name === 'import') d = route().query.get('d');
  if (d) {
    try { sessionStorage.setItem('pendingImport', d); } catch {}
    history.replaceState(null, '', '/#/home');
  }
}
function maybeShowImport() {
  if (!S.user || !S.profile || S.modal) return;
  let d = null; try { d = sessionStorage.getItem('pendingImport'); } catch {}
  if (!d) return;
  try { sessionStorage.removeItem('pendingImport'); } catch {}
  try { S.modal = { type: 'import', data: parseShare(d) }; } catch { toast('הקישור לא תקין'); return; }
  rerender();
}
async function doImport(data) {
  const now = Date.now();
  const have = new Set(allExercises().map((x) => x.id));
  const newEx = data.custom.filter((x) => !have.has(x.id)).map((x) => ({ ...x, createdBy: S.user.uid }));
  if (newEx.length) { await backend.putMany('exercises', newEx); S.customEx = [...S.customEx, ...newEx]; }
  // notes from the sender: add only where the recipient has no note of their own
  const newNotes = data.notes.filter((n) => n.text && !noteFor(n.exId)).map((n) => ({ id: 'n-' + n.exId, exId: n.exId, text: n.text, updatedAt: now }));
  if (newNotes.length) { await backend.putMany('notes', newNotes); S.notes = [...S.notes, ...newNotes]; }
  const rs = data.routines.map((r, i) => ({ id: newId() + i, name: r.name, createdAt: now + i, createdBy: S.user.uid, imported: true, exercises: r.exercises }));
  await backend.putMany('routines', rs);
  return rs;
}

/* ---------------- loader ---------------- */
const loaderStart = performance.now();
let firstOpen = true;
try { firstOpen = !sessionStorage.getItem('liftlog-loaded'); sessionStorage.setItem('liftlog-loaded', '1'); } catch {}
let loaderGone = false;
function hideLoader() {
  if (loaderGone) return;
  loaderGone = true;
  const wait = Math.max(0, (firstOpen ? 2800 : 0) - (performance.now() - loaderStart));
  setTimeout(() => {
    const l = $('#dekel-loader');
    if (!l) return;
    l.classList.add('hide');
    setTimeout(() => l.remove(), 400);
  }, wait);
}

/* ---------------- boot ---------------- */
async function boot() {
  readPendingImport();
  const env = import.meta.env;
  const cfg = {
    apiKey: env.VITE_FIREBASE_API_KEY, authDomain: env.VITE_FIREBASE_AUTH_DOMAIN, projectId: env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET, messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID, appId: env.VITE_FIREBASE_APP_ID,
  };
  if (cfg.apiKey && cfg.projectId) {
    const { createFirebaseBackend } = await import('./backend-firebase.js');
    backend = createFirebaseBackend(cfg);
  } else backend = createDemoBackend();

  backend.init((st) => {
    const prevUid = S.user?.uid;
    S.user = st.user; S.family = st.family || null; S.members = st.members || []; S.error = st.error || null;
    S.ready = true;
    if (!S.user) { unsubs.forEach((u) => u()); unsubs = []; S.profile = null; S.profileLoaded = false; S.ob = null; S.routines = []; S.workouts = []; S.customEx = []; render(); hideLoader(); return; }
    if (prevUid !== S.user.uid || !unsubs.length) {
      unsubs.forEach((u) => u());
      S.active = ls.get(activeKey(), null);
      let pending = 5;
      S.profileLoaded = false;
      const done = () => { if (--pending === 0) { S.dataReady = true; hideLoader(); afterData(); } };
      const sub = (coll, key) => { let first = true; return backend.subscribe(coll, (arr) => { S[key] = arr; if (first) { first = false; done(); } rerender(); }); };
      unsubs = [sub('routines', 'routines'), sub('workouts', 'workouts'), sub('exercises', 'customEx'), sub('notes', 'notes')];
      backend.getProfile().catch(() => null).then((pr) => { S.profile = pr; S.profileLoaded = true; done(); rerender(); });
    } else rerender();
  });
}
function afterData() {
  maybeShowImport();
}
boot();
