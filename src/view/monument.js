import {boxVertices} from '../../vendor/vanillajs/modules/render-webgl/index.js';

const dark=[.065,.075,.12], white=[1,1,.91];
const tint=(c,f)=>c.map(v=>v*f);
const light=arena=>arena.pack.manifest.id==='solar-divide'?[1.7,.85,.18]:[.25,1.4,1.65];
function face(out,a,b,c,d,color,top=color) {
  for(const p of [a,b,c,a,c,d]) out.push(...p,...(p===c||p===d?top:color));
}
function band(out,x,z,y,r,w,color,segments=40,gap=0) {
  const point=(a,d)=>[x+Math.cos(a)*d,y,z+Math.sin(a)*d];
  for(let i=0;i<segments;i++) {
    const a=i*Math.PI*2/segments, b=(i+1-gap)*Math.PI*2/segments;
    face(out,point(a,r),point(b,r),point(b,r+w),point(a,r+w),color);
  }
}

// Only the pack defines collision. Inlays hug these faces, distant architecture
// sits outside the walls, and every stair nosing marks an actual step.
export function monument(arena) {
  const out=[], {pack}=arena, {palette,size}=pack.settings, half=size/2;
  const sun=pack.manifest.id==='solar-divide', glow=light(arena);
  const trim=sun?[1.2,.32,.08]:[.93,.3,1.38], steel=tint(palette.cover,1.4);
  const box=(p,d,c)=>boxVertices(p,d,c,out);
  for(const s of pack.solids) box(s.center,s.size,s.color);
  const blocks=pack.solids.filter(s=>s.id.startsWith('block-'));
  for(let x=-half;x<half;x+=2) for(let z=-half;z<half;z+=2) {
    const base=.94+.035*((x*719+z*353+size*1100)%7);
    const shade=(a,b)=>{
      let f=Math.min(1,.52+(half-Math.max(Math.abs(a),Math.abs(b)))*.15);
      for(const {box:{min:l,max:h}} of blocks) {
        const dist=Math.hypot(Math.max(0,l[0]-a,a-h[0]),Math.max(0,l[2]-b,b-h[2]));
        f=Math.min(f,.56+.17*dist);
      }
      return tint(palette.floor,base*f);
    };
    for(const [dx,dz] of [[0,0],[2,0],[2,2],[0,0],[2,2],[0,2]])
      out.push(x+.025+.975*dx,.005,z+.025+.975*dz,...shade(x+dx,z+dz));
    if ((x+z)%6===0) face(out,[x+.1,.01,z+.1],[x+.54,.01,z+.1],[x+.54,.01,z+.15],[x+.1,.01,z+.15],steel);
  }
  for(const s of blocks) {
    const [x,y,z]=s.center,[w,h,d]=s.size, top=y+h/2;
    const rim=(at,height,c,extra=.026)=>box([x,at,z],[w+extra,height,d+extra],c);
    rim(top-.16,.29,dark); rim(top-.1,.085,s.color===palette.accent?trim:glow,.04);
    rim(y-h/2+.12,.2,dark);
    for(const side of [-1,1]) {
      box([x,top+.009,z+side*(d/2-.12)],[w,.014,.09],steel);
      box([x+side*(w/2-.12),top+.009,z],[.09,.014,d],steel);
    }
    if(h<1) {
      for(let j=-6;j<=6;j++) {
        const a=w>d?j:0,b=w>d?0:j;
        box([x+a,top+.012,z+b],[w>d?.07:w-.6,.011,w>d?d-.6:.07],j%3?dark:glow);
      }
      continue;
    }
    for(const i of [-1,1]) for(const j of [-1,1]) {
      const px=x+i*(w/2-.14), pz=z+j*(d/2-.14);
      box([px,y,pz],[.33,h,.33],dark);
      box([px,y+.06,pz],[.34,h*.60,.34],steel);
      box([px,y+.06,pz],[.35,h*.37,.35],trim);
    }
    for(let j=1;j<h-.4;j++) rim(y-h/2+j,.055,dark);
    // Recessed illuminated diamonds on tall load-bearing columns.
    if(h>=3.5)for(const side of [-1,1]) {
      for(const axis of [0,2]){
        const pt=(u,v,depth)=>axis===0?[x+u,y+v,z+side*(d/2+depth)]:[x+side*(w/2+depth),y+v,z+u];
        const diamond=(r,f,c)=>face(out,pt(-r,0,f),pt(0,-1.6*r,f),pt(r,0,f),pt(0,1.6*r,f),c);
        diamond(.64,.025,dark);diamond(.54,.029,trim);diamond(.445,.033,dark);diamond(.19,.037,glow);
      }
    }
  }
  for(const s of pack.solids.filter(s=>s.id.startsWith('ramp-'))) {
    const [x,,z]=s.center;
    for(const i of [-1,1]) box([x+i*(s.size[0]/2-.2),s.box.max[1]+.008,z],[.17,.014,s.size[2]-.04],glow);
  }

  // Faceted bays with tall pointed windows on Ion, tiered vents on Solar.
  for(let side=0;side<4;side++) {
    const point=(u,y,inset)=>[[u,y,-half+inset],[half-inset,y,u],[-u,y,half-inset],[-half+inset,y,-u]][side];
    const panel=(l,b,r,t,depth,c,hi=c)=>face(out,point(l,b,depth),point(r,b,depth),point(r,t,depth),point(l,t,depth),c,hi);
    const width=size/6;
    for(let k=0;k<6;k++) {
      const u=(k-2.5)*width, a=u-width/2;
      const strip=(y1,y2,w,depth,c,hi=c)=>panel(u-w,y1,u+w,y2,depth,c,hi);
      strip(0,12,width*.49,.012,dark,palette.cover);
      strip(.45,11.9,width*.435,.024,palette.wall,dark);
      strip(.6,3.6,width*.39,.038,dark,palette.cover);
      strip(.33,.42,width*.39,.045,glow);
      strip(3.7,3.88,width*.46,.041,steel);
      strip(3.98,4.05,width*.39,.042,trim);
      for(let j=-2;j<=2;j++) {
        const v=u+j*.88, top=sun?10.8:11.7-Math.abs(j)*1.26;
        panel(v-.36,4.4,v+.36,top,.046,dark);
        panel(v-.25,4.62,v+.25,top-.16,.054,palette.accent,j===0?glow:trim);
        if(!sun) face(out,point(v-.25,top-.16,.056),point(v+.25,top-.16,.056),point(v,top+.23,.056),point(v,top+.23,.056),j===0?glow:trim);
      }
      for(let j=0;j<(sun?10:3);j++) strip(4.8+j*(sun?.57:1.18),4.9+j*(sun?.57:1.18),2.3,.065,dark);
      panel(a,0,a+.22,12,.07,dark);
      panel(a+.04,1,a+.12,11,.075,steel);
      if(k===1||k===4){
        const flag=(l,b)=>point(u+l,b,.085);
        face(out,flag(-1.48,5.4),flag(1.48,5.4),flag(1.48,12),flag(-1.48,12),dark,palette.accent);
        for(let j=0;j<3;j++)for(const s of [-1,1]){
          const v=6.3+j*1.22;
          face(out,point(u,v,.093),point(u+s*1.15,v+1.1,.093),point(u+s*1.15,v+1.44,.093),point(u,v+.34,.093),j===2?glow:trim);
        }
        strip(11.5,11.65,1.46,.094,glow);
      }
      const h=14+((side*7+k*13)%9);
      box(point(u,h/2,-3.4),[2.7,h,2.7],palette.wall);
      box(point(u,h/2,-2.08),[.23,h,.23],trim);
      for(let j=0;j<4;j++) {
        const span=2.3-j*.5;
        const p=point(u,h+j*1.25,-3.4);
        box(p,[span,2.6,span],j%2?palette.wall:dark);
        box([p[0],p[1]+.42,p[2]],[span+.03,.16,span+.03],j===3?glow:trim);
      }
    }
    // Luminous horizon, fading to the local sky colour above the spires.
    panel(-half-44,6,half+44,60,-44,sun?[1.9,1.12,.35]:[.86,.34,1.3],sun?[.94,.41,.2]:[.075,.052,.17]);
  }
  // Deterministic lights in the sky, outside the collision enclosure.
  for(let j=0;j<176;j++){
    const angle=j*2.39996, x=55*Math.cos(angle), z=55*Math.sin(angle), y=16+(j*97%41);
    const width=j%9?.057:.14;
    const p=(a,b)=>[x+a*Math.sin(angle),y+b,z-a*Math.cos(angle)];
    face(out,p(-width,0),p(0,width*1.5),p(width,0),p(0,-width*1.5),j%3?white:glow);
  }
  const edge=half+44;
  face(out,[-edge,60,-edge],[edge,60,-edge],[edge,60,edge],[-edge,60,edge],
    sun?[.94,.41,.2]:[.075,.052,.17]);
  // A striped disc above the north gate gives a bearing from either lane.
  const disc=sun?[2.6,1.85,.73]:[1.28,1.9,2.4];
  for(let i=-10;i<10;i++) {
    const a=Math.sqrt(100-i*i), b=Math.sqrt(100-(i+1)**2), y=31+i;
    face(out,[10-a,y,-60],[10+a,y,-60],[10+b,y+.88,-60],[10-b,y+.88,-60],tint(disc,1+i*.05));
  }
  for(const {position:[x,,z],landing} of arena.jets) {
    band(out,x,z,.014,0,1.53,dark);
    band(out,x,z,.02,1.29,.18,glow,16,.13);
    band(out,x,z,.025,1.14,.045,white);
    const a=Math.atan2(landing[2]-z,landing[0]-x);
    const arrow=(u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),.03,z+u*Math.sin(a)+v*Math.cos(a)];
    for(const u of [-.44,.06,.56]) for(const v of [-.68,.68])
      face(out,arrow(u,0),arrow(u-.36,v),arrow(u-.13,v),arrow(u+.23,0),glow);
  }
  return out;
}

export function beacons(out,arena,tick) {
  const glow=light(arena);
  for(const {position:[x,,z]} of arena.jets) {
    for(let j=0;j<3;j++) {
      const phase=(tick/84+j/3)%1;
      band(out,x,z,.06+phase*.84,1.24-phase*.27,.042,tint(glow,1.1-phase),16,.44);
    }
  }
}
