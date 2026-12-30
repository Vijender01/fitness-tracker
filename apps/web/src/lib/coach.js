// Live coaching, Jugnu-style: warm, conversational, varied — like a coach
// standing next to you, not a robot reading a form. Instant rule-based logic
// (no LLM latency mid-set), with drop conditions that adjust future weight.

export function parseRange(range) {
  const m = String(range || '').match(/(\d+)\s*-\s*(\d+)/);
  if (m) return { lo: +m[1], hi: +m[2] };
  const n = parseInt(range) || 10;
  return { lo: n, hi: n };
}

const CUES = [
  [/lateral raise|side raise/i, ['lead with your elbows, slight bend, no swinging', 'raise to shoulder height, pause at the top, then slow negative', 'keep your traps down and let the side delts do the work']],
  [/rear delt|face pull|reverse fly/i, ['squeeze the rear delts for one second, no shrugging', 'elbows high and back, control the return', 'light and strict, feel the back of the shoulder']],
  [/shoulder press|overhead press|military/i, ['brace your core, press straight up, no back arch', 'full lockout at the top, slow negative on the way down', 'forearms vertical, control every single rep']],
  [/curl/i, ['no swinging, elbows pinned, squeeze at the top', 'slow negative, full stretch at the bottom', 'wrists straight, curl with the biceps only']],
  [/pushdown|triceps|extension|skull|dip/i, ['elbows locked in place, squeeze the triceps at lockout', 'slow negative, full stretch, no shoulder movement', 'control the return, do not let the weight pull you']],
  [/bench|chest press|fly|push.?up/i, ['shoulder blades back and down, controlled negative', 'touch the chest lightly, then press up strong', 'feet planted, chest up throughout']],
  [/row/i, ['pull to your stomach, squeeze the shoulder blades together', 'flat back, no jerking, slow negative', 'lead with the elbows and feel the lats']],
  [/pulldown|pull.?up|chin/i, ['chest up, pull the elbows down to your ribs', 'full stretch at the top, squeeze at the bottom', 'no swinging, control the negative']],
  [/deadlift|romanian|rdl/i, ['hips back, flat back, bar close to your legs', 'stand tall and squeeze the glutes, do not lean back', 'brace hard before every rep']],
  [/squat|leg press|hack/i, ['knees track over toes, whole foot planted', 'controlled down, drive up through the mid-foot', 'chest up, brace your core']],
  [/split squat|lunge/i, ['start with the weaker leg and match reps on the other side', 'torso tall, slow negative, knee tracks over toes', 'push through the front heel']],
  [/leg extension/i, ['squeeze the quads hard at the top for one second', 'slow negative, no kicking the weight up', 'full lockout on every rep']],
  [/leg curl|hamstring/i, ['squeeze the hamstrings at the top, slow negative', 'hips down on the pad, control the return', 'full stretch, no jerking']],
  [/calf/i, ['full stretch at the bottom, pause, squeeze at the top', 'slow reps, no bouncing', 'straight knees, rise as high as you can']],
  [/crunch|leg raise|plank|core|abs/i, ['exhale and squeeze the abs on every rep', 'slow and controlled, no momentum', 'keep the lower back pressed down']],
  [/shrug/i, ['straight up to your ears, pause, slow negative', 'no rolling the shoulders']],
];
const GENERIC = ['controlled reps, slow negative, no swinging', 'squeeze the muscle at the top of every rep', 'perfect form, stop the set if form breaks'];

export function cueFor(exercise, setNo = 1) {
  const hit = CUES.find(([re]) => re.test(exercise || ''));
  const list = hit ? hit[1] : GENERIC;
  return list[(setNo - 1) % list.length];
}

