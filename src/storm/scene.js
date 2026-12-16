import {alloy} from '../view/alloy.js';
import {Renderer,boxVertices} from '../../vendor/vanillajs/modules/render-webgl/index.js';
import {characterView} from '../../vendor/vanillajs/modules/character/index.js';
import {perspective,multiplyMatrices,viewMatrix,quatMultiply} from '../../vendor/vanillajs/modules/math/index.js';
import {viewGun} from '../view/models.js';
import {CHARGE,gateLane} from './patterns.js';
import {BoxVertexStream,BOX_STREAM_FLOATS} from '../../vendor/render-packing/index.js';
import {CORE,PULSE_TICKS,PULSE_RADIUS} from './encounter.js';

const coal=[.11,.14,.17],iron=[.25,.32,.35],edge=[.42,.48,.47],brass=[.66,.40,.19];
const light=[1,.78,.34],heat=[1,.34,.08],ice=[.15,.9,.92];
const colors=[[1,.36,.12],[.18,1,.88],[.90,.42,1],[1,.72,.16],[.28,.88,1],[1,.26,.58],[.55,1,.54]];
const phaseColors=[heat,ice,colors[2]];
const tau=2*Math.PI;
function ring(out,x,y,z,radius,width,color,segments=48) {
  for(let i=0;i<segments;i++){
    const a=tau*i/segments,b=tau*(i+1)/segments;
    for(const [angle,r] of [[a,radius],[a,radius-width],[b,radius],[b,radius],[a,radius-width],[b,radius-width]])
      out.push(x+Math.cos(angle)*r,y+Math.sin(angle)*r,z,...color);
  }
}
function court() {
  const out=[],box=(x,y,z,w,h,d,c)=>boxVertices([x,y,z],[w,h,d],c,out);
  box(0,-.3,2,29,.6,29,[.20,.25,.27]);
  for(let j=-8;j<=15;j+=2)box(0,.008,j,24,.008,.038,coal);
  for(let i=-12;i<=12;i+=2){
    box(i,.009,3,.035,.012,24,coal);
    for(let j=-7;j<16;j+=3)box(i,.022,j,.055,.015,.65,[.42,.48,.45]);
  }
  for(const s of [-1,1]){
    box(s*12,.27,3,.24,.54,25,iron);box(s*12,.55,3,.28,.04,25,ice);
    for(let j=-20;j<=16;j+=5){
      box(s*15,4,j,2.1,8,1.5,coal);box(s*14.1,3,j,.3,6,.65,brass);
      box(s*13.9,4.1,j,.12,4.1,.21,light);box(s*15,8,j,4,.6,1.6,iron);
    }
    box(s*15,7.9,-3,1,.9,44,iron);
    for(let i=0;i<3;i++) {
      box(s*(14.6+i*.54),8.65,-4,.32,.34,43,i===1?brass:edge);
      for(let j=-22;j<=16;j+=4)box(s*(14.6+i*.54),8.65,j,.44,.46,.18,coal);
    }
    for(let j=-20;j<=16;j+=6) {
      box(s*17.7,4.4,j,4.5,8.8,5.7,iron);
      for(let k=0;k<4;k++)box(s*15.36,2+k*.73,j,.16,.17,3.8,k===2?heat:edge);
    }
    for(let i=0;i<4;i++){
      const x=s*(3.5+i*1.55),h=9+(i%3)*1.15;
      box(x,h/2,-16.4-i*.3,.96,h,2,coal);
      box(x,h-.2,-15.3-i*.3,.7,.25,.13,brass);
      box(x,h-1.9,-15.32-i*.3,.14,2.8,.16,heat);
    }
    // Shoulder forgings, stepped forearms and brass induction coils.
    box(s*3.2,4.8,-12.2,2.0,3.2,2.8,iron);
    box(s*3.35,6.6,-12.2,2.6,.68,3.15,edge);
    for(let i=0;i<5;i++)box(s*(3.5+i*.18),4.8-i*.56,-11.05,1.5,.45,1.4,i%2?brass:iron);
    box(s*4.25,1.45,-11.1,2.1,1,2.0,coal);
    box(s*4.25,1.48,-10.05,1.5,.25,.09,heat);
  }
  box(0,.36,15,24,.72,.28,iron);box(0,.75,15,24,.055,.31,ice);
  box(0,.16,-8.86,24,.32,.1,brass);
  box(0,2.5,-12.5,5.25,5,3,coal);
  box(0,5.7,-13,6.3,4.4,2.8,iron);
  ring(out,0,5.7,-11.45,3.15,.39,brass);
  ring(out,0,5.7,-11.43,2.69,.09,light);
  ring(out,0,5.7,-11.41,2.48,2.48,coal);
  for(let i=0;i<16;i++){
    const a=i*tau/16;
    box(Math.cos(a)*2.94,5.7+Math.sin(a)*2.94,-11.40,.13,.13,.12,light);
  }
  box(0,1.93,-10.14,3.46,3.44,.48,edge);
  for(let i=0;i<5;i++)box((i-2)*.64,3.88,-10.35,.44,.54,.6,brass);
  // Vault behind the engine. Narrow radial trusses and sequential conductors
  // form an aperture above the unbroken playing surface.
  const midnight=[.048,.057,.118], sleeve=[.18,.22,.32], rose=[1.12,.17,.3];
  box(0,10,-27,64,36,1,midnight);
  box(0,19,-1,42,1,55,midnight);
  box(0,8,19,38,20,1,midnight);
  for(let i=0;i<48;i++){
    const a=tau*i/48;
    const v=(r,da)=>[r*Math.cos(a+da),6+r*Math.sin(a+da),-24.7];
    for(const p of [v(7,0),v(16,.018),v(16,.083),v(7,0),v(16,.083),v(7,.038)])
      out.push(...p,...(i%3?sleeve:rose));
  }
  for(const [r,w,c] of [[14,.25,rose],[13.6,.09,heat],[11,.28,brass],[10.6,.12,light],[9,.46,coal],[8,.18,ice],[7.6,.09,ice]])
    ring(out,0,6,-24.55,r,w,c,96);
  for(const s of [-1,1]) {
    for(let i=0;i<5;i++) {
      const x=s*(6.5+1.45*i),h=6+i*2;
      box(x,h/2,-14.6,.9,h,1,midnight);
      box(x,h/2,-14,.13,h-.34,.19,i%2?rose:heat);
      for(let j=1;j<h;j+=2)box(x,j,-13.86,1,.24,.52,sleeve);
    }
    for(let i=0;i<7;i++){
      const z=-15+i*5;
      box(s*12.5,11,z,3.8,8.5,1.25,midnight);
      box(s*10.5,11,z,.12,6.5,.3,ice);
      box(s*10,15.3,z,7,.8,1.7,sleeve);
      box(s*9.9,14.84,z,6.4,.08,.34,light);
      box(s*11.92,.43,z, .2,.8,.5,light);
    }
    for(let i=0;i<24;i++){
      const z=-8+i;
      box(s*10.82,.024,z,1.1,.018,.18,i%4?brass:light);
      box(s*6.9,.023,z,.08,.02,.72,ice);
    }
    box(s*4.25,1.94,-10,3.48,3.48,.4,sleeve);
    box(s*4.25,1.94,-9.74,3.13,3.13,.15,midnight);
    ring(out,s*4.25,1.94,-9.62,1.28,.12,iron);
    for(let j=-1;j<=1;j++)box(s*4.25+j*.34,1.94,-9.55,.15,1.02,.12,iron);
  }
  for(let i=-8;i<=8;i++)box(i*1.35,17,-3,.15,.16,41,i%3?iron:ice);
  for(const x of [-4.25,0,4.25]) {
    for(const i of [-1,1]) for(const j of [-1,1]){
      box(x+i*1.56,1.95+j*1.31,-9.45,.09,.55,.1,edge);
      box(x+i*1.31,1.95+j*1.56,-9.45,.55,.09,.1,edge);
    }
  }
  return out;
}
// Keep the established emissive colours and face order. Identical source kinds
// share a template; compacted slots need new RGB only when their kind changes.
const unitBox=new BoxVertexStream(1).appendXYZRGB(0,0,0,2,2,2,1,1,1).view();
const heads=colors.map(rgb=>{
  const shape=unitBox.slice();
  for(let i=0;i<shape.length;i+=6)
    for(let j=0;j<3;j++)shape[i+3+j]=rgb[j]*(.75+unitBox[i+3+j]*.85);
  return shape;
});
const coreCenter=CORE.min.map((v,i)=>(v+CORE.max[i])/2);
const coreSize=CORE.max.map((v,i)=>v-CORE.min[i]);
// Up to five 32-segment rings and twelve turbine blades.
const turbineFloats=(5*32*6+12*3)*6;
export class StormScene {
  constructor(canvas,capacity=256) {
    this.r=new Renderer(canvas);const r=this.r;this.surface=alloy(r);
    this.world=r.mesh(court());this.machine=r.mesh([]);this.bullets=r.mesh([]);
    this.lines=r.mesh([],'lines');this.gun=r.mesh(viewGun(1));
    this.packed=new Float32Array(BOX_STREAM_FLOATS*capacity);
    this.kind=new Int8Array(capacity).fill(-1);
    this.props=new BoxVertexStream(6+16); // core, five grilles, up to sixteen warning markers
    this.machineData=new Float32Array(this.props.capacityBoxes*BOX_STREAM_FLOATS+turbineFloats);
    this.trails=new Float32Array(36*capacity);this.stats={};
    r.gl.clearColor(.055,.079,.106,1);
  }
  draw(game,alpha=1,scale=1,menu=false) {
    if(game.field.live.length>this.kind.length)throw RangeError('Hazards exceed the scene packing capacity');
    const r=this.r,gl=r.gl,body=game.body,eye=characterView(body);
    for(let i=0;i<3;i++)eye.position[i]+=(game.previous[i]-body.position[i])*(1-alpha);
    if(menu){
      eye.position=[4.7,3.45,4.6];
      eye.orientation=quatMultiply([0,Math.sin(.308),0,Math.cos(.308)],[Math.sin(.032),0,0,Math.cos(.032)]);
    }
    r.begin(eye.position,eye.orientation,{fov:menu?1.04:1.24,fog:.013,resolution:scale});
    const dyn=[],color=phaseColors[game.phase-1],t=game.tick+alpha;
    const xCore=game.coreX;
    this.surface?.begin(eye.position,t,color,[.12,.55,.97],[xCore,0,-7.3],[0,0,10]);
    const props=this.props.reset();
    props.append([xCore,coreCenter[1],coreCenter[2]],coreSize,game.boss&&!game.venting?color:coal);
    for(let i=-2;i<=2;i++)props.appendXYZRGB(xCore+i*.54,1.92,-9.18,.095,2.7,.05,...coal);
    const fixed=props.usedFloats;
    if(game.boss && !game.venting){
      ring(dyn,xCore,1.95,-9.13,1.26,.09,light,32);
      ring(dyn,xCore,1.95,-9.11,.83+.13*Math.sin(t*.126),.055,[1.45,1.45,1.45],32);
    }
    const pulseAge=game.tick-game.pulseReady+PULSE_TICKS;
    if(game.pulseReady && pulseAge<25){
      const radius=PULSE_RADIUS*(pulseAge+alpha)/25, [x,y,z]=body.position;
      for(let i=0;i<32;i++) for(const [k,w] of [[0,0],[0,.16],[1,0],[1,0],[0,.16],[1,.16]]) {
        const angle=(i+k)*tau/32;
        dyn.push(x+Math.cos(angle)*radius,y+.12+w,z+Math.sin(angle)*radius,...ice);
      }
    }
    for(let i=0;i<12;i++){
      const a=t*.016+i*tau/12;
      for(const [theta,rad,c] of [[a,.50,edge],[a+.4,2.36,brass],[a+.63,2.24,light]])
        dyn.push(rad*Math.cos(theta),5.7+rad*Math.sin(theta),-11.32,...c);
    }
    ring(dyn,0,5.7,-11.31,.6,.56,color,32);
    ring(dyn,0,5.7,-11.30,2.52,.055,color,32);
    if(!menu && !game.venting && (game.age<=CHARGE || (game.plan.kind===3 && game.age<CHARGE+30))){
      const plan=game.plan;
      if(plan.kind===3) {
        const lane=gateLane(plan,game.age<=CHARGE?0:30);
        for(const s of [-1,1])props.appendXYZRGB(lane+s*2.45,.035,3,.09,.02,23,...ice);
      } else if(plan.kind===0) {
        for(let j=1;j<=16;j++)props.appendXYZRGB(Math.sin(plan.angle)*j,.035,-8.5+Math.cos(plan.angle)*j,.13,.018,.36,...heat);
      } else if(plan.kind===5) {
        for(const s of [-1,1])for(let i=0;i<8;i++)props.appendXYZRGB(s*(10-i*.68),.035,-8+i,.18,.018,.64,...colors[5]);
      } else if(plan.kind===4 || plan.kind===6) {
        for(let x=-11;x<=11;x+=2)props.appendXYZRGB(x,.035,-7,1.3,.018,.13,...ice);
      }
    }
    const boxes=props.view(),machine=this.machineData;
    machine.set(boxes.subarray(0,fixed));
    machine.set(dyn,fixed);
    machine.set(boxes.subarray(fixed),fixed+dyn.length);
    r.update(this.machine,machine.subarray(0,boxes.length+dyn.length));
    let slot=0,l=0;
    for(const h of game.field.live){
      const x=h.position[0]-h.delta[0]*(1-alpha),y=h.position[1]-h.delta[1]*(1-alpha),z=h.position[2]-h.delta[2]*(1-alpha);
      const c=colors[h.source];
      const base=slot*BOX_STREAM_FLOATS;
      if(this.kind[slot]!==h.source){
        this.packed.set(heads[h.source],base);
        this.kind[slot]=h.source;
      }
      for(let i=0;i<BOX_STREAM_FLOATS;i+=6){
        this.packed[base+i]=x+unitBox[i]*h.half[0];
        this.packed[base+i+1]=y+unitBox[i+1]*h.half[1];
        this.packed[base+i+2]=z+unitBox[i+2]*h.half[2];
      }
      slot++;
      this.trails[l++]=x;this.trails[l++]=y;this.trails[l++]=z;
      for(const v of c)this.trails[l++]=v;
      this.trails[l++]=x-h.delta[0]*2.5;this.trails[l++]=y-h.delta[1]*2.5;this.trails[l++]=z-h.delta[2]*2.5;
      for(const v of c)this.trails[l++]=v*.38;
      // Project the footprint on the court so distance is readable in first person.
      const width=Math.max(.14,h.half[0]);
      for(const sign of [-1,1]){
        this.trails[l++]=x+sign*width;this.trails[l++]=.043;this.trails[l++]=z;
        this.trails[l++]=c[0]*.85;this.trails[l++]=c[1]*.85;this.trails[l++]=c[2]*.85;
        this.trails[l++]=x;this.trails[l++]=.043;this.trails[l++]=z+.18;
        this.trails[l++]=c[0]*.48;this.trails[l++]=c[1]*.48;this.trails[l++]=c[2]*.48;
      }
    }
    const n=slot*BOX_STREAM_FLOATS,start=performance.now();
    r.update(this.bullets,this.packed.subarray(0,n));r.update(this.lines,this.trails.subarray(0,l));
    const uploaded=performance.now();let calls=0;
    const draw=mesh=>{if(mesh.count){r.draw(mesh);calls++;}};
    draw(this.world);this.surface?.actors();draw(this.machine);
    this.surface?.hazards();draw(this.lines);draw(this.bullets);
    if(!menu){
      gl.clear(gl.DEPTH_BUFFER_BIT);
      const {cooldown:kick,reloadRemaining}=game.weapon.snapshot();
      const sway=Math.min(1,Math.hypot(body.velocity[0],body.velocity[2])/9);
      const lower=.15*Math.sin(Math.PI*reloadRemaining/.85);
      gl.uniformMatrix4fv(r.vp,false,multiplyMatrices(perspective(1.14,gl.drawingBufferWidth/gl.drawingBufferHeight,.04,12),
        viewMatrix([.01*Math.sin(t*.17)*sway,lower+.007*Math.sin(t*.34)*sway,-kick*.32],[0,0,0,1])));
      gl.uniform1f(r.fog,0);this.surface?.hand(kick>.10?1:0);draw(this.gun);
    }
    this.stats={alloy:!!this.surface,calls,heads:slot,uploadBytes:4*(n+l),hazardUploadMs:uploaded-start,drawSubmitMs:performance.now()-uploaded};
  }
  dispose(){this.r.dispose();this.packed=null;this.trails=null;this.kind=null;this.machineData=null;this.props=null;}
}
