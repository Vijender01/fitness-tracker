'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { cueFor, nextSetAdvice, parseRange, speak, stopSpeaking } from '../../lib/coach';

function targetReps(range) { const { lo, hi } = parseRange(range); return Math.round((lo + hi) / 2); }
const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export default function Workout() {
  const [day, setDay] = useState(null);
  const [history, setHistory] = useState({});
  const [prs, setPrs] = useState({});
  const [recs, setRecs] = useState({});
  const [phase, setPhase] = useState('ready'); // ready | active | rest | saving | done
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
  const [coach, setCoach] = useState(null); // live instruction for current/next set
  const iv = useRef(null);
  const voiceRef = useRef(true);
  const stateRef = useRef({});
  stateRef.current = { logged, step };

  const steps = useMemo(() => {
    if (!day) return [];
    const out = [];
    day.exercises.forEach((e, ei) => {
      for (let s = 1; s <= e.sets; s++)
        out.push({ exercise: e.name, exerciseIdx: ei, setNo: s, setsTotal: e.sets, target: e.reps, restSec: e.restSec });
    });
    return out;
  }, [day]);
  const cur = steps[step];
  const next = steps[step + 1];

  useEffect(() => {
    try { const v = localStorage.getItem('ft-voice'); if (v !== null) { setVoice(v === '1'); voiceRef.current = v === '1'; } } catch {}
    fetch('/api/dashboard').then(r => r.json()).then(j => {
      if (j.error) return location.href = '/';
      if (!j.profile) return location.href = '/onboarding';
      const d = j.profile.plan.workout[new Date().getDay() % j.profile.plan.workout.length];
      setDay(d); setPrs(j.prs || {}); setRecs(j.recommendations || {});
      const h = {};
      (j.sessions || []).forEach(s => s.sets.forEach(x => {
        const k = `${x.exercise}#${x.setNo}`;
        if (!h[k]) h[k] = { weightKg: x.weightKg, reps: x.reps };
      }));
      setHistory(h);
    });
  }, []);
  useEffect(() => () => { clearInterval(iv.current); stopSpeaking(); }, []);

  function toggleVoice() {
    const v = !voice;
    setVoice(v); voiceRef.current = v;
    try { localStorage.setItem('ft-voice', v ? '1' : '0'); } catch {}
    if (!v) stopSpeaking();
    else speak('Voice coaching on', true);
  }

  // Instruction for a step: from live advice (same exercise) or history/recommendation (new exercise).
  function instructionFor(st, advice) {
    if (advice) return { weightKg: advice.weightKg, targetReps: advice.targetReps, why: advice.why, cue: advice.cue };
    const last = history[`${st.exercise}#${st.setNo}`] || history[`${st.exercise}#1`];
    const rec = recs[st.exercise];
    return {
      weightKg: rec ? rec.weightKg : (last && last.weightKg ? last.weightKg : ''),
      targetReps: targetReps(st.target),
      why: rec ? rec.why : (last ? `last time ${last.weightKg} kg × ${last.reps}` : 'first time — pick a weight you can control, 1–2 reps in reserve'),
      cue: cueFor(st.exercise, st.setNo),
    };
  }
  function applyInstruction(st, advice) {
    const ins = instructionFor(st, advice);
    setCoach(ins);
    setWeight(ins.weightKg === '' ? '' : String(ins.weightKg));
    setReps(String(ins.targetReps));
    return ins;
  }
  function announce(st, ins, prefix = '') {
    const w = ins.weightKg ? `${ins.weightKg} kilos, ` : '';
    speak(`${prefix}${st.exercise}, set ${st.setNo} of ${st.setsTotal}. ${w}${ins.targetReps} reps. ${ins.cue}.`, voiceRef.current);
  }

  function start() {
    setLogged([]); setStep(0); setStartedAt(Date.now()); setSummary(null); setMsg('');
    if (steps[0]) { const ins = applyInstruction(steps[0], null); announce(steps[0], ins, `Let's go. ${day.title}. First up: `); }
    setPhase('active');
  }
  function startRest(sec, advice) {
    setRestTotal(sec); setTimer(sec); setPhase('rest'); clearInterval(iv.current);
    if (next) {
      const ins = instructionFor(next, advice);
      setCoach(ins);
      speak(`Rest ${sec} seconds. Next: ${next.exercise}, set ${next.setNo}, ${ins.weightKg ? ins.weightKg + ' kilos, ' : ''}${ins.targetReps} reps. ${ins.cue}.`, voiceRef.current);
    }
    iv.current = setInterval(() => setTimer(t => {
      if (t <= 1) {
        clearInterval(iv.current);
        try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch {}
        advance(advice);
        return 0;
      }
      if (t === 11) speak('Ten seconds. Get ready.', voiceRef.current);
      return t - 1;
    }), 1000);
  }
  function advance(advice) {
    clearInterval(iv.current); setTimer(0);
    const { logged: lg, step: st } = stateRef.current;
    const nxt = steps[st + 1];
    if (nxt) {
      setStep(st + 1);
      const ins = applyInstruction(nxt, advice || null);
      announce(nxt, ins, 'Rest over. ');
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
    // Live coaching: adjust next set from the set just logged.
    const sameExercise = next && next.exerciseIdx === cur.exerciseIdx;
    const advice = sameExercise ? nextSetAdvice(entry, cur.target) : null;
    if (advice) setMsg(`${advice.praise} ${entry.weightKg} kg × ${entry.reps} logged — next set ${advice.weightKg} kg × ${advice.targetReps} (${advice.why}).`);
    else if (next) setMsg(`${entry.exercise} done — ${entry.weightKg} kg × ${entry.reps} logged.`);
    if (next) startRest(cur.restSec, advice);
    else { speak('Final set done. Workout complete. Great work!', voiceRef.current); finish(all); }
  }
  function skipExercise() {
    if (!cur) return;
    const idx = steps.findIndex((s, i) => i > step && s.exerciseIdx !== cur.exerciseIdx);
    clearInterval(iv.current); setTimer(0);
    if (idx === -1) finish(logged);
    else { setStep(idx); const ins = applyInstruction(steps[idx], null); announce(steps[idx], ins, 'Skipped. Next: '); setPhase('active'); }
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

  if (!day) return <p>Loading…</p>;

  if (phase === 'ready') return (
    <div>
      <h1>{day.title}</h1>
      <p className="muted">Live coach mode — I’ll tell you each exercise, set, weight and reps, adjust the next set from what you just did, give form cues, and time your rest.</p>
      <div className="card">{day.exercises.map((e, i) => (
        <p key={e.name}><b>{i + 1}. {e.name}</b> <span className="muted">{e.sets} sets × {e.reps} reps · rest {e.restSec}s{prs[e.name] ? ` · PR ${prs[e.name]} kg` : ''}{recs[e.name] ? ` · Start ${recs[e.name].weightKg} kg (${recs[e.name].basis})` : ''}</span><br /><span className="muted">🎯 {cueFor(e.name, 1)}</span></p>
      ))}
        <p className="muted">{steps.length} sets total</p></div>
      {msg && <p>{msg}</p>}
      <div className="row" style={{ justifyContent: 'center', margin: '8px 0' }}>{voiceBtn}</div>
      <button className="bigbtn" onClick={start}>▶ Start Workout</button>
    </div>);

  if (phase === 'done' && summary) return (
    <div>
      <h1>🎉 Workout complete!</h1>
      <div className="card"><div className="big">{summary.sets} sets</div>
        <p>{summary.exercises} exercises · {summary.durationMin} min · total volume {Math.round(summary.volume).toLocaleString()} kg</p>
        {summary.newPrs.map(p => <p key={p.exercise}>🏆 New PR — {p.exercise}: {p.weightKg} kg</p>)}
        {summary.all.map((s, i) => <p key={i} className="muted">{s.exercise} · set {s.setNo} — {s.weightKg} kg × {s.reps}</p>)}</div>
      {summary.insight && <div className="card"><h3>🧠 Coach insight <span className="muted">({summary.insightSource === 'llm' ? 'AI' : 'rule-based'})</span></h3><p>{summary.insight}</p>
        <p className="muted">Saved to vector memory{summary.similarCount ? ` · ${summary.similarCount} similar past session(s) recalled` : ''}</p></div>}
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
        </div>}
        <div className="row" style={{ justifyContent: 'center' }}>
          <button className="bigbtn half" onClick={() => { setTimer(t => t + 30); setRestTotal(t => t + 30); }}>+30s</button>
          <button className="bigbtn half" onClick={() => advance(coach && next && next.exerciseIdx === cur.exerciseIdx ? { weightKg: coach.weightKg, targetReps: coach.targetReps, why: coach.why, cue: coach.cue } : null)}>Skip rest ▶</button>
        </div>
        <div className="row" style={{ justifyContent: 'center' }}>{voiceBtn}</div>
      </div>
      <button className="ghost" onClick={() => finish(logged)}>End workout & save</button>
    </div>);

  // active / saving
  const last = cur ? history[`${cur.exercise}#${cur.setNo}`] : null;
  return (
    <div>
      <p className="muted">Exercise {cur.exerciseIdx + 1}/{day.exercises.length} · Set {cur.setNo}/{cur.setsTotal} · {logged.length}/{steps.length} sets done</p>
      <div className="bar"><div style={{ width: (logged.length / steps.length * 100) + '%' }} /></div>
      <div className="card" style={{ textAlign: 'center' }}>
        <div className="muted">Now do</div>
        <h1 style={{ margin: '6px 0' }}>{cur.exercise}</h1>
        <div className="big">Set {cur.setNo} · {coach ? `${coach.weightKg ? coach.weightKg + ' kg × ' : ''}${coach.targetReps} reps` : `${cur.target} reps`}</div>
        {coach && <p>🎯 <b>{coach.cue}</b></p>}
        {coach && <p className="muted">{coach.why}{last ? ` · last time ${last.weightKg} kg × ${last.reps}` : ''}</p>}
        <div className="stepper"><span>Weight (kg)</span>
          <button className="ghost step" onClick={() => setWeight(String(Math.max(0, (+weight || 0) - 2.5)))}>−</button>
          <input type="number" inputMode="decimal" value={weight} onChange={e => setWeight(e.target.value)} placeholder="kg" />
          <button className="ghost step" onClick={() => setWeight(String((+weight || 0) + 2.5))}>+</button></div>
        <div className="stepper"><span>Reps done</span>
          <button className="ghost step" onClick={() => setReps(String(Math.max(0, (+reps || 0) - 1)))}>−</button>
          <input type="number" inputMode="numeric" value={reps} onChange={e => setReps(e.target.value)} placeholder="reps" />
          <button className="ghost step" onClick={() => setReps(String((+reps || 0) + 1))}>+</button></div>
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
