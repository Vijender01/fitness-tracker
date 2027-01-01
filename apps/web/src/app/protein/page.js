'use client';
import { useEffect, useState } from 'react';
import Why from '../../components/Why';
import Skeleton from '../../components/Skeleton';
import { invalidate } from '../../lib/clientCache';
import { simulateProtein } from '../../lib/nutrition';

// Protein simulator: move the slider, see the estimated effect on muscle,
// recovery, strength pace, goal timeline, satiety and calories — then apply
// it as your personal target or reset to recommended. Estimates only.
export default function ProteinSimulator() {
  const [d, setD] = useState(null);
  const [grams, setGrams] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    fetch('/api/protein').then(r => r.json()).then(j => {
      if (j.error) { location.href = '/'; return; }
      setD(j); setGrams(j.effectiveProteinG);
    }).catch(() => {});
  }, []);

  if (!d) return <Skeleton title="Protein simulator" />;
  if (!d.profile) return (<div className="card"><h2>Protein simulator</h2>
    <p><a href="/onboarding">Set up your personalised plan first →</a></p></div>);

  const p = d.profile, { min, max, recommended } = d.range;
  const sim = simulateProtein(p, grams);
  const applied = p.proteinOverrideG ?? recommended;
  const dirty = grams !== applied;
  const zonePct = x => Math.min(100, Math.max(0, (x - min) / (max - min) * 100));
  const clampSet = g => { setGrams(Math.min(max, Math.max(min, Math.round(g)))); setMsg(''); };

  async function save(body, doneMsg) {
    if (busy) return; setBusy(true); setMsg('');
    try {
      const r = await fetch('/api/protein', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const j = await r.json();
      if (!r.ok) { setMsg(j.error || 'Could not save — try once more.'); return; }
      invalidate('/api/dashboard'); invalidate('/api/food');
      setD(j); setGrams(j.effectiveProteinG); setMsg(doneMsg);
    } catch { setMsg('Could not save — check connection and try once.'); }
    finally { setBusy(false); }
  }

  const meter = (label, value, pct) => (
    <div className="card" style={{ margin: 0 }}>
      <div className="muted">{label}</div>
      <div className="big" style={{ fontSize: 26 }}>{value}</div>
      <div className="bar"><div style={{ width: Math.min(100, Math.max(0, pct)) + '%' }} /></div>
    </div>);

  return (<div>
    <p className="eyebrow" style={{ marginBottom: 0 }}>Nutrition</p>
    <h1 style={{ marginTop: 4 }}>Protein <em>simulator</em></h1>
    <p className="muted">Slide your daily protein and see how it changes performance and your goal.
      Recommended for you: <b>{recommended}g/day</b> ({sim.recPerKg.toFixed(2)} g/kg).
      {p.proteinOverrideG != null && <> Your applied target: <b>{p.proteinOverrideG}g</b>.</>}
      <Why content={sim.why} /></p>

    <div className="card">
      <div className="big" style={{ fontSize: 40 }}>{grams}g<span className="muted" style={{ fontSize: 18 }}> / day</span></div>
      <p style={{ margin: '4px 0' }}><b>{sim.gPerKg.toFixed(2)} g/kg</b> bodyweight · {sim.pctOfRecommended}% of recommended · <span className="pill">{sim.zone.label}</span></p>
      <input className="proteinslider" type="range" min={min} max={max} step={1} value={grams}
        aria-label="Daily protein grams" onChange={e => clampSet(+e.target.value)} />
      <div className="zonebar" aria-hidden="true">
        <div className="zone zone-low" style={{ width: zonePct(sim.zone.tooLow * p.weightKg) + '%' }} />
        <div className="zone zone-adequate" style={{ width: (zonePct(sim.zone.adequate * p.weightKg) - zonePct(sim.zone.tooLow * p.weightKg)) + '%' }} />
        <div className="zone zone-optimal" style={{ width: (zonePct(sim.zone.optimal * p.weightKg) - zonePct(sim.zone.adequate * p.weightKg)) + '%' }} />
        <div className="zone zone-more" style={{ flex: 1 }} />
        <div className="zonemarker" style={{ left: zonePct(grams) + '%' }} />
      </div>
      <div className="zonelabels"><span>Too low</span><span>Adequate</span><span>Optimal</span><span>More than needed</span></div>
      <div className="row" style={{ marginTop: 10 }}>
        <button className="ghost" onClick={() => clampSet(grams - 5)}>−5g</button>
        <button className="ghost" onClick={() => clampSet(grams + 5)}>+5g</button>
        <button className="ghost" onClick={() => clampSet(recommended)}>Recommended {recommended}g</button>
      </div>
      <p style={{ margin: '10px 0 0' }}>{sim.verdict}</p>
    </div>

    <div className="grid">
      {meter(p.goal === 'fat-loss' ? 'Muscle retention pace' : 'Muscle gain pace', sim.musclePacePct + '%', sim.musclePacePct)}
      {meter('Recovery score', sim.recoveryScore + ' / 100', sim.recoveryScore)}
      {meter('Strength progression pace', sim.strengthPacePct + '%', sim.strengthPacePct)}
      {meter('Satiety / fullness', sim.satietyScore + ' / 100', sim.satietyScore)}
    </div>
    <p className="muted" style={{ fontSize: 13 }}>Pace % is vs eating the recommended {recommended}g/day. Estimates — training, sleep and total calories matter just as much.</p>

    <div className="card">
      <h2>Goal outlook</h2>
      <p>{sim.goalLine}</p>
      <p>{sim.kcalDiff === 0
        ? 'Calories unchanged at the recommended intake.'
        : <>That is <b>{sim.kcalDiff > 0 ? '+' : ''}{sim.kcalDiff} kcal/day</b> vs recommended. To hold total calories, {sim.kcalDiff > 0 ? 'trim' : 'add back'} about <b>{Math.abs(sim.carbSwapG)}g carbs</b> or <b>{Math.abs(sim.fatSwapG)}g fat</b>.</>}</p>
    </div>

    <div className="card">
      {dirty
        ? <button className="bigbtn" disabled={busy} onClick={() => save({ proteinG: grams }, `Applied — your daily protein target is now ${grams}g. Dashboard and Food use it from today.`)}>
            {busy ? 'Saving…' : `Apply ${grams}g as my target`}</button>
        : <p style={{ margin: 0 }}>✅ {grams}g is your current target. Move the slider to preview a change.</p>}
      {p.proteinOverrideG != null && (
        <button className="ghost" disabled={busy} style={{ marginTop: 10 }}
          onClick={() => save({ reset: true }, `Reset — back to recommended ${recommended}g/day.`)}>
          Reset to recommended ({recommended}g)</button>)}
      {msg && <p role="alert" style={{ margin: '10px 0 0' }}>{msg}</p>}
      <p className="muted" style={{ fontSize: 13 }}>Applying only changes your protein target — calories, plan and history stay untouched. Re-saving your Plan resets to the new recommended target.</p>
    </div>
  </div>);
}
