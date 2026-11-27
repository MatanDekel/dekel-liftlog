// Built-in exercise library, grouped by muscle.
export const MUSCLES = [
  { id: 'chest', name: 'חזה', color: '#FFADAD' },
  { id: 'back', name: 'גב', color: '#A0C4FF' },
  { id: 'shoulders', name: 'כתפיים', color: '#FFD6A5' },
  { id: 'biceps', name: 'יד קדמית', color: '#BDB2FF' },
  { id: 'triceps', name: 'יד אחורית', color: '#CDB4DB' },
  { id: 'quads', name: 'ארבע ראשי', color: '#A8D5BA' },
  { id: 'hamstrings', name: 'ירך אחורית', color: '#9BDEAC' },
  { id: 'glutes', name: 'ישבן', color: '#FFC6FF' },
  { id: 'calves', name: 'תאומים', color: '#CAFFBF' },
  { id: 'core', name: 'בטן', color: '#FDFFB6' },
  { id: 'forearms', name: 'אמות', color: '#E8D5C4' },
  { id: 'cardio', name: 'אירובי', color: '#9BF6FF' },
];

export const EQUIPMENT = {
  barbell: 'מוט',
  dumbbell: 'משקולות',
  machine: 'מכונה',
  cable: 'כבל',
  bodyweight: 'משקל גוף',
  kettlebell: 'קטלבל',
  band: 'גומייה',
};

const e = (id, name, muscle, equipment, secondary = []) => ({ id, name, muscle, equipment, secondary, builtin: true });

