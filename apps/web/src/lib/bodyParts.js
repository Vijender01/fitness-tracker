// "Choose body part" one-off sessions. Picking one never changes the user's
// saved plan/program — it only loads these exercises into the existing guided
// workout flow for today. Exercise names match EXERCISE_REFS where possible so
// demos, cues, PRs and weight recommendations carry over from history.
const ex = (name, sets, reps, restSec) => ({ name, sets, reps, restSec });

export const BODY_PARTS = [
  { id: 'back-biceps', title: 'Back + Biceps', icon: '🦍', focus: 'Lats · upper back · biceps',
    exercises: [
      ex('Lat Pulldown', 3, '8-12', 90),
      ex('Barbell Bent-Over Row', 3, '8-12', 120),
      ex('Seated Cable Row', 3, '10-15', 90),
      ex('Single-Arm Dumbbell Row', 2, '8-12', 90),
      ex('Straight-Arm Rope Pulldown', 3, '10-15', 60),
      ex('Barbell Curl', 3, '8-12', 90),
      ex('Incline Dumbbell Curl', 3, '10-12', 60),
      ex('Hammer Curl', 2, '10-12', 60),
    ] },
  { id: 'chest-triceps', title: 'Chest + Triceps', icon: '🫁', focus: 'Chest · front delts · triceps',
    exercises: [
      ex('Bench Press', 4, '6-10', 120),
      ex('Incline Dumbbell Press', 3, '8-12', 90),
      ex('Dumbbell Bench Press', 3, '8-12', 90),
      ex('Cable Fly', 3, '12-15', 60),
      ex('Cable Triceps Pushdown', 3, '10-15', 60),
      ex('Overhead Cable Extension', 3, '10-15', 60),
    ] },
  { id: 'shoulders', title: 'Shoulders', icon: '🎯', focus: 'Front · side · rear delts',
    exercises: [
      ex('Seated Dumbbell Shoulder Press', 4, '8-12', 90),
      ex('Lateral Raise', 4, '12-15', 60),
      ex('Rear Delt Fly', 3, '12-15', 60),
      ex('Face Pull', 3, '12-15', 60),
      ex('Dumbbell Shrug', 3, '10-15', 60),
    ] },
  { id: 'arms', title: 'Arms', icon: '💪', focus: 'Biceps · triceps · forearms',
    exercises: [
      ex('Barbell Curl', 3, '8-12', 90),
      ex('Cable Triceps Pushdown', 3, '10-15', 60),
      ex('Incline Dumbbell Curl', 3, '10-12', 60),
      ex('Overhead Cable Extension', 3, '10-15', 60),
      ex('Hammer Curl', 3, '10-12', 60),
      ex('Cable Curl', 2, '12-15', 60),
    ] },
  { id: 'legs-calves', title: 'Legs + Calves', icon: '🦵', focus: 'Quads · hamstrings · glutes · calves',
    exercises: [
      ex('Barbell Back Squat', 4, '6-10', 150),
      ex('Romanian Deadlift', 3, '8-12', 120),
      ex('Leg Press', 3, '10-15', 90),
      ex('Bulgarian Split Squat', 2, '8-12', 90),
      ex('Leg Extension', 3, '12-15', 60),
      ex('Leg Curl', 3, '10-15', 60),
      ex('Standing Calf Raise', 4, '10-15', 60),
    ] },
  { id: 'push', title: 'Push', icon: '⬆️', focus: 'Chest · shoulders · triceps',
    exercises: [
      ex('Bench Press', 4, '6-10', 120),
      ex('Seated Dumbbell Shoulder Press', 3, '8-12', 90),
      ex('Incline Dumbbell Press', 3, '8-12', 90),
      ex('Lateral Raise', 3, '12-15', 60),
      ex('Cable Triceps Pushdown', 3, '10-15', 60),
      ex('Overhead Cable Extension', 2, '10-15', 60),
    ] },
  { id: 'pull', title: 'Pull', icon: '⬇️', focus: 'Back · rear delts · biceps',
    exercises: [
      ex('Lat Pulldown', 4, '8-12', 90),
      ex('Barbell Bent-Over Row', 4, '8-12', 120),
      ex('Seated Cable Row', 3, '10-15', 75),
      ex('Face Pull', 3, '12-15', 60),
      ex('Barbell Curl', 3, '8-12', 75),
      ex('Hammer Curl', 2, '10-12', 60),
    ] },
  { id: 'upper-body', title: 'Upper Body', icon: '🏋️', focus: 'Chest · back · shoulders · arms',
    exercises: [
      ex('Bench Press', 3, '6-10', 120),
      ex('Lat Pulldown', 3, '8-12', 90),
      ex('Seated Dumbbell Shoulder Press', 3, '8-12', 90),
      ex('Seated Cable Row', 3, '10-15', 75),
      ex('Lateral Raise', 2, '12-15', 60),
      ex('Barbell Curl', 2, '8-12', 60),
      ex('Cable Triceps Pushdown', 2, '10-15', 60),
    ] },
  { id: 'full-body', title: 'Full Body', icon: '🔥', focus: 'Everything, one session',
    exercises: [
      ex('Barbell Back Squat', 3, '6-10', 150),
      ex('Bench Press', 3, '6-10', 120),
      ex('Barbell Bent-Over Row', 3, '8-12', 120),
      ex('Romanian Deadlift', 2, '8-12', 120),
      ex('Lat Pulldown', 2, '10-12', 90),
      ex('Lateral Raise', 2, '12-15', 60),
      ex('Standing Calf Raise', 2, '10-15', 60),
    ] },
  { id: 'core', title: 'Core', icon: '🧱', focus: 'Abs · obliques · deep core',
    exercises: [
      ex('Cable Crunch', 3, '12-15', 60),
      ex('Hanging Leg Raise', 3, '10-15', 60),
      ex('Plank', 3, '30-45', 60),
      ex('Russian Twist', 2, '12-16', 60),
      ex('Dead Bug', 2, '10-12', 60),
    ] },
];

export function bodyPartStats(part) {
  const sets = part.exercises.reduce((a, e) => a + e.sets, 0);
  // ~40s of work per set + its rest, rounded to the nearest 5 minutes.
  const mins = Math.max(15, Math.round(part.exercises.reduce((a, e) => a + e.sets * (40 + e.restSec), 0) / 60 / 5) * 5);
  return { exercises: part.exercises.length, sets, mins };
}
