'use client';
import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
const ExerciseDemo=dynamic(()=>import('../../components/ExerciseDemo'),{loading:()=><div className="sk sk-demo" aria-label="Loading exercise demo"/>});
import { EXERCISE_LIBRARY, exerciseRef } from '../../lib/references';
import Skeleton from '../../components/Skeleton';
import {cachedJson} from '../../lib/clientCache';

const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const blankDays = () => DAYS.map((_, i) => ({ weekday: i + 1, title: '', isRest: i >= 5, exercises: [] }));
const todayWeekday = () => ((new Date().getDay() + 6) % 7) + 1;

export default function Program() {
  const [programs, setPrograms] = useState([]);
  const [id, setId] = useState(null);
  const [name, setName] = useState('My Program');
  const [isActive, setIsActive] = useState(true);
  const [days, setDays] = useState(blankDays());
  const [activeDay, setActiveDay] = useState(todayWeekday());
  const [search, setSearch] = useState('');
  const [ownName, setOwnName] = useState('');
  const [ownMuscle, setOwnMuscle] = useState('');
  const [copyTo, setCopyTo] = useState(1);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  function loadProgram(p) {
    if (!p) { setId(null); setName('My Program'); setIsActive(true); setDays(blankDays()); return; }
    setId(p.id); setName(p.name); setIsActive(!!p.isActive);
    const byW = {}; (p.days || []).forEach(d => { byW[d.weekday] = d; });
    setDays(DAYS.map((_, i) => byW[i + 1] || { weekday: i + 1, title: '', isRest: true, exercises: [] }));
  }
  useEffect(() => {
    cachedJson('/api/programs').then(j => {
      if (j.error) return location.href = '/';
      setPrograms(j.programs || []);
      loadProgram((j.programs || []).find(p => p.isActive) || (j.programs || [])[0] || null);
      setLoaded(true);
    }).catch(() => setLoaded(true));
  }, []);

  const day = days.find(d => d.weekday === activeDay) || days[0];
  const library = useMemo(() => EXERCISE_LIBRARY.filter(e =>
    (e.name + ' ' + e.muscles).toLowerCase().includes(search.toLowerCase())), [search]);

  function updateDay(patch) {
    setDays(prev => prev.map(d => d.weekday === activeDay ? { ...d, ...patch } : d));
  }
  function updateExercise(i, patch) {
    updateDay({ exercises: day.exercises.map((e, j) => j === i ? { ...e, ...patch } : e) });
  }
  function addExercise(name, muscle) {
    updateDay({ isRest: false, exercises: [...day.exercises, { name, muscle: muscle || '', sets: 3, reps: '8-12', restSec: 90, startWeightKg: 0 }] });
    setMsg(`${name} added to ${DAYS[activeDay - 1]}. Set sets, reps, rest and starting weight below.`);
  }
  function move(i, dir) {
    const ex = [...day.exercises]; const j = i + dir;
    if (j < 0 || j >= ex.length) return;
    [ex[i], ex[j]] = [ex[j], ex[i]]; updateDay({ exercises: ex });
  }
  async function save(activate) {
    setBusy(true); setMsg('');
    const res = await fetch('/api/programs', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, name, days, isActive: activate !== undefined ? activate : isActive }),
    });
    const j = await res.json(); setBusy(false);
    if (!res.ok) { setMsg(j.error || 'Save failed — try again'); return; }
    setPrograms(prev => [j.program, ...prev.filter(p => p.id !== j.program.id)]
      .map(p => j.program.isActive && p.id !== j.program.id ? { ...p, isActive: false } : p));
    loadProgram(j.program);
    setMsg(j.program.isActive
      ? `Saved and active ✅ Today’s workout on Dashboard/Workout now follows “${j.program.name}”.`
      : `Saved ✅ “${j.program.name}” is not active — tap “Set active” when you want the coach to follow it.`);
  }
  async function copyProgram() {
    setId(null); setName(name + ' copy'); setIsActive(false);
    setMsg('Copied — rename if you like, then Save. The original stays untouched.');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  async function deleteProgram() {
    if (!id || !confirm(`Delete program “${name}”? Your workout history stays safe.`)) return;
    await fetch('/api/programs', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
    const rest = programs.filter(p => p.id !== id);
    setPrograms(rest); loadProgram(rest[0] || null); setMsg('Program deleted. History and other programs are untouched.');
  }
  function copyDay() {
    if (copyTo === activeDay) { setMsg('Choose a different day to copy to.'); return; }
    setDays(prev => prev.map(d => d.weekday === copyTo
      ? { ...d, title: day.title, isRest: day.isRest, exercises: day.exercises.map(e => ({ ...e })) } : d));
    setMsg(`${DAYS[activeDay - 1]} copied to ${DAYS[copyTo - 1]} — tap Save to keep it.`);
  }

  if (!loaded) return <Skeleton title="My Program"/>;
  const input = { minHeight: 48, width: '100%' };
  return (
    <div>
      <h1>🗓️ My Program</h1>
      <p className="muted">Build your own week — your days, your exercises, your sets/reps/rest. Best for intermediate &amp; pro lifters; beginners can start with the proven programs on the Workout page. The live coach follows your active program automatically.</p>

      <div className="card">
        <label className="muted">Program name</label>
        <input style={input} value={name} onChange={e => setName(e.target.value)} placeholder="e.g. My Push Pull Legs" />
        {programs.length > 0 && <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
          {programs.map(p => (
            <button key={p.id} className="ghost" style={{ minHeight: 48, outline: p.id === id ? '2px solid currentColor' : 'none' }}
              onClick={() => loadProgram(p)}>{p.isActive ? '⭐ ' : ''}{p.name}</button>
          ))}
        </div>}
        <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
          <button className="ghost" style={{ minHeight: 48 }} onClick={() => { loadProgram(null); setMsg('New blank program — build your week, then Save.'); }}>➕ New program</button>
          <button className="ghost" style={{ minHeight: 48 }} onClick={copyProgram}>📄 Copy program</button>
          {id && <button className="ghost" style={{ minHeight: 48 }} onClick={deleteProgram}>🗑️ Delete</button>}
        </div>
        <label className="row" style={{ gap: 10, marginTop: 12, alignItems: 'center' }}>
          <input type="checkbox" checked={isActive} onChange={e => setIsActive(e.target.checked)} style={{ width: 24, height: 24 }} />
          <span><b>Active program</b> <span className="muted">— Dashboard &amp; live coach follow this week</span></span>
        </label>
      </div>

      <div className="card">
        <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
          {days.map(d => (
            <button key={d.weekday} className="ghost" onClick={() => setActiveDay(d.weekday)}
              style={{ minHeight: 52, flex: '1 1 30%', outline: d.weekday === activeDay ? '2px solid currentColor' : 'none' }}>
              {DAYS[d.weekday - 1].slice(0, 3)}{d.weekday === todayWeekday() ? ' •' : ''}<br />
              <small>{d.isRest ? 'Rest' : `${d.title || 'Workout'} · ${d.exercises.length} ex`}</small>
            </button>
          ))}
        </div>
        <p className="muted" style={{ fontSize: 13 }}>• = today</p>

        <h2 style={{ marginBottom: 6 }}>{DAYS[activeDay - 1]}</h2>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <input style={{ ...input, flex: 2 }} value={day.title} disabled={day.isRest}
            onChange={e => updateDay({ title: e.target.value })} placeholder="Day title, e.g. Push / Chest + Triceps" />
          <button className="ghost" style={{ minHeight: 48, flex: 1 }} onClick={() => updateDay({ isRest: !day.isRest, exercises: !day.isRest ? [] : day.exercises })}>
            {day.isRest ? 'Make it a workout day' : 'Make it a rest day'}
          </button>
        </div>

        {!day.isRest && <>
          {day.exercises.length === 0 && <p className="muted">No exercises yet — add from the library below.</p>}
          {day.exercises.map((e, i) => (
            <div key={i} style={{ borderTop: '1px solid rgba(127,127,127,.25)', padding: '12px 0' }}>
              <p style={{ margin: '2px 0' }}><b>{i + 1}. {e.name}</b> <span className="muted">{e.muscle || exerciseRef(e.name).muscles}</span></p>
              <div style={{ maxWidth: 180 }}><ExerciseDemo pattern={exerciseRef(e.name).pattern} size={180} label={e.name} /></div>
              <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                <label style={{ flex: 1 }}>Sets<input style={input} type="number" min="1" max="10" value={e.sets} onChange={ev => updateExercise(i, { sets: +ev.target.value })} /></label>
                <label style={{ flex: 1 }}>Reps<input style={input} value={e.reps} onChange={ev => updateExercise(i, { reps: ev.target.value })} placeholder="8-12" /></label>
                <label style={{ flex: 1 }}>Rest (sec)<input style={input} type="number" min="15" step="15" value={e.restSec} onChange={ev => updateExercise(i, { restSec: +ev.target.value })} /></label>
                <label style={{ flex: 1 }}>Start kg<input style={input} type="number" min="0" step="2.5" value={e.startWeightKg || ''} onChange={ev => updateExercise(i, { startWeightKg: +ev.target.value })} placeholder="optional" /></label>
              </div>
              <p className="muted" style={{ fontSize: 13 }}>Start kg is only for your first time — after you log it, history &amp; drop adjustments take over.</p>
              <div className="row" style={{ gap: 8 }}>
                <button className="ghost" style={{ minHeight: 48, flex: 1 }} onClick={() => move(i, -1)}>⬆ Move up</button>
                <button className="ghost" style={{ minHeight: 48, flex: 1 }} onClick={() => move(i, 1)}>⬇ Move down</button>
                <button className="ghost" style={{ minHeight: 48, flex: 1 }} onClick={() => { if (confirm(`Remove ${e.name} from ${DAYS[activeDay - 1]}?`)) updateDay({ exercises: day.exercises.filter((_, j) => j !== i) }); }}>Remove</button>
              </div>
            </div>
          ))}

          <h3>Add exercise</h3>
          <input style={input} value={search} onChange={e => setSearch(e.target.value)} placeholder="Search exercise or muscle…" />
          <div style={{ maxHeight: 320, overflowY: 'auto', marginTop: 8 }}>
            {library.map(e => (
              <p key={e.name} style={{ margin: '6px 0' }}>
                <button className="ghost" style={{ minHeight: 48, width: '100%', textAlign: 'left' }} onClick={() => addExercise(e.name, e.muscles)}>
                  ➕ <b>{e.name}</b> <span className="muted">· {e.muscles}</span>
                </button>
              </p>
            ))}
            {library.length === 0 && <p className="muted">No match — add your own below.</p>}
          </div>
          <div className="row" style={{ gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
            <input style={{ ...input, flex: 2 }} value={ownName} onChange={e => setOwnName(e.target.value)} placeholder="Your own exercise name" />
            <input style={{ ...input, flex: 1 }} value={ownMuscle} onChange={e => setOwnMuscle(e.target.value)} placeholder="Muscle" />
            <button className="ghost" style={{ minHeight: 48 }} onClick={() => { if (ownName.trim()) { addExercise(ownName.trim(), ownMuscle.trim()); setOwnName(''); setOwnMuscle(''); } }}>Add mine</button>
          </div>
        </>}

        <div className="row" style={{ gap: 8, flexWrap: 'wrap', marginTop: 14, alignItems: 'center' }}>
          <span className="muted">Copy this day to</span>
          <select value={copyTo} onChange={e => setCopyTo(+e.target.value)} style={{ minHeight: 48, flex: 1 }}>
            {DAYS.map((d, i) => <option key={d} value={i + 1}>{d}</option>)}
          </select>
          <button className="ghost" style={{ minHeight: 48 }} onClick={copyDay}>Copy day</button>
        </div>
      </div>

      {msg && <p><b>{msg}</b></p>}
      <button className="bigbtn" disabled={busy} onClick={() => save()}>{busy ? 'Saving…' : '💾 Save program'}</button>
      {!isActive && <button className="ghost bigbtn" disabled={busy} onClick={() => save(true)}>⭐ Save &amp; set active</button>}
      <a href="/workout"><button className="ghost bigbtn">Go to today’s workout →</button></a>
    </div>
  );
}
