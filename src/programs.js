// Recommended training programs + matching against the user's fitness profile.
// Each workout exercise: [exerciseId, sets, reps] — for exercises named "(שניות)" reps = seconds.

export const LEVELS = {
  beginner: { name: 'מתחילים', desc: 'לא מתאמן/ת כרגע, או מתאמן/ת פחות מכמה חודשים' },
  intermediate: { name: 'בינוני', desc: 'מתאמן/ת באופן קבוע כמה חודשים עד שנה–שנתיים' },
  advanced: { name: 'מתקדם/ת', desc: 'מתאמן/ת כוח באופן קבוע כבר כמה שנים' },
};

export const HOME_EQUIPMENT = {
  mat: { name: 'מזרן', icon: '🧘' },
  'light-db': { name: 'משקולות קלות (1–5 ק״ג)', icon: '🏋️' },
  'heavy-db': { name: 'משקולות כבדות / מתכווננות', icon: '💪' },
  band: { name: 'גומיות התנגדות', icon: '🎗️' },
  kettlebell: { name: 'קטלבל', icon: '🔔' },
  'pullup-bar': { name: 'מוט מתח', icon: '🚪' },
  bench: { name: 'ספסל', icon: '🛋️' },
};

export const PROGRAMS = [
  {
    id: 'senior-home', name: 'תנועה בטוחה 60+', short: 'תנועה 60+', place: 'home', levels: ['beginner'], requires: [], senior: true,
    days: 3, minutes: 20,
    desc: 'כוח בסיסי, יציבות ושיווי משקל בלי שום ציוד — רק כיסא יציב וקיר. מתאים גם למי שלא התאמן/ה שנים.',
    workouts: [
      { name: 'A', title: 'כוח ויציבות', ex: [['chair-squat', 2, 8], ['wall-pushup', 2, 8], ['standing-abduction', 2, 10], ['ball-squeeze', 2, 10], ['calf-raise-bw', 2, 12], ['balance', 3, 20], ['march', 2, 60]] },
      { name: 'B', title: 'רגליים וגב', ex: [['chair-squat', 2, 10], ['support-lunge', 2, 6], ['standing-hip-ext', 2, 10], ['wall-pushup', 2, 10], ['wall-plank', 2, 20], ['march', 2, 60]] },
    ],
  },
  {
    id: 'senior-db', name: 'כוח עדין עם משקולות קלות 60+', short: 'משקולות קלות 60+', place: 'home', levels: ['beginner'], requires: ['light-db'], senior: true,
    days: 3, minutes: 25,
    desc: 'שלושה אימונים קצרים עם משקולות של 1–3 ק״ג: גוף עליון, רגליים ושיווי משקל, וכל הגוף. מחזקים שרירים ועצמות בלי עומס על המפרקים.',
    workouts: [
      { name: 'A', title: 'גוף עליון', ex: [['db-shoulder', 2, 10], ['db-curl', 2, 12], ['db-row', 2, 10], ['wall-pushup', 2, 8], ['lateral', 2, 10], ['oh-ext', 2, 10]] },
      { name: 'B', title: 'רגליים ושיווי משקל', ex: [['chair-squat', 2, 10], ['calf-raise-bw', 2, 15], ['standing-abduction', 2, 10], ['ball-squeeze', 2, 10], ['glute-bridge', 2, 12], ['support-lunge', 2, 8], ['balance', 3, 20]] },
      { name: 'C', title: 'כל הגוף ויציבות', ex: [['chair-squat', 2, 10], ['db-shoulder', 2, 10], ['db-row-2', 2, 10], ['dead-bug', 2, 8], ['bird-dog', 2, 8], ['march', 2, 120]] },
    ],
  },
  {
    id: 'home-bw-beg', name: 'מתחילים בבית — משקל גוף', short: 'משקל גוף', place: 'home', levels: ['beginner'], requires: [],
    days: 3, minutes: 25,
    desc: 'אימון כל הגוף בלי ציוד, לבניית בסיס של כוח וסיבולת. שני אימונים שמתחלפים.',
    workouts: [
      { name: 'A', title: 'כל הגוף 1', ex: [['bw-squat', 3, 10], ['knee-pushup', 3, 8], ['glute-bridge', 3, 12], ['reverse-lunge', 2, 8], ['knee-plank', 3, 20], ['superman', 2, 10]] },
      { name: 'B', title: 'כל הגוף 2', ex: [['step-up', 3, 8], ['wall-pushup', 3, 12], ['single-leg-bridge', 2, 8], ['wall-sit', 3, 20], ['dead-bug', 2, 10], ['bird-dog', 2, 8]] },
    ],
  },
  {
    id: 'home-db-beg', name: 'מתחילים בבית — משקולות', short: 'משקולות בבית', place: 'home', levels: ['beginner', 'intermediate'], requires: ['light-db'],
    days: 3, minutes: 30,
    desc: 'כל הגוף עם זוג משקולות — הדרך הכי יעילה להתחיל להתחזק בבית.',
    workouts: [
      { name: 'A', title: 'כל הגוף 1', ex: [['db-goblet', 3, 10], ['floor-press', 3, 10], ['db-row', 3, 10], ['db-rdl', 3, 10], ['db-shoulder', 2, 10], ['plank', 3, 20]] },
      { name: 'B', title: 'כל הגוף 2', ex: [['reverse-lunge', 3, 8], ['knee-pushup', 3, 10], ['db-row-2', 3, 10], ['db-bridge', 3, 12], ['lateral', 2, 12], ['db-curl', 2, 12], ['dead-bug', 2, 10]] },
    ],
  },
  {
    id: 'home-band', name: 'כל הגוף עם גומיות', short: 'גומיות', place: 'home', levels: ['beginner', 'intermediate'], requires: ['band'],
    days: 3, minutes: 25,
    desc: 'אימון כל הגוף עם גומיית התנגדות — עדין למפרקים ונוח לכל מקום.',
    workouts: [
      { name: 'A', title: 'כל הגוף', ex: [['band-squat', 3, 12], ['band-press', 3, 12], ['band-row', 3, 12], ['band-abduction', 3, 15], ['band-pull-apart', 2, 15], ['band-curl', 2, 12], ['band-pushdown', 2, 12]] },
    ],
  },
  {
    id: 'home-bw-int', name: 'משקל גוף — עצים', short: 'משקל גוף עצים', place: 'home', levels: ['intermediate', 'advanced'], requires: [], impact: true,
    days: 3, minutes: 35,
    desc: 'יותר עצימות בלי ציוד: תרגילים על רגל אחת, שכיבות סמיכה ואינטרוולים של קרדיו.',
    workouts: [
      { name: 'A', title: 'כוח', ex: [['pushup', 4, 10], ['bulgarian', 3, 10], ['pike-pushup', 3, 8], ['single-leg-bridge', 3, 12], ['side-plank', 3, 30], ['superman', 3, 12]] },
      { name: 'B', title: 'כוח וקרדיו', ex: [['bw-squat', 4, 15], ['reverse-lunge', 3, 12], ['dips', 3, 8], ['mountain', 3, 30], ['jumping-jacks', 3, 40], ['burpee', 3, 8], ['plank', 3, 45]] },
    ],
  },
  {
    id: 'home-db-ul', name: 'עליון/תחתון בבית', short: 'עליון/תחתון בבית', place: 'home', levels: ['intermediate', 'advanced'], requires: ['heavy-db'],
    days: 4, minutes: 45,
    desc: 'ארבעה אימונים בשבוע עם משקולות מתכווננות: פלג גוף עליון ותחתון לסירוגין.',
    workouts: [
      { name: 'עליון', title: 'פלג גוף עליון', ex: [['floor-press', 4, 8], ['db-row', 4, 10], ['db-shoulder', 3, 10], ['lateral', 3, 15], ['db-curl', 3, 12], ['oh-ext', 3, 12]] },
      { name: 'תחתון', title: 'פלג גוף תחתון', ex: [['db-goblet', 4, 10], ['db-rdl', 4, 10], ['bulgarian', 3, 10], ['db-bridge', 3, 12], ['calf-raise-bw', 3, 20], ['dead-bug', 3, 12]] },
    ],
  },
  {
    id: 'gym-senior', name: 'כוח ושיווי משקל במכון 60+', short: 'מכון 60+', place: 'gym', levels: ['beginner', 'intermediate'], requires: [], senior: true,
    days: 2, minutes: 45,
    desc: 'מכונות בטוחות ונוחות, עם חימום על אופניים או הליכון ותרגילי שיווי משקל. 2–3 פעמים בשבוע.',
    workouts: [
      { name: 'A', title: 'כל הגוף', ex: [['bike', 1, 10], ['leg-press', 2, 12], ['chest-press', 2, 12], ['machine-row', 2, 12], ['abductor', 2, 12], ['seated-calf', 2, 15], ['balance', 3, 20]] },
      { name: 'B', title: 'כל הגוף וגב', ex: [['treadmill', 1, 10], ['leg-press', 2, 12], ['lat-pulldown', 2, 12], ['leg-curl', 2, 12], ['adductor', 2, 12], ['db-shoulder', 2, 10], ['cable-row', 2, 12], ['wall-plank', 2, 20]] },
    ],
  },
  {
    id: 'gym-machines', name: 'מתחילים במכון — מכונות', short: 'מכונות', place: 'gym', levels: ['beginner'], requires: [],
    days: 3, minutes: 45,
    desc: 'היכרות עם המכון בעזרת מכונות — קל ללמוד, בטוח, ועובד על כל הגוף.',
    workouts: [
      { name: 'A', title: 'כל הגוף 1', ex: [['treadmill', 1, 5], ['leg-press', 3, 12], ['chest-press', 3, 12], ['lat-pulldown', 3, 12], ['leg-curl', 3, 12], ['db-shoulder', 2, 12], ['plank', 3, 20]] },
      { name: 'B', title: 'כל הגוף 2', ex: [['bike', 1, 5], ['leg-ext', 3, 12], ['machine-row', 3, 12], ['pec-deck', 2, 12], ['seated-curl', 3, 12], ['adductor', 2, 12], ['abductor', 2, 12], ['pushdown', 2, 12], ['cable-crunch', 2, 15]] },
    ],
  },
  {
    id: 'gym-fb', name: 'Full Body — 3 פעמים בשבוע', short: 'Full Body', place: 'gym', levels: ['beginner', 'intermediate'], requires: [],
    days: 3, minutes: 50,
    desc: 'תרגילי בסיס עם מוט ומשקולות לכל הגוף בכל אימון. מעולה לבניית כוח.',
    workouts: [
      { name: 'A', title: 'כל הגוף 1', ex: [['squat', 3, 8], ['bench', 3, 8], ['cable-row', 3, 10], ['rdl', 3, 10], ['lateral', 2, 15], ['plank', 3, 30]] },
      { name: 'B', title: 'כל הגוף 2', ex: [['deadlift', 3, 5], ['ohp', 3, 8], ['lat-pulldown', 3, 10], ['leg-press', 3, 12], ['db-curl', 2, 12], ['pushdown', 2, 12]] },
    ],
  },
  {
    id: 'gym-ul', name: 'עליון/תחתון — 4 פעמים בשבוע', short: 'עליון/תחתון', place: 'gym', levels: ['intermediate', 'advanced'], requires: [],
    days: 4, minutes: 60,
    desc: 'חלוקה קלאסית לפלג גוף עליון ותחתון, כל אחד פעמיים בשבוע.',
    workouts: [
      { name: 'עליון', title: 'פלג גוף עליון', ex: [['bench', 4, 6], ['bb-row', 4, 8], ['ohp', 3, 8], ['lat-pulldown', 3, 10], ['lateral', 3, 15], ['bb-curl', 3, 10], ['pushdown', 3, 12]] },
      { name: 'תחתון', title: 'פלג גוף תחתון', ex: [['squat', 4, 6], ['rdl', 3, 8], ['leg-press', 3, 12], ['leg-curl', 3, 12], ['calf-raise', 4, 12], ['hanging-leg', 3, 10]] },
    ],
  },
  {
    id: 'gym-ppl', name: 'Push / Pull / Legs', short: 'PPL', place: 'gym', levels: ['intermediate', 'advanced'], requires: [],
    days: 6, minutes: 60,
    desc: 'דחיפה, משיכה ורגליים — 3 או 6 פעמים בשבוע. נפח גבוה למתאמנים קבועים.',
    workouts: [
      { name: 'Push', title: 'חזה, כתפיים, יד אחורית', ex: [['bench', 4, 8], ['incline-db', 3, 10], ['db-shoulder', 3, 10], ['lateral', 3, 15], ['pushdown', 3, 12]] },
      { name: 'Pull', title: 'גב ויד קדמית', ex: [['pullup', 3, 8], ['bb-row', 4, 8], ['lat-pulldown', 3, 10], ['face-pull', 3, 15], ['db-curl', 3, 12]] },
      { name: 'Legs', title: 'רגליים', ex: [['squat', 4, 6], ['rdl', 3, 8], ['leg-press', 3, 12], ['leg-curl', 3, 12], ['calf-raise', 4, 15]] },
    ],
  },
];

