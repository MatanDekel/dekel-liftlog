import { anteriorData, posteriorData } from './bodydata.js';

// Which body regions each built-in exercise works: p = main (feel it most), s = secondary.
export const TARGETS = {
  bench: { p: ['chest'], s: ['front_deltoids', 'triceps'] },
  'incline-bench': { p: ['chest', 'front_deltoids'], s: ['triceps'] },
  'db-bench': { p: ['chest'], s: ['front_deltoids', 'triceps'] },
  'incline-db': { p: ['chest', 'front_deltoids'], s: ['triceps'] },
  'db-fly': { p: ['chest'], s: ['front_deltoids'] },
  'cable-fly': { p: ['chest'], s: ['front_deltoids'] },
  'pec-deck': { p: ['chest'], s: ['front_deltoids'] },
  'chest-press': { p: ['chest'], s: ['front_deltoids', 'triceps'] },
  pushup: { p: ['chest', 'triceps'], s: ['front_deltoids', 'abs'] },
  dips: { p: ['chest', 'triceps'], s: ['front_deltoids'] },
  deadlift: { p: ['lower_back', 'gluteal', 'hamstring'], s: ['trapezius', 'upper_back', 'quadriceps', 'forearm'] },
  pullup: { p: ['upper_back'], s: ['biceps', 'back_deltoids', 'forearm'] },
  'lat-pulldown': { p: ['upper_back'], s: ['biceps', 'back_deltoids'] },
  'bb-row': { p: ['upper_back', 'trapezius'], s: ['back_deltoids', 'biceps', 'lower_back'] },
  'db-row': { p: ['upper_back'], s: ['back_deltoids', 'biceps', 'trapezius'] },
  'cable-row': { p: ['upper_back', 'trapezius'], s: ['back_deltoids', 'biceps'] },
  'machine-row': { p: ['upper_back', 'trapezius'], s: ['back_deltoids', 'biceps'] },
  't-bar': { p: ['upper_back', 'trapezius'], s: ['back_deltoids', 'biceps', 'lower_back'] },
  'back-ext': { p: ['lower_back'], s: ['gluteal', 'hamstring'] },
  ohp: { p: ['front_deltoids'], s: ['triceps', 'trapezius', 'abs'] },
  'db-shoulder': { p: ['front_deltoids'], s: ['triceps', 'trapezius'] },
  lateral: { p: ['front_deltoids', 'back_deltoids'], s: ['trapezius'] },
  'cable-lateral': { p: ['front_deltoids', 'back_deltoids'], s: ['trapezius'] },
  'rear-delt': { p: ['back_deltoids'], s: ['upper_back', 'trapezius'] },
  'face-pull': { p: ['back_deltoids', 'trapezius'], s: ['upper_back'] },
  'front-raise': { p: ['front_deltoids'], s: ['chest'] },
  'bb-curl': { p: ['biceps'], s: ['forearm'] },
  'db-curl': { p: ['biceps'], s: ['forearm'] },
  hammer: { p: ['biceps', 'forearm'], s: [] },
  preacher: { p: ['biceps'], s: ['forearm'] },
  'cable-curl': { p: ['biceps'], s: ['forearm'] },
  pushdown: { p: ['triceps'], s: [] },
  'oh-ext': { p: ['triceps'], s: [] },
  skull: { p: ['triceps'], s: [] },
  cgbp: { p: ['triceps'], s: ['chest', 'front_deltoids'] },
  kickback: { p: ['triceps'], s: [] },
  squat: { p: ['quadriceps', 'gluteal'], s: ['hamstring', 'abductors', 'lower_back'] },
  'front-squat': { p: ['quadriceps'], s: ['gluteal', 'abs', 'upper_back'] },
  'leg-press': { p: ['quadriceps'], s: ['gluteal', 'hamstring'] },
  'leg-ext': { p: ['quadriceps'], s: [] },
  lunge: { p: ['quadriceps', 'gluteal'], s: ['hamstring', 'abductors'] },
  bulgarian: { p: ['quadriceps', 'gluteal'], s: ['hamstring', 'abductors'] },
  hack: { p: ['quadriceps'], s: ['gluteal'] },
  goblet: { p: ['quadriceps'], s: ['gluteal', 'abs'] },
  rdl: { p: ['hamstring', 'gluteal'], s: ['lower_back', 'forearm'] },
  'leg-curl': { p: ['hamstring'], s: ['calves'] },
  'seated-curl': { p: ['hamstring'], s: ['calves'] },
  'hip-thrust': { p: ['gluteal'], s: ['hamstring', 'quadriceps'] },
  'glute-bridge': { p: ['gluteal'], s: ['hamstring'] },
  abductor: { p: ['abductor'], s: ['gluteal'] },
  'kb-swing': { p: ['gluteal', 'hamstring'], s: ['lower_back', 'front_deltoids', 'forearm'] },
  'calf-raise': { p: ['calves', 'left_soleus', 'right_soleus'], s: [] },
  'seated-calf': { p: ['left_soleus', 'right_soleus'], s: ['calves'] },
  plank: { p: ['abs'], s: ['obliques', 'front_deltoids'] },
  crunch: { p: ['abs'], s: ['obliques'] },
  'hanging-leg': { p: ['abs'], s: ['obliques', 'forearm'] },
  'cable-crunch': { p: ['abs'], s: ['obliques'] },
  russian: { p: ['obliques'], s: ['abs'] },
  'ab-wheel': { p: ['abs'], s: ['obliques', 'upper_back', 'triceps'] },
  'wrist-curl': { p: ['forearm'], s: [] },
  farmer: { p: ['forearm', 'trapezius'], s: ['abs', 'obliques'] },
  treadmill: { p: ['quadriceps', 'calves'], s: ['hamstring', 'gluteal'] },
  bike: { p: ['quadriceps'], s: ['calves', 'hamstring', 'gluteal'] },
  rower: { p: ['upper_back', 'quadriceps'], s: ['biceps', 'hamstring', 'gluteal'] },
  'chair-squat': { p: ['quadriceps', 'gluteal'], s: ['hamstring'] },
  'bw-squat': { p: ['quadriceps', 'gluteal'], s: ['hamstring', 'abductors'] },
  'db-goblet': { p: ['quadriceps', 'gluteal'], s: ['abs', 'abductors'] },
  'support-lunge': { p: ['quadriceps', 'gluteal'], s: ['hamstring'] },
  'reverse-lunge': { p: ['quadriceps', 'gluteal'], s: ['hamstring', 'abductors'] },
  'step-up': { p: ['quadriceps', 'gluteal'], s: ['hamstring', 'calves'] },
  'wall-sit': { p: ['quadriceps'], s: ['gluteal', 'calves'] },
  'wall-pushup': { p: ['chest'], s: ['front_deltoids', 'triceps'] },
  'knee-pushup': { p: ['chest', 'triceps'], s: ['front_deltoids', 'abs'] },
  'floor-press': { p: ['chest', 'triceps'], s: ['front_deltoids'] },
  'pike-pushup': { p: ['front_deltoids', 'triceps'], s: ['trapezius', 'chest'] },
  'db-row-2': { p: ['upper_back', 'trapezius'], s: ['back_deltoids', 'biceps', 'lower_back'] },
  'db-rdl': { p: ['hamstring', 'gluteal'], s: ['lower_back', 'forearm'] },
  superman: { p: ['lower_back'], s: ['gluteal', 'upper_back', 'hamstring'] },
  'bird-dog': { p: ['lower_back', 'abs'], s: ['gluteal', 'back_deltoids'] },
  'dead-bug': { p: ['abs'], s: ['obliques'] },
  'knee-plank': { p: ['abs'], s: ['obliques', 'front_deltoids'] },
  'wall-plank': { p: ['abs'], s: ['front_deltoids', 'chest'] },
  'side-plank': { p: ['obliques'], s: ['abs', 'abductor'] },
  'seated-knee-lift': { p: ['abs'], s: ['quadriceps'] },
  'standing-abduction': { p: ['abductor'], s: ['gluteal'] },
  'standing-hip-ext': { p: ['gluteal'], s: ['hamstring', 'lower_back'] },
  'side-leg-raise': { p: ['abductor'], s: ['gluteal', 'obliques'] },
  'single-leg-bridge': { p: ['gluteal'], s: ['hamstring', 'abs'] },
  'db-bridge': { p: ['gluteal'], s: ['hamstring'] },
  'calf-raise-bw': { p: ['calves', 'left_soleus', 'right_soleus'], s: [] },
  balance: { p: ['gluteal', 'abductor'], s: ['calves', 'left_soleus', 'right_soleus', 'abs'] },
  march: { p: ['quadriceps'], s: ['calves', 'abs'] },
  mountain: { p: ['abs'], s: ['front_deltoids', 'quadriceps', 'obliques'] },
  'jumping-jacks': { p: ['calves', 'front_deltoids'], s: ['quadriceps', 'gluteal'] },
  burpee: { p: ['quadriceps', 'chest'], s: ['front_deltoids', 'triceps', 'abs'] },
  'band-row': { p: ['upper_back', 'trapezius'], s: ['back_deltoids', 'biceps'] },
  'band-pull-apart': { p: ['back_deltoids'], s: ['trapezius', 'upper_back'] },
  'band-press': { p: ['chest'], s: ['front_deltoids', 'triceps'] },
  'band-squat': { p: ['quadriceps', 'gluteal'], s: ['hamstring'] },
  'band-abduction': { p: ['abductor', 'gluteal'], s: [] },
  'band-curl': { p: ['biceps'], s: ['forearm'] },
  'band-pushdown': { p: ['triceps'], s: [] },
  // מקרבים (ירך פנימית) = 'abductors' region in the map data; מרחיקים (ירך חיצונית) = 'abductor'
  adductor: { p: ['abductors'], s: [] },
  'cable-adduction': { p: ['abductors'], s: [] },
  'cable-abduction': { p: ['abductor'], s: ['gluteal'] },
  'sumo-squat': { p: ['abductors', 'quadriceps', 'gluteal'], s: ['hamstring'] },
  copenhagen: { p: ['abductors'], s: ['obliques', 'abs'] },
  'ball-squeeze': { p: ['abductors'], s: [] },
  'side-lying-adduction': { p: ['abductors'], s: ['obliques'] },
  clamshell: { p: ['abductor', 'gluteal'], s: [] },
  'lateral-band-walk': { p: ['abductor', 'gluteal'], s: ['quadriceps'] },
};

