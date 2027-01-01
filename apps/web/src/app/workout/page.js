'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import ExerciseDemo from '../../components/ExerciseDemo';
import MarkdownText from '../../components/MarkdownText';
import Why from '../../components/Why';
import Skeleton from '../../components/Skeleton';
import {cachedJson} from '../../lib/clientCache';
import { gentlerPlan, gentlerOrder } from '../../lib/nutrition';
import { PROGRAMS, SOURCES, exerciseRef } from '../../lib/references';
import { BODY_PARTS, bodyPartStats } from '../../lib/bodyParts';
import { adjustExercises, genderNote, startingWeight } from '../../lib/gender';
import { cueFor, nextSetAdvice, parseRange, speak, stopSpeaking, listVoices, startLine, restLine, restOverLine, finishLine, loggedLine } from '../../lib/coach';

function targetReps(range) { const { lo, hi } = parseRange(range); return Math.round((lo + hi) / 2); }
const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const PRESETS = [
  { title: 'Arms + Shoulders + Core', exercises: [
    { name: 'Seated Dumbbell Shoulder Press', sets: 4, reps: '8-12', restSec: 90 },
    { name: 'Lateral Raise', sets: 4, reps: '12-15', restSec: 60 },
    { name: 'Rear Delt Fly', sets: 3, reps: '12-15', restSec: 60 },
    { name: 'Barbell Curl', sets: 3, reps: '8-12', restSec: 90 },
    { name: 'Cable Triceps Pushdown', sets: 3, reps: '10-15', restSec: 60 },
    { name: 'Incline Dumbbell Curl', sets: 3, reps: '10-12', restSec: 60 },
    { name: 'Overhead Cable Extension', sets: 3, reps: '10-15', restSec: 60 },
    { name: 'Hammer Curl', sets: 2, reps: '10-12', restSec: 60 },
    { name: 'Cable Crunch', sets: 3, reps: '12-15', restSec: 60 },
    { name: 'Hanging Leg Raise', sets: 3, reps: '10-15', restSec: 60 },
  ]},
  { title: 'Push', exercises: [
    { name: 'Bench Press', sets: 4, reps: '6-10', restSec: 120 },
    { name: 'Seated Dumbbell Shoulder Press', sets: 3, reps: '8-12', restSec: 90 },
    { name: 'Incline Dumbbell Press', sets: 3, reps: '8-12', restSec: 90 },
    { name: 'Lateral Raise', sets: 3, reps: '12-15', restSec: 60 },
    { name: 'Cable Triceps Pushdown', sets: 3, reps: '10-15', restSec: 60 },
  ]},
  { title: 'Pull', exercises: [
    { name: 'Lat Pulldown', sets: 4, reps: '8-12', restSec: 90 },
    { name: 'Barbell Bent-Over Row', sets: 4, reps: '8-12', restSec: 90 },
    { name: 'Seated Cable Row', sets: 3, reps: '10-15', restSec: 75 },
    { name: 'Face Pull', sets: 3, reps: '12-15', restSec: 60 },
    { name: 'Barbell Curl', sets: 3, reps: '8-12', restSec: 75 },
  ]},
  { title: 'Legs + Calves', exercises: [
    { name: 'Barbell Back Squat', sets: 4, reps: '6-10', restSec: 150 },
    { name: 'Romanian Deadlift', sets: 3, reps: '8-12', restSec: 120 },
    { name: 'Leg Press', sets: 3, reps: '10-15', restSec: 90 },
    { name: 'Leg Extension', sets: 3, reps: '12-15', restSec: 60 },
    { name: 'Leg Curl', sets: 3, reps: '10-15', restSec: 60 },
    { name: 'Standing Calf Raise', sets: 4, reps: '10-15', restSec: 60 },
  ]},
];

