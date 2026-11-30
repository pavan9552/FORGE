import * as P from '../src/lib/chat/parsers';
const ex = [
 {id:'bp',name:'Bench Press',category:'chest',equipment:'barbell'},
 {id:'dbp',name:'Dumbbell Bench Press',category:'chest',equipment:'dumbbell'},
 {id:'idp',name:'Incline Dumbbell Press',category:'chest',equipment:'dumbbell'},
 {id:'sq',name:'Back Squat',category:'legs',equipment:'barbell'},
 {id:'lr',name:'Lateral Raises',category:'shoulders',equipment:'dumbbell'},
];
const foods=[{id:'banana',name:'Banana',calories:89,protein:1.1,carbs:23,fat:0.3,fiber:2.6,servingSize:100,servingUnit:'g'},
{id:'milk',name:'Milk (whole)',calories:61,protein:3.3,carbs:4.8,fat:3.3,fiber:0,servingSize:250,servingUnit:'ml'},
{id:'rice',name:'White Rice (cooked)',calories:130,protein:2.7,carbs:28,fat:0.3,fiber:0.4,servingSize:150,servingUnit:'g'},
{id:'chk',name:'Chicken Breast',calories:165,protein:31,carbs:0,fat:3.6,fiber:0,servingSize:100,servingUnit:'g'}];
const W='Today I did dumbbell bench press, 3 sets of 10 reps with 20 kg dumbbells.';
console.log('workout', JSON.stringify(P.parseWorkoutLog(W)), JSON.stringify(P.matchExercise(W, ex)));
for (const s of ['squats 100kg 5x5','bench 60x10, 70x8, 80x6','I did bench press 60kg for 3 sets of 10','squat 225 lbs for 5','lateral raises 3x12 with 8kg each'])
  console.log(s,'=>',JSON.stringify(P.parseWorkoutLog(s).sets), P.parseWorkoutLog(s).perDumbbell, P.matchExercise(s,ex)?.exercise.name);
const F='I ate 2 bananas and 250 ml milk.';
const items=P.parseFoodItems(F); console.log('food items',JSON.stringify(items));
for (const it of items){const f=P.matchFood(it.query,foods); console.log(it.query,'->',f?.name, f && JSON.stringify(P.resolveFood(it,f)));}
for (const s of ['200g chicken breast and 150g rice','had a banana']) console.log(s, JSON.stringify(P.parseFoodItems(s).map(i=>[i, P.matchFood(i.query,foods)?.name])));
console.log('water', P.parseWater('I drank 500 ml water.'), P.parseWater('2 glasses of water'), P.parseWater('drank 1.5 l water'));
console.log('weight', P.parseBodyWeight('My weight is 74 kg.'), P.parseBodyWeight('I weigh 163 lbs'), P.parseBodyWeight('The weight was actually 22.5 kg.'));
console.log('corr', JSON.stringify(P.parseCorrection('The weight was actually 22.5 kg.')), JSON.stringify(P.parseCorrection('I meant 12 reps')), JSON.stringify(P.parseCorrection('My weight is 74 kg.')));
console.log('sleep', P.parseSleepHours('slept 7.5 hours'), P.parseSleepHours('I slept 7h 30m'));
console.log('steps', P.parseSteps('walked 8,500 steps'), P.parseSteps('10k steps today'));
console.log('cardio', JSON.stringify(P.parseCardio('ran 5 km in 30 minutes')), JSON.stringify(P.parseCardio('45 min cycling')), JSON.stringify(P.parseCardio('walked 2 miles')));
