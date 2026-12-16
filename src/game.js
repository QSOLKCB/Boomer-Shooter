import {charts} from './view/charts.js';
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {DEFAULT_SEED,LABELS} from './sim/arena.js';
import {MatchSlot,STEP} from './sim/match.js';
import {receipt,verify} from './sim/replay.js';
import {controls} from './input/controls.js';
import {Scene} from './view/scene.js';
import {Sound} from './view/audio.js';
import {el,clockText,scoreTable,updateHUD} from './view/hud.js';
import {Metrics} from './metrics.js';

export function start(maps,key) {
  const canvas=el('arena');
  let arenaText=maps.get(key), slot=new MatchSlot(arenaText), arena=slot.current.arena;
  if(key==='foundry') el('movement').value='arcade';
  let movementChosen=false;
  let scene=new Scene(canvas,arena), match=slot.current, metrics=new Metrics();
  const clock=new FixedClock({step:STEP,maxFrame:.20,maxSteps:5}), sound=new Sound();
  const lifetime=new AbortController(), on=(target,name,fn)=>target.addEventListener(name,fn,{signal:lifetime.signal});
  let mode='menu', previous=null, raf=0, disposed=false, verification=0, entryHeld=false;
  const livingInput=()=>mode==='playing'&&match.actor('player').health>0;
  const input=controls(canvas,livingInput,()=>mode==='arming'||livingInput(),beginCaptured,()=>pause('Mouse released.'),()=>{
    el('gate-message').textContent='Mouse capture is unavailable. The clock is stopped. Click here to retry, or play with drag or arrow keys.';
    el('capture-hint').textContent='Drag to aim · F fires · Esc pauses';
  });
  function render(alpha=1) {scene.draw(match,alpha,mode,Number(el('scale').value));}
  function setMode(value) {
    verification++;mode=value;document.body.dataset.mode=value;
    el('panel').hidden=value==='playing'||value==='arming';el('entry-gate').hidden=value!=='arming';
    el('hud').hidden=value!=='playing';el('board').hidden=true;
    el('settings').hidden=true;el('options').setAttribute('aria-expanded','false');document.body.classList.remove('settings-open');
    for (const id of ['limit','duration','movement','difficulty','rivals']) el(id).disabled=value==='paused';
    el('results').hidden=value!=='over';el('new').hidden=value!=='paused';
    el('menu-rules').hidden=value!=='menu';el('save').hidden=value!=='over'&&value!=='paused';
    el('damage').style.opacity='0';el('message').textContent='';
  }
  function freeze() {
    clock.setPaused(true);previous=null;cancelAnimationFrame(raf);raf=0;
    input.clear();sound.stop();
  }
  function lobby() {
    setMode('menu');
    document.body.dataset.arena=key;
    const title=arena.pack.settings.title, map=el('map-'+key);
    document.title=title+' • Boomer-Shooter';
    for (const item of el('maps').children) {
      if (item===map) item.setAttribute('aria-current','page');
      else item.removeAttribute('aria-current');
    }
    const words=title.split(' '), accent=document.createElement('em');
    accent.textContent=words[1];
    el('title').replaceChildren(words[0],document.createElement('br'),accent);
    if(words[2]) el('title').append(document.createElement('br'),words[2]);
    el('kicker').replaceChildren('ARENA '+map.textContent.slice(0,2),document.createElement('b'),'DEATHMATCH');
    el('intro').textContent={
      ion:'Ride a glowing pad to claim Haste on the skybridge. Hold Space to chain jumps and strafe in midair to build speed.',
      solar:'Contest Haste on the twin rails. Ride a pad to high ground or cut through the tunnels below.',
      foundry:'Take the high gantry or fight for armour on the casting floor.'
    }[key];
    el('action').textContent=key==='foundry'?'Enter the pit':'Enter arena';
    el('action').disabled=false;
    render();
  }
  on(el('movement'),'change',()=>{movementChosen=true;});
  for(const [next,text] of maps) on(el('map-'+next),'click',event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    if(key===next || !['menu','paused','over'].includes(mode))return;
    // Validate the candidate and construct its renderer before retiring the old one.
    let candidate,view;
    try {
      candidate=new MatchSlot(text);
      view=new Scene(canvas,candidate.current.arena);
    } catch(error) {
      el('message').textContent=error.message;
      return;
    }
    freeze(); scene.dispose(); clock.reset();
    key=next; arenaText=text; slot=candidate; match=slot.current; arena=match.arena;
    scene=view; metrics=new Metrics();
    if(!movementChosen)el('movement').value=key==='foundry'?'arcade':'arena';
    history.replaceState(null,'','?arena='+key);
    lobby();
  });
  function pause(reason='Match paused.') {
    if(mode!=='playing' && mode!=='arming') return;
    setMode('paused');freeze();
    el('kicker').textContent='MATCH SUSPENDED';el('title').textContent='Paused.';
    el('intro').textContent=reason+' Your position, ammunition and match clock are held.';
    el('action').textContent='Resume';el('action').focus();
  }
  function finish() {
    setMode('over');freeze();
    const won=match.result.winner==='player';
    el('kicker').textContent='MATCH COMPLETE  /  '+match.result.reason.toUpperCase();
    el('title').textContent=won?'Victory.':'Defeat.';
    el('intro').textContent=(LABELS[match.result.winner]??match.result.winner)+' wins on '+arena.pack.settings.title+'. Match time '+clockText(match.tick)+'.';
    scoreTable(el('results'),match.state.actors);el('action').textContent='Rematch';el('action').focus();
  }
  function frame(now) {
    raf=0;if(mode!=='playing')return;
    const began=performance.now(), interval=previous===null?0:Math.max(0,now-previous);previous=now;
    const result=clock.advance(interval/1000,()=>{
      const start=performance.now();scene.before(match);
      const command=input.sample(Number(el('sens').value),el('invert').checked,match.movement==='arena',match.units[0].feel.presentation().selected);
      match.step(command);scene.feedback(match);sound.events(match);
      if(match.events.some(e=>e.type==='death'&&e.target==='player'))input.clear(false);
      metrics.ticks.add([match.tick,performance.now()-start]);
      if(match.result)clock.setPaused(true);
    });
    render(result.alpha);updateHUD(match,input.locked,scene);
    metrics.frame(match.tick,interval,performance.now()-began,result.steps,result.dropped,scene.stats.drawCalls,scene.stats.submittedTriangles,
      match.state.projectiles.length,match.state.actors.filter(a=>a.health>0).length,match.work);
    if(match.result)finish();else raf=requestAnimationFrame(frame);
  }
  function prepare(fresh) {
    if(disposed || !['menu','paused','over'].includes(mode))return false;
    if(fresh) {
      const candidate=slot.replace(arenaText,{limit:Number(el('limit').value),duration:Number(el('duration').value),seed:DEFAULT_SEED,
        rivals:Number(el('rivals').value),
        rulesVersion:arena.jets.length||el('movement').value==='arena'||el('rivals').value!=='3'?3:2,
        movement:el('movement').value,difficulty:el('difficulty').value});
      match=candidate;metrics=new Metrics();scene.reset();clock.reset();el('notice').textContent='';
    }
    setMode('arming');clock.setPaused(true);previous=null;entryHeld=false;input.clear();input.useDrag(false);
    el('gate-message').textContent='Waiting for mouse capture. The match clock is stopped.';
    el('capture-hint').textContent='Arrow keys aim · F fires · Esc pauses';
    render();
    if(el('sound').checked) sound.enable().then(ok=>{
      if(!ok&&mode==='playing'&&!sound.enabled){el('capture-hint').textContent='Audio unavailable · F fires · Esc pauses';}
    });
    return true;
  }
  function begin() {
    if(mode!=='arming'||disposed)return;
    cancelAnimationFrame(raf);raf=0;
    setMode('playing');clock.setPaused(false);previous=null;
    if(!input.locked)canvas.focus();
    updateHUD(match,input.locked,scene);raf=requestAnimationFrame(frame);
  }
  function beginCaptured() {
    if(mode!=='arming' || entryHeld || !input.locked || raf)return;
    // Chromium can echo the unlocked cursor's reposition at the end of the
    // join click. Drain that gesture before admitting the first look sample.
    raf=requestAnimationFrame(()=>{
      raf=0;
      if(mode==='arming' && !entryHeld && input.locked){input.discardPointerSample();begin();}
    });
  }
  on(document,'pointerdown',e=>{
    if(mode==='arming' && e.pointerType==='mouse' && e.button===0)entryHeld=true;
  });
  for(const event of ['pointerup','pointercancel'])on(document,event,e=>{
    if(mode==='arming' && e.pointerType==='mouse' && (e.button===0 || event==='pointercancel')){
      entryHeld=false;beginCaptured();
    }
  });
  for(const button of [el('action'),el('new')]) {
    const fresh=()=>button===el('new') || mode!=='paused';
    on(button,'pointerdown',e=>{
      if(e.button!==0 || !prepare(fresh()))return;
      if(e.pointerType!=='mouse') begin();
    });
    // Native keyboard activation uses the arrow-key/F control scheme.
    on(button,'click',e=>{if(e.detail===0 && prepare(fresh()))begin();});
  }
  on(el('free-look'),'pointerdown',e=>e.stopPropagation());
  on(el('free-look'),'click',()=>{
    if(mode!=='arming')return;
    input.clear();input.useDrag(true);
    el('capture-hint').textContent='Drag or arrow keys aim · F fires · Esc pauses';
    begin();
  });
  on(el('options'),'click',()=>{
    const opening=el('settings').hidden;el('settings').hidden=!opening;el('options').setAttribute('aria-expanded',String(opening));
    document.body.classList.toggle('settings-open',opening);
  });
  on(el('rivals'),'change',()=>el('combatants').textContent='0'+(1+Number(el('rivals').value)));
  on(el('limit'),'change',()=>el('rule-frags').textContent=el('limit').value);
  on(el('duration'),'change',()=>el('rule-time').textContent=clockText(Number(el('duration').value)));
  on(el('scale'),'change',()=>render());
  on(el('save'),'click',async()=>{
    const data=await receipt(match,arenaText), a=document.createElement('a'), url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
    a.href=url;a.download=key+'-'+data.ticks+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  on(el('verify-file'),'click',()=>el('replay-file').click());
  on(el('replay-file'),'change',async event=>{
    const file=event.target.files[0];event.target.value='';
    if(!file)return;
    const request=++verification;
    try {
      if(file.size>4000000)throw new Error('Replay exceeds 4 MB.');
      const checked=await verify(await file.text(),maps,async(tick,total)=>{
        if(request!==verification || disposed)throw new Error('Cancelled');
        el('message').textContent='Verifying '+tick+' / '+total+' ticks…';
        await new Promise(resolve=>setTimeout(resolve,0));
      });
      if(request===verification)el('message').textContent='Verified '+checked.ticks+' ticks. State and event hashes match.';
    } catch(error) {
      if(request===verification)el('message').textContent='Replay check: '+error.message;
    }
  });
  on(window,'keydown',e=>{
    if(mode==='arming' && (e.code==='Escape'||e.code==='KeyP')){e.preventDefault();pause();return;}
    if(mode!=='playing')return;
    if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();pause();}
    if(e.code==='Tab'){e.preventDefault();el('board').hidden=false;scoreTable(el('board'),match.state.actors);}
  });
  on(window,'keyup',e=>{if(e.code==='Tab')el('board').hidden=true;});
  on(window,'blur',()=>pause('Window lost focus.'));
  on(document,'visibilitychange',()=>{if(document.hidden)pause('Tab hidden.');});
  on(window,'resize',()=>{if(mode!=='playing'&&mode!=='error')render();});
  on(canvas,'webglcontextlost',e=>{
    e.preventDefault();setMode('error');freeze();scene.dispose();el('title').textContent='Graphics paused';
    el('intro').textContent='Waiting for WebGL to restore the arena.';el('action').disabled=true;el('options').hidden=true;
  });
  on(canvas,'webglcontextrestored',()=>{
    scene=new Scene(canvas,arena);render();
    setMode('paused');el('title').textContent='Graphics restored';el('intro').textContent='The previous match is ready.';
    el('action').textContent=match.result?'Rematch':'Resume';el('action').disabled=false;el('options').hidden=false;
    if(match.result)finish();
  });
  on(window,'pagehide',()=>{
    disposed=true;freeze();input.dispose();scene.dispose();sound.dispose();lifetime.abort();
  });
  window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();},{once:false});
  // Inspection returns detached data. Browser evidence uses normal controls for mutations.
  window.foundry=Object.freeze({
    inspect:()=>structuredClone({mode,arena:key,flying:match.units[0].flying,velocity:match.units[0].body.velocity,tick:match.tick,seed:match.seed,movement:match.movement,difficulty:match.difficulty,result:match.result,actors:match.state.actors,
      weapons:match.state.weapons,look:match.units[0].body.yaw,pitch:match.units[0].body.pitch,aim:match.units[0].feel.presentation(),projectiles:match.state.projectiles.length,
      feed:match.feed,work:match.work,view:scene.stats,voices:sound.voices.size,audio:sound.enabled,
      captured:input.locked,rafPending:!!raf,disposed,profiles:match.units.slice(1).map(u=>[u.id,u.brain.mode,u.brain.target])}),
    metrics:()=>metrics.export(),replay:()=>receipt(match,arenaText)
  });
  charts(maps);
  lobby();
}
