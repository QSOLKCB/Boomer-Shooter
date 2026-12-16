import {readFile} from 'node:fs/promises';
import {verify} from '../src/sim/replay.js';
const tape=await readFile(process.argv[2],'utf8');
const arenas=new Map();
for(const id of ['foundry','ion','solar']) {
  arenas.set(id,await readFile(new URL('../content/'+id+'.json',import.meta.url),'utf8'));
}
const result=await verify(tape,arenas);
console.log(JSON.stringify({ticks:result.ticks,state:result.state,events:result.events},null,2));
