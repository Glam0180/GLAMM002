const W=1080,H=1440,wrap=n=>((n%1)+1)%1
const vertex=`#version 300 es
out vec2 uv;
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(2.*p-1.,0.,1.);uv=vec2(p.x,1.-p.y);}`
const fragment=`#version 300 es
precision highp float;
in vec2 uv;out vec4 color;
uniform sampler2D environment,body;
uniform float phase,zoom,height,bounce,hue,saturation,contrast,grain,posterize;
uniform float fisheye,swirl,waves,ripple,pulse,chromatic,busWarp;
vec2 mirrorUV(vec2 p){return 1.-abs(mod(p,2.)-1.);}
vec2 warp(vec2 v){
 vec2 p=(v-.5)*vec2(.75,1.);float r=length(p),t=phase*6.2831853;
 float a=swirl*3.*r*sin(t);p=mat2(cos(a),-sin(a),sin(a),cos(a))*p;
 p*=1.+fisheye*r*r*2.;p*=1.+ripple*.16*sin(r*24.-t)+pulse*.14*sin(t);
 p.x+=waves*.065*sin(p.y*15.+t);p.y+=waves*.025*sin(p.x*19.-t);
 return p/vec2(.75,1.)+.5;
}
void main(){
 vec2 q=warp(uv),shift=chromatic*.014*(uv-.5);
 vec3 bg=vec3(texture(environment,mirrorUV(q+shift)).r,texture(environment,mirrorUV(q)).g,texture(environment,mirrorUV(q-shift)).b);
 vec2 b=mix(uv,q,busWarp);float lift=bounce*(1.-cos(phase*6.2831853*3.));
 b=(b-vec2(.5,.56)-vec2(0.,(height-lift)/1440.))/zoom+vec2(.5,.56);
 vec4 bus=texture(body,clamp(b,0.,1.));bus.a*=step(0.,b.x)*step(b.x,1.)*step(0.,b.y)*step(b.y,1.);
 vec3 rgb=mix(bg,bus.rgb,bus.a);float l=dot(rgb,vec3(.2126,.7152,.0722));rgb=mix(vec3(l),rgb,saturation);
 vec3 axis=normalize(vec3(1.));float angle=radians(hue);
 rgb=rgb*cos(angle)+cross(axis,rgb)*sin(angle)+axis*dot(axis,rgb)*(1.-cos(angle));rgb=clamp((rgb-.5)*contrast+.5,0.,1.);
 if(posterize>0.){float levels=14.-posterize;rgb=floor(rgb*levels+.5)/levels;}
 float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5;color=vec4(rgb+noise*grain,1.);
}`
async function load(name){const image=new Image();image.src=new URL('./assets/'+name+'.png',import.meta.url).href;await image.decode();return image}
function pipeline(gl){
 const p=gl.createProgram();
 for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(p,shader);gl.deleteShader(shader);
 }
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);return p;
}
function texture(gl,unit,image){
 const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);
 for(const parameter of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,parameter,gl.CLAMP_TO_EDGE);
 for(const parameter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,parameter,gl.LINEAR);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);return t;
}
export async function createRenderer(canvas){
 const [backdrop,bus,clouds]=await Promise.all(['environment','bus','clouds'].map(load));
 const gl=canvas.getContext('webgl2',{alpha:false,preserveDrawingBuffer:true});
 if(!gl)throw Error('Esta escena necesita WebGL 2. Activa la aceleración gráfica del navegador.');
 const street=document.createElement('canvas');street.width=W;street.height=H;const c=street.getContext('2d',{alpha:false});
 const uniforms={};let streetTexture;
 const names=['phase','zoom','height','bounce','hue','saturation','contrast','grain','posterize','fisheye','swirl','waves','ripple','pulse','chromatic','busWarp'];
 function initialize(){
  const p=pipeline(gl);for(const n of names)uniforms[n]=gl.getUniformLocation(p,n);
  gl.uniform1i(gl.getUniformLocation(p,'environment'),0);gl.uniform1i(gl.getUniformLocation(p,'body'),1);
  streetTexture=texture(gl,0,street);texture(gl,1,bus);gl.viewport(0,0,W,H);
 }
 initialize();canvas.addEventListener('webglcontextlost',e=>e.preventDefault());canvas.addEventListener('webglcontextrestored',initialize);
 function drawEnvironment(phase,s){
  c.setTransform(1,0,0,1,0,0);c.drawImage(backdrop,0,0);
  // Adjacent source asphalt covers the fixed lane before the new perspective marks.
  c.drawImage(backdrop,588,1100,64,340,510,1100,64,340);c.fillStyle='#d3cbbb';
  for(let i=0;i<6;i++){
   const a=wrap(i/6-phase*s.laps),z=1+34*a,far=z+3.2,y=1098+1250/z,fy=1098+1250/far,w=75/z,fw=75/far;
   c.beginPath();c.moveTo(540-w,y);c.lineTo(540+w,y);c.lineTo(540+fw,fy);c.lineTo(540-fw,fy);c.closePath();c.fill();
  }
  const objects=[];
  for(const side of [-1,1])for(let i=0;i<s.posts;i++)objects.push({side,z:2+48*wrap(i/s.posts-phase*s.laps+(side>0?.09:0))});
  objects.sort((a,b)=>b.z-a.z);
  for(const {side,z} of objects){
   const scale=900/z,x=540+side*8*scale,y=1098+4*scale,top=y-12*scale,w=Math.max(2,.075*scale);
   c.fillStyle='#315863';c.strokeStyle='#183b46';c.lineWidth=2;c.beginPath();c.moveTo(x-w,y);c.lineTo(x-w*.7,top);c.lineTo(x+w*.7,top-2);c.lineTo(x+w,y);c.closePath();c.fill();c.stroke();
   c.fillStyle='#ffc529';c.fillRect(x-w,top+1.5*scale,2*w,.36*scale);
   c.beginPath();c.moveTo(x,top);c.quadraticCurveTo(x-side*90,top+40,540+side*40,850);c.stroke();
  }
  const t=phase*Math.PI*2,drift=s.clouds/100;c.save();c.translate(Math.sin(t)*28*drift,(1-Math.cos(t))*9*drift);c.drawImage(clouds,0,0);c.restore();
 }
 return function render(phase,s){
  drawEnvironment(phase,s);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,streetTexture);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,street);
  const values={...s,phase,zoom:s.zoom/100,saturation:s.saturation/100,contrast:s.contrast/100,grain:s.grain/500};
  for(const n of ['fisheye','swirl','waves','ripple','pulse','chromatic','busWarp'])values[n]=s[n]/100;
  for(const n of names)gl.uniform1f(uniforms[n],values[n]);gl.drawArrays(gl.TRIANGLES,0,3);
 }
}
