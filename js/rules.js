// The settings on the start menu. Each one changes a number the simulation already uses; nothing here is scripted.
// new: 1 means it only makes sense for a town that has not started yet.
export const RULES = [
  { g: 'The dead', k: 'sight', n: 'How far they see', d: 1, o: [['Short', .6, 'About 8 metres by day'], ['Normal', 1, 'About 14 metres by day'], ['Long', 1.7, 'About 24 metres by day'], ['Very long', 2.6, 'About 36 metres by day']] },
  { g: 'The dead', k: 'hear', n: 'Hearing', d: 1, o: [['Poor', .5, 'Only close noises draw them'], ['Normal', 1, 'Gunshots carry a few streets'], ['Sharp', 1.8, 'Hammering and shouting bring them from far off']] },
  { g: 'The dead', k: 'speed', n: 'Speed', d: 1, o: [['Shuffling', .7, 'Easy to outwalk, never stop'], ['Normal', 1, 'Fast just after turning'], ['Runners', 1.8, 'As fast as the people they chase']] },
  { g: 'The dead', k: 'tough', n: 'Toughness', d: 1, o: [['Weak', .55, 'Go down quickly'], ['Normal', 1, 'Take a few good hits'], ['Hard', 1.9, 'Take a lot of killing, even with guns']] },
  { g: 'The dead', k: 'turn', n: 'Infection', d: 1, o: [['Fast', .3, 'A bad bite kills within 2 hours'], ['Normal', 1, 'A bad bite takes 2 to 6 hours'], ['Slow', 2.6, 'Days to hide a bite, or to find help']] },
  { g: 'The dead', k: 'herds', n: 'From outside town', d: 1, o: [['None', 0, 'Only people from the town turn'], ['Some', 1, 'Strangers often, a herd every few days'], ['Many', 2.2, 'Bigger herds, more often']] },
  { g: 'The people', k: 'nerve', n: 'Nerve', d: 1, o: [['Timid', -.22, 'More hiding and freezing'], ['Mixed', 0, 'Everyone is different'], ['Brave', .22, 'More fighting back and rescues']] },
  { g: 'The people', k: 'kind', n: 'Kindness', d: 1, o: [['Selfish', -.24, 'Doors stay shut, more raids'], ['Mixed', 0, 'Depends who is knocking'], ['Kind', .24, 'Neighbours let each other in']] },
  { g: 'The people', k: 'bond', n: 'Sticking together', d: 1, o: [['Loners', .3, 'Few groups form'], ['Normal', 1, 'Groups form when needed'], ['Close', 2, 'Groups form early']] },
  { g: 'The town', k: 'start', n: 'First bites', d: 1, new: 1, o: [['Day 1', .12, 'Within a few hours'], ['Days 1-3', 1, 'Nobody knows when'], ['After a week', 7, 'Time to get to know everyone'], ['Never', 0, 'Ordinary life, no outbreak']] },
  { g: 'The town', k: 'cases', n: 'First cases', d: 1, new: 1, o: [['One', 1, 'It may not spread at all'], ['2 or 3', 0, 'The usual start'], ['Eight', 8, 'Hard to contain']] },
  { g: 'The town', k: 'out', n: 'Getting out', d: 1, o: [['Easy', 0, 'Roads stay open and the buses get through'], ['Risky', 1, 'Police roadblocks, jams, and buses that can crash'], ['Nearly shut', 2, 'Every road east is closed and few buses make it']] },
  { g: 'The town', k: 'come', n: 'Survivors from outside', d: 1, o: [['None', 0, 'Nobody else is coming'], ['Some', 1, 'From Harrowby and Kirkfield, every day or two'], ['Many', 2.2, 'Several parties a day, until nobody is left to come']] },
  { g: 'The town', k: 'haul', n: 'The long haul', d: 1, o: [['Easier', .4, 'Food lasts longer, fewer of the dead later on'], ['Normal', 1, 'Food runs short after a week or so'], ['Brutal', 1.6, 'Almost everything runs out']] },
  { g: 'The town', k: 'winter', n: 'Winter', d: 1, o: [['Now', -1, 'Snow on the ground from the start'], ['In a week', 7, 'Time to get ready for it'], ['In 3 weeks', 21, 'A long autumn first'], ['Never', 0, 'Mild weather all year']] },
  { g: 'The town', k: 'food', n: 'Food and supplies', d: 1, new: 1, o: [['Scarce', .4, 'Hungry within days'], ['Normal', 1, 'An ordinary week of shopping'], ['Plenty', 2.5, 'Full cupboards and stocked shops']] },
  { g: 'The town', k: 'guns', n: 'Guns', d: 1, new: 1, o: [['None', 0, 'Knives, tools and bats. Soldiers keep theirs'], ['Few', 1, 'Police, the pub and a few homes'], ['Many', 3, 'Three times as many in every stash']] }
];
export const PRESETS = [
  ['Normal', 'The town as it was designed.', {}],
  ['Slow burn', 'Slow dead, long infections, a week before it starts.', { sight: 0, speed: 0, turn: 2, start: 2, cases: 0, bond: 2 }],
  ['Nightmare', 'Runners with sharp eyes and ears. Few towns last a week.', { haul: 2, sight: 2, hear: 2, speed: 2, tough: 2, turn: 1, herds: 2, start: 0, cases: 2, food: 0 }],
  ['Dog eat dog', 'Selfish people, little food, plenty of guns.', { kind: 0, bond: 0, food: 0, guns: 2 }],
  ['Hard winter', 'Snow from day one, little food, and the dead slow down in the cold.', { winter: 0, food: 0, speed: 0 }],
  ['Quiet town', 'No outbreak. Just people living.', { start: 3 }]
];
export const plain = () => Object.fromEntries(RULES.map(r => [r.k, r.d]));
export const tidy = q => { const o = plain(); for (const r of RULES) if (r.o[q?.[r.k]]) o[r.k] = q[r.k]; return o; };
export const same = (a, b) => RULES.every(r => a[r.k] === b[r.k]);
export const presetOf = q => PRESETS.find(p => same(q, tidy(p[2])))?.[0] || 'Your own';
/* the numbers behind the choices */
export const values = q => Object.fromEntries(RULES.map(r => [r.k, r.o[q[r.k]][1]]));
const clamp = v => Math.max(0, Math.min(1, v));
/* everyone keeps their own character; the setting shifts the whole town one way */
export function temper(P, v) { for (const p of P) { p.T0 ??= { ...p.T }; p.T = { ...p.T0, brave: clamp(p.T0.brave + v.nerve), worry: clamp(p.T0.worry - v.nerve), kind: clamp(p.T0.kind + v.kind) }; } }
