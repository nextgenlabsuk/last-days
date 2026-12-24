import {World} from '../../js/world.js'; import fs from 'fs';
const g=['asphalt','pave','patio','drive','conc','oakfl','darkfl','carpA','carpB','carpC','ktile','btile','dirt','lawn','rough','meadow','gravel','plough','stubble']; const s={}; for(const k of ['front','door'])for(const o of['open','closed'])for(const a of'HV')s[`${k}_${o}_${a}`]=[0,0,0,1,1,0,0,0,0];
const used=new Set(['cap_H']);for(const af of[false,true]){const w=new World({dry:1,g,s:new Proxy(s,{get:(t,k)=>t[k]})},af);w.used.forEach(n=>used.add(n));}for(const k of['front','door','glassdoor'])for(const o of['open','closed'])for(const a of'HV')used.add(`${k}_${o}_${a}`);
fs.writeFileSync('used.json',JSON.stringify([...used]));console.log(used.size);
