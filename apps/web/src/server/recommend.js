// Weight recommendation from past record: average of the last 3 working sets
// (most recent session(s) containing the exercise), adjusted for performance
// vs the target rep range (progressive overload), rounded to 2.5 kg.
const LOWER=/squat|deadlift|leg press|hip thrust|romanian|rdl|lunge/i;
export function parseRange(range){const m=String(range||'').match(/(\d+)\s*-\s*(\d+)/);
  if(m)return{lo:+m[1],hi:+m[2]};const n=parseInt(range)||10;return{lo:n,hi:n};}
const round25=v=>Math.max(0,Math.round(v/2.5)*2.5);
export function recommend(exercise,targetRange,sessions=[]){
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
  const weightKg=round25(avgW+adj);
  return{weightKg,lastSets:sets.map(x=>x.weightKg),lastReps:sets.map(x=>x.reps),
    avgWeight:Math.round(avgW*10)/10,avgReps:Math.round(avgR*10)/10,adjustment:adj,why,
    basis:`avg of your last ${sets.length} set${sets.length>1?'s':''}: ${sets.map(x=>x.weightKg).join('/')} kg`};
}
export function recommendationsFor(plan,sessions){
  const out={};
  (plan?.workout||[]).forEach(d=>d.exercises.forEach(e=>{
    const r=recommend(e.name,e.reps,sessions);if(r)out[e.name]=r;}));
  return out;
}
