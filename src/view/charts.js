// The selector shows the actual collision footprint. All three plans are
// generated once, with the player start at the bottom on the built-in maps.
import {readArena} from '../sim/arena.js';

export function charts(maps) {
  for(const [key,text] of maps){
    const link=document.getElementById('map-'+key);
    let arena;
    try {arena=readArena(text);} catch {continue;} // Replacement reports its own validation error.
    const {size,title}=arena.pack.settings;
    const map=document.createElement('canvas');
    map.width=map.height=144;
    map.setAttribute('aria-hidden','true');
    const g=map.getContext('2d');
    if(!g)continue;
    const unit=132/size;
    g.translate(72,72);g.scale(unit,unit);
    g.fillStyle='#0e1a2b';g.fillRect(-size/2,-size/2,size,size);
    g.strokeStyle='#384756';g.lineWidth=.17;
    for(let i=-size/2;i<=size/2;i+=4){
      g.beginPath();g.moveTo(i,-size/2);g.lineTo(i,size/2);g.moveTo(-size/2,i);g.lineTo(size/2,i);g.stroke();
    }
    for(const s of arena.pack.solids){
      if(s.id==='floor')continue;
      g.fillStyle=s.id.startsWith('ramp-')?'#607e92':s.box.min[1]>0?'#bf94f6':'#9cb5c7';
      g.fillRect(s.box.min[0],s.box.min[2],s.size[0],s.size[2]);
    }
    const dot=([x,,z],r,color)=>{
      g.fillStyle=color;g.beginPath();g.arc(x,z,r,0,Math.PI*2);g.fill();
    };
    for(const p of arena.pickups)dot(p.position,.9,p.kind==='health'?'#61eaae':'#ffb55b');
    for(const j of arena.jets)dot(j.position,1.3,'#54edfe');
    dot(arena.starts[0],1.4,'#fff');
    link.setAttribute('aria-label',title);link.title=title;link.prepend(map);
  }
}