const ONES = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
const TENS = ['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
export function spokenNum(n) {
  n = +n || 0;
  if (Number.isInteger(n)) {
    if (n < 20) return ONES[n];
    if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '');
    if (n < 1000) return ONES[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' ' + spokenNum(n % 100) : '');
    return String(n);
  }
  const [a, b] = String(n).split('.');
  return spokenNum(+a) + ' point ' + b.split('').map(d => ONES[+d]).join(' ');
}
export const spokenWeight = w => (+w > 0 ? `${spokenNum(w)} kilos` : 'bodyweight');
const pick = (arr, seed) => arr[Math.abs(seed) % arr.length];
const round25 = w => Math.max(0, Math.round(w / 2.5) * 2.5);

// Conditions engine. feedback: 'dropped' | 'easy' | null (quick buttons).
// prev: previous set of same exercise this session (rep-drop detection).
// futureFactorDelta is persisted per exercise: drops -> start lighter next
// session; top-range/easy -> start heavier.
export function nextSetAdvice(entry, target, prev = null, feedback = null) {
  const { lo, hi } = parseRange(target);
  const w = +entry.weightKg || 0, reps = +entry.reps || 0;
  let weightKg = w, targetReps = hi, why = '', condition = 'inrange', futureFactorDelta = 0;
  const repDrop = prev && prev.weightKg >= w && (prev.reps - reps) >= 3;
  if (feedback === 'dropped' || repDrop || (w > 0 && reps < lo - 2)) {
    condition = 'drop';
    weightKg = w > 0 ? Math.max(2.5, round25(w * 0.9) < w ? round25(w * 0.9) : w - 2.5) : 0;
    targetReps = lo; futureFactorDelta = -0.05;
    why = feedback === 'dropped'
      ? 'you dropped that one — next set lighter, and I will start this exercise lighter next time too'
      : repDrop
        ? `reps dropped from ${prev.reps} to ${reps} — easing the weight so form stays clean, future start adjusted down`
        : 'below the range — drop the weight, own the form, future start adjusted down';
  } else if (feedback === 'easy' || reps >= hi + 3) {
    condition = 'easy';
    weightKg = w > 0 ? (round25(w * 1.1) > w ? round25(w * 1.1) : w + 2.5) : 0;
    targetReps = w > 0 ? lo : reps + 2; futureFactorDelta = 0.05;
    why = feedback === 'easy' ? 'too easy — going heavier, and future start goes up too' : `you smashed ${reps} reps — go heavier, future start adjusted up`;
  } else if (w <= 0) {
    if (reps >= hi) { targetReps = reps + 1; condition = 'top'; futureFactorDelta = 0.02; why = 'bodyweight — add a rep next set'; }
    else if (reps < lo) { targetReps = Math.max(1, reps); why = 'match that with clean form'; }
    else { targetReps = Math.min(hi, reps + 1); why = 'same again, one more rep'; }
  } else if (reps >= hi) {
    condition = 'top';
    weightKg = w + (w >= 80 ? 5 : 2.5); targetReps = lo; futureFactorDelta = 0.025;
    why = 'top of the range hit — add weight, future start adjusted up';
  } else if (reps >= lo) {
    weightKg = w; targetReps = Math.min(hi, reps + 1); why = 'same weight, add a rep';
  } else {
    condition = 'below';
    weightKg = w; targetReps = lo; futureFactorDelta = -0.025;
    why = 'just under the range — same weight, fight for it, future start trimmed slightly';
  }
  return { weightKg, targetReps, why, condition, futureFactorDelta, cue: cueFor(entry.exercise, entry.setNo + 1) };
}

const OPENERS = ['Logged', 'Done', 'Got it', 'Nice one', 'Perfect'];
const STRONG = ['Strong set', 'That is the way', 'Powerful', 'Excellent work', 'Very strong'];
const STEADY = ['Good, controlled work', 'Clean set', 'That is exactly the rhythm', 'Solid'];
const TOUGH = ['No problem at all', 'That happens, we adjust', 'Smart to stop there', 'All good, listen to the body'];

