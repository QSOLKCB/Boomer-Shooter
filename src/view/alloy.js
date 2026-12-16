// Game materials for the pinned renderer's interleaved XYZ/RGB mesh format.
// The original program stays live until both shader stages and the link succeed.
const vertex=`
attribute vec3 position,color;
uniform mat4 vp;
uniform float pointSize;
varying vec3 tint,world;
varying float depth;
void main(){
  gl_Position=vp*vec4(position,1.);
  gl_PointSize=pointSize;
  world=position;tint=color;depth=gl_Position.w;
}`;
const fragment=`
#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec3 tint,world;
varying float depth;
uniform float fog,layer,clock,flash;
uniform vec3 eye,key,fill;
uniform vec2 lightA,lightB;
float hash(vec2 p){
  vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float pool(vec2 light){
  vec2 d=world.xz-light;
  return 1./(1.+.24*dot(d,d)+.18*world.y*world.y);
}
void main(){
  vec3 rgb=tint;
  vec3 N=normalize(cross(dFdx(world),dFdy(world))+vec3(.000000001));
  vec3 V=normalize(eye-world);
  vec3 a=abs(N);
  float top=max(tint.r,max(tint.g,tint.b));
  float bright=smoothstep(.62,.99,top);
  bool steel=layer<.5 && world.y<12.1;
  bool hand=layer>2.5;
  if(steel || hand){
    vec2 uv=a.y>.6?world.xz:(a.x>.6?world.zy:world.xy);
    uv*=hand?13.:.5;
    vec2 id=floor(uv),q=fract(uv),d=min(q,1.-q);
    float grain=hash(floor(uv*164.));
    float seams=min(d.x,d.y);
    float aa=clamp(length(fwidth(uv)),.001,.045);
    float edge=1.-smoothstep(.003,.009+aa,seams);
    float lip=1.-smoothstep(.009,.018+aa,seams);
    float pin=1.-smoothstep(.009,.014+aa,length(d-.057));
    float detail=1.-smoothstep(.014,.045,aa);
    float stripe=step(.4,hash(id))*step(.13,d.x)*step(d.x,.205)*step(.048,d.y)*step(d.y,.063);
    float metal=.86+.18*hash(id)+.085*(grain-.5);
    metal+=detail*(.35*lip-.92*edge-.62*pin+.28*stripe);
    float sheen=pow(max(dot(reflect(-V,N),normalize(vec3(.35,.64,-.63))),0.),18.);
    rgb*=mix(metal,1.,bright);
    rgb+=vec3(.24,.32,.43)*sheen;
    if(!hand){
      rgb*=.74+.33*a.y+.15*abs(N.z);
      rgb*=mix(.6,1.,smoothstep(.0,1.6,world.y)+a.y*(1.-smoothstep(.0,1.6,world.y)));
      float p=pool(lightA)+pool(lightB);
      rgb+=key*(p*.54*smoothstep(.03,.21,top)+.04)+fill*(.07+.12*pow(1.-abs(dot(N,V)),3.));
      // Broken light reflections across the floor under the wall lamps.
      vec2 farEdge=abs(world.xz);
      float glint=pow(.5+.5*cos((farEdge.x>farEdge.y?world.z:world.x)*1.84),9.);
      rgb+=fill*(.08+.17*glint)*a.y*smoothstep(5.,17.,max(farEdge.x,farEdge.y));
    } else {
      rgb+=key*(.035+.17*pow(1.-abs(dot(N,V)),3.));
      rgb+=vec3(1.,.56,.2)*flash*smoothstep(.32,1.05,-world.z);
    }
  }
  if(layer>1.5 && layer<2.5) rgb*=1.18;
  rgb+=tint*bright*(.32+.06*sin(clock*3.+world.y));
  float haze=exp(-max(0.,depth)*fog);
  vec3 air=vec3(.019,.027,.051)+fill*.105;
  gl_FragColor=vec4(mix(air,rgb,mix(haze,sqrt(haze),bright)),1.);
}`;

export function alloy(r) {
  const gl=r.gl;
  if(!gl.getExtension('OES_standard_derivatives') ||
      !gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT)?.precision)return null;
  const program=gl.createProgram(),stages=[];
  let installed=false;
  try {
    for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type);
      stages.push(shader);gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))return null;
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
    const loc=name=>gl.getUniformLocation(program,name);
    const eye=loc('eye'),key=loc('key'),fill=loc('fill'),clock=loc('clock'),layer=loc('layer');
    const lightA=loc('lightA'),lightB=loc('lightB'),flash=loc('flash');
    gl.useProgram(program);gl.deleteProgram(r.program);r.program=program;
    r.position=gl.getAttribLocation(program,'position');r.color=gl.getAttribLocation(program,'color');
    r.vp=loc('vp');r.fog=loc('fog');r.pointSize=loc('pointSize');installed=true;
    return {
      begin(camera,tick,primary,secondary,p,q){
        gl.uniform3fv(eye,camera);gl.uniform1f(clock,tick/60);
        gl.uniform3fv(key,primary);gl.uniform3fv(fill,secondary);
        gl.uniform2f(lightA,p[0],p[2]);gl.uniform2f(lightB,q[0],q[2]);
        gl.uniform1f(layer,0);
      },
      actors(){gl.uniform1f(layer,1);},
      hazards(){gl.uniform1f(layer,2);},
      hand(kick){gl.uniform1f(layer,3);gl.uniform3f(eye,0,0,0);gl.uniform1f(flash,kick);}
    };
  } finally {
    for(const shader of stages)gl.deleteShader(shader);
    if(!installed)gl.deleteProgram(program);
  }
}
