import {CHARGE,gateLane} from './patterns.js';
import {PULSE_RADIUS} from './encounter.js';

const ink=['#ff865a','#81ffe4','#dd9bff','#ffc856','#5aeafa','#ff72ac','#aaff80'];
const hints=['Strafe off the line','Slip between rings','Follow the gaps','Find the opening','Jump the sweep','Watch the flanks','Jump twice'];
export const bankNames=['Centre','Left','Right'];

// The current plan can change before the preceding sweep reaches the operator.
// Read the closest approaching row from the live field, even across a round boundary.
export function cue(game){
  if(game.venting)return 'Core shifting · '+bankNames[game.bank];
  const [x,,z]=game.body.position;
  let nearest=Infinity,warning='';
  for(const h of game.field.live){
    if(h.source!==4 && h.source!==6)continue;
    const ticks=(z-h.position[2]-h.half[2]-.35)/h.delta[2];
    if(ticks>=0 && ticks<=21 && ticks<nearest){nearest=ticks;warning='Jump now';}
  }
  if(warning)return warning;
  if(game.plan.kind===3 && game.age<=CHARGE+30){
    const d=gateLane(game.plan,game.age<=CHARGE?0:30)-x;
    return Math.abs(d)<1.9?'Hold this lane':d<0?'Gate to your left':'Gate to your right';
  }
  return hints[game.plan.kind];
}

// Top-down court coordinates. One grid square represents four metres.
export function radar(ctx,game){
  const x=v=>80+v*6,z=v=>64+v*6;
  ctx.clearRect(0,0,160,160);
  ctx.strokeStyle='#5c9ead66';ctx.lineWidth=.8;
  ctx.beginPath();
  for(let i=8;i<=152;i+=24){
    ctx.moveTo(i,10);ctx.lineTo(i,154);ctx.moveTo(8,i+2);ctx.lineTo(152,i+2);
  }
  ctx.stroke();
  for(const h of game.field.live){
    const w=Math.max(2,h.half[0]*6),d=Math.max(2,h.half[2]*6);
    ctx.fillStyle=ink[h.source];ctx.fillRect(x(h.position[0])-w,z(h.position[2])-d,2*w,2*d);
  }
  ctx.fillStyle='#fff3bd';ctx.fillRect(x(game.coreX)-9,2,18,6);
  const [px,,pz]=game.body.position;
  ctx.save();ctx.translate(x(px),z(pz));ctx.rotate(-game.body.yaw);
  if(game.overdrive && game.pulseReady<=game.tick){
    ctx.strokeStyle='#62f7ff99';ctx.beginPath();ctx.arc(0,0,PULSE_RADIUS*6,0,2*Math.PI);ctx.stroke();
  }
  ctx.fillStyle='white';ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(-5,5);ctx.lineTo(0,3);ctx.lineTo(5,5);ctx.closePath();ctx.fill();ctx.restore();
}