// Fallback for custom exercises: app muscle group → body regions.
export const MUSCLE_REGIONS = {
  chest: ['chest'],
  back: ['upper_back', 'trapezius'],
  shoulders: ['front_deltoids', 'back_deltoids'],
  biceps: ['biceps'],
  triceps: ['triceps'],
  quads: ['quadriceps'],
  hamstrings: ['hamstring'],
  glutes: ['gluteal'],
  calves: ['calves', 'left_soleus', 'right_soleus'],
  adductors: ['abductors'],
  abductors: ['abductor'],
  core: ['abs', 'obliques'],
  forearms: ['forearm'],
  cardio: ['quadriceps', 'calves'],
};

export const REGION_NAMES = {
  chest: 'חזה', obliques: 'אלכסוניים', abs: 'בטן', biceps: 'יד קדמית', triceps: 'יד אחורית',
  front_deltoids: 'כתף קדמית', back_deltoids: 'כתף אחורית', trapezius: 'טרפזים', upper_back: 'גב רחב',
  lower_back: 'גב תחתון', forearm: 'אמות', gluteal: 'ישבן', abductor: 'מרחיקים (ירך חיצונית)', abductors: 'מקרבים (ירך פנימית)',
  quadriceps: 'ארבע ראשי', hamstring: 'ירך אחורית', calves: 'תאומים', left_soleus: 'סולאוס', right_soleus: 'סולאוס',
};