// Floor exercises: without a mat at home, swap them for standing/wall versions.
const FLOOR_SUBS = {
  'glute-bridge': 'standing-hip-ext', 'single-leg-bridge': 'standing-hip-ext', 'db-bridge': 'db-rdl',
  'bird-dog': 'balance', 'dead-bug': 'seated-knee-lift', 'knee-plank': 'wall-plank', plank: 'wall-plank',
  'side-plank': 'wall-plank', superman: 'standing-hip-ext', crunch: 'seated-knee-lift', 'side-leg-raise': 'standing-abduction',
  'floor-press': 'wall-pushup', russian: 'seated-knee-lift', mountain: 'march', 'knee-pushup': 'wall-pushup',
  'side-lying-adduction': 'ball-squeeze', clamshell: 'standing-abduction', copenhagen: 'ball-squeeze',
};

const hasEq = (eq, req) => eq.includes(req) || (req === 'light-db' && eq.includes('heavy-db'));

/** Program exercises adapted to the profile (no-mat substitutions at home). */
export function adaptWorkout(workout, profile) {
  const noMat = profile?.place === 'home' && !(profile.equipment || []).includes('mat');
  return workout.ex.map(([id, sets, reps]) => {
    const sub = noMat && FLOOR_SUBS[id];
    return { exId: sub || id, sets, reps, swappedFrom: sub ? id : null };
  });
}

