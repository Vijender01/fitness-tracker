// Weight recommendation from past record: average of the last 3 working sets
// (most recent session(s) containing the exercise), adjusted for performance
// vs the target rep range (progressive overload), rounded to 2.5 kg.
const LOWER=/squat|deadlift|leg press|hip thrust|romanian|rdl|lunge/i;
export function parseRange(range){const m=String(range||'').match(/(\d+)\s*-\s*(\d+)/);
  if(m)return{lo:+m[1],hi:+m[2]};const n=parseInt(range)||10;return{lo:n,hi:n};}
const round25=v=>Math.max(0,Math.round(v/2.5)*2.5);
export function recommend(exercise,targetRange,sessions=[],adjustment=null){
  const sets=[];
  for(const s of sessions){ // sessions newest first
    const ex=(s.sets||[]).filter(x=>x.exercise===exercise&&x.weightKg>0)
      .sort((a,b)=>a.setNo-b.setNo);
    for(const x of ex){if(sets.length<3)sets.push(x);}
    if(sets.length>=3)break;
  }
  if(!sets.length)return null;
  const avgW=sets.reduce((a,x)=>a+x.weightKg,0)/sets.length;
  const avgR=sets.reduce((a,x)=>a+x.reps,0)/sets.length;
  const {lo,hi}=parseRange(targetRange);
  const step=LOWER.test(exercise)?5:2.5;
  let adj=0,why='in target rep range — keep weight, add reps';
  if(avgR>=hi){adj=step;why=`hit top of rep range — +${step} kg`;}
  else if(avgR<lo){adj=-2.5;why='below rep range — drop 2.5 kg and rebuild reps';}
  let weightKg=round25(avgW+adj);
  if(adjustment&&adjustment.factor&&Math.abs(adjustment.factor-1)>0.001){
    weightKg=Math.max(2.5,round25(weightKg*adjustment.factor));
    why=(adjustment.factor<1?'dropped last time — starting lighter. ':'strong last time — starting heavier. ')+(adjustment.reason||why);
  }
  return{weightKg,lastSets:sets.map(x=>x.weightKg),lastReps:sets.map(x=>x.reps),
    avgWeight:Math.round(avgW*10)/10,avgReps:Math.round(avgR*10)/10,adjustment:adj,why,
    basis:`avg of your last ${sets.length} set${sets.length>1?'s':''}: ${sets.map(x=>x.weightKg).join('/')} kg`};
}
export function recommendationsFor(plan,sessions,adjustments={},extraExercises=[]){
  const out={};
  const all=[...(plan?.workout||[]).flatMap(d=>d.exercises),...extraExercises];
  all.forEach(e=>{
    if(out[e.name])return;
    const r=recommend(e.name,e.reps,sessions,adjustments[e.name]);if(r)out[e.name]=r;});
  return out;
}
