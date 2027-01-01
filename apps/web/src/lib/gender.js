// Sex-aware programming defaults. Used ONLY where physiology matters:
// estimated lean mass / resting burn, editable volume-rep-rest defaults, and
// conservative first-time starting weights. Nothing is locked by gender —
// goal, custom program and logged history always override these defaults.
export const SEX_OPTIONS = [
  { value: '', label: 'Prefer not to say' },
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
];
export const normalizeSex = v => (v === 'female' || v === 'male' ? v : null);
export const sexLabel = v => (v === 'female' ? 'Female' : v === 'male' ? 'Male' : 'Prefer not to say');

// Typical lean-mass share of bodyweight when muscle mass / body fat are
// unmeasured (labelled estimate; measured values always win).
export const leanFraction = sex => (sex === 'female' ? 0.72 : 0.8);
// Mifflin-St Jeor constant. Unspecified keeps the previous +5 so existing
// users' targets do not change until they choose and re-save.
export const bmrConstant = sex => (sex === 'female' ? -161 : 5);

export function genderNote(profile) {
  const sex = normalizeSex(profile?.sex);
  if (!sex) return null;
  return sex === 'female'
    ? { headline: 'Programming tuned for you: glute/leg/core emphasis, slightly higher reps, shorter rests.',
        why: { title: 'Why these defaults?', lines: [
          'On average, female lifters recover a little faster between sets and tolerate higher rep ranges well, so defaults use +2 reps and about 15s shorter rests. Extra glute/leg/core work is added where it fits, because that is the most common goal — it is a default, not a rule.',
          'Energy and strength can vary across the menstrual cycle. If a session feels unusually hard, drop the weight 5-10% or swap heavy compounds for machines that day — autoregulating beats forcing a number. This is general training information, not medical advice.',
          'Every exercise stays available. Your goal, custom program and logged history always override these defaults, and you can change or clear this in Plan anytime.',
        ] } }
    : { headline: 'Programming tuned for you: extra upper-body push/pull volume on the first lift.',
        why: { title: 'Why these defaults?', lines: [
          'On average, male lifters carry more upper-body muscle mass, so defaults add one set to the first push/pull compound where most progress is made. Legs and core keep full volume — nothing is removed.',
          'These are starting defaults only. Your goal, custom program and logged history always override them, and you can change or clear this in Plan anytime.',
        ] } };
}

const bumpReps = reps => {
  const m = String(reps).match(/^(\d+)-(\d+)$/);
  return m ? `${+m[1] + 2}-${+m[2] + 2}` : reps;
};
const UPPER = /back|chest|push|pull|upper|shoulder|arms|biceps|triceps/i;
const LOWER = /leg|lower|full body|glute/i;
// Returns a NEW exercise list with sex-aware defaults applied. `context`
// is a title/id string used only to decide emphasis.
export function adjustExercises(exercises, sex, context = '') {
  const s = normalizeSex(sex);
  if (!s || !Array.isArray(exercises) || !exercises.length) return exercises;
  let out = exercises.map(e => ({ ...e }));
  if (s === 'female') {
    out = out.map(e => ({ ...e, reps: bumpReps(e.reps), restSec: Math.max(45, (e.restSec || 90) - 15) }));
    if (LOWER.test(context) && !out.some(e => /hip thrust/i.test(e.name))) {
      const i = Math.min(2, out.length);
      out.splice(i, 0, { name: 'Hip Thrust', sets: 3, reps: '10-15', restSec: 75 });
    }
  } else if (UPPER.test(context)) {
    out[0] = { ...out[0], sets: (out[0].sets || 3) + 1 };
  }
  return out;
}

// Conservative first-time starting weight (kg) when the user has NO history
// for the exercise. Fraction of bodyweight, scaled by experience, rounded
// to 2.5 kg. Returns null for bodyweight/core moves and when sex is unset
// (previous behaviour: user picks a controllable weight).
const START = [
  [/squat|leg press/i, 0.55, 0.45],
  [/deadlift|romanian|hip thrust/i, 0.6, 0.5],
  [/bench press|close-grip/i, 0.45, 0.28],
  [/bent-over row|barbell row|seated.*row|cable row/i, 0.45, 0.3],
  [/lat pulldown|pulldown/i, 0.5, 0.38],
  [/overhead press|shoulder press/i, 0.14, 0.09], // per dumbbell
  [/incline.*press|dumbbell bench|db press/i, 0.16, 0.1], // per dumbbell
  [/single-arm|dumbbell row/i, 0.22, 0.15],
  [/leg extension|leg curl/i, 0.35, 0.28],
  [/calf/i, 0.5, 0.4],
  [/curl|pushdown|extension|fly|lateral|raise|face pull|shrug/i, 0.12, 0.08],
];
export function startingWeight(exercise, profile) {
  const sex = normalizeSex(profile?.sex);
  const bw = +profile?.weightKg || 0;
  if (!sex || !bw || /plank|crunch|leg raise|twist|dead bug|dip/i.test(exercise)) return null;
  const row = START.find(([re]) => re.test(exercise));
  if (!row) return null;
  const exp = profile.experience === 'experienced' ? 1.25 : profile.experience === 'intermediate' ? 1.1 : 1;
  const kg = Math.max(2.5, Math.round(bw * (sex === 'female' ? row[2] : row[1]) * exp / 2.5) * 2.5);
  return { weightKg: kg, why: `starting estimate for a first session (${sexLabel(sex).toLowerCase()}, ${profile.experience || 'beginner'}, ${bw} kg bodyweight) — pick lighter if form breaks; your logged history replaces this from next time` };
}
