// Evidence-based references, proven goal programs and per-exercise guides.
// Principles are summarised in our own words with attribution and links out.
// Exercise demo images: RepDB free tier (repdb.co), licensed for in-app use
// with attribution; start/peak poses cross-faded as an animated demo.
// No copyrighted program text, videos or GIFs are copied.
export const REPDB_CREDIT = 'Exercise data by RepDB (repdb.co)';
const REPDB_CDN = 'https://cdn.jsdelivr.net/gh/RepDB/exercise-dataset@main/images/flat';
// pattern -> RepDB slug; images are <slug>-start.webp and <slug>-peak.webp
// (plank is a hold: <slug>-main.webp only).
export const DEMO_SLUGS = {
  bench: 'bench-press', inclinePress: 'incline-db-press', shoulderPress: 'dumbbell-shoulder-press',
  lateral: 'lateral-raise', rearFly: 'dumbbell-reverse-fly', facePull: 'face-pull',
  pulldown: 'lat-pulldown', bentRow: 'barbell-row', cableRow: 'seated-cable-row',
  barbellCurl: 'barbell-curl', inclineCurl: 'incline-db-curl', hammerCurl: 'hammer-curl',
  pushdown: 'tricep-pushdown', overheadExt: 'cable-overhead-tricep-extension',
  squat: 'squat', rdl: 'romanian-deadlift', legPress: 'leg-press',
  legExtension: 'leg-extension', legCurl: 'leg-curl', calf: 'standing-calf-raise',
  cableCrunch: 'cable-crunch', legRaise: 'hanging-leg-raise', plank: 'plank',
};
export function demoImages(pattern, name = '') {
  const n = (name || '').toLowerCase();
  let slug = DEMO_SLUGS[pattern];
  if (/dumbbell bench|db bench/.test(n)) slug = 'db-bench-press';
  if (/bulgarian|split squat/.test(n)) slug = 'bulgarian-split-squat';
  if (!slug) return null;
  if (slug === 'plank') return { slug, frames: [`${REPDB_CDN}/plank-main.webp`] };
  return { slug, frames: [`${REPDB_CDN}/${slug}-start.webp`, `${REPDB_CDN}/${slug}-peak.webp`] };
}
export const LAST_REVIEWED = '30 December 2026';

