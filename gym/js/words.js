// Names for things, in one place, so every screen says them the same way.

export const PARTS = [
  ['chest', 'Chest'], ['back', 'Back'], ['shoulders', 'Shoulders'], ['arms', 'Arms'],
  ['legs', 'Legs'], ['glutes', 'Glutes'], ['core', 'Core'], ['full', 'Full body'],
];
export const PART_IDS = PARTS.map(p => p[0]).filter(p => p !== 'full');
export const partName = id => (PARTS.find(p => p[0] === id) || [id, id])[1];

export const STYLES = [
  ['weights', 'Weights', 'Dumbbells, barbells and machines'],
  ['calisthenics', 'Calisthenics', 'Push-ups, pull-ups, squats'],
  ['mix', 'A mix', 'Some of each'],
];
export const GOALS = [
  ['muscle', 'Build muscle', 'Medium weights, medium reps'],
  ['stronger', 'Get stronger', 'Heavier weights, fewer reps, longer rests'],
  ['fat', 'Lose fat', 'More reps and shorter rests'],
  ['fitness', 'General fitness', 'A bit of everything'],
];
export const LEVELS = [
  [1, 'Easy', 'Simple moves, fewer sets. Stop each set with about 3 more left in you.'],
  [2, 'Medium', 'A bit more of everything. Stop with about 2 more left in you.'],
  [3, 'Hard', 'Tougher moves, more sets. Stop with 1 or 2 left in you.'],
];
export const LENGTHS = [20, 30, 45, 60, 90].map(n => [n, n + ' minutes', '']);
export const CARDIO = [['none', 'None'], ['first', 'First'], ['after', 'After']];
export const EASY = [['back', 'Lower back'], ['knees', 'Knees'], ['shoulders', 'Shoulders'], ['wrists', 'Wrists']];
export const FEELS = [['easy', 'Too easy'], ['right', 'About right'], ['hard', 'Too hard']];

// id, name on a button, how it reads after "Tick"
export const KIT = [
  ['Free weights', [
    ['dumbbells', 'Dumbbells', 'dumbbells'], ['barbell', 'Barbell', 'a barbell'], ['rack', 'Squat rack', 'a squat rack'],
    ['bench', 'Bench', 'a bench'], ['kettlebell', 'Kettlebell', 'a kettlebell'],
  ]],
  ['Machines', [
    ['cables', 'Cables', 'cables'], ['lat-pulldown', 'Lat pulldown', 'a lat pulldown'], ['seated-row', 'Seated row', 'a seated row'],
    ['chest-press', 'Chest press', 'a chest press'], ['pec-deck', 'Chest fly machine', 'a chest fly machine'],
    ['shoulder-press-machine', 'Shoulder press', 'a shoulder press machine'], ['leg-press', 'Leg press', 'a leg press'],
    ['leg-extension', 'Leg extension', 'a leg extension'], ['leg-curl', 'Leg curl', 'a leg curl'], ['smith', 'Smith machine', 'a Smith machine'],
    ['hip-abductor', 'Hip machine', 'a hip machine'], ['calf-machine', 'Calf machine', 'a calf machine'],
    ['back-extension', 'Back extension', 'a back extension bench'], ['assisted-pullup', 'Assisted pull-up', 'an assisted pull-up machine'],
  ]],
  ['Bars and small kit', [
    ['pullup-bar', 'Pull-up bar', 'a pull-up bar'], ['dip-bars', 'Dip bars', 'dip bars'], ['rings', 'Rings', 'rings'], ['bands', 'Bands', 'bands'],
    ['box', 'Box or step', 'a box or step'], ['ball', 'Exercise ball', 'an exercise ball'], ['ab-wheel', 'Ab wheel', 'an ab wheel'],
  ]],
  ['Cardio', [
    ['treadmill', 'Treadmill', 'a treadmill'], ['bike', 'Bike', 'a bike'], ['rower', 'Rower', 'a rower'], ['elliptical', 'Cross trainer', 'a cross trainer'],
    ['stairs', 'Stair machine', 'a stair machine'], ['ski-erg', 'Ski machine', 'a ski machine'], ['rope', 'Skipping rope', 'a skipping rope'],
  ]],
  ['Around the house', [
    ['doorway', 'Doorway', 'a doorway'], ['table', 'Sturdy table', 'a sturdy table'], ['chair', 'Chair', 'a chair'], ['towel', 'Towel', 'a towel'],
  ]],
];
export const KIT_IDS = KIT.flatMap(g => g[1].map(k => k[0]));
const kitRow = id => KIT.flatMap(g => g[1]).find(k => k[0] === id);
export const kitName = id => (kitRow(id) || [id, id])[1];
export const kitArticle = id => (kitRow(id) || [id, id, id])[2];

const HOUSE = ['doorway', 'table', 'towel'];
export const PRESETS = [
  ['full', 'Full gym', 'Everything you would expect to find', KIT_IDS.filter(k => !HOUSE.includes(k))],
  ['dumbbells', 'Dumbbells and bench', '', ['dumbbells', 'bench', 'chair']],
  ['bars', 'Bars', 'Pull-up bar and dip bars', ['pullup-bar', 'dip-bars']],
  ['body', 'Just my body', 'Floor and a wall', []],
];
export const presetOf = kit => {
  const key = [...kit].sort().join();
  const p = PRESETS.find(q => [...q[3]].sort().join() === key);
  return p ? p[0] : 'own';
};
export const kitLabel = kit => {
  const p = PRESETS.find(q => q[0] === presetOf(kit));
  if (p) return p[1];
  return kit.length <= 2 ? kit.map(kitName).join(' and ') : kit.length + ' things ticked';
};

export const listWords = (a, join = 'and') => a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' ' + join + ' ' + a[a.length - 1];
export const plural = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many);
export const labelOf = (list, id) => (list.find(r => r[0] === id) || [id, String(id)])[1];
