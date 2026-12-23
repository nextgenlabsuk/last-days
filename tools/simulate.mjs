// Runs the town without graphics and reports what people did. Usage: node tools/simulate.mjs [days]
import { World } from '../js/world.js'; import { Sim } from '../js/sim.js'; import fs from 'fs';
const idx = JSON.parse(fs.readFileSync(new URL('../art/index.json', import.meta.url))), days = +process.argv[2] || 1, S = new Sim(new World(idx, false)), D = {}; let fails = 0; const t = Date.now();
for (let i = 0; i < days * 1440; i++) { S.advance(3, .25); for (const p of S.P) { const k = p.off ? 'out of town' : p.state === 'go' ? 'walking' : p.act?.k || 'deciding'; D[k] = (D[k] || 0) + 1; } }
console.log(`${S.P.length} residents, ${days} day(s) in ${((Date.now() - t) / 1000).toFixed(1)}s, ${S.fail || 0} failed routes\n`); for (const [k, v] of Object.entries(D).sort((a, b) => b[1] - a[1])) console.log(k.padEnd(14), (v / days / 1440 / S.P.length * 100).toFixed(1) + '%'); console.log('\n' + S.log.slice(-20).map(l => `Day ${Math.floor(l.m / 1440) + 1}  ${l.t}`).join('\n'));