export const SOURCES = [
  { id: 'mayo-hydration', name: 'Mayo Clinic — Water: How much should you drink every day?', url: 'https://www.mayoclinic.org/healthy-lifestyle/nutrition-and-healthy-eating/in-depth/water/art-20044256', supports: 'Hydration, upper-limit caution', evidence: 'Clinical guidance', credibility: 'Mayo Clinic patient guidance on daily fluid needs, thirst, exercise/heat adjustments and overhydration rarity in healthy adults.', principle: 'Drink to thirst as the base guide; needs rise with heat/exercise. Forcing far beyond need, especially quickly, can dilute blood sodium (hyponatremia) — more water is not automatically healthier.' },
  { id: 'repdb', name: 'RepDB — Exercise data & demo images', url: 'https://repdb.co', supports: 'Exercise demo images for every exercise', evidence: 'Licensed dataset (free tier)', credibility: 'Original illustrations made for RepDB; free tier licensed for personal/commercial in-app use with a visible credit link. Exercise data by RepDB (repdb.co).', principle: 'Start and peak poses cross-fade as the animated demo; follow the pose, tempo cues and muscle notes together.' },
  { id: 'sbs-volume', name: 'Stronger By Science — Training Volume', url: 'https://www.strongerbyscience.com/volume/', supports: 'Muscle building', evidence: 'Research review', credibility: 'Long-form review of peer-reviewed volume/hypertrophy research by Greg Nuckols and team.', principle: 'More hard weekly sets per muscle generally grow more muscle, with diminishing returns; effort close to failure matters.' },
  { id: 'rp-youtube', name: 'Renaissance Periodization (YouTube)', url: 'https://www.youtube.com/@RenaissancePeriodization', supports: 'Muscle building, leaning/cutting, exercise form', evidence: 'Expert coaching', credibility: 'Dr Mike Israetel, sports physiology PhD; volume-landmark (MEV/MAV/MRV) framework used by many coaches.', principle: 'Start near minimum effective volume, add sets/reps/load over weeks, deload when recovery/performance drops; full range of motion, controlled negatives.' },
  { id: 'nippard-fundamentals', name: 'Jeff Nippard — Rep Ranges & Training Intensity (YouTube)', url: 'https://www.youtube.com/watch?v=3JOEZb46-dM', supports: 'Muscle building, exercise form', evidence: 'Expert coaching + cited studies', credibility: 'Natural pro bodybuilder/powerlifter, BSc biochemistry; science-explained videos cite studies.', principle: 'Most sets 1–3 reps from failure, progressive overload, roughly 10–20 hard sets per muscle per week for most lifters.' },
  { id: 'exrx', name: 'ExRx.net Exercise & Muscle Notes', url: 'https://exrx.net/Notes/Notes', supports: 'Exercise form, muscles worked', evidence: 'Reference database', credibility: 'Exercise library since 1999 (2,200+ exercises) with muscular analysis per exercise.', principle: 'Check primary/secondary muscles and joint actions before choosing or swapping an exercise.' },
  { id: 'musclewiki', name: 'MuscleWiki — Beginner Exercise Selection', url: 'https://musclewiki.com/articles/beginners-guide-to-exercise-selection', supports: 'Exercise form, muscles worked', evidence: 'Reference database', credibility: 'Large filmed exercise library organised by muscle, with form cues and primary/secondary muscles.', principle: 'Pick basics per muscle (press, row/pulldown, squat, hinge, curl, pushdown), progress load with good form.' },
  { id: 'acsm-issn-protein', name: 'ACSM / ISSN protein & resistance-training guidance (summary)', url: 'https://theworkoutmag.com/supplement-guide/acsm-protein-intake-resistance-training-guide', supports: 'Fat loss, leaning/cutting, muscle building', evidence: 'Position stands (summarised)', credibility: 'Summarises ACSM/AND/DC and ISSN position stands and Morton et al. meta-analysis.', principle: 'Protein about 1.6–2.2 g/kg/day for muscle gain; higher end (about 1.8–2.4 g/kg) while cutting; keep lifting in a deficit to preserve muscle.' },
];

const ex = (name, sets, reps, restSec) => ({ name, sets, reps, restSec });

