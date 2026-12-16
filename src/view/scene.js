import {alloy} from './alloy.js';
import {Renderer,boxVertices} from '../../vendor/vanillajs/modules/render-webgl/index.js';
import {mix,perspective,multiplyMatrices,viewMatrix,quatMultiply,rotate} from '../../vendor/vanillajs/modules/math/index.js';
import {characterView} from '../../vendor/vanillajs/modules/character/index.js';
import {steelworks,castingWheels} from './steelworks.js';
import {monument,beacons} from './monument.js';
import {machine,viewGun,place} from './models.js';
import {bearing,shotStyles} from './feedback.js';

const glow={haste:[1.6,.83,.1],health:[.31,1,.65],armour:[.28,.85,1],ammo:[1,.65,.19]};
const orange=[1,.49,.10], bright=[1,.91,.60];
function pickupMesh(out,p,t) {
  const [x,y,z]=p.position, c=glow[p.kind];
  boxVertices([x,y+.045,z],[.93,.085,.93],[.13,.19,.2],out);
  for(const side of [-1,1]) boxVertices([x+side*.44,y+.09,z],[.045,.055,.90],c,out);
  const height=y+.60+.085*Math.sin(t*.075+x), model=[];
  const box=(pos,size,color)=>boxVertices(pos,size,color,model);
  if (p.kind==='haste') {
    for(const sign of [-1,1]) for(let j=0;j<5;j++)
      box([sign*j*.055,.27-j*.05,.01],[.06,.22,.14],c);
    box([0,-.13,0],[.085,.26,.1],bright);
  } else if (p.kind==='health') {
    box([0,0,0],[.40,.15,.14],c);box([0,0,0],[.15,.42,.14],c);
  } else if (p.kind==='armour') {
    box([0,.05,0],[.42,.25,.16],c);box([0,-.12,0],[.27,.13,.15],c);
    box([0,.05,-.09],[.22,.058,.02],[.88,.98,1]);
  } else for(let j=-1;j<=1;j++) {
    box([j*.12,0,0],[.086,.31,.11],c);box([j*.12,.18,0],[.07,.07,.09],bright);
  }
  place(out,model,[x,height,z],t*.025);
}

function trace(lines,a,b,c) { lines.push(...a,...c,...b,...c); }
function fragment(world,p,eye,forward,size,color) {
  const depth=(p[0]-eye[0])*forward[0]+(p[1]-eye[1])*forward[1]+(p[2]-eye[2])*forward[2];
  if(depth<=.25)return;
  // Keep close splash debris small enough to see the attacker through it.
  const side=Math.min(size,depth*.022);
  boxVertices(p,[side,side,side],color,world);
}
function orientation(yaw,pitch) {
  return quatMultiply([0,Math.sin(yaw/2),0,Math.cos(yaw/2)],[Math.sin(pitch/2),0,0,Math.cos(pitch/2)]);
}

