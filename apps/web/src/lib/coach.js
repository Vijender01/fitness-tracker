// Live on-the-fly coaching: instant, rule-based (no LLM latency mid-workout).
// Given the set just logged, decide the next set's weight/reps and form cue,
// the way a coach standing next to you would.

export function parseRange(range) {
  const m = String(range || '').match(/(\d+)\s*-\s*(\d+)/);
  if (m) return { lo: +m[1], hi: +m[2] };
  const n = parseInt(range) || 10;
  return { lo: n, hi: n };
}

const CUES = [
  [/lateral raise|side raise/i, ['Lead with your elbows, slight bend, no swinging', 'Raise to shoulder height, pause at the top, slow negative', 'Keep traps down — let the side delts do the work']],
  [/rear delt|face pull|reverse fly/i, ['Squeeze the rear delts for one second, no shrugging', 'Elbows high and back, control the return', 'Light and strict — feel the back of the shoulder']],
  [/shoulder press|overhead press|military/i, ['Brace your core, press straight up, no back arch', 'Full lockout at the top, slow negative down', 'Keep forearms vertical, control every rep']],
  [/curl/i, ['No swinging — elbows pinned, squeeze at the top', 'Slow negative, full stretch at the bottom', 'Keep wrists straight, curl with the biceps only']],
  [/pushdown|triceps|extension|skull|dip/i, ['Elbows locked in place, squeeze the triceps at lockout', 'Slow negative, full stretch, no shoulder movement', 'Control the return — do not let the weight pull you']],
  [/bench|chest press|fly|push.?up/i, ['Shoulder blades back and down, controlled negative', 'Touch the chest lightly, press up strong', 'Feet planted, keep the chest up throughout']],
  [/row/i, ['Pull to your stomach, squeeze shoulder blades together', 'Flat back, no jerking — slow negative', 'Lead with the elbows, feel the lats']],
  [/pulldown|pull.?up|chin/i, ['Chest up, pull elbows down to your ribs', 'Full stretch at the top, squeeze at the bottom', 'No swinging — control the negative']],
  [/deadlift|romanian|rdl/i, ['Hips back, flat back, bar close to your legs', 'Stand tall and squeeze glutes, do not lean back', 'Brace hard before every rep']],
  [/squat|leg press|hack/i, ['Knees track over toes, whole foot planted', 'Controlled down, drive up through mid-foot', 'Chest up, brace your core']],
  [/split squat|lunge/i, ['Start with the weaker leg, match reps on the other side', 'Torso tall, slow negative, knee tracks over toes', 'Push through the front heel']],
  [/leg extension/i, ['Squeeze quads hard at the top for one second', 'Slow negative, no kicking the weight up', 'Full lockout every rep']],
  [/leg curl|hamstring/i, ['Squeeze hamstrings at the top, slow negative', 'Hips down on the pad, control the return', 'Full stretch, no jerking']],
  [/calf/i, ['Full stretch at the bottom, pause, squeeze at the top', 'Slow reps — no bouncing', 'Straight knees, rise as high as you can']],
  [/crunch|leg raise|plank|core|abs/i, ['Exhale and squeeze the abs on every rep', 'Slow and controlled — no momentum', 'Keep lower back pressed down']],
  [/shrug/i, ['Straight up to your ears, pause, slow negative', 'No rolling the shoulders']],
];
const GENERIC = ['Controlled reps, slow negative, no swinging', 'Squeeze the muscle at the top of every rep', 'Perfect form — stop the set if form breaks'];

export function cueFor(exercise, setNo = 1) {
  const hit = CUES.find(([re]) => re.test(exercise || ''));
  const list = hit ? hit[1] : GENERIC;
  return list[(setNo - 1) % list.length];
}

const PRAISE = ['Strong set!', 'Great work!', 'Excellent!', 'That is the way!', 'Powerful!'];
const round25 = (w) => Math.max(0, Math.round(w / 2.5) * 2.5);

// entry: {exercise,setNo,reps,weightKg}; target: rep-range string of that set.
// Returns advice for the NEXT set of the same exercise.
export function nextSetAdvice(entry, target) {
  const { lo, hi } = parseRange(target);
  const w = +entry.weightKg || 0;
  const reps = +entry.reps || 0;
  const praise = PRAISE[(entry.setNo - 1) % PRAISE.length];
  let weightKg = w, targetReps = hi, why = '';

  if (w <= 0) { // bodyweight: adjust reps only
    if (reps >= hi + 2) { targetReps = reps + 1; why = 'bodyweight — add a rep'; }
    else if (reps < lo - 2) { targetReps = Math.max(1, reps); why = 'match that, clean form'; }
    else { targetReps = Math.min(hi, reps + 1); why = 'add one rep'; }
  } else if (reps >= hi + 3) {
    weightKg = round25(w * 1.1) > w ? round25(w * 1.1) : w + 2.5;
    targetReps = lo; why = `you smashed ${reps} reps — go heavier`;
  } else if (reps >= hi) {
    weightKg = w + (w >= 80 ? 5 : 2.5);
    targetReps = lo; why = 'top of the range hit — add weight';
  } else if (reps >= lo) {
    weightKg = w; targetReps = Math.min(hi, reps + 1); why = 'same weight, add a rep';
  } else if (reps >= lo - 2) {
    weightKg = w; targetReps = lo; why = 'same weight, fight for the range';
  } else {
    weightKg = Math.max(2.5, round25(w * 0.9) < w ? round25(w * 0.9) : w - 2.5);
    targetReps = lo; why = 'drop the weight, own the form';
  }
  return { weightKg, targetReps, why, praise, cue: cueFor(entry.exercise, entry.setNo + 1) };
}

export function speak(text, enabled) {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1.02; u.lang = 'en-IN';
    window.speechSynthesis.speak(u);
  } catch {}
}
export function stopSpeaking() {
  try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch {}
}