export const PROGRAMS = [
  {
    id: 'muscle-building', goal: 'Muscle Building', badge: '✅ Evidence-based · Hypertrophy',
    tagline: 'Push / Pull / Legs, each muscle about twice a week.',
    why: 'Weekly volume sits in the productive range research supports (about 10–20 hard sets per muscle/week), sets end 1–2 reps from failure, and load/reps progress week to week — the combination Stronger By Science, RP and Jeff Nippard all converge on.',
    rules: ['Rest 2–3 min compounds, 60–90s isolation', 'Add reps first; at top of range on all sets, add 2.5 kg', 'Controlled 2–3s negative, full range of motion', 'Small calorie surplus + protein 1.6–2.2 g/kg/day', 'Deload a week if performance drops 2 sessions in a row'],
    sourceIds: ['sbs-volume', 'rp-youtube', 'nippard-fundamentals'],
    days: [
      { title: 'Muscle Building — Push', exercises: [ex('Bench Press',4,'6-10',150),ex('Seated Dumbbell Shoulder Press',3,'8-12',90),ex('Incline Dumbbell Press',3,'8-12',90),ex('Lateral Raise',4,'12-15',60),ex('Cable Triceps Pushdown',3,'10-15',60),ex('Overhead Cable Extension',2,'10-15',60)] },
      { title: 'Muscle Building — Pull', exercises: [ex('Lat Pulldown',4,'8-12',90),ex('Barbell Bent-Over Row',4,'8-12',120),ex('Seated Cable Row',3,'10-15',75),ex('Rear Delt Fly',3,'12-15',60),ex('Barbell Curl',3,'8-12',75),ex('Hammer Curl',2,'10-12',60)] },
      { title: 'Muscle Building — Legs', exercises: [ex('Barbell Back Squat',4,'6-10',150),ex('Romanian Deadlift',3,'8-12',120),ex('Leg Press',3,'10-15',90),ex('Leg Extension',3,'12-15',60),ex('Leg Curl',3,'10-15',60),ex('Standing Calf Raise',4,'10-15',60)] },
    ],
  },
  {
    id: 'leaning-cutting', goal: 'Leaning / Cutting', badge: '✅ Evidence-based · Keep muscle, lose fat',
    tagline: 'Same proven lifts, slightly less volume, effort stays high.',
    why: 'In a deficit the goal shifts to preserving muscle: keep heavy compound work and effort high, trim junk volume, keep protein at the higher end — consistent with ACSM/ISSN guidance and RP cutting principles.',
    rules: ['Moderate deficit (about 300–500 kcal), lose slowly', 'Protein 1.8–2.4 g/kg/day', 'Keep main-lift weights; accept fewer reps before dropping load', '8–12 hard sets per muscle/week is enough to maintain', 'Daily steps / light cardio on rest days'],
    sourceIds: ['acsm-issn-protein', 'rp-youtube', 'sbs-volume'],
    days: [
      { title: 'Leaning — Upper', exercises: [ex('Bench Press',3,'6-10',150),ex('Lat Pulldown',3,'8-12',90),ex('Seated Dumbbell Shoulder Press',3,'8-12',90),ex('Seated Cable Row',3,'10-12',75),ex('Lateral Raise',3,'12-15',60),ex('Barbell Curl',2,'8-12',60),ex('Cable Triceps Pushdown',2,'10-15',60)] },
      { title: 'Leaning — Lower + Core', exercises: [ex('Barbell Back Squat',3,'6-10',150),ex('Romanian Deadlift',3,'8-12',120),ex('Leg Press',2,'10-15',90),ex('Leg Curl',2,'10-15',60),ex('Standing Calf Raise',3,'10-15',60),ex('Cable Crunch',3,'12-15',60)] },
    ],
  },
  {
    id: 'fat-loss', goal: 'Fat Loss', badge: '✅ Evidence-based · Full-body + conditioning',
    tagline: 'Full-body strength 3×/week plus daily movement.',
    why: 'Resistance training preserves lean mass during weight loss while a calorie deficit drives fat loss; full-body sessions train each muscle frequently with manageable volume, per ACSM-style guidance.',
    rules: ['Calorie deficit drives fat loss — training protects muscle', 'Protein 1.8–2.4 g/kg/day, sleep 7h+', 'Progress reps/load when you can; form first', '8–10k steps/day or 20–30 min easy cardio after lifting', 'Weigh weekly average, not daily noise'],
    sourceIds: ['acsm-issn-protein', 'musclewiki', 'exrx'],
    days: [
      { title: 'Fat Loss — Full Body A', exercises: [ex('Barbell Back Squat',3,'8-12',120),ex('Bench Press',3,'8-12',120),ex('Seated Cable Row',3,'10-15',75),ex('Romanian Deadlift',2,'8-12',90),ex('Lateral Raise',2,'12-15',60),ex('Cable Crunch',2,'12-15',60)] },
      { title: 'Fat Loss — Full Body B', exercises: [ex('Leg Press',3,'10-15',90),ex('Lat Pulldown',3,'8-12',90),ex('Seated Dumbbell Shoulder Press',3,'8-12',90),ex('Leg Curl',2,'10-15',60),ex('Barbell Curl',2,'10-12',60),ex('Cable Triceps Pushdown',2,'10-15',60)] },
    ],
  },
];

// pattern: animated demo category. youtube: labelled search link (not a claimed exact video).
const yt = q => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
const ref = (pattern, muscles, cues, mistakes, q) => ({ pattern, muscles, cues, mistakes, youtube: yt(q), youtubeLabel: 'YouTube search (Jeff Nippard / RP form guides)', sourceUrl: 'https://exrx.net/Notes/Notes', sourceName: 'ExRx exercise notes' });