export function targetsFor(ex) {
  if (TARGETS[ex.id]) return TARGETS[ex.id];
  const p = MUSCLE_REGIONS[ex.muscle] || [];
  const s = (ex.secondary || []).flatMap((m) => MUSCLE_REGIONS[m] || []).filter((r) => !p.includes(r));
  return { p, s };
}

const BASE = '#E4DED5', NEUTRAL = '#EFEAE3';
export const COLOR_P = '#F0838A', COLOR_S = '#FFCBBE';

function draw(fill, title) {
  const g = (data) => data.map((x) => x.p.map((pt) => {
    const f = fill(x.m);
    const name = REGION_NAMES[x.m];
    return `<polygon points="${pt}" fill="${f}">${title && name ? `<title>${name}</title>` : ''}</polygon>`;
  }).join('')).join('');
  return `<g transform="translate(2,2)">${g(anteriorData)}</g><g transform="translate(106,2)">${g(posteriorData)}</g>`;
}

/** Body diagram with main/secondary muscles highlighted. */
export function bodyMap({ p = [], s = [] }, { size = 'lg' } = {}) {
  const P = new Set(p), S = new Set(s);
  const fill = (m) => (P.has(m) ? COLOR_P : S.has(m) ? COLOR_S : m === 'head' || m === 'knees' || m === 'neck' ? NEUTRAL : BASE);
  const labels = size === 'lg'
    ? '<text x="52" y="203" class="bm-lbl">מלפנים</text><text x="156" y="203" class="bm-lbl">מאחור</text>' : '';
  return `<svg class="bodymap ${size}" viewBox="0 0 208 ${size === 'lg' ? 206 : 202}" role="img" aria-label="מפת שרירים">${draw(fill, size === 'lg')}${labels}</svg>`;
}

/** Heat map: values = { region: number }. */
export function bodyHeat(values) {
  const max = Math.max(1, ...Object.values(values));
  const steps = ['#FFE3DB', '#FFC2B4', '#F7A09B', '#F0838A', '#DB6474'];
  const fill = (m) => {
    const v = values[m];
    if (!v) return m === 'head' || m === 'knees' || m === 'neck' ? NEUTRAL : BASE;
    return steps[Math.min(steps.length - 1, Math.floor((v / max) * (steps.length - 0.001)))];
  };
  return `<svg class="bodymap lg" viewBox="0 0 208 206" role="img" aria-label="מפת חום של שרירים">${draw(fill, true)}<text x="52" y="203" class="bm-lbl">מלפנים</text><text x="156" y="203" class="bm-lbl">מאחור</text></svg>`;
}