export function loggedLine(entry, advice) {
  const seed = entry.setNo * 7 + entry.reps;
  const head = advice && (advice.condition === 'drop' || advice.condition === 'below')
    ? pick(TOUGH, seed)
    : advice && (advice.condition === 'easy' || advice.condition === 'top')
      ? pick(STRONG, seed) : pick([...STEADY, ...OPENERS], seed);
  return `${head}. ${spokenWeight(entry.weightKg)}, ${spokenNum(entry.reps)} reps${entry.setNo > 1 ? ' again' : ''}, logged.`;
}
export function setLine(step, ins, prefix = '') {
  const lead = pick(['Next up', 'Now', 'Coming up', 'Your next one'], step.setNo * 3 + step.exerciseIdx);
  return `${prefix}${lead}: ${step.exercise}, set ${spokenNum(step.setNo)} of ${spokenNum(step.setsTotal)}. ` +
    `${ins.weightKg ? spokenWeight(ins.weightKg) + ', ' : ''}aim for ${spokenNum(ins.targetReps)} reps. Remember, ${ins.cue}.`;
}
export function restLine(sec, nextStep, ins, entry, advice) {
  const mins = sec >= 60 ? `${spokenNum(Math.floor(sec / 60))} minute${sec >= 120 ? 's' : ''}${sec % 60 ? ' ' + spokenNum(sec % 60) + ' seconds' : ''}` : `${spokenNum(sec)} seconds`;
  const at = new Date(Date.now() + sec * 1000).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }).replace(/\s?[ap]m/i, '');
  let s = entry ? loggedLine(entry, advice) + ' ' : '';
  if (advice) s += `${advice.why.charAt(0).toUpperCase() + advice.why.slice(1)}. `;
  s += `Rest ${mins}, breathe and shake it out. Start again around ${at}. `;
  if (nextStep && ins) s += setLine(nextStep, ins);
  return s;
}
export function startLine(dayTitle, step, ins) {
  return `Let's go. ${dayTitle} today. We will take it set by set, controlled, no ego lifting. ` +
    `First up: ${step.exercise}, set one of ${spokenNum(step.setsTotal)}. ` +
    `${ins.weightKg ? spokenWeight(ins.weightKg) + ', ' : ''}aim for ${spokenNum(ins.targetReps)} reps. Remember, ${ins.cue}. Tell me when you are done.`;
}
export const restOverLine = (step, ins) => pick(['Rest over, let us go. ', 'Time. Back to work. ', 'Rest done, you have got this. '], step.setNo + step.exerciseIdx) + setLine(step, ins);
export const finishLine = () => 'Final set done. Workout complete. Great work today, really well done. Stretch a little, drink some water, and get your protein in.';

export function listVoices() {
  try { return window.speechSynthesis ? window.speechSynthesis.getVoices() : []; } catch { return []; }
}
export function pickVoice(preferredName) {
  const voices = listVoices();
  if (!voices.length) return null;
  if (preferredName) { const v = voices.find(v => v.name === preferredName); if (v) return v; }
  const score = v => {
    let s = 0; const n = (v.name + ' ' + v.lang).toLowerCase();
    if (/en[-_]in/.test(n)) s += 40; else if (/en[-_]gb/.test(n)) s += 30; else if (/^en/.test(v.lang)) s += 20;
    if (/natural|neural|premium|enhanced/.test(n)) s += 25;
    if (/google/.test(n)) s += 15;
    if (/female|zira|aria|jenny|veena|priya|kajal|samantha|karen|moira|fiona|serena/.test(n)) s += 8;
    if (/compact|espeak|robot/.test(n)) s -= 30;
    return s;
  };
  return [...voices].sort((a, b) => score(b) - score(a))[0];
}
export function speak(text, enabled, voiceName) {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = pickVoice(voiceName);
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-IN';
    u.rate = 0.95; u.pitch = 1.02;
    window.speechSynthesis.speak(u);
  } catch {}
}
export function stopSpeaking() {
  try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch {}
}