export const EXERCISE_REFS = {
  'Bench Press': ref('bench','Chest, front delts, triceps',['Shoulder blades pinned, feet planted','Bar to mid-chest, controlled negative','Press up and slightly back'],['Bouncing bar off chest','Elbows flared 90°','Lifting hips off bench'],'Jeff Nippard bench press form'),
  'Incline Dumbbell Press': ref('inclinePress','Upper chest, front delts, triceps',['30° incline, wrists straight','Deep stretch at bottom','Press without clanking dumbbells'],['Bench too steep (becomes shoulder press)','Half reps'],'Jeff Nippard incline dumbbell press form'),
  'Seated Dumbbell Shoulder Press': ref('shoulderPress','Front/side delts, triceps',['Back supported, ribs down','Press overhead, biceps by ears','Slow negative to ear level'],['Arching lower back','Dropping dumbbells too low/fast'],'Renaissance Periodization dumbbell shoulder press form'),
  'Lateral Raise': ref('lateral','Side delts',['Lead with elbows, slight bend','Raise to shoulder height','Slow negative, pause at top'],['Swinging / using traps','Going too heavy'],'Jeff Nippard lateral raise form'),
  'Rear Delt Fly': ref('rearFly','Rear delts, upper back',['Hinge or machine, soft elbows','Open arms wide, squeeze rear delts','No shrugging'],['Using momentum','Turning it into a row'],'Renaissance Periodization rear delt fly form'),
  'Face Pull': ref('facePull','Rear delts, rotator cuff, upper back',['Rope to forehead, elbows high','Rotate thumbs back at end','Squeeze shoulder blades'],['Pulling to chest','Too heavy, leaning back'],'Jeff Nippard face pull form'),
  'Lat Pulldown': ref('pulldown','Lats, biceps, upper back',['Chest up, slight lean back','Pull bar to upper chest, elbows down','Full stretch at top, slow negative'],['Pulling behind neck','Swinging torso'],'Jeff Nippard lat pulldown form'),
  'Barbell Bent-Over Row': ref('bentRow','Lats, upper back, biceps',['Flat back, hinge about 45°','Row bar to lower ribs','No torso bounce'],['Rounding lower back','Standing too upright'],'Renaissance Periodization barbell row form'),
  'Seated Cable Row': ref('cableRow','Mid-back, lats, biceps',['Tall chest, shoulders down','Pull handle to stomach, squeeze','Controlled stretch forward'],['Rocking torso','Shrugging'],'Jeff Nippard seated cable row form'),
  'Barbell Curl': ref('barbellCurl','Biceps, forearms',['Elbows pinned at sides','Full stretch at bottom','Squeeze at top, slow negative, no swinging'],['Swinging hips','Elbows drifting forward'],'Jeff Nippard barbell curl form'),
  'Incline Dumbbell Curl': ref('inclineCurl','Biceps (long head stretch)',['Arms hang behind torso','Curl without elbows moving forward','Slow negative into stretch'],['Sitting too upright','Partial reps'],'Jeff Nippard incline curl form'),
  'Hammer Curl': ref('hammerCurl','Brachialis, brachioradialis, biceps',['Neutral grip, elbows pinned','Controlled tempo','Full range'],['Swinging','Rotating wrists'],'Jeff Nippard hammer curl form'),
  'Cable Triceps Pushdown': ref('pushdown','Triceps',['Elbows locked at sides','Full lockout, squeeze','Slow return, forearms only move'],['Elbows drifting','Leaning bodyweight onto cable'],'Renaissance Periodization triceps pushdown form'),
  'Overhead Cable Extension': ref('overheadExt','Triceps (long head stretch)',['Elbows by ears, ribs down','Deep stretch behind head','Extend without flaring elbows'],['Arching back','Elbows wide'],'Jeff Nippard overhead triceps extension form'),
  'Barbell Back Squat': ref('squat','Quads, glutes, core',['Brace core, chest up','Knees track over toes','Depth you can control, drive through full foot'],['Knees caving in','Heels lifting','Rounding back at bottom'],'Jeff Nippard squat form'),
  'Romanian Deadlift': ref('rdl','Hamstrings, glutes',['Hips back, soft knees','Bar close to thighs, flat back','Stand tall, squeeze glutes, do not lean back'],['Squatting the weight down','Bar drifting away','Rounding back'],'Renaissance Periodization romanian deadlift form'),
  'Leg Press': ref('legPress','Quads, glutes',['Feet mid-plate, shoulder width','Lower until hips stay on pad','Push through heels/mid-foot'],['Locking knees hard','Lower back rounding off pad'],'Jeff Nippard leg press form'),
  'Leg Extension': ref('legExtension','Quads',['Pad just above ankles','Squeeze quads at top','Slow negative'],['Kicking with momentum','Hips lifting'],'Renaissance Periodization leg extension form'),
  'Leg Curl': ref('legCurl','Hamstrings',['Hips pressed into pad','Curl fully, squeeze hamstrings','Slow negative'],['Hips lifting','Partial reps'],'Jeff Nippard leg curl form'),
  'Standing Calf Raise': ref('calf','Calves (gastrocnemius)',['Full stretch at bottom, pause','Press through big toe','Slow negative'],['Bouncing','Half reps'],'Jeff Nippard calf raise form'),
  'Cable Crunch': ref('cableCrunch','Abs',['Hips still, curl ribs to pelvis','Exhale and squeeze abs','Controlled return'],['Pulling with arms/hips','Using momentum'],'Jeff Nippard cable crunch form'),
  'Hanging Leg Raise': ref('legRaise','Abs, hip flexors',['No swinging, posterior tilt','Raise legs by curling pelvis','Slow negative'],['Swinging','Only hip flexors, no ab curl'],'Renaissance Periodization hanging leg raise form'),
  'Dumbbell Bench Press': ref('bench','Chest, front delts, triceps',['Shoulder blades pinned, feet planted','Dumbbells to chest level, controlled negative','Press up without clanking'],['Bouncing at bottom','Elbows flared 90°'],'Jeff Nippard dumbbell bench press form'),
  'Plank': ref('plank','Core, abs, glutes',['Straight line head to heels','Brace abs, squeeze glutes','Breathe steadily'],['Hips sagging or piking','Holding breath'],'Jeff Nippard plank form'),
};

