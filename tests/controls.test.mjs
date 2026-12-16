import test from 'node:test';
import assert from 'node:assert/strict';
import {controls} from '../src/input/controls.js';
import {Encounter} from '../src/storm/encounter.js';

test('Storm drains wheel input without a slot and deathmatch still cycles both ways',()=>{
  const surface=new EventTarget();
  surface.ownerDocument=new EventTarget();
  const canvas=Object.assign(new EventTarget(),{ownerDocument:surface.ownerDocument,closest:()=>surface});
  const previous=globalThis.window;
  globalThis.window=new EventTarget();
  const input=controls(canvas,()=>true,()=>true);
  const scroll=deltaY=>surface.dispatchEvent(Object.assign(new Event('wheel',{cancelable:true}),{deltaY}));
  try {
    const storm=new Encounter();
    for(const direction of [1,-1]) {
      scroll(direction);
      const command=input.sample(1,false);
      storm.step(command);
      assert.equal(command[5],-1);
      assert.equal(input.sample(1,false,true,1)[5],-1);
    }
    assert.equal(storm.tick,2);
    for(const invalid of [null,-1,3,1.5,NaN]) {
      scroll(1);
      assert.equal(input.sample(1,false,false,invalid)[5],-1);
    }
    scroll(-1);
    assert.equal(input.sample(1,false,true,0)[5],2);
    scroll(1);
    assert.equal(input.sample(1,false,true,2)[5],0);
  } finally {
    input.dispose();
    if(previous===undefined) delete globalThis.window;
    else globalThis.window=previous;
  }
});
