import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {findPath} from '../vendor/vanillajs/modules/navigation/index.js';
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {readArena,sight} from '../src/sim/arena.js';
import {Match,MatchSlot,STEP} from '../src/sim/match.js';
import {FLAG} from '../src/sim/command.js';
import {receipt,verify} from '../src/sim/replay.js';
import {monument} from '../src/view/monument.js';

const load=id=>readFileSync(new URL('../content/'+id+'.json',import.meta.url),'utf8');
const forward=[0,-1,0,0,0,-1];

for(const name of ['ion','solar']) {
  const text=load(name), arena=readArena(text);
  test(name+' | ground routes connect all starts and jets, solid decks stop rays',()=>{
    const {grid}=arena, cell=([x,,z])=>grid.worldToCell([x,z]);
    for(const p of [...arena.starts,...arena.jets.map(j=>j.position)]) {
      const route=findPath(grid,cell(arena.starts[0]),cell(p),{maxExpanded:2048});
      assert.ok(route.path.length,JSON.stringify(p));
    }
    for(const j of arena.jets) {
      const [x,y,z]=j.landing;
      assert.equal(sight(arena,[x,1,z],[x,y+1,z]),false);
    }
    const mesh=monument(arena);
    assert.ok(mesh.length/18<12000 && mesh.every(Number.isFinite));
  });
  test(name+' | both pads land on their own decks and grant a timed boost',()=>{
    for(const jet of arena.jets) {
      const data=JSON.parse(text);
      data.pack.entries.find(e=>e.id==='spawns').data.player=jet.position;
      const m=new MatchSlot(JSON.stringify(data),{rivals:1}).current;
      const player=m.units[0];
      m.step();
      assert.ok(player.flying);
      let apex=0, claims=0;
      for(let i=0;i<65;i++) {
        m.step();
        apex=Math.max(apex,player.body.position[1]);
        claims+=m.events.filter(e=>e.type==='pickup' && e.actor==='player' && e.kind==='haste').length;
      }
      assert.ok(apex>4.6 && apex<5 && player.body.grounded && !player.flying);
      assert.ok(Math.abs(player.body.position[1]-3.5)<.001);
      assert.equal(claims,1);
      assert.equal(m.pickups.find(p=>p.ready>0 && p.kind==='haste').ready-player.hasteUntil,1080);
      for(let i=0;i<10;i++)m.step(forward);
      assert.ok(Math.abs(Math.hypot(...player.body.velocity)-15)<.01);
    }
  });
  test(name+' | rival launches, real CPU frags, bounded actors and independent replay',async()=>{
    const m=new Match(arena,{limit:50});
    let launch=false, frag=false;
    for(let i=0;i<3000 && !(launch&&frag);i++) {
      m.step();
      for(const e of m.events) {
        if(e.type==='launch' && e.actor!=='player')launch=true;
        if(e.type==='death' && e.source!==e.target && e.source!=='player' && e.target!=='player')frag=true;
      }
    }
    assert.ok(launch && frag,JSON.stringify({launch,frag}));
    const tape=await receipt(m,text);
    assert.equal(tape.format,'foundry-pit.replay.3');
    assert.deepEqual(await verify(JSON.stringify(tape),text),tape);
    await assert.rejects(verify(JSON.stringify({...tape,rivals:4}),text));
    await assert.rejects(verify(JSON.stringify(tape),load('foundry')));
  });
}

test('Duel and three-way matches, held hop, air steering and v3 render parity',async()=>{
  const text=load('ion'), arena=readArena(text);
  for(const rivals of [1,2,3]) {
    const m=new Match(arena,{rivals});
    assert.equal(m.units.length,rivals+1);
    const tape=await receipt(m,text);
    assert.deepEqual(await verify(JSON.stringify(tape),text),tape);
  }
  let reference;
  for(const hz of [30,60,120]) {
    const m=new Match(arena,{rivals:1}), clock=new FixedClock({step:STEP});
    let jumps=0,peak=0;
    const body=m.units[0].body;
    for(let f=0;f<hz*2;f++) clock.advance(1/hz,()=>{
      const vy=body.velocity[1];
      m.step(m.tick<8?forward:[m.tick<30?1:0,0,0,0,FLAG.jump,-1]);
      if(vy<=0 && body.velocity[1]>0) jumps++;
      peak=Math.max(peak,Math.hypot(body.velocity[0],body.velocity[2]));
    });
    assert.equal(m.tick,120);
    assert.ok(peak>14 && peak<=18.001 && jumps>=2,JSON.stringify({peak,jumps}));
    const tape=await receipt(m,text);
    reference??=tape;
    assert.deepEqual(tape,reference);
  }
});

test('Invalid jets, legacy tuning and roster replacements are atomic',()=>{
  const text=load('ion'), slot=new MatchSlot(text), before=slot.current;
  for(const edit of [
    j=>j.position=[20,0,0], j=>j.position=[0,0,0], j=>j.landing='missing',
    j=>j.script='no', j=>j.position=[0,1,10]
  ]) {
    const bad=JSON.parse(text);edit(bad.launchPads[0]);
    assert.throws(()=>slot.replace(JSON.stringify(bad)));
  }
  assert.throws(()=>slot.replace(text,{rulesVersion:2}));
  assert.throws(()=>slot.replace(load('foundry'),{movement:'arena',rulesVersion:2}));
  for(const rivals of [0,-1,4,1.5])assert.throws(()=>slot.replace(text,{rivals}));
  assert.equal(slot.current,before);
});

test('Arena reloads a dry magazine and binds the exact local map and roster',async()=>{
  const maps=new Map(['ion','solar','foundry'].map(id=>[id,load(id)]));
  const m=new MatchSlot(maps.get('solar'),{rivals:1}).current;
  let reloaded=false;
  for(let i=0;i<210;i++) {
    m.step([0,0,0,0,FLAG.held,1]);
    const t=m.loadout('player').timers[1];
    if(t.ammo===0 && t.reloadRemaining>0) {reloaded=true;break;}
  }
  assert.ok(reloaded);
  const tape=await receipt(m,maps.get('solar'));
  assert.deepEqual(await verify(JSON.stringify(tape),maps),tape);
  await assert.rejects(verify(JSON.stringify({...tape,rivals:2}),maps));
  maps.delete('solar');
  await assert.rejects(verify(JSON.stringify(tape),maps),/Unknown arena/);
});

test('Solar rivals leave cover long enough to contest the floor again',()=>{
  const m=new MatchSlot(load('solar')).current;
  let retreats=0;
  const previous=new Map();
  for(let i=0;i<1200;i++) {
    m.step();
    for(const {brain} of m.units.slice(1)) {
      const end=brain.coverUntil;
      if(!end || previous.get(brain)===end) continue;
      if(previous.has(brain)) assert.ok(end-68>=previous.get(brain)+180);
      previous.set(brain,end);
      retreats++;
    }
  }
  assert.ok(retreats>0);
});