export class Scene {
  constructor(canvas,arena) {
    this.r=new Renderer(canvas);
    this.surface=alloy(this.r);
    this.circuit=arena.jets.length>0;
    const sky=arena.pack.manifest.id==='solar-divide'?[.94,.41,.2]:[.075,.052,.17];
    this.primary=arena.pack.manifest.id==='solar-divide'?[1,.4,.07]:this.circuit?[.06,.67,.95]:[.97,.45,.12];
    this.secondary=this.circuit && this.primary[0]<.5?[.58,.19,.98]:[.22,.49,.65];
    this.r.gl.clearColor(...(this.circuit?sky:[.16,.19,.19]),1);
    this.structure=this.r.mesh(this.circuit?monument(arena):steelworks(arena));
    this.dynamic=this.r.mesh([]); this.lines=this.r.mesh([],'lines');
    this.guns=[0,1,2].map(i=>this.r.mesh(viewGun(i)));
    const flash=[]; boxVertices([.31,-.24,-1.10],[.08,.095,.15],bright,flash);
    boxVertices([.31,-.24,-1.22],[.039,.044,.13],orange,flash);
    this.flashMesh=this.r.mesh(flash);
    this.models=arena.pack.bots.types.map((p,i)=>machine(i,p.color));
    this.styles=new Map(arena.pack.arsenal.weapons.map(w=>[w.id,shotStyles[w.archetype]]));
    this.effects=[]; this.reset();
    this.stats={drawCalls:0,submittedTriangles:0,buffers:this.r.meshes.size,staticTriangles:this.structure.count/3};
  }
  reset() {this.medal=null;this.combo=0;this.effects.length=0;this.previous=null;this.incoming=null;this.hitKind='body';}
  before(match) {this.previous=match.state;}
  feedback(match) {
    const shots=new Map();
    let confirmation=null;
    for(const e of match.events) {
      if(e.type==='launch' && e.actor==='player') this.medal={tick:match.tick,label:'LIFTOFF'};
      if(e.type==='shot') shots.set(e.shot,e);
      if(e.type==='death') {
        this.effects.push({...e,point:[...match.actor(e.target).position]});
        if(e.target==='player') { this.combo=0; this.medal=null; }
        else if(e.source==='player') {
          confirmation='frag';
          this.combo=this.combo && match.tick-this.lastFrag<180?this.combo+1:1;
          this.lastFrag=match.tick;
          const label=this.combo>1?this.combo+'× MULTI FRAG':match.units[0].flying?'AIR FRAG':'FRAG +1';
          this.medal={tick:match.tick,label};
        }
      } else if(e.type==='damage') {
        if(e.source==='player' && e.target!=='player' && confirmation!=='frag')
          confirmation=e.part==='head'?'head':(confirmation??'body');
        if(e.target==='player') {
          const point=e.kind==='explosion'?e.point:(shots.get(e.shot)?.origin??
            this.previous?.projectiles.find(p=>p.data.shot===e.shot)?.position);
          const angle=point && bearing(match.actor('player').position,point);
          if(angle!=null) this.incoming={angle,tick:match.tick};
        }
      } else if(e.type==='respawn' && e.actor==='player') this.incoming=null;
      else if (['shot','trace','impact','explosion'].includes(e.type)) {
        const style=this.styles.get(shots.get(e.shot)?.weapon)??shotStyles.projectile;
        this.effects.push({...e,style});
      }
    }
    if(confirmation) this.hitKind=confirmation;
    this.effects=this.effects.filter(e=>match.tick-e.tick<=17).slice(-80);
  }
  draw(match,alpha,mode,resolution) {
    const r=this.r, gl=r.gl, world=[], lines=[], tick=match.tick, dt=tick+alpha;
    const player=match.units[0], view=characterView(player.body), current=match.actor('player');
    const position=a=>{
      const before=this.previous?.actors.find(v=>v.id===a.id);
      return before?.health>0 && a.health>0 ? mix(before.position,a.position,alpha) : a.position;
    };
    let eye=position(current).map((v,i)=>v+(i===1?(current.health?player.body.eyeHeight:.48):0));
    let camera=view.orientation;
    if(mode==='menu') { eye=[12.0,5.7,16.3]; camera=orientation(.57,-.185); }
    if(mode==='menu' && this.circuit) { eye=[-2.5,6.5,18.7]; camera=orientation(.24,-.22); }
    const forward=rotate(camera,[0,0,-1]);
    const feel=player.feel.presentation();
    r.begin(eye,camera,{fog:.014,fov:feel.fov,resolution});
    const [first,second]=match.arena.jets;
    this.surface?.begin(eye,dt,this.primary,this.secondary,first?.position??[0,0,2],second?.position??[-15,0,-9]);
    if(this.circuit) beacons(world,match.arena,dt);
    else castingWheels(world,match.arena.pack.settings.size/2,dt,true);
    for(const bot of match.units.slice(1)) {
      const a=match.actor(bot.id); if (!a.health) continue;
      const p=position(a), motion=Math.hypot(bot.body.velocity[0],bot.body.velocity[2]);
      const stride=Math.sin(dt*.22+bot.index)*Math.min(motion/5,1);
      place(world,this.models[bot.index],p,bot.body.yaw,Math.abs(stride)*.03,stride*.51);
      if(bot.hasteUntil>tick) for(const side of [-1,1])
        boxVertices([p[0]+side*.26,p[1]+1.45,p[2]],[.105,.22,.105],glow.haste,world);
      const b=bot.brain, until=Math.max(b.ready,b.nextShot)-tick;
      if(b.target && b.mode==='engage' && until>0 && until<=9) {
        const loadout=match.loadout(bot.id), timer=loadout.timers.find(t=>t.id===loadout.selected);
        if(timer.ammo>0 && timer.reloadRemaining===0 && timer.cooldown<=until/60) {
          const c=this.styles.get(loadout.selected).color, pulse=.055+.006*(9-until);
          boxVertices([p[0]-.28*Math.sin(bot.body.yaw),p[1]+1.38,p[2]-.28*Math.cos(bot.body.yaw)],[pulse,.07,pulse],c,world);
        }
      }
    }
    for(const p of match.pickups) if(p.ready<=tick) pickupMesh(world,p,dt);
    for(const shot of match.state.projectiles) {
      const p=shot.position;
      boxVertices(p,[.18,.18,.24],bright,world);
      trace(lines,p,p.map((v,i)=>v-shot.velocity[i]*.052),shotStyles.projectile.color);
    }
    for(const e of this.effects) {
      const age=tick-e.tick;
      if(e.type==='trace'&&age<=e.style.traceTicks) trace(lines,e.from,e.to,e.style.color);
      if(e.type==='shot'&&age<5&&e.source!=='player') {
        const p=e.origin.map((v,i)=>v+e.direction[i]*.43);
        boxVertices(p,e.style.flash,e.style.color,world);
      }
      if(e.type==='death' && age<=16) {
        const color=match.units.find(u=>u.id===e.target)?.profile?.color??bright;
        for(let j=0;j<6;j++) {
          const angle=j*2.4+e.shot;
          const p=[e.point[0]+Math.cos(angle)*age*.043,e.point[1]+.77+Math.sin(j+1)*.27+age*.052-age*age*.004,e.point[2]+Math.sin(angle)*age*.043];
          fragment(world,p,eye,forward,.11,j%3===0?bright:color);
        }
      }
      if(e.type==='impact'||e.type==='explosion') {
        const explosive=e.type==='explosion', life=explosive?16:7;
        if(age>life) continue;
        const n=explosive?14:e.style.sparks;
        for(let i=0;i<n;i++) {
          const a=(i*2.4+e.shot)*1.8, size=(explosive?.12:.046)*(1-age/(life+1));
          const radius=(explosive?.085:.023)*age;
          const p=[e.point[0]+Math.cos(a)*radius,e.point[1]+Math.sin(i+e.shot)*radius+radius*.27,e.point[2]+Math.sin(a)*radius];
          fragment(world,p,eye,forward,size,i%2?e.style.color:bright);
        }
      }
    }
    r.update(this.dynamic,world); r.update(this.lines,lines);
    let calls=0, triangles=0;
    const draw=mesh=>{if(mesh.count){r.draw(mesh);calls++;if(mesh.mode===gl.TRIANGLES)triangles+=mesh.count/3;}};
    draw(this.structure); this.surface?.actors(); draw(this.dynamic); draw(this.lines);
    if(mode!=='menu' && current.health>0) {
      // Weapon occupies its own depth layer; its kick never rotates the aim ray.
      const motion=Math.min(1,Math.hypot(...player.body.velocity)/8);
      const reload=match.loadout('player').timers[feel.selected].reloadRemaining;
      const lower=reload>0 ? .16*Math.sin(Math.PI*reload/player.feel.profile().weapon.reload) : 0;
      const lens=player.feel.profile().view, focus=(lens.hipFov-feel.fov)/(lens.hipFov-lens.adsFov);
      const sway=motion*(1-.8*focus), sightY=[-.137,-.143,-.084][feel.selected];
      const sightX=feel.selected===0?.31:.32;
      const offset=[sightX*focus+Math.sin(dt*.19)*sway*.008,sightY*focus+lower+Math.cos(dt*.38)*sway*.006,-feel.recoil*.9];
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(r.vp,false,multiplyMatrices(perspective(1.14,gl.drawingBufferWidth/gl.drawingBufferHeight,.04,12),viewMatrix(offset,[0,0,0,1])));
      gl.uniform1f(r.fog,0); this.surface?.hand(feel.flash>0?1:0); draw(this.guns[feel.selected]);
      if(feel.flash>0) draw(this.flashMesh);
    }
    Object.assign(this.stats,{alloy:!!this.surface,drawCalls:calls,submittedTriangles:triangles,lines:lines.length/12,width:gl.drawingBufferWidth,height:gl.drawingBufferHeight});
  }
  dispose() {this.r.dispose();this.reset();this.stats.buffers=0;}
}
