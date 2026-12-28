// Rule-based personalised plan generator (works with no AI key).
const SPLITS={
 3:[['Full Body A','Squat,Bench Press,Bent-over Row,Romanian Deadlift,Plank'],['Full Body B','Deadlift,Overhead Press,Lat Pulldown,Leg Press,Biceps Curl'],['Full Body C','Leg Press,Incline DB Press,Seated Row,Hip Thrust,Calf Raise']],
 4:[['Upper','Bench Press,Bent-over Row,Overhead Press,Lat Pulldown,Triceps Pushdown,Biceps Curl'],['Lower','Squat,Romanian Deadlift,Leg Press,Leg Curl,Calf Raise'],['Push','Incline DB Press,Overhead Press,Lateral Raise,Triceps Pushdown'],['Pull + Legs','Deadlift,Lat Pulldown,Seated Row,Leg Extension,Hammer Curl']],
 5:[['Push','Bench Press,Incline DB Press,Overhead Press,Lateral Raise,Triceps Pushdown'],['Pull','Deadlift,Lat Pulldown,Bent-over Row,Face Pull,Biceps Curl'],['Legs','Squat,Leg Press,Romanian Deadlift,Leg Extension,Calf Raise'],['Upper','Overhead Press,Weighted Dip,Seated Row,Incline Curl'],['Arms + Weak Points','Close-grip Bench,Hammer Curl,Lateral Raise,Calf Raise']],
 6:[['Push','Bench Press,Incline DB Press,Overhead Press,Lateral Raise,Triceps Pushdown'],['Pull','Lat Pulldown,Bent-over Row,Seated Row,Face Pull,Biceps Curl'],['Legs','Squat,Romanian Deadlift,Leg Press,Leg Curl,Calf Raise'],['Push 2','Overhead Press,Incline DB Press,Dips,Lateral Raise,Overhead Extension'],['Pull 2','Deadlift,Single-arm DB Row,Straight-arm Pulldown,Incline Curl'],['Legs 2','Leg Press,Bulgarian Split Squat,Leg Extension,Leg Curl,Calf Raise']],
};
export function generatePlan(p){
  const days=SPLITS[Math.min(6,Math.max(3,p.gymDays))]||SPLITS[4];
  const big=/Squat|Deadlift|Bench|Row|Press/;
  const workout=days.map(([title,list])=>({title,exercises:list.split(',').map(name=>({
    name,sets:p.experience==='beginner'?3:4,
    reps:p.goal==='strength'?'4-6':p.goal==='fat-loss'?'10-15':'8-12',
    restSec:big.test(name)?150:75}))}));
  const veg=p.diet!=='non-veg';
  const meals=[
    {meal:'Breakfast',time:'8:00 AM',items:veg?'Paneer parantha (100g paneer) + curd + milk':'4 eggs + oats + milk'},
    {meal:'Mid-morning',time:'11:00 AM',items:'Curd bowl + roasted chana / peanuts'},
    {meal:'Lunch',time:'1:30 PM',items:veg?'Rice/roti + dal + soya chunk sabzi + sabzi + curd':'Rice/roti + chicken curry + dal + sabzi'},
    {meal:'Pre-workout',time:p.workoutTime||'6:30 PM',items:'Banana + milk + dates (60-90 min before gym)'},
    {meal:'Post-workout',time:'After gym',items:veg?'Whey or soya chaap + banana':'Whey or egg omelette + banana'},
    {meal:'Dinner',time:'9:30 PM',items:veg?'Roti + paneer bhurji / dal + sabzi':'Roti + chicken/fish + sabzi'},
    {meal:'Before bed',time:'10:30 PM',items:'Warm milk'},
  ];
  return {workout,meals,notes:'Progressive overload: hit top of rep range on all sets, then add 2.5-5 kg next session. Keep 1-2 reps in reserve.'};
}
export function targets(p){
  const bmr=10*p.weightKg+6.25*p.heightCm-5*p.age+5;
  const tdee=bmr*(p.gymDays>=5?1.65:p.gymDays>=3?1.55:1.4);
  const calories=Math.round(p.goal==='muscle-gain'?tdee+300:p.goal==='fat-loss'?tdee-450:tdee);
  const proteinG=Math.round(p.weightKg*(p.goal==='fat-loss'?2.2:2.0));
  return {calories,proteinG,waterMl:Math.round(p.weightKg*40/250)*250};
}