export const EXERCISE_LIBRARY = Object.entries(EXERCISE_REFS).map(([name, r]) => ({ name, muscles: r.muscles, pattern: r.pattern }));

export function exerciseRef(name) {
  if (EXERCISE_REFS[name]) return EXERCISE_REFS[name];
  const n = (name || '').toLowerCase();
  const pattern = /leg press/.test(n) ? 'legPress' : /squat|lunge/.test(n) ? 'squat'
    : /romanian|deadlift|hinge|good morning/.test(n) ? 'rdl'
    : /pulldown|pull-up|chin/.test(n) ? 'pulldown' : /face pull/.test(n) ? 'facePull'
    : /cable row|seated row/.test(n) ? 'cableRow' : /row/.test(n) ? 'bentRow'
    : /incline.*curl/.test(n) ? 'inclineCurl' : /hammer/.test(n) ? 'hammerCurl'
    : /leg curl/.test(n) ? 'legCurl' : /curl/.test(n) ? 'barbellCurl'
    : /pushdown/.test(n) ? 'pushdown' : /overhead.*extension/.test(n) ? 'overheadExt'
    : /leg extension/.test(n) ? 'legExtension' : /extension|kickback/.test(n) ? 'pushdown'
    : /lateral/.test(n) ? 'lateral' : /rear|fly|pec/.test(n) ? 'rearFly'
    : /plank/.test(n) ? 'plank' : /leg raise/.test(n) ? 'legRaise' : /crunch|sit/.test(n) ? 'cableCrunch'
    : /calf/.test(n) ? 'calf' : /shoulder press|overhead press/.test(n) ? 'shoulderPress'
    : /incline.*press/.test(n) ? 'inclinePress' : /press|push/.test(n) ? 'bench' : 'generic';
  return ref(pattern, 'See source for primary/secondary muscles', ['Controlled tempo, full range of motion', 'Slow negative, no swinging', 'Stop 1–2 reps from failure with good form'], ['Using momentum', 'Cutting range of motion short'], `Jeff Nippard ${name} form`);
}