/** Programs that fit the profile, best first, with reasons. */
export function recommend(profile) {
  if (!profile) return [];
  const age = profile.age || 30;
  const eq = profile.equipment || [];
  const out = [];
  for (const pr of PROGRAMS) {
    if (pr.place !== profile.place) continue;
    if (!pr.levels.includes(profile.level)) continue;
    if (pr.place === 'home' && !pr.requires.every((r) => hasEq(eq, r))) continue;
    if (pr.impact && age >= 55) continue;
    if (pr.senior && age < 50) continue;
    let score = 10;
    const reasons = [];
    if (pr.senior && age >= 55) { score += 6; reasons.push('מותאם לגיל 55+ — עדין למפרקים, עם תרגילי שיווי משקל'); }
    if (pr.levels[0] === profile.level) score += 3;
    reasons.push(`לרמת ${pr.levels.map((l) => LEVELS[l].name).join(' / ')}`);
    if (pr.place === 'home') {
      score += pr.requires.length * 2;
      reasons.push(pr.requires.length ? `משתמש בציוד שיש לך: ${pr.requires.map((r) => HOME_EQUIPMENT[r].name).join(', ')}` : 'בלי ציוד בכלל');
    }
    const swaps = pr.workouts.flatMap((w) => adaptWorkout(w, profile)).filter((x) => x.swappedFrom).length;
    if (swaps) { score -= Math.min(3, Math.floor(swaps / 3)); reasons.push('אין מזרן — תרגילי רצפה הוחלפו בתרגילים בעמידה'); }
    out.push({ program: pr, score, reasons });
  }
  return out.sort((a, b) => b.score - a.score);
}

