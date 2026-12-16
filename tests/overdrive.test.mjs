import test from 'node:test';
import assert from 'node:assert/strict';
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {FLAG,ANGLE} from '../src/sim/command.js';
import {Encounter,replay,BANK_HP,PULSE_TICKS,VENT_TICKS,STEP,SEED} from '../src/storm/encounter.js';
import {cue} from '../src/storm/instruments.js';
import {HazardField} from '../src/storm/field.js';
import {bankPlan,emitPattern} from '../src/storm/patterns.js';

const fresh=()=>new Encounter(SEED,'overdrive');
const input=flags=>[0,0,0,0,flags,-1];

test('holding fire at spawn only breaks the centre bank and the vent clears incoming hazards',()=>{
  const g=fresh();
  while(g.phase===1 && !g.result)g.step(input(FLAG.held));
  assert.equal(g.phase,2);
  assert.equal(g.field.live.length,0);
  assert.equal(g.ventUntil,g.tick+VENT_TICKS);
  assert.equal(g.coreX,-4.25);
  const shots=g.shots;
  for(let i=1;i<VENT_TICKS;i++)g.step(input(FLAG.held|FLAG.focus));
  assert.equal(g.shots,shots);
  assert.equal(g.pulseReady,0);
  while(!g.result)g.step(input(FLAG.held));
  assert.equal(g.boss,2*BANK_HP);
  assert.equal(g.result,'defeat');
});

test('pulse tests the near face of each hazard, respects cooldown and requires a fresh press',()=>{
  const g=fresh(),press=input(FLAG.focus);
  for(const z of [4.75,4.74])g.field.emit(4,[0,.25,z],[0,0,.1],[12,.25,.25],60);
  g.step(press);
  assert.equal(g.purged,1);
  assert.equal(g.field.live[0].id,2);
  assert.equal(g.pulseReady,1+PULSE_TICKS);
  g.step();
  while(g.tick<=1+PULSE_TICKS)g.step(press);
  assert.equal(g.pulseReady,1+PULSE_TICKS);
  g.step();g.step(press);
  assert.equal(g.pulseReady,g.tick+PULSE_TICKS);
});

test('jump warning follows both live sweeps even when the next pattern is charging',()=>{
  const g=fresh();
  for(const z of [6,-8])g.field.emit(6,[0,.24,z],[0,0,.28],[12,.24,.16],90);
  assert.equal(g.plan.kind,0);
  assert.equal(cue(g),'Jump now');
  g.field.live.shift();
  assert.notEqual(cue(g),'Jump now');
  g.field.live[0].position[2]=5;
  assert.equal(cue(g),'Jump now');
});

test('all seven attacks fit the field and per-tick limits without relying on collisions',()=>{
  const seen=new Set(),far=[50,0,50];
  for(const phase of [1,2,3]){
    const f=new HazardField();
    for(let round=0;round<36;round++){
      const plan=bankPlan(round,phase,SEED,[0,0,10]);
      for(let age=0;age<plan.duration;age++){
        emitPattern(f,plan,age);
        for(const h of f.live)seen.add(h.source);
        f.advance(far,far,[.35,.9,.35]);
      }
    }
    assert.equal(f.rejected,0);
  }
  assert.deepEqual([...seen].sort(),[0,1,2,3,4,5,6]);
});

// Keep feet at the start, track the active core and react only to visible threats.
function play(hz,jump,pulse){
  const g=fresh(),clock=new FixedClock({step:STEP,maxSteps:5});
  while(!g.result)clock.advance(1/hz,()=>{
    if(g.result)return;
    const [,y,z]=g.body.position;
    const yaw=Math.atan2(-g.coreX,z+9.55)-g.body.yaw;
    const pitch=Math.atan2(1.95-(y+1.62),Math.hypot(g.coreX,z+9.55))-g.body.pitch;
    let flags=FLAG.held;
    if(jump && cue(g)==='Jump now' && g.body.grounded)flags|=FLAG.jump;
    if(pulse && g.tick>=g.pulseReady && g.field.live.some(h=>
      Math.abs(h.position[0])<.6 && h.position[2]>6 && h.position[2]<9.7))flags|=FLAG.focus;
    g.step([0,0,Math.round(ANGLE*yaw),Math.round(ANGLE*pitch),flags,-1]);
  });
  return g.receipt();
}

test('tracking alone loses, jumping wins, and a well-timed pulse saves health',()=>{
  assert.equal(play(60,false,false).state.result,'defeat');
  const jumps=play(60,true,false),both=play(60,true,true);
  assert.equal(jumps.state.result,'victory');
  assert.equal(both.state.result,'victory');
  assert.ok(both.state.hp>jumps.state.hp && both.state.purged>0);
  assert.equal(both.state.hits,90);
  assert.equal(both.format,'storm-protocol/v2');
  for(const hz of [30,120])assert.deepEqual(play(hz,true,true),both);
  assert.deepEqual(replay(both),both);
  assert.throws(()=>replay({...both,format:'storm-protocol/v1'}));
  const altered=structuredClone(both);
  altered.runs.find(([,cmd])=>cmd[4]&FLAG.focus)[1][4]^=FLAG.focus;
  assert.throws(()=>replay(altered),/mismatch/);
});