export default function Workout() {
  const [planDay, setPlanDay] = useState(null);
  const [day, setDay] = useState(null);
  const [history, setHistory] = useState({});
  const [prs, setPrs] = useState({});
  const [recs, setRecs] = useState({});
  const [sessions, setSessions] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [adjustments, setAdjustments] = useState({});
  const [phase, setPhase] = useState('ready');
  const [step, setStep] = useState(0);
  const [logged, setLogged] = useState([]);
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');
  const [timer, setTimer] = useState(0);
  const [restTotal, setRestTotal] = useState(90);
  const [startedAt, setStartedAt] = useState(null);
  const [summary, setSummary] = useState(null);
  const [msg, setMsg] = useState('');
  const [voice, setVoice] = useState(true);
  const [voiceName, setVoiceName] = useState('');
  const [voices, setVoices] = useState([]);
  const [feedback, setFeedback] = useState(null); // 'dropped' | 'easy'
  const [coach, setCoach] = useState(null);
  const [profile, setProfile] = useState(null);
  const [customInfo, setCustomInfo] = useState(null); // {programName, rest} when active custom program drives today
  const [gentlerApplied, setGentlerApplied] = useState(false);
  const [picker, setPicker] = useState(false);
  const [chosen, setChosen] = useState(null); // body-part title when a one-off session is loaded
  const [todayDay, setTodayDay] = useState(null);
  const origExercises = useRef(null);
  const gentle = gentlerPlan(profile);
  const iv = useRef(null);
  const voiceRef = useRef(true);
  const voiceNameRef = useRef('');
  const stateRef = useRef({});
  stateRef.current = { logged, step };
  const say = text => speak(text, voiceRef.current, voiceNameRef.current || undefined);

  const steps = useMemo(() => {
    if (!day) return [];
    const out = [];
    day.exercises.forEach((e, ei) => {
      for (let s = 1; s <= e.sets; s++)
        out.push({ exercise: e.name, exerciseIdx: ei, setNo: s, setsTotal: e.sets, target: e.reps, restSec: e.restSec, startWeightKg: e.startWeightKg || 0, muscle: e.muscle || '' });
    });
    return out;
  }, [day]);
  const cur = steps[step];
  const next = steps[step + 1];

  useEffect(() => {
    try {
      const v = localStorage.getItem('ft-voice'); if (v !== null) { setVoice(v === '1'); voiceRef.current = v === '1'; }
      const vn = localStorage.getItem('ft-voice-name') || ''; setVoiceName(vn); voiceNameRef.current = vn;
    } catch {}
    const loadVoices = () => setVoices(listVoices().filter(v => /^en/i.test(v.lang)));
    loadVoices();
    try { window.speechSynthesis && (window.speechSynthesis.onvoiceschanged = loadVoices); } catch {}
    cachedJson('/api/dashboard').then(j => {
      if (j.error) return location.href = '/';
      if (!j.profile) return location.href = '/onboarding';
      const d = j.profile.plan.workout[new Date().getDay() % j.profile.plan.workout.length];
      setPlanDay(d);
      const weekday = ((new Date().getDay() + 6) % 7) + 1;
      const customDay = (j.customProgram?.days || []).find(x => x.weekday === weekday);
      if (j.customProgram && customDay && !customDay.isRest && (customDay.exercises || []).length) {
        setDay({ title: customDay.title || j.customProgram.name, exercises: customDay.exercises });
        setCustomInfo({ programName: j.customProgram.name, rest: false });
      } else if (j.customProgram && customDay && customDay.isRest) {
        setDay(d); setCustomInfo({ programName: j.customProgram.name, rest: true });
      } else setDay(d);
      setProfile(j.profile); setPrs(j.prs || {}); setRecs(j.recommendations || {}); setSessions(j.sessions || []);
      const h = {};
      (j.sessions || []).forEach(s => s.sets.forEach(x => {
        const k = `${x.exercise}#${x.setNo}`;
        if (!h[k]) h[k] = { weightKg: x.weightKg, reps: x.reps };
      }));
      setHistory(h);
    });
    cachedJson('/api/templates').then(j => setTemplates(j.templates || [])).catch(() => {});
    cachedJson('/api/adjustments').then(j => setAdjustments(j.adjustments || {})).catch(() => {});
  }, []);
  useEffect(() => () => { clearInterval(iv.current); stopSpeaking(); }, []);
  useEffect(() => { try { if (new URLSearchParams(location.search).get('choose') === '1') setPicker(true); } catch {} }, []);
  useEffect(() => { if (day && !todayDay && !chosen) setTodayDay(day); }, [day, todayDay, chosen]);

  function toggleVoice() {
    const v = !voice;
    setVoice(v); voiceRef.current = v;
    try { localStorage.setItem('ft-voice', v ? '1' : '0'); } catch {}
    if (!v) stopSpeaking(); else say('Voice coaching on. I will guide you set by set.');
  }
  function chooseVoice(name) {
    setVoiceName(name); voiceNameRef.current = name;
    try { localStorage.setItem('ft-voice-name', name); } catch {}
    if (voiceRef.current) speak('Hello, I am your coach. Controlled reps, slow negative, no swinging. Let us go.', true, name || undefined);
  }

  async function saveTemplate(t) {
    const res = await fetch('/api/templates', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(t) });
    const j = await res.json();
    if (j.template) {
      setTemplates(prev => [j.template, ...prev.filter(x => x.title !== j.template.title)]);
      setMsg(`Saved “${j.template.title}” — reopen it anytime from your saved workouts.`);
      return j.template;
    }
    setMsg(j.error || 'Could not save workout');
  }
  async function deleteTemplate(id) {
    await fetch('/api/templates', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
    setTemplates(prev => prev.filter(t => t.id !== id));
  }
  function repeatSession(s) {
    const byEx = {};
    s.sets.forEach(x => { (byEx[x.exercise] = byEx[x.exercise] || []).push(x); });
    setDay({ title: s.title, exercises: Object.entries(byEx).map(([name, sets]) => ({
      name, sets: sets.length, reps: `${Math.max(1, Math.min(...sets.map(x => x.reps)))}-${Math.max(...sets.map(x => x.reps))}`,
      restSec: sets[0].restSec || 90,
    })) });
    setChosen(null); setPhase('ready'); setMsg(`Repeating “${s.title}” — weights adjust from your last record and any drops.`);
  }
  function postAdjustment(exercise, delta, reason) {
    if (!delta) return;
    setAdjustments(prev => ({ ...prev, [exercise]: { factor: Math.min(1.3, Math.max(0.7, (prev[exercise]?.factor || 1) + delta)), reason } }));
    fetch('/api/adjustments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ exercise, delta, reason }) }).catch(() => {});
  }

  function instructionFor(st, advice) {
    if (advice) return { weightKg: advice.weightKg, targetReps: advice.targetReps, why: advice.why, cue: advice.cue };
    const last = history[`${st.exercise}#${st.setNo}`] || history[`${st.exercise}#1`];
    const rec = recs[st.exercise];
    const adj = adjustments[st.exercise];
    const starter = (!rec && !(last && last.weightKg) && !st.startWeightKg) ? startingWeight(st.exercise, profile) : null;
    let w = rec ? rec.weightKg : (last && last.weightKg ? last.weightKg : (st.startWeightKg || (starter ? starter.weightKg : '')));
    let why = rec ? rec.why : (last ? `last time ${last.weightKg} kg × ${last.reps}` : (st.startWeightKg ? `your program starting weight ${st.startWeightKg} kg — history takes over after you log it` : (starter ? starter.why : 'first time — pick a weight you can control, 1–2 reps in reserve')));
    // Template exercises may not be in plan recommendations: apply stored condition directly.
    if (!rec && w && adj && Math.abs(adj.factor - 1) > 0.001) {
      w = Math.max(2.5, Math.round(w * adj.factor / 2.5) * 2.5);
      why = (adj.factor < 1 ? 'dropped last time — starting lighter. ' : 'strong last time — starting heavier. ') + (adj.reason || why);
    }
    if (gentle && w && st.setNo === 1) {
      const lighter = Math.max(2.5, Math.round(w * gentle.factor / 2.5) * 2.5);
      if (lighter < w) { why = `gentler start (${gentle.pain ? gentle.pain + ' pain today' : 'returning after a break'}): ${lighter} kg instead of ${w} kg — add weight if it feels easy. ` + why; w = lighter; }
    }
    return { weightKg: w, targetReps: targetReps(st.target), why, cue: cueFor(st.exercise, st.setNo) };
  }
  function applyInstruction(st, advice) {
    const ins = instructionFor(st, advice);
    setCoach(ins);
    setWeight(ins.weightKg === '' ? '' : String(ins.weightKg));
    setReps(String(ins.targetReps));
    return ins;
  }

  function choosePart(part) {
    const tuned = adjustExercises(part.exercises, profile?.sex, part.title);
    origExercises.current = tuned;
    if (gentle) { setDay({ title: part.title, exercises: gentlerOrder(tuned) }); setGentlerApplied(true); }
    else { setDay({ title: part.title, exercises: tuned }); setGentlerApplied(false); }
    setChosen(part.title); setPicker(false); setPhase('ready');
    setMsg(gentle ? `${part.title} loaded with gentler order (isolation first). Your saved plan is untouched — this is just for today.` : `${part.title} loaded for today. Your saved plan/program is untouched.`);
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch {}
  }
  function backToToday() {
    if (todayDay) setDay(todayDay);
    setChosen(null); setGentlerApplied(false); setMsg('Back to today\'s planned workout.');
  }
  function start() {
    setLogged([]); setStep(0); setStartedAt(Date.now()); setSummary(null); setMsg(''); setFeedback(null);
    if (steps[0]) { const ins = applyInstruction(steps[0], null); say(startLine(day.title, steps[0], ins)); }
    setPhase('active');
  }
  function startRest(sec, advice, entry) {
    setRestTotal(sec); setTimer(sec); setPhase('rest'); clearInterval(iv.current);
    if (next) {
      const ins = instructionFor(next, advice);
      setCoach(ins);
      say(restLine(sec, next, ins, entry, advice));
    }
    iv.current = setInterval(() => setTimer(t => {
      if (t <= 1) {
        clearInterval(iv.current);
        try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch {}
        advance(advice);
        return 0;
      }
      if (t === 11) say('Ten seconds. Get ready, shake it out.');
      return t - 1;
    }), 1000);
  }
  function advance(advice) {
    clearInterval(iv.current); setTimer(0);
    const { logged: lg, step: st } = stateRef.current;
    const nxt = steps[st + 1];
    if (nxt) {
      setStep(st + 1); setFeedback(null);
      const ins = applyInstruction(nxt, advice || null);
      say(restOverLine(nxt, ins));
      setPhase('active');
    } else finish(lg);
  }
  function logSet() {
    if (!cur) return;
    const entry = { exercise: cur.exercise, setNo: cur.setNo, reps: +reps || 0, weightKg: +weight || 0, restSec: cur.restSec };
    if (entry.reps <= 0) { setMsg('Enter reps done first'); return; }
    setMsg('');
    const all = [...logged, entry];
    setLogged(all);
    stateRef.current = { logged: all, step };
    const prev = [...logged].reverse().find(x => x.exercise === cur.exercise) || null;
    const sameExercise = next && next.exerciseIdx === cur.exerciseIdx;
    const advice = nextSetAdvice(entry, cur.target, prev, feedback);
    // Conditions persist even on the last set of an exercise: future sessions adjust.
    postAdjustment(entry.exercise, advice.futureFactorDelta, advice.why);
    setFeedback(null);
    if (sameExercise) setMsg(`${loggedLine(entry, advice)} Next set ${advice.weightKg} kg × ${advice.targetReps} — ${advice.why}.`);
    else if (next) setMsg(`${loggedLine(entry, advice)} ${entry.exercise} done. ${advice.why}.`);
    if (next) startRest(cur.restSec, sameExercise ? advice : null, entry);
    else { say(finishLine()); finish(all); }
  }
  // Rest-screen quick adjust: immediately change the upcoming set + future.
  function restAdjust(kind) {
    if (!next || !coach) return;
    const delta = kind === 'dropped' ? -0.05 : 0.05;
    const w = coach.weightKg ? Math.max(2.5, Math.round(coach.weightKg * (kind === 'dropped' ? 0.9 : 1.1) / 2.5) * 2.5) : coach.weightKg;
    const why = kind === 'dropped' ? 'too heavy — dropped the next set weight, future start adjusted down' : 'too easy — raised the next set weight, future start adjusted up';
    const ins = { ...coach, weightKg: w, why };
    setCoach(ins); setMsg(why);
    postAdjustment(next.exercise, delta, why);
    say(kind === 'dropped' ? `No problem, we adjust. Next set lighter: ${w} kilos. Clean form first.` : `Love it. Going heavier next set: ${w} kilos.`);
  }
  function skipExercise() {
    if (!cur) return;
    const idx = steps.findIndex((s, i) => i > step && s.exerciseIdx !== cur.exerciseIdx);
    clearInterval(iv.current); setTimer(0);
    if (idx === -1) finish(logged);
    else { setStep(idx); const ins = applyInstruction(steps[idx], null); say(`Skipped, no problem. ${restOverLine(steps[idx], ins)}`); setPhase('active'); }
  }
  async function finish(all) {
    clearInterval(iv.current); setTimer(0);
    if (!all.length) { setPhase('ready'); setMsg('No sets logged yet'); return; }
    setPhase('saving');
    const durationMin = startedAt ? Math.max(1, Math.round((Date.now() - startedAt) / 60000)) : 0;
    const res = await fetch('/api/workouts', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: day.title, durationMin, sets: all }),
    });
    const j = await res.json();
    if (!res.ok) { setMsg(j.error || 'Save failed — tap Finish to retry'); setPhase('active'); return; }
    const volume = all.reduce((a, s) => a + s.reps * s.weightKg, 0);
    const newPrs = all.filter(s => s.weightKg > 0 && s.weightKg > (prs[s.exercise] || 0))
      .filter((s, i, a) => a.findIndex(x => x.exercise === s.exercise) === i)
      .map(s => ({ exercise: s.exercise, weightKg: Math.max(...all.filter(x => x.exercise === s.exercise).map(x => x.weightKg)) }));
    setSummary({ sets: all.length, exercises: new Set(all.map(s => s.exercise)).size, volume, durationMin, newPrs, all, insight: j.insight, insightSource: j.insightSource, similarCount: j.similarCount });
    setPhase('done');
  }

  const voiceBtn = (
    <button className="ghost" onClick={toggleVoice} aria-label="Toggle voice coaching" style={{ minHeight: 48, padding: '10px 18px', fontSize: 16 }}>
      {voice ? '🔊 Voice coach ON' : '🔇 Voice coach OFF'}
    </button>
  );
  const voicePicker = voices.length > 1 && (
    <label className="muted" style={{ display: 'block', textAlign: 'center', margin: '6px 0' }}>Coach voice{' '}
      <select value={voiceName} onChange={e => chooseVoice(e.target.value)} style={{ minHeight: 44, maxWidth: '90%' }}>
        <option value="">Best natural voice (auto)</option>
        {voices.map(v => <option key={v.name} value={v.name}>{v.name} ({v.lang})</option>)}
      </select>
    </label>
  );

  if (!day) return <Skeleton title="Workout"/>;

  if (phase === 'ready' && picker) return (
    <div>
      <p className="eyebrow" style={{ marginBottom: 0 }}>Train something else today</p>
      <h1 style={{ marginTop: 4 }}>Choose <em>body part</em></h1>
      <p className="muted">Pick what you want to hit — like Back + Biceps today. We load the exercises, your coach guides every set, and your saved plan/program stays exactly as it is.</p>
      <div className="partgrid">
        {BODY_PARTS.map(part => { const st = bodyPartStats({ ...part, exercises: adjustExercises(part.exercises, profile?.sex, part.title) }); return (
          <button key={part.id} className="partcard" onClick={() => choosePart(part)}>
            <span className="particon" aria-hidden="true">{part.icon}</span>
            <b>{part.title}</b>
            <span className="muted">{part.focus}</span>
            <span className="partmeta">{st.exercises} exercises · {st.sets} sets · ~{st.mins} min</span>
          </button>); })}
      </div>
      <button className="ghost bigbtn" onClick={() => setPicker(false)}>← Back to {chosen || (todayDay ? todayDay.title : 'today\'s workout')}</button>
    </div>);

  if (phase === 'ready') return (
    <div>
      <h1>{day.title}</h1>
      {customInfo && <div className="card" style={{ padding: '12px 18px' }}>
        <p style={{ margin: '4px 0' }}>{customInfo.rest
          ? <>🌙 <b>Rest day</b> in your program “{customInfo.programName}”. Below is your generated plan if you still want to train — your choice.</>
          : <>🗓️ Today from your program <b>“{customInfo.programName}”</b> — coach follows your exercises, sets, reps and rest.</>}
          {' '}<a href="/program">Edit my program</a></p>
      </div>}
      {!customInfo && <p className="muted">Want your own week? <a href="/program">Build My Program 🗓️</a> — your days, your exercises.</p>}
      <p className="muted">Your coach will talk you through it set by set — what to do, what weight, how many reps, form cues, and rest. If reps drop or a set feels too heavy, the next set and your future starting weight adjust automatically.</p>
      {gentle && <div className="card" style={{ padding: '14px 18px' }}>
        <p style={{ margin: '4px 0' }}><b>{gentle.headline}</b><Why content={gentle.why} /></p>
        <div className="row">
          {!gentlerApplied
            ? <button className="ghost" style={{ minHeight: 48 }} onClick={() => { origExercises.current = day.exercises; setDay({ ...day, exercises: gentlerOrder(day.exercises) }); setGentlerApplied(true); setMsg('Gentler order on — isolation/warm-up first. Starting weights are suggested lighter; adjust freely.'); }}>Use gentler order</button>
            : <button className="ghost" style={{ minHeight: 48 }} onClick={() => { if (origExercises.current) setDay({ ...day, exercises: origExercises.current }); setGentlerApplied(false); setMsg('Back to the original order.'); }}>Keep original order</button>}
        </div>
      </div>}
      {genderNote(profile) && <div className="card" style={{ padding: '12px 18px' }}><p style={{ margin: '4px 0' }}>{genderNote(profile).headline}<Why content={genderNote(profile).why} /></p></div>}
      {profile && !profile.sex && <p className="muted">Optional: add sex in <a href="/onboarding">Plan</a> for tuned reps, rests and first-time starting weights. Nothing is locked either way.</p>}
      <div className="card">{day.exercises.map((e, i) => (
        <p key={e.name + i}><b>{i + 1}. {e.name}</b> <span className="muted">{e.sets} sets × {e.reps} reps · rest {e.restSec}s{prs[e.name] ? ` · PR ${prs[e.name]} kg` : ''}{recs[e.name] ? ` · Start ${recs[e.name].weightKg} kg` : ''}{adjustments[e.name] && Math.abs(adjustments[e.name].factor - 1) > 0.001 ? ` · ${adjustments[e.name].factor < 1 ? 'starting lighter (dropped last time)' : 'starting heavier (strong last time)'}` : ''}</span><br /><span className="muted">🎯 {cueFor(e.name, 1)} · Muscles: {exerciseRef(e.name).muscles}</span><br /><a href={exerciseRef(e.name).youtube} target="_blank" rel="noreferrer">▶ Form video search</a> <span className="muted">({exerciseRef(e.name).youtubeLabel})</span> · <a href="/sources">Trusted sources</a></p>
      ))}
        <p className="muted">{steps.length} sets total
          <Why label="Why this order?" content={{ title: 'Why this exercise order?', lines: [gentlerApplied ? 'Gentler order is on: isolation/warm-up movements first to pump blood into the joints and rehearse the pattern before heavy compounds — ideal when returning after a break or training around pain.' : 'Big compound lifts first while you are fresh — they need the most strength and focus and drive most progress. Isolation work follows, when the muscle is warm and controlled lighter weights are exactly right.', 'You can reorder anytime by choosing a different program/template — order is a suggestion, not a rule.'] }} />
          <Why label="Why these weights?" content={{ title: 'Why these starting weights?', lines: ['Starting weights come from the average of your last 3 working sets for each exercise, adjusted for reps: hit the top of the rep range and you earn +2.5 kg (lower body +5 kg); fall short or drop a set and the next start goes lighter automatically.', ...(gentle ? [`Today a gentler start is also suggested (about ${Math.round((1 - gentle.factor) * 100)}% lighter on first sets) because ${gentle.pain ? 'you reported ' + gentle.pain + ' pain' : 'you are returning after a break'}. Tap the Why? on the banner above for the full reasoning.`] : []), 'First time on an exercise? If you added sex in Plan, the app suggests a conservative starting estimate from your bodyweight and experience; otherwise pick a weight you can control with 1-2 reps in reserve. Your logged history replaces estimates from the next session.'] }} />
        </p></div>
      {msg && <p>{msg}</p>}
      <div className="row" style={{ justifyContent: 'center', margin: '8px 0' }}>{voiceBtn}</div>
      {voicePicker}
      {chosen && <div className="card" style={{ padding: '12px 18px' }}><p style={{ margin: '4px 0' }}>🎯 <b>{chosen}</b> — chosen by you for today. Your saved plan/program is untouched. <button className="ghost" style={{ minHeight: 44 }} onClick={backToToday}>Back to today’s plan</button></p></div>}
      <button className="bigbtn" onClick={start}>▶ Start Workout</button>
      <button className="ghost bigbtn choosepart" onClick={() => setPicker(true)}>🎯 Choose body part — train something else</button>
      <button className="ghost bigbtn" onClick={() => saveTemplate({ title: day.title, exercises: day.exercises })}>💾 Save this workout</button>

      <div className="card"><h3>🛡️ Proven goal programs</h3>
        <p className="muted">Evidence-based programs with sources you can check. <a href="/sources">See trusted sources ↗</a></p>
        {PROGRAMS.map(pr => (
          <div key={pr.id} style={{borderTop:'1px solid rgba(127,127,127,.25)',padding:'10px 0'}}>
            <p><b>{pr.goal}</b> <span className="muted">{pr.badge}</span><br />{pr.tagline}</p>
            <p className="muted"><b>Why this works:</b> {pr.why}</p>
            <p className="muted">{pr.rules.join(' · ')}</p>
            <p className="muted">Sources: {pr.sourceIds.map(id=>{const so=SOURCES.find(x=>x.id===id);return so?<span key={id}><a href={so.url} target="_blank" rel="noreferrer">{so.name.split('—')[0].trim()} ↗</a>{' '}</span>:null;})}</p>
            <div className="row" style={{flexWrap:'wrap',gap:8}}>
              {pr.days.map(d=><button key={d.title} className="ghost" style={{minHeight:48}} onClick={()=>{setDay({ ...d, exercises: adjustExercises(d.exercises, profile?.sex, d.title) });setChosen(null);setMsg(pr.goal+' loaded — tap Start Workout.');window.scrollTo({top:0,behavior:'smooth'});}}>{d.title.replace(pr.goal+' — ','')}</button>)}
              <button className="ghost" style={{minHeight:48}} onClick={async()=>{for(const d of pr.days) await saveTemplate({ ...d, exercises: adjustExercises(d.exercises, profile?.sex, d.title) }); setMsg(pr.goal+' saved to your workouts.');}}>💾 Save program</button>
            </div>
          </div>))}
      </div>

      <div className="card"><h3>📁 Your saved workouts</h3>
        {templates.length === 0 && <p className="muted">None yet — save today’s workout or add a preset below, then reopen it anytime.</p>}
        {templates.map(t => (
          <p key={t.id}><b>{t.title}</b> <span className="muted">{(t.exercises || []).length} exercises</span>{' '}
            <button className="ghost" style={{ minHeight: 44 }} onClick={() => { setDay({ title: t.title, exercises: t.exercises }); setChosen(null); setMsg(''); }}>Open</button>{' '}
            <button className="ghost" style={{ minHeight: 44 }} onClick={() => deleteTemplate(t.id)}>Delete</button></p>
        ))}
        <p className="muted">Add a preset:</p>
        <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
          {PRESETS.map(p => <button key={p.title} className="ghost" style={{ minHeight: 48 }} onClick={async () => { const tuned = { ...p, exercises: adjustExercises(p.exercises, profile?.sex, p.title) }; await saveTemplate(tuned); setDay(tuned); }}>{p.title}</button>)}
          {planDay && day.title !== planDay.title && <button className="ghost" style={{ minHeight: 48 }} onClick={() => setDay(planDay)}>Today’s plan: {planDay.title}</button>}
        </div>
      </div>

      {sessions.length > 0 && <div className="card"><h3>🔁 Repeat a past workout</h3>
        {sessions.slice(0, 5).map(s => (
          <p key={s.id}><b>{s.title}</b> <span className="muted">{new Date(s.date).toLocaleDateString('en-IN')} · {s.sets.length} sets</span>{' '}
            <button className="ghost" style={{ minHeight: 44 }} onClick={() => repeatSession(s)}>Repeat</button></p>
        ))}
      </div>}
    </div>);

  if (phase === 'done' && summary) return (
    <div>
      <h1>🎉 Workout complete!</h1>
      <div className="card"><div className="big">{summary.sets} sets</div>
        <p>{summary.exercises} exercises · {summary.durationMin} min · total volume {Math.round(summary.volume).toLocaleString()} kg</p>
        {summary.newPrs.map(p => <p key={p.exercise}>🏆 New PR — {p.exercise}: {p.weightKg} kg</p>)}
        {summary.all.map((s, i) => <p key={i} className="muted">{s.exercise} · set {s.setNo} — {s.weightKg} kg × {s.reps}</p>)}</div>
      {summary.insight && <div className="card"><h3>🧠 Coach insight</h3><MarkdownText text={summary.insight}/>
        <p className="muted">Saved to vector memory{summary.similarCount ? ` · ${summary.similarCount} similar past session(s) recalled` : ''}</p></div>}
      <button className="ghost bigbtn" onClick={() => saveTemplate({ title: day.title, exercises: day.exercises })}>💾 Save this workout for next time</button>
      <a href="/dashboard"><button className="bigbtn">Back to dashboard</button></a>
      <button className="ghost bigbtn" onClick={() => setPhase('ready')}>Do it again</button>
    </div>);

  if (phase === 'rest') return (
    <div>
      <p className="muted" style={{ textAlign: 'center' }}>Exercise {cur.exerciseIdx + 1}/{day.exercises.length} · {logged.length}/{steps.length} sets done</p>
      <div className="bar"><div style={{ width: (logged.length / steps.length * 100) + '%' }} /></div>
      {msg && <p style={{ textAlign: 'center' }}><b>{msg}</b></p>}
      <div className="card" style={{ textAlign: 'center' }}>
        <div className="muted">😮‍💨 Rest — breathe</div>
        <div className="timer huge">{fmt(timer)}</div>
        <div className="bar"><div style={{ width: (restTotal ? timer / restTotal * 100 : 0) + '%' }} /></div>
        {next && coach && <div>
          <p>Next up: <b>{next.exercise}</b> — set {next.setNo}/{next.setsTotal}</p>
          <div className="big">{coach.weightKg ? `${coach.weightKg} kg × ` : ''}{coach.targetReps} reps</div>
          <p className="muted">{coach.why}</p>
          <p>🎯 {coach.cue}</p>
          <div className="row" style={{ justifyContent: 'center', gap: 8 }}>
            <button className="ghost" style={{ minHeight: 52, flex: 1 }} onClick={() => restAdjust('dropped')}>⬇ Too heavy / dropped</button>
            <button className="ghost" style={{ minHeight: 52, flex: 1 }} onClick={() => restAdjust('easy')}>⬆ Too easy</button>
          </div>
        </div>}
        <div className="row" style={{ justifyContent: 'center' }}>
          <button className="bigbtn half" onClick={() => { setTimer(t => t + 30); setRestTotal(t => t + 30); }}>+30s</button>
          <button className="bigbtn half" onClick={() => advance(coach && next && next.exerciseIdx === cur.exerciseIdx ? { weightKg: coach.weightKg, targetReps: coach.targetReps, why: coach.why, cue: coach.cue } : null)}>Skip rest ▶</button>
        </div>
        <div className="row" style={{ justifyContent: 'center' }}>{voiceBtn}</div>
      </div>
      <button className="ghost" onClick={() => finish(logged)}>End workout & save</button>
    </div>);

  const last = cur ? history[`${cur.exercise}#${cur.setNo}`] : null;
  return (
    <div>
      <p className="muted">Exercise {cur.exerciseIdx + 1}/{day.exercises.length} · Set {cur.setNo}/{cur.setsTotal} · {logged.length}/{steps.length} sets done</p>
      <div className="bar"><div style={{ width: (logged.length / steps.length * 100) + '%' }} /></div>
      <div className="card" style={{ textAlign: 'center' }}>
        <div className="muted">Now do</div>
        <h1 style={{ margin: '6px 0' }}>{cur.exercise}</h1>
        <ExerciseDemo pattern={exerciseRef(cur.exercise).pattern} size={320} label={cur.exercise} />
        <p className="muted">Muscles: {exerciseRef(cur.exercise).muscles}</p>
        <p className="muted">Form: {exerciseRef(cur.exercise).cues.join(' · ')}</p>
        <p className="muted">Avoid: {exerciseRef(cur.exercise).mistakes.join(' · ')}</p>
        <p><a href={exerciseRef(cur.exercise).youtube} target="_blank" rel="noreferrer">▶ Watch form reference</a> <span className="muted">({exerciseRef(cur.exercise).youtubeLabel})</span> · <a href={exerciseRef(cur.exercise).sourceUrl} target="_blank" rel="noreferrer">{exerciseRef(cur.exercise).sourceName} ↗</a></p>
        <div className="big">Set {cur.setNo} · {coach ? `${coach.weightKg ? coach.weightKg + ' kg × ' : ''}${coach.targetReps} reps` : `${cur.target} reps`}</div>
        {coach && <p>🎯 <b>{coach.cue}</b></p>}
        {coach && <p className="muted">{coach.why}{last ? ` · last time ${last.weightKg} kg × ${last.reps}` : ''}
          <Why content={{ title: `Why ${coach.weightKg ? coach.weightKg + ' kg' : 'this weight'} for ${cur.exercise}?`, lines: [recs[cur.exercise] ? `Based on ${recs[cur.exercise].basis} (avg ${recs[cur.exercise].avgWeight} kg × ${recs[cur.exercise].avgReps} reps vs target ${cur.target}).` : last ? `Based on your last recorded set: ${last.weightKg} kg × ${last.reps}.` : 'No history yet for this exercise — start with a weight you can control with 1-2 reps in reserve.', coach.why, 'Trainer view: small jumps you can own beat big jumps with sloppy form. Hit the top of the rep range on all sets and the app adds weight next time; drop reps and it backs off for you.'] }} /></p>}
        <div className="stepper"><span>Weight (kg)</span>
          <button className="ghost step" onClick={() => setWeight(String(Math.max(0, (+weight || 0) - 2.5)))}>−</button>
          <input type="number" inputMode="decimal" value={weight} onChange={e => setWeight(e.target.value)} placeholder="kg" />
          <button className="ghost step" onClick={() => setWeight(String((+weight || 0) + 2.5))}>+</button></div>
        <div className="stepper"><span>Reps done</span>
          <button className="ghost step" onClick={() => setReps(String(Math.max(0, (+reps || 0) - 1)))}>−</button>
          <input type="number" inputMode="numeric" value={reps} onChange={e => setReps(e.target.value)} placeholder="reps" />
          <button className="ghost step" onClick={() => setReps(String((+reps || 0) + 1))}>+</button></div>
        <div className="row" style={{ justifyContent: 'center', gap: 8 }}>
          <button className="ghost" style={{ minHeight: 52, flex: 1, outline: feedback === 'dropped' ? '2px solid currentColor' : 'none' }} onClick={() => setFeedback(feedback === 'dropped' ? null : 'dropped')}>⬇ Too heavy / dropped it</button>
          <button className="ghost" style={{ minHeight: 52, flex: 1, outline: feedback === 'easy' ? '2px solid currentColor' : 'none' }} onClick={() => setFeedback(feedback === 'easy' ? null : 'easy')}>⬆ Too easy</button>
        </div>
        {feedback && <p className="muted">{feedback === 'dropped' ? 'Marked dropped — next set and future starting weight will go lighter when you log.' : 'Marked too easy — next set and future starting weight will go heavier when you log.'}</p>}
        {msg && <p>{msg}</p>}
        <button className="bigbtn" disabled={phase === 'saving'} onClick={logSet}>{phase === 'saving' ? 'Saving…' : next ? '✓ Log set — start rest' : '✓ Log final set & finish'}</button>
        <div className="row" style={{ justifyContent: 'center' }}>{voiceBtn}</div>
      </div>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <button className="ghost" onClick={skipExercise}>Skip exercise</button>
        <button className="ghost" onClick={() => finish(logged)}>End & save</button>
      </div>
      {logged.length > 0 && <div className="card"><h3>Done so far</h3>
        {logged.map((s, i) => <p key={i} className="muted">✓ {s.exercise} set {s.setNo} — {s.weightKg} kg × {s.reps}</p>)}</div>}
    </div>);
}