/** Short tips for the profile. */
export function tipsFor(profile) {
  if (!profile) return [];
  const t = [];
  if (profile.age >= 60) {
    t.push('מתחילים כל אימון ב‑5 דקות חימום: הליכה במקום וסיבובי כתפיים.');
    t.push('תרגילי שיווי משקל — תמיד ליד כיסא יציב או קיר.');
    t.push('אם יש לחץ דם גבוה, אוסטאופורוזיס, כאבי ברכיים או גב — כדאי להתייעץ קודם עם רופא או פיזיותרפיסט.');
  } else if (profile.age >= 45) {
    t.push('חימום של 5–10 דקות לפני כל אימון שומר על המפרקים.');
  }
  if (profile.level === 'beginner') {
    t.push('בחרו משקל שאפשר לעשות איתו את כל החזרות, כשהשתיים האחרונות קשות אבל עדיין נקיות.');
    t.push('כשזה נהיה קל — מוסיפים סט, אחר כך חזרות, ורק אז משקל.');
  } else {
    t.push('נסו להוסיף קצת משקל או חזרה כל שבוע — עמודת "קודם" באימון עוזרת לזכור.');
  }
  t.push('כאב חד = עוצרים. תחושת שריר עובד ועייפות = מצוין.');
  return t;
}
