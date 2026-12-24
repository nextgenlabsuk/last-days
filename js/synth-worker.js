import { MAKE } from './synth.js';
for (const k of Object.keys(MAKE).sort((a, b) => (/crowd|yard|tv|engine|groan|snarl|moan|rasp|gurgle|shriek|horde|thunder/.test(a) - /crowd|yard|tv|engine|groan|snarl|moan|rasp|gurgle|shriek|horde|thunder/.test(b)))) { const r = MAKE[k](), L = Array.isArray(r) ? r : [r]; postMessage({ k, L }, L.map(a => a.buffer)); } postMessage({ done: 1 });
