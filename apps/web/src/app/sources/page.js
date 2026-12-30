'use client';
import { useEffect, useState } from 'react';
import { SOURCES, PROGRAMS, LAST_REVIEWED } from '../../lib/references';

export default function Sources() {
  const [sources, setSources] = useState(SOURCES);
  useEffect(() => { fetch('/api/references').then(r => r.json()).then(j => { if (j.sources?.length) setSources(j.sources); }).catch(() => {}); }, []);
  return (
    <div>
      <h1>🛡️ Trusted sources</h1>
      <p className="muted">FitTrack programs are built on principles from the sources below — summarised in our own words, with links so you can check them yourself. Last reviewed: {LAST_REVIEWED}.</p>
      <div className="card"><h3>Proven goal programs</h3>
        {PROGRAMS.map(p => <p key={p.id}><b>{p.goal}</b> <span className="muted">{p.badge}</span><br /><span className="muted">{p.why}</span></p>)}
        <a href="/workout"><button className="bigbtn">Choose a program in Workout ▶</button></a>
      </div>
      <div className="card"><h3>🥩 Protein targets — trainer rule + evidence bounds</h3>
        <p>FitTrack uses trainer multipliers on muscle mass when you add it in Plan: moderate training x1.0-1.2, 4-5 days/week x1.5, 6 days intense x2.0. Without muscle mass we estimate lean mass from weight/body-fat % and label it an estimate.</p>
        <p className="muted">Sanity bounds from ACSM/ISSN-style guidance keep the final target within about 1.4-2.4 g/kg bodyweight (1.6 floor when cutting), because scale "muscle mass" usually counts skeletal muscle only and would otherwise set the goal too low. Tap Why? beside any target to see your exact maths. General fitness guidance, not medical advice.</p></div>
      {sources.map(s => (
        <div className="card" key={s.id}>
          <h3>{s.name}</h3>
          <p><span className="muted">Supports:</span> {s.supports} · <span className="muted">Evidence:</span> {s.evidence}</p>
          <p>{s.principle}</p>
          <p className="muted">Why we trust it: {s.credibility}</p>
          <p><a href={s.url} target="_blank" rel="noreferrer">Open source ↗</a></p>
        </div>
      ))}
      <div className="card"><h3>⚠️ Disclaimer</h3>
        <p className="muted">General fitness information only, not medical advice. If you have pain, an injury or a health condition, check with a doctor/physio before training. Stop any exercise that causes sharp pain.</p></div>
    </div>
  );
}
