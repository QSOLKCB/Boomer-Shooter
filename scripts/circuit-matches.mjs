// Reproducible unattended pacing check. The human slot sends only neutral input.
import {readFileSync} from 'node:fs';
import {MatchSlot} from '../src/sim/match.js';
import {receipt} from '../src/sim/replay.js';

const matches=[];
for (const arena of ['ion','solar']) {
  const text=readFileSync(new URL('../content/'+arena+'.json',import.meta.url),'utf8');
  for (const rivals of [1,2,3]) {
    const game=new MatchSlot(text,{rivals}).current;
    let cpuFrags=0, launches=0, haste=0;
    while(!game.result) {
      game.step();
      for(const event of game.events) {
        if(event.type==='death' && event.source!=='player' && event.target!=='player' && event.source!==event.target) cpuFrags++;
        if(event.type==='launch') launches++;
        if(event.type==='pickup' && event.kind==='haste') haste++;
      }
    }
    const {state,events}=await receipt(game,text);
    matches.push({arena,rivals,ticks:game.tick,...game.result,launches,haste,cpuFrags,
      scores:game.state.actors.map(({id,kills,deaths})=>({id,kills,deaths})),state,events});
    console.error(arena,rivals,game.tick,game.result,launches,haste,cpuFrags);
  }
}
console.log(JSON.stringify({runtime:process.version,matches},null,2));
