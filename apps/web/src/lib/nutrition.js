// Trainer-feedback nutrition engine (pure, shared by client + server).
// Protein: trainer multipliers on muscle mass when known
//   moderate x1.0-1.2 · 4-5 days x1.5 · 6 days intense x2.0
// Unknown muscle mass: estimate lean mass from weight/body-fat, else a
// labelled weight-based estimate. Evidence sanity bounds (ACSM/ISSN-style
// 1.4-2.4 g/kg bodyweight for training goals) floor/cap the final target so
// a small skeletal-muscle reading never produces an unrealistically low goal.
import {normalizeSex,leanFraction,bmrConstant,sexLabel} from './gender';
export const INTENSITIES = {
  moderate: { label: 'Moderate', lo: 1.0, hi: 1.2, target: 1.1 },
  regular: { label: '4-5 days / week', lo: 1.5, hi: 1.5, target: 1.5 },
  intense: { label: '6 days intense', lo: 2.0, hi: 2.0, target: 2.0 },
};
const r1 = v => Math.round(v * 10) / 10;
export function intensityOf(p = {}) {
  if (INTENSITIES[p.trainingIntensity]) return p.trainingIntensity;
  const d = +p.gymDays || 4;
  return d >= 6 ? 'intense' : d >= 4 ? 'regular' : 'moderate';
}
export function proteinCalc(p = {}) {
  const weightKg = +p.weightKg || 0;
  const intensity = intensityOf(p);
  const m = INTENSITIES[intensity];
  let baseKg, baseLabel, estimated = false;
  const muscle = +p.muscleMassKg || 0;
  const bf = +p.bodyFatPct || 0;
  if (muscle > 0 && muscle < weightKg) {
    baseKg = muscle; baseLabel = `your muscle mass ${r1(muscle)} kg`;
  } else if (bf > 2 && bf < 60) {
    baseKg = weightKg * (1 - bf / 100); estimated = true;
    baseLabel = `estimated lean mass ${r1(baseKg)} kg (${weightKg} kg at ${bf}% body fat)`;
  } else {
    const sex=normalizeSex(p.sex); const frac=leanFraction(sex);
    baseKg = weightKg * frac; estimated = true;
    baseLabel = `estimated lean mass ${r1(baseKg)} kg (about ${Math.round(frac*100)}% of ${weightKg} kg${sex?` for ${sexLabel(sex).toLowerCase()} lifters`:''} — add muscle mass or body fat % in Plan for a tighter number)`;
  }
  const rangeLo = Math.round(baseKg * m.lo), rangeHi = Math.round(baseKg * m.hi);
  const trainerTarget = Math.round(baseKg * m.target);
  const floorPerKg = p.goal === 'fat-loss' ? 1.6 : p.goal === 'maintain' ? 1.0 : intensity === 'intense' ? 1.6 : intensity === 'regular' ? 1.4 : 1.2;
  const floor = Math.round(weightKg * floorPerKg);
  const cap = Math.round(weightKg * 2.4);
  const target = Math.min(cap, Math.max(floor, trainerTarget));
  const bounded = target !== trainerTarget
    ? (trainerTarget < floor
      ? `Trainer maths gives ${trainerTarget}g, below the evidence floor of ${floorPerKg} g/kg bodyweight (${floor}g) for your goal, so we use ${target}g — muscle readings from scales usually count skeletal muscle only, which understates what you need.`
      : `Trainer maths gives ${trainerTarget}g, above the evidence cap of 2.4 g/kg bodyweight (${cap}g), so we use ${target}g — more than that has not been shown to build extra muscle.`)
    : null;
  return {
    intensity, intensityLabel: m.label, multiplier: m.target,
    multiplierLabel: m.lo === m.hi ? `x${m.target.toFixed(1)}` : `x${m.lo.toFixed(1)}-${m.hi.toFixed(1)}`,
    baseKg: r1(baseKg), baseLabel, estimated,
    rangeLo, rangeHi, trainerTarget, floor, cap, target, bounded,
    formula: `${r1(baseKg)} kg ${estimated ? '(estimate) ' : ''}${m.lo === m.hi ? `x ${m.target.toFixed(1)}` : `x ${m.lo.toFixed(1)}-${m.hi.toFixed(1)}`} = ${rangeLo === rangeHi ? `${trainerTarget}g` : `${rangeLo}-${rangeHi}g, target ${trainerTarget}g`}${bounded ? `, adjusted to ${target}g by evidence bounds` : ''}`,
  };
}
export function computeTargets(p = {}) {
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + bmrConstant(normalizeSex(p.sex));
  const activity = intensityOf(p) === 'intense' || p.gymDays >= 5 ? 1.65 : p.gymDays >= 3 ? 1.55 : 1.4;
  const tdee = bmr * activity;
  const calories = Math.round(p.goal === 'muscle-gain' ? tdee + 300 : p.goal === 'fat-loss' ? tdee - 450 : tdee);
  const protein = proteinCalc(p);
  const fatG = Math.round(p.weightKg * 0.8);
  const carbsG = Math.max(Math.round(p.weightKg * 2), Math.round((calories - protein.target * 4 - fatG * 9) / 4));
  const waterMl = Math.round(p.weightKg * 40 / 250) * 250;
  const formula = {
    version: 1, savedAt: new Date().toISOString(),
    protein, calories: { bmr: Math.round(bmr), activity, tdee: Math.round(tdee), adjustment: p.goal === 'muscle-gain' ? '+300 surplus for muscle gain' : p.goal === 'fat-loss' ? '-450 deficit for fat loss' : 'maintenance', target: calories },
    carbs: { fatG, target: carbsG, formula: `(${calories} kcal - protein ${protein.target}g x4 - fat ~${fatG}g x9) / 4 = ${carbsG}g` },
    water: { target: waterMl, formula: `${p.weightKg} kg x 40 ml = ${waterMl} ml` },
    note: 'Trainer multipliers on muscle/lean mass, kept inside evidence bounds (see Sources). Estimates are labelled.', sex: normalizeSex(p.sex),
  };
  return { calories, proteinG: protein.target, carbsG, waterMl, formula };
}
// Display targets for an existing profile WITHOUT changing saved values:
// carbs/formula may be absent on profiles saved before this upgrade.
export function displayTargets(profile) {
  if (!profile) return null;
  const est = computeTargets(profile);
  return {
    calories: profile.calories, proteinG: profile.proteinG, waterMl: profile.waterMl,
    carbsG: profile.carbsG ?? est.carbsG, carbsEstimated: profile.carbsG == null,
    formula: profile.proteinFormula || profile.plan?.explanations || null,
    estimate: est,
  };
}
export function whyProtein(profile) {
  const d = displayTargets(profile); const f = d.formula?.protein;
  if (f) return { title: 'Why this protein target?', lines: [
    `Your target: ${d.proteinG}g/day.`,
    `Trainer rule: ${f.baseLabel} ${f.multiplierLabel} for ${f.intensityLabel.toLowerCase()} training.`,
    `Maths: ${f.formula}.`,
    ...(f.bounded ? [f.bounded] : []),
    'Trainer view: protein is the building material — hit it daily, spread over 3-4 meals, and let training + total calories do the rest. More than the target does not build extra muscle.',
  ] };
  const e = d.estimate.formula.protein;
  return { title: 'Why this protein target?', lines: [
    `Your saved target is ${d.proteinG}g/day — it stays as saved until you re-save your Plan.`,
    `Estimate with trainer rules: ${e.baseLabel} ${e.multiplierLabel} (${e.intensityLabel}) = ${e.formula}.`,
    'Add muscle mass / body fat % in Plan (optional) and save to recalculate from your real numbers.',
  ] };
}
export function whyCalories(profile) {
  const d = displayTargets(profile); const f = d.formula?.calories || d.estimate.formula.calories;
  return { title: 'Why these calories?', lines: [
    `Your target: ${d.calories} kcal/day${d.formula ? '' : ' (saved value; breakdown below is an estimate from your saved stats)'}.`,
    `Resting burn (Mifflin-St Jeor${profile.sex?`, ${sexLabel(normalizeSex(profile.sex)).toLowerCase()} formula`:''}): about ${f.bmr} kcal. With training activity x${f.activity}, daily burn is about ${f.tdee} kcal.`,
    `Goal adjustment: ${f.adjustment}.`,
    'Trainer view: gain slowly (about 0.25-0.5 kg/week) so most of it is muscle, not fat. If weight is flat for 2 weeks, add ~200 kcal; if it jumps fast, trim ~200.',
  ] };
}
export function whyCarbs(profile) {
  const d = displayTargets(profile); const f = d.formula?.carbs || d.estimate.formula.carbs;
  return { title: 'Why these carbs?', lines: [
    `Your target: ${d.carbsG}g/day${d.carbsEstimated ? ' (estimate — save your Plan to store it)' : ''}.`,
    `Maths: ${f.formula}. Fat is kept around ${f.fatG}g so hormones and joints stay happy; the rest of your calories fuel training as carbs.`,
    'Trainer view: carbs are gym fuel. Put more of them around your workout (pre/post) and you will feel the difference in strength and pumps.',
  ] };
}
export const WATER_LIMITS = { singleMaxMl: 1000, dailyHardMaxMl: 6000 };
export function waterThresholds(targetMl) {
  const target = Math.max(1000, +targetMl || 3000);
  return {
    targetMl: target,
    // Soft alert: meaningfully above target. Strong: far above target.
    softMl: Math.min(5000, Math.max(target + 500, Math.round(target * 1.25))),
    strongMl: Math.min(5500, Math.max(4500, Math.round(target * 1.5))),
    hardMl: WATER_LIMITS.dailyHardMaxMl,
    singleMaxMl: WATER_LIMITS.singleMaxMl,
  };
}
export function waterWarning(totalMl, targetMl) {
  const t = waterThresholds(targetMl);
  if (totalMl >= t.hardMl) return { level: 'hard', ...t, text: `⛔ ${(totalMl/1000).toFixed(2)}L today — daily safety cap reached. Do not force more water.` };
  if (totalMl >= t.strongMl) return { level: 'strong', ...t, text: `⚠️ ${(totalMl/1000).toFixed(2)}L is well above your ${(t.targetMl/1000).toFixed(1)}L target — more is not better. Tap why` };
  if (totalMl >= t.softMl) return { level: 'soft', ...t, text: `💧 Above your water target (${(totalMl/1000).toFixed(2)}L vs ${(t.targetMl/1000).toFixed(1)}L) — sip to thirst, don't force it. Tap why` };
  return null;
}
export function whyWater(profile) {
  const d = displayTargets(profile); const f = d.formula?.water || d.estimate.formula.water;
  const t = waterThresholds(d.waterMl);
  return { title: 'Why this much water?', lines: [
    `Your target: ${(d.waterMl / 1000).toFixed(1)}L/day.`,
    `Maths: ${f.formula} (about 40 ml per kg bodyweight for someone training hard, more on hot days).`,
    'Trainer view: even mild dehydration drops strength and makes joints feel worse. Sip through the day; pale-yellow urine is the simple check.',
    `Upper side matters too: we alert above ${(t.softMl/1000).toFixed(1)}L, warn strongly above ${(t.strongMl/1000).toFixed(1)}L, and cap logging at ${(t.hardMl/1000).toFixed(0)}L/day. Drinking far beyond need — especially fast, roughly over 1L/hour — can dilute blood sodium (hyponatremia), causing headache, nausea or confusion in severe cases.`,
    'Heat, long training and heavy sweating can justify more, spread out with food/electrolytes. Drink to thirst rather than forcing a number. If you feel unwell, confused, vomit, or have a severe headache after drinking a lot, seek medical advice promptly.',
  ] };
}
// One-line warnings only when far above target.
export function foodWarnings({ protein = 0, carbs = null }, profile) {
  const d = displayTargets(profile); if (!d) return [];
  const out = [];
  if (protein > d.proteinG * 1.3 && protein - d.proteinG >= 30) out.push({
    kind: 'protein', text: `⚠️ Protein is well above target (${protein}g vs ${d.proteinG}g) — tap why`,
    why: { title: 'Protein well above target', lines: [
      `You are at ${protein}g vs a ${d.proteinG}g target today.`,
      'Extra protein beyond your target does not build extra muscle — the surplus is mostly burned as expensive calories, and it can crowd out the carbs that fuel your training.',
      'Very high protein loads are also extra work for the body to process, and caution is sensible as we get older or if you have any kidney/health concern — that is a question for your doctor, not a diagnosis. For healthy lifters the main point is simple: hit the target, then spend remaining calories on carbs and fats you enjoy.',
    ] } });
  if (carbs != null && carbs > d.carbsG * 1.3 && carbs - d.carbsG >= 50) out.push({
    kind: 'carbs', text: `⚠️ Carbs are well above target (${carbs}g vs ${d.carbsG}g) — tap why`,
    why: { title: 'Carbs well above target', lines: [
      `You are at ${carbs}g vs a ${d.carbsG}g target today.`,
      'Carbs first refill muscle glycogen (your training fuel). Once stores are full, a sustained surplus is stored as body fat — that is how a bulk quietly becomes a fat gain.',
      'One high day is fine, especially after a hard leg session. If it is most days, trim portions of rice/roti at one meal rather than cutting protein.',
    ] } });
  return out;
}
// Return-after-break / joint-pain guidance for the guided workout.
export function gentlerPlan(profile) {
  if (!profile) return null;
  const days = profile.daysSinceLastWorkout;
  const pain = profile.jointPainToday && profile.jointPainToday !== 'none' ? profile.jointPainToday : null;
  const returning = !!profile.returningAfterBreak || (days != null && days >= 7);
  if (!returning && !pain) return null;
  const factor = pain || (days != null && days >= 14) ? 0.7 : 0.8;
  const reasons = [];
  if (returning) reasons.push(days != null ? `returning after ${days} days away` : 'returning after a break');
  if (pain) reasons.push(`${pain} pain today`);
  return {
    factor, pain, days: days ?? null,
    headline: `Gentler start suggested (${reasons.join(' · ')}) — isolation/warm-up first, start ~${Math.round((1 - factor) * 100)}% lighter. Your call, nothing is blocked.`,
    why: { title: 'Why a gentler start?', lines: [
      `You told us: ${reasons.join(', ')}.`,
      'After time away, tendons, joints and coordination lag behind muscle memory — the weight feels familiar before the tissues are ready. Starting with isolation/warm-up work pumps blood into the joint, rehearses the movement, and tells you honestly how today feels.',
      `Starting weights are suggested about ${Math.round((1 - factor) * 100)}% lighter than your usual recommendation. If set 1 feels easy and pain-free, add weight set by set — you will be back to normal loads within a session or two, without the soreness or setback.`,
      ...(pain ? [`For ${pain} pain: keep range of motion comfortable, prefer machines/cables, and stop any exercise that causes sharp pain. This is general training guidance, not medical advice — persistent pain deserves a doctor/physio check.`] : []),
    ] },
  };
}
const ISOLATION = /curl|extension|lateral|fly|raise|pushdown|face pull|calf|crunch|leg extension|leg curl|pec deck|kickback/i;
export function gentlerOrder(exercises) {
  const iso = exercises.filter(e => ISOLATION.test(e.name));
  const rest = exercises.filter(e => !ISOLATION.test(e.name));
  return iso.length && rest.length ? [...iso, ...rest] : exercises;
}