export const BUILTIN_EXERCISES = [
  // חזה
  e('bench', 'לחיצת חזה במוט', 'chest', 'barbell', ['triceps', 'shoulders']),
  e('incline-bench', 'לחיצת חזה בשיפוע חיובי במוט', 'chest', 'barbell', ['shoulders', 'triceps']),
  e('db-bench', 'לחיצת חזה במשקולות', 'chest', 'dumbbell', ['triceps']),
  e('incline-db', 'לחיצת חזה בשיפוע במשקולות', 'chest', 'dumbbell', ['shoulders']),
  e('db-fly', 'פרפר במשקולות', 'chest', 'dumbbell'),
  e('cable-fly', 'קרוסאובר בכבלים', 'chest', 'cable'),
  e('pec-deck', 'פרפר במכונה', 'chest', 'machine'),
  e('chest-press', 'לחיצת חזה במכונה', 'chest', 'machine', ['triceps']),
  e('pushup', 'שכיבות סמיכה', 'chest', 'bodyweight', ['triceps', 'shoulders']),
  e('dips', 'מקבילים', 'chest', 'bodyweight', ['triceps']),
  // גב
  e('deadlift', 'דדליפט', 'back', 'barbell', ['hamstrings', 'glutes']),
  e('pullup', 'מתח', 'back', 'bodyweight', ['biceps']),
  e('lat-pulldown', 'פולי עליון', 'back', 'cable', ['biceps']),
  e('bb-row', 'חתירה במוט', 'back', 'barbell', ['biceps']),
  e('db-row', 'חתירה במשקולת ביד אחת', 'back', 'dumbbell', ['biceps']),
  e('cable-row', 'חתירה בכבל בישיבה', 'back', 'cable', ['biceps']),
  e('machine-row', 'חתירה במכונה', 'back', 'machine', ['biceps']),
  e('t-bar', 'חתירת T', 'back', 'barbell'),
  e('back-ext', 'פשיטת גב', 'back', 'bodyweight', ['glutes']),
  // כתפיים
  e('ohp', 'לחיצת כתפיים במוט', 'shoulders', 'barbell', ['triceps']),
  e('db-shoulder', 'לחיצת כתפיים במשקולות', 'shoulders', 'dumbbell', ['triceps']),
  e('lateral', 'הרחקת כתפיים לצדדים', 'shoulders', 'dumbbell'),
  e('cable-lateral', 'הרחקה לצד בכבל', 'shoulders', 'cable'),
  e('rear-delt', 'פרפר הפוך', 'shoulders', 'machine', ['back']),
  e('face-pull', 'פייס פול', 'shoulders', 'cable', ['back']),
  e('front-raise', 'הרמה קדמית', 'shoulders', 'dumbbell'),
  // יד קדמית
  e('bb-curl', 'כפיפת מרפקים במוט', 'biceps', 'barbell'),
  e('db-curl', 'כפיפת מרפקים במשקולות', 'biceps', 'dumbbell'),
  e('hammer', 'כפיפת פטישים', 'biceps', 'dumbbell', ['forearms']),
  e('preacher', 'כפיפה בספסל כומר', 'biceps', 'machine'),
  e('cable-curl', 'כפיפת מרפקים בכבל', 'biceps', 'cable'),
  // יד אחורית
  e('pushdown', 'פשיטת מרפקים בפולי', 'triceps', 'cable'),
  e('oh-ext', 'פשיטת מרפקים מעל הראש', 'triceps', 'dumbbell'),
  e('skull', 'לחיצה צרפתית', 'triceps', 'barbell'),
  e('cgbp', 'לחיצת חזה באחיזה צרה', 'triceps', 'barbell', ['chest']),
  e('kickback', 'קיקבק', 'triceps', 'dumbbell'),
  // רגליים
  e('squat', 'סקוואט', 'quads', 'barbell', ['glutes', 'hamstrings']),
  e('front-squat', 'סקוואט קדמי', 'quads', 'barbell', ['glutes']),
  e('leg-press', 'לחיצת רגליים', 'quads', 'machine', ['glutes']),
  e('leg-ext', 'פשיטת ברכיים', 'quads', 'machine'),
  e('lunge', 'מכרעים', 'quads', 'dumbbell', ['glutes']),
  e('bulgarian', 'סקוואט בולגרי', 'quads', 'dumbbell', ['glutes']),
  e('hack', 'האק סקוואט', 'quads', 'machine'),
  e('goblet', 'סקוואט גביע', 'quads', 'kettlebell', ['glutes']),
  e('rdl', 'דדליפט רומני', 'hamstrings', 'barbell', ['glutes', 'back']),
  e('leg-curl', 'כפיפת ברכיים בשכיבה', 'hamstrings', 'machine'),
  e('seated-curl', 'כפיפת ברכיים בישיבה', 'hamstrings', 'machine'),
  e('hip-thrust', 'היפ טראסט', 'glutes', 'barbell', ['hamstrings']),
  e('glute-bridge', 'גשר ישבן', 'glutes', 'bodyweight'),
  e('abductor', 'מכונת הרחקה', 'glutes', 'machine'),
  e('kb-swing', 'סווינג בקטלבל', 'glutes', 'kettlebell', ['hamstrings']),
  e('calf-raise', 'הרמות עקבים בעמידה', 'calves', 'machine'),
  e('seated-calf', 'הרמות עקבים בישיבה', 'calves', 'machine'),
  // בטן
  e('plank', 'פלאנק (שניות)', 'core', 'bodyweight'),
  e('crunch', 'כפיפות בטן', 'core', 'bodyweight'),
  e('hanging-leg', 'הרמות רגליים בתלייה', 'core', 'bodyweight'),
  e('cable-crunch', 'כפיפות בטן בכבל', 'core', 'cable'),
  e('russian', 'רוסיאן טוויסט', 'core', 'bodyweight'),
  e('ab-wheel', 'גלגלת בטן', 'core', 'bodyweight'),
  // אמות
  e('wrist-curl', 'כפיפות שורש כף יד', 'forearms', 'dumbbell'),
  e('farmer', 'הליכת חקלאי', 'forearms', 'dumbbell', ['core']),
  // אירובי
  e('treadmill', 'הליכון (דקות)', 'cardio', 'machine'),
  e('bike', 'אופניים (דקות)', 'cardio', 'machine'),
  e('rower', 'חתירה אירובית (דקות)', 'cardio', 'machine'),
];
