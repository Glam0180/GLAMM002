/* ═══════════════════════════════════════════════════════════
   CHISPITAS — loop vertical 1080×1920 de cajas de luces de bengala (p5.js WEBGL + GSAP)

   La pieza dura 25 s y el último cuadro empalma con el primero. Todos los
   tiempos están en SCORE. La interfaz habla con la animación por window.Chispitas.
   ═══════════════════════════════════════════════════════════ */
const P={
  // animación
  spread:1.2, turn:1.9, turns:1, camera:31, space:17, ticker:4, stair:45, dive:7.7, speed:1, shade:62, sombra:34, sombraLargo:30,
  // fondo
  estilo:'boom', bg:'#e8e8e8', mid:'#fa9ff0', spark:'#ffe92b',
  sparkFps:8, sparkPoints:22, sparkSize:100, sparkLength:100, sparkChaos:70,
  // caja y túnel
  azul:'#003ffa', tunelLuz:92, tunelFondo:26, chispas:46, chispaTam:100, chispaA:'#fff500', chispaB:'#ffffff', chispaC:'#dccbe8',
  // afiche
  layout:'afiche', tipo:1, cintaTam:70, cintaX:0, cintaY:0, t1:'LLEVE LLEVE LLEVE', t2:'$12LKS', t3:'VELITAS|NOCHEBUENA|AÑO VIEJO', t4:'CHISPITA|MARIPOSA', t5:'SI SE ASUSTA SE QUEMA'
};
const params=P;
const W=1080,H=1920,gap=10,boxWidth=930,boxHeight=166,depth=34;
const period=boxWidth+gap;
let elapsed=0, paused=false;
// ───────────────────────── PARTITURA ─────────────────────────
// Toda la pieza vive aquí. Cada acción: [inicio, fin, curva], en segundos de un bucle de 25 s.
// Las marcadas 'none' son relojes lineales: la curva se aplica por fila o en su función.
const LOOP=25;
const SCORE={
  girar:     [ 0.0,  2.3, 'none'],            // la caja suspendida ya viene girando desde el final
  acostar:   [ 1.5,  2.9, 'back.inOut(1.1)'],
  entrar:    [ 2.1,  4.0, 'none'],            // por fila, del centro hacia afuera
  inclinar:  [ 3.45, 4.95, 'back.inOut(1)'],
  cascada:   [ 4.6,  7.7, 'none'],            // por fila, de arriba abajo
  separar:   [ 6.9,  8.3, 'sine.inOut'],
  bajar:     [ 7.0, 10.2, 'none'],            // dos golpes que nunca frenan del todo
  juntar:    [ 9.5, 10.9, 'sine.inOut'],
  arquear:   [ 9.6, 11.9, 'none'],            // sube y se suelta, sin sostener
  diagonal:  [10.9, 12.9, 'back.inOut(1.2)'],
  airear:    [12.2, 13.4, 'sine.inOut'],      // las filas se separan para poder voltear
  abrir:     [12.3, 14.5, 'none'],            // por fila
  voltear:   [12.7, 15.6, 'none'],            // por fila
  cerrar:    [14.75,16.55, 'none'],            // por fila
  soltar:    [14.9, 17.1, 'back.inOut(1.1)'],
  salir:     [16.9, 18.3, 'none'],            // por fila
  centrar:   [17.0, 18.3, 'sine.inOut'],
  // Final: un solo movimiento. Todo se solapa y la cámara no se detiene.
  erguir:    [17.3, 19.1, 'sine.inOut'],
  volcar:    [18.0, 22.4, 'none'],
  tapa:      [19.8, 21.0, 'none'],
  aletas:    [20.2, 21.4, 'none'],
  base:      [20.6, 21.9, 'none'],
  camara:    [18.2, 25.0, 'none']
};
const S=Object.fromEntries(Object.keys(SCORE).map(name=>[name,0]));
const master=gsap.timeline({paused:true});
for(const [name,[from,to,curve]] of Object.entries(SCORE))
  master.to(S,{[name]:1,duration:to-from,ease:curve},from);

// ───────────────────────── CURVAS ─────────────────────────
const clamp01=t=>Math.min(1,Math.max(0,t));
const TAU=Math.PI*2;
const curve=name=>{const f=gsap.parseEase(name);return t=>f(clamp01(t));};
const FX={ enter:curve('back.out(.9)'), twist:curve('back.inOut(1.2)'), flip:curve('back.inOut(1.1)'),
  open:curve('power3.inOut'), leave:curve('back.in(1.1)') };
// Recorrido 0→1 a partir de una curva de VELOCIDAD: así ningún tramo se frena sin querer.
function glide(speed,steps=4000){
  const sum=[0];
  for(let i=1;i<=steps;i++) sum.push(sum[i-1]+speed((i-.5)/steps));
  const total=sum[steps];
  const f=u=>{u=clamp01(u)*steps;const i=Math.min(steps-1,Math.floor(u));return (sum[i]+(sum[i+1]-sum[i])*(u-i))/total;};
  f.endSpeed=speed(1)*steps/total;
  return f;
}
// Une puntos [segundo, velocidad] con una curva suave que no se pasa de largo.
function through(knots,from,to){
  const x=knots.map(k=>k[0]), y=knots.map(k=>k[1]), n=x.length;
  const h=x.slice(1).map((v,i)=>v-x[i]), d=h.map((v,i)=>(y[i+1]-y[i])/v);
  const m=x.map((_,i)=>i===0?d[0]:i===n-1?d[n-2]:d[i-1]*d[i]<=0?0:3*(h[i-1]+h[i])/((2*h[i]+h[i-1])/d[i-1]+(h[i]+2*h[i-1])/d[i]));
  return u=>{
    const t=from+(to-from)*u;
    let i=0;while(i<n-2&&t>x[i+1]) i++;
    const s=Math.min(1,Math.max(0,(t-x[i])/h[i])), s2=s*s, s3=s2*s;
    return Math.max(0,(2*s3-3*s2+1)*y[i]+(s3-2*s2+s)*h[i]*m[i]+(3*s2-2*s3)*y[i+1]+(s3-s2)*h[i]*m[i+1]);
  };
}
const smooth=(a,b,t)=>{t=clamp01((t-a)/(b-a));return t*t*(3-2*t);};
const edges=u=>smooth(0,.2,u)*(1-smooth(.76,1,u));
const pulse=u=>.25+.75*Math.sin(TAU*u)**2;       // dos golpes; entre ellos conserva un 25 % de velocidad

const dropTravel=glide(u=>edges(u)*pulse(u));
const dropYaw=glide(u=>edges(u)*(.7+.3*Math.sin(TAU*u)**2));
const loopTravel=glide(pulse);
const arcShape=u=>{const s=Math.sin(Math.PI*Math.pow(u,.92));return s*s;};
// Apertura de cartón: arranca suave, se pasa un poco y se asienta.
const flapEase=u=>{u=clamp01(u);return u*u*(3-2*u)+6*u*u*u*(1-u)*(1-u);};

// Final: velocidad del volteo hacia la cámara y de la cámara, en [segundo, velocidad].
const tip=glide(through([[18,0],[19.2,.95],[19.9,1],[20.8,.45],[21.6,.14],[22.4,0]],...SCORE.volcar));
const dolly=glide(through([[18.2,0],[19.2,620],[20.2,500],[21.1,270],[22.1,235],[23.1,350],[23.9,170],[24.4,70],[25,6.2]],...SCORE.camara));
const CAM_TIME=SCORE.camara[1]-SCORE.camara[0];
const FOCAL=1700, TUNNEL=420, AFTER=80;                  // distancia inicial a la boca, largo del túnel y lo que queda al salir
const PATH=FOCAL+TUNNEL+AFTER;
const SEAM=.13;                                          // crecimiento por segundo en la unión del bucle
const NEAR=PATH*dolly.endSpeed/CAM_TIME/SEAM, FAR=NEAR*4;   // distancia a la caja de adentro y a su fondo
const remaining=()=>PATH*(1-dolly(S.camara));
const AIR=52, FLIP_LAG=1.15, FLIP_TIME=1.75;              // separación extra y ritmo del volteo por fila
const LIFT=340;                                          // cuánto se adelanta la protagonista al girar entre las demás

// La caja suspendida, válida antes y después de la unión (t negativo = todavía dentro de la caja).
const SPIN_IN=.24;                                       // vueltas por segundo al cruzar la unión
function hanging(t){
  let turn;
  if(t<0) turn=SPIN_IN*.62*(Math.exp(t/.62)-1);
  else {
    const u=clamp01(t/SCORE.girar[1]), s=SPIN_IN*SCORE.girar[1];
    turn=s*(u*u*u-2*u*u+u)+(3*u*u-2*u*u*u);
  }
  // Tras la unión el acercamiento se agota solo, sin frenazo.
  const drift=t<0?0:SEAM*t*Math.exp(-t/.6);
  return {turn,float:-18*Math.sin(TAU*turn),zoom:1+drift,backdrop:1+drift*NEAR/FAR};
}
let frontPrint;
// Texturas: el frente va en las dos caras grandes y el costado en los dos cantos largos.
const ART={frente:null,costado:null};
let sidePrint=null;
const hexRgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
// La imagen llena la cara sin deformarse; lo que sobra se recorta por igual.
function printFrom(img,w,h,dens){
  const art=createGraphics(w,h);
  art.pixelDensity(dens);art.background(P.azul);
  if(img){
    const c=art.drawingContext, iw=img.naturalWidth, ih=img.naturalHeight, k=Math.max(w/iw,h/ih);
    c.imageSmoothingQuality='high';
    c.drawImage(img,(w-iw*k)/2,(h-ih*k)/2,iw*k,ih*k);
  }
  return art;
}
function buildPrints(){
  const old=[frontPrint,sidePrint];
  frontPrint=printFrom(ART.frente,boxWidth,boxHeight,3);
  sidePrint=printFrom(ART.costado,boxWidth,depth,4);
  smoothPrint(frontPrint);smoothPrint(sidePrint);
  old.forEach(discard);
}
// Suelta un lienzo auxiliar y su textura de video.
function discard(g){
  if(!g) return;
  const t=_renderer.textures.get(g);
  if(t){drawingContext.deleteTexture(t.glTex);_renderer.textures.delete(g);}
  g.elt.remove();
}
function applyBlue(){ hexRgb(P.azul).forEach((v,i)=>BLUE_RGB[i]=v); }
// Luz de estudio por píxel: principal cálida, relleno frío, brillo y canto biselado.
const VERT=`
attribute vec3 aPosition; attribute vec3 aNormal; attribute vec2 aTexCoord;
uniform mat4 uModelViewMatrix, uProjectionMatrix; uniform mat3 uNormalMatrix;
varying vec3 vN, vP; varying vec2 vUv;
void main(){
  vec4 p=uModelViewMatrix*vec4(aPosition,1.0);
  vP=p.xyz; vN=uNormalMatrix*aNormal; vUv=aTexCoord;
  gl_Position=uProjectionMatrix*p;
}`;
const FRAG=`
precision highp float;
uniform sampler2D uSampler; uniform bool uTextured; uniform vec3 uColor;
uniform vec2 uSize; uniform float uShade, uFlat; uniform vec2 uFade;
varying vec3 vN, vP; varying vec2 vUv;
void main(){
  if(uFlat>0.0){ gl_FragColor=vec4(.02,.03,.10,1.0)*uFlat; return; }
  vec3 base=uTextured?texture2D(uSampler,vUv).rgb:uColor;
  // Degradado de profundidad (fondo -> boca), con un grano minimo para que no salgan bandas.
  float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;
  if(uFade.x!=uFade.y) base*=mix(uFade.x,uFade.y,vUv.x)+grain*.012;
  vec3 n=normalize(vN), v=vec3(0.0,0.0,1.0);
  if(dot(n,v)<0.0) n=-n;
  vec3 key=normalize(vec3(-.5,-.7,.55));
  float k=max(dot(n,key),0.0);
  float f=max(dot(n,normalize(vec3(.85,.25,.4))),0.0);
  vec3 light=vec3(.50)+vec3(.74,.70,.62)*k+vec3(.14,.19,.32)*f;
  vec3 lit=base*mix(vec3(1.0),light,uShade);
  float spec=pow(max(dot(n,normalize(key+v)),0.0),38.0);
  float rim=pow(1.0-max(dot(n,v),0.0),3.0);
  vec2 e=min(vUv,1.0-vUv)*uSize;
  float edge=1.0-smoothstep(1.0,7.0,min(e.x,e.y));
  // Degradado sutil a lo largo de la cara para que no se vea plana.
  lit*=1.0+uShade*(.10-.20*vUv.y);
  lit+=uShade*(spec*.38+rim*vec3(.10,.14,.24)+edge*(.08+.22*k));
  gl_FragColor=vec4(lit,1.0);
}`;
let studio;
const BLUE_RGB=[0.000,0.369,0.855];
function paint(print,w,h){
  studio.setUniform('uTextured',!!print);
  if(print) studio.setUniform('uSampler',print);
  studio.setUniform('uSize',[w,h]);
}
function drawPackage(){
  paint(null,boxWidth,boxHeight);
  box(boxWidth,boxHeight,depth);
  for(const side of [0,PI]){
    push();rotateY(side);translate(0,0,depth/2+.05);
    paint(frontPrint,boxWidth,boxHeight);plane(boxWidth,boxHeight);
    pop();
  }
  for(const side of [-1,1]){
    push();translate(0,side*(boxHeight/2+.05),0);rotateX(-side*HALF_PI);
    paint(sidePrint,boxWidth,depth);plane(boxWidth,depth);
    pop();
  }
}
// Bend a closed prism along its length. UV distance stays tied to the
// undeformed label so the print follows the fold without sliding.
function drawBentPackage(bend){
  const halfH=boxHeight/2, halfD=depth/2, radius=boxWidth/(2*bend);
  const stations=[];
  for(let i=0;i<=20;i++){
    const u=i/20, a=(2*u-1)*bend;
    stations.push({u,c:Math.cos(a),s:Math.sin(a)});
  }
  function corner(p,y,z,ny,nz,u,v){
    normal(-p.s*ny,p.c*ny,nz);
    vertex((radius-y)*p.s,radius*(1-p.c)+y*p.c,z,u,v);
  }
  push();textureMode(NORMAL);
  for(const [y1,z1,y2,z2,ny,nz,print,flip] of [
    [-halfH,halfD,halfH,halfD,0,1,frontPrint,false],
    [-halfH,-halfD,halfH,-halfD,0,-1,frontPrint,true],
    [-halfH,-halfD,-halfH,halfD,-1,0,sidePrint,false],
    [halfH,halfD,halfH,-halfD,1,0,sidePrint,false]
  ]){
    paint(print,boxWidth,print===frontPrint?boxHeight:depth);
    beginShape(TRIANGLE_STRIP);
    for(const p of stations){
      const u=flip?1-p.u:p.u;
      corner(p,y1,z1,ny,nz,u,0);corner(p,y2,z2,ny,nz,u,1);
    }
    endShape();
  }
  paint(null,depth,boxHeight);
  for(const sign of [-1,1]){
    const p=sign<0?stations[0]:stations[stations.length-1];
    beginShape(TRIANGLE_STRIP);normal(sign*p.c,sign*p.s,0);
    for(const y of [-halfH,halfH]) for(const z of [-halfD,halfD])
      vertex((radius-y)*p.s,radius*(1-p.c)+y*p.c,z);
    endShape();
  }
  pop();
}
// Sombra plana entre cajas: la de arriba oscurece solo lo visible de la vecina de abajo.
function contactShadows(poses,drawPose,cr,sr,alpha){
  if(alpha<=0) return;
  const gl=drawingContext;
  // Luz desde arriba: desplazamiento en pantalla, llevado a los ejes de la pared.
  const ox=P.sombraLargo/3, oy=P.sombraLargo, dx=cr*ox+sr*oy, dy=cr*oy-sr*ox;
  const screenY=p=>sr*p.x+cr*p.y;
  gl.enable(gl.STENCIL_TEST);gl.depthMask(false);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  for(const low of poses){
    const above=poses.filter(p=>p!==low && Math.abs(p.x-low.x)<boxWidth &&
      Math.abs(p.y-low.y)<boxHeight*2.5 && screenY(p)<screenY(low)-1);
    const strength=alpha*(low.lit??1);
    if(!above.length||strength<.01) continue;
    // 1. Marcar los píxeles visibles de la caja que recibe.
    gl.clear(gl.STENCIL_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.colorMask(false,false,false,false);
    gl.stencilFunc(gl.ALWAYS,1,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.REPLACE);
    drawPose(low);
    // 2. Pintar ahí la silueta desplazada, una sola vez por píxel.
    // La prueba de profundidad evita que una caja de atrás oscurezca a una de delante.
    gl.depthFunc(gl.LESS);gl.colorMask(true,true,true,true);
    gl.stencilFunc(gl.EQUAL,1,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.INCR);
    studio.setUniform('uFlat',strength);
    for(const p of above) drawPose({...p,x:p.x+dx,y:p.y+dy,z:Math.max(p.z,low.z)+140});
    studio.setUniform('uFlat',0);
  }
  gl.disable(gl.STENCIL_TEST);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);
}
// Fondo estilo stop motion: cada cuadro tiene una forma distinta pero repetible.
// grow < 1 lo muestra en miniatura (el mundo dentro de la caja); la base siempre cubre todo.
function drawBackdrop(frame,grow=1){
  const get=id=>P[id];
  const rand=n=>{const v=Math.sin(frame*127.1+n*311.7)*43758.5453;return v-Math.floor(v);};
  const size=params.sparkSize/100, long=params.sparkLength/100, chaos=params.sparkChaos/100;
  const boom=get('estilo')==='boom';
  fill(get('bg'));
  beginShape(TRIANGLE_STRIP);
  vertex(-W*.6,-H*.6,0);vertex(W*.6,-H*.6,0);vertex(-W*.6,H*.6,0);vertex(W*.6,H*.6,0);
  endShape();
  if(size<=0) return;
  push();scale(grow,grow,1);
  const burst=(colour,scaleBy,points,seed)=>{
    const count=points*2, step=TWO_PI/count;
    fill(colour);
    beginShape(TRIANGLE_FAN);
    vertex(0,0,0);
    for(let i=0;i<=count;i++){
      const n=i%count, tip=n%2===0, k=n+seed;
      const a=n*step+(rand(k)-.5)*step*.9*chaos;
      const wobble=1+(rand(k+101)-.5)*(tip?.3:.16)*chaos;
      const spike=tip?long*(.45+(rand(k+211)-.5)*.8*chaos):0;
      const r=size*scaleBy*(wobble+spike);
      // Los radios superan el lienzo para que las puntas salgan sangradas.
      vertex(Math.cos(a)*W*.5*r,Math.sin(a)*H*.45*r,0);
    }
    endShape();
  };
  const points=params.sparkPoints;
  if(!boom){ burst(get('spark'),1,points,0); pop(); return; }
  burst(get('mid'),1.04,points,0);
  burst(get('spark'),.78,Math.round(points*.8),400);
  // Líneas de tinta que salen del centro.
  fill(45,16,12);
  beginShape(TRIANGLES);
  for(let i=0;i<28;i++){
    const a=i/28*TWO_PI+(rand(i+2100)-.5)*.14, c=Math.cos(a), d=Math.sin(a);
    const near=.34+rand(i+2300)*.22, far=1.9, wide=2.4*size;
    const x0=c*W*.5*near, y0=d*H*.45*near, x1=c*W*.5*far, y1=d*H*.45*far;
    const nx=-d*.8, ny=c*.8, ax=x1-d*wide, ay=y1+c*wide, bx=x1+d*wide, by=y1-c*wide;
    vertex(x0+nx,y0+ny,0);vertex(ax,ay,0);vertex(bx,by,0);
    vertex(x0+nx,y0+ny,0);vertex(bx,by,0);vertex(x0-nx,y0-ny,0);
  }
  endShape();
  burst('#fff6a0',.36,Math.round(points*.7),800);
  pop();
}
// Cara o solapa definida por sus esquinas, con normal y coordenadas para la luz.
function sheet(points,normalVector,w,h,print){
  paint(print,w,h);
  textureMode(NORMAL);
  const uv=[[0,0],[1,0],[1,1],[0,1]];
  beginShape();
  points.forEach((point,i)=>{normal(...normalVector);vertex(...point,...uv[i]);});
  endShape(CLOSE);
}
// Azules planos: la profundidad se cuenta con tonos, sin degradados ni brillos.
// Cada tono sale del azul elegido, así solapas y túnel combinan con cualquier textura.
const TONE={ out:.80, lid:.44, wing:.58, base:.70 };
function flat(k,rgb=BLUE_RGB){ studio.setUniform('uShade',0);studio.setUniform('uColor',rgb.map(v=>v*k)); }
// Solapa con bisagra en el borde del extremo: un azul por fuera y otro más oscuro por dentro.
function flapAt(hinge,inward,edge,length,angle,taper,lift,tone){
  const out=[1,0,0];
  const dir=inward.map((v,i)=>v*Math.cos(angle)+out[i]*Math.sin(angle));
  const face=out.map((v,i)=>v*Math.cos(angle)-inward[i]*Math.sin(angle));
  const corner=(along,side,offset)=>hinge.map((v,i)=>v+edge[i]*side+dir[i]*along+face[i]*offset+out[i]*lift);
  // La cara interior nace sobre el canto: al abrir no queda ranura entre la solapa y la boca.
  for(const [offset,colour] of [[.05,TONE.out],[-.45,tone]]){
    flat(colour);
    sheet([corner(0,-1,offset),corner(0,1,offset),corner(length,taper,offset),corner(length,-taper,offset)],face,1,1,null);
  }
}
// La caja protagonista del final: mismas medidas, extremo con solapas y un túnel azul por dentro.
// Chispas vectoriales: estrellas planas de cuatro puntas que flotan solo dentro del túnel.
function drawSparkles(frame,mouth){
  if(S.tapa<=0||P.chispas<=0) return;
  const rand=n=>{const v=Math.sin(n*127.1+31.7)*43758.5453;return v-Math.floor(v);};
  const colours=[P.chispaA,P.chispaB,P.chispaC].map(hexRgb), black=[.03,.03,.05];
  const star=(x,y,z,r,turn,rgb)=>{
    flat(1,rgb);normal(1,0,0);
    beginShape(TRIANGLE_FAN);vertex(x,y,z);
    // Lados cóncavos: ocho tramos por punta para que el borde se vea curvo.
    for(let i=0;i<=32;i++){
      const u=i%8/8, k=Math.pow(Math.abs(u-.5)*2,2.4), q=r*(.2+.8*k), a=turn+i/32*TAU;
      vertex(x,y+Math.cos(a)*q,z+Math.sin(a)*q);
    }
    endShape();
  };
  for(let i=0;i<P.chispas;i++){
    const deep=TUNNEL*(.03+.94*(i+rand(i+7))/P.chispas), away=mouth+deep;
    if(away<9) continue;
    // Lejos del eje, para que pasen por los lados de la cámara y no tapen la salida.
    const y=(rand(i+100)<.5?-1:1)*(13+rand(i+150)*(boxHeight/2-22)), z=(i%2?1:-1)*(5.2+rand(i+200)*6.2);
    // Titilan a saltos, al mismo compás del fondo.
    const blink=.55+.45*rand(i*13+frame*3.7), turn=(rand(i+300)-.5)*.7+(frame+i)%4*.12;
    const r=(1.7+3.1*rand(i+400)**2)*blink*P.chispaTam/100, big=i%3===0;
    if(big) star(half2-deep-.12,y,z,r*1.42,turn,black);
    star(half2-deep,y,z,r,turn,colours[i%3]);
  }
}
const half2=boxWidth/2;
function drawOpenBox(shade,outside){
  const x=boxWidth/2, y=boxHeight/2, z=depth/2, iy=y-1.2, iz=z-1.2;
  if(outside){
    studio.setUniform('uShade',shade);
    sheet([[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]],[0,0,1],boxWidth,boxHeight,frontPrint);
    for(const s of [1,-1]){
      studio.setUniform('uShade',shade);
      sheet([[-x,s*y,-s*-z],[x,s*y,-s*-z],[x,s*y,-s*z],[-x,s*y,-s*z]],[0,s,0],boxWidth,depth,sidePrint);
    }
  }
  // Túnel: cada pared es un degradado que se oscurece hacia el fondo.
  const a=x, b=x-TUNNEL, near=P.tunelLuz/100, far=P.tunelFondo/100;
  const wall=(k,points,n)=>{studio.setUniform('uFade',[far*k,near*k]);flat(1);sheet(points,n,1,1,null);};
  wall(.72,[[b,-iy,iz],[a,-iy,iz],[a,iy,iz],[b,iy,iz]],[0,0,-1]);
  wall(1,[[b,-iy,-iz],[a,-iy,-iz],[a,iy,-iz],[b,iy,-iz]],[0,0,1]);
  for(const s of [1,-1]) wall(.86,[[b,s*iy,-iz],[a,s*iy,-iz],[a,s*iy,iz],[b,s*iy,iz]],[0,-s,0]);
  studio.setUniform('uFade',[1,1]);
  flat(1,BLUE_RGB.map(v=>v+(1-v)*.16));
  for(const k of [1,-1]){
    sheet([[x,k*iy,-z],[x,k*y,-z],[x,k*y,z],[x,k*iy,z]],[1,0,0],1,1,null);
    sheet([[x,-iy,k*iz],[x,iy,k*iz],[x,iy,k*z],[x,-iy,k*z]],[1,0,0],1,1,null);
  }
  // La tapa manda, las aletas la siguen y la solapa de abajo remata. El despegue inicial evita que se rocen.
  const flap=(clock,most)=>{const e=flapEase(clock);return [e*most,Math.max(0,1-e*1.6)];};
  const [baseAngle,baseLift]=flap(S.base,2.05), [sideAngle,sideLift]=flap(S.aletas,2.0), [lidAngle,lidLift]=flap(S.tapa,2.3);
  flapAt([x,0,-z],[0,0,1],[0,y,0],depth,baseAngle,.96,.6*baseLift,TONE.base);
  for(const k of [1,-1]) flapAt([x,k*y,0],[0,-k,0],[0,0,z],38,sideAngle,.7,.6+.7*sideLift,TONE.wing);
  flapAt([x,0,z],[0,0,-1],[0,y,0],depth,lidAngle,.94,1.9*lidLift,TONE.lid);
}
// El mundo de adentro: el mismo primer cuadro, visto de lejos. A t=0 coincide con la apertura.
function drawHanging(t,frame,shade,zoom,backdrop,y=0){
  const gl=drawingContext;
  gl.disable(gl.DEPTH_TEST);
  push();translate(0,y,0);resetShader();noLights();drawBackdrop(frame,backdrop);pop();
  gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
  const pose=hanging(t);
  push();shader(studio);studio.setUniform('uShade',shade);studio.setUniform('uFlat',0);studio.setUniform('uColor',BLUE_RGB);
  translate(0,y,0);scale(1.2*zoom,1.2*zoom,1);
  translate(0,pose.float,0);rotateZ(HALF_PI);rotateX(TAU*pose.turn);drawPackage();
  pop();
}
// Final: volteo, apertura y avance de cámara son un solo gesto.
function drawFinale(time,heroY,frame,shade){
  const gl=drawingContext, rem=remaining();
  const exit=rem-AFTER, mouth=exit-TUNNEL;                 // de la cámara al fondo del túnel y a la boca
  const inner=NEAR/(NEAR+rem), innerBack=FAR/(FAR+rem);
  camera();ortho(-W/2,W/2,-H/2,H/2,0,5000);
  // La cámara ya salió por el otro extremo: solo queda el primer cuadro acercándose.
  if(exit<24){ drawHanging(time-LOOP,frame,shade,inner,innerBack); return; }
  const turn=tip(S.volcar), theta=HALF_PI*turn, half=boxWidth/2, mouthY=heroY+half*(1-turn);
  const distance=Math.exp(Math.log(30000)+(Math.log(FOCAL)-Math.log(30000))*smooth(17.9,20.6,time));
  // Lejos, la caja crece frente a una cámara casi plana; de cerca, la cámara viaja de verdad y entra.
  const inside=distance<=FOCAL+.01, zoom=inside?1:FOCAL/mouth;
  const away=inside?mouth:distance, y0=inside?mouthY*mouth/FOCAL:mouthY;
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);
  camera(0,0,0,0,0,-1,0,1,0);
  perspective(2*Math.atan(H/2/distance),W/H,inside?1.5:distance*.4,inside?6000:distance+9000);
  push();shader(studio);studio.setUniform('uFlat',0);
  translate(0,y0-half*Math.cos(theta)*zoom,-away-half*Math.sin(theta)*zoom);
  scale(zoom,zoom,zoom);
  rotateX(theta);rotateZ(HALF_PI*S.erguir);
  drawOpenBox(shade,mouth>2);
  const opened=S.tapa>0;
  drawSparkles(frame,mouth);
  if(opened){
    // Plantilla: el inicio del bucle solo se pinta donde se ve el final del túnel.
    gl.enable(gl.STENCIL_TEST);gl.clear(gl.STENCIL_BUFFER_BIT);
    gl.stencilFunc(gl.ALWAYS,1,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.REPLACE);
    gl.colorMask(false,false,false,false);gl.depthMask(false);
    const y=boxHeight/2-1.1, z=depth/2-1.1, x=half-TUNNEL+.2;
    sheet([[x,-y,-z],[x,y,-z],[x,y,z],[x,-y,z]],[1,0,0],1,1,null);
    gl.colorMask(true,true,true,true);gl.depthMask(true);
  }
  pop();
  camera();ortho(-W/2,W/2,-H/2,H/2,0,5000);
  if(opened){
    gl.stencilFunc(gl.EQUAL,1,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.KEEP);
    const y=(y0-TUNNEL*Math.cos(theta)*zoom)*distance/(away+TUNNEL*Math.sin(theta)*zoom);
    drawHanging(time-LOOP,frame,shade,inner,innerBack,y);
    gl.disable(gl.STENCIL_TEST);
  }
}
// Afiche: estampilla, fechas gordas y letras que saltan al mismo compás del fondo.
let sheetArt, sheetFrame=-1, density=1;
const TYPES=[['Círculos'],['Gorda','Gordita'],['Cursiva','Cursiva'],['Bloque','Bloque'],['Máquina','Maquina']];
const GLYPHS={"0":".6,0 1.4,0 2,1 2,3 1.4,4 .6,4 0,3 0,1 .6,0","1":"0,1 1,0 1,4","2":"0,.8 .6,0 1.4,0 2,.8 2,1.5 0,4 2,4","3":"0,.4 .6,0 1.4,0 2,.7 2,1.3 1.2,2 2,2.7 2,3.3 1.4,4 .6,4 0,3.6","4":"1.5,4 1.5,0 0,2.8 2,2.8","5":"2,0 0,0 0,1.8 1.4,1.8 2,2.5 2,3.3 1.4,4 0,4","6":"1.7,0 .6,.6 0,2 0,3.2 .6,4 1.4,4 2,3.2 2,2.6 1.4,2 0,2","7":"0,0 2,0 .7,4","8":".6,0 1.4,0 2,.7 2,1.3 1.4,2 .6,2 0,1.3 0,.7 .6,0;.6,2 0,2.7 0,3.3 .6,4 1.4,4 2,3.3 2,2.7 1.4,2","9":"2,2 .6,2 0,1.4 0,.8 .6,0 1.4,0 2,.8 2,2 1.4,3.4 .3,4",".":"0,4 0,4","A":"0,4 0,1 .5,0 1.5,0 2,1 2,4;0,2.4 2,2.4","B":"0,0 0,4 1.4,4 2,3 1.4,2 0,2;0,0 1.4,0 2,1 1.4,2","C":"2,.6 1.4,0 .6,0 0,1 0,3 .6,4 1.4,4 2,3.4","D":"0,0 0,4 1.2,4 2,3 2,1 1.2,0 0,0","E":"2,0 0,0 0,4 2,4;0,2 1.6,2","F":"2,0 0,0 0,4;0,2 1.6,2","G":"2,.6 1.4,0 .6,0 0,1 0,3 .6,4 1.4,4 2,3 2,2.3 1.1,2.3","H":"0,0 0,4;2,0 2,4;0,2 2,2","I":"0,0 0,4","J":"2,0 2,3 1.4,4 .6,4 0,3","K":"0,0 0,4;2,0 0,2.3 2,4","L":"0,0 0,4 2,4","M":"0,4 0,0 1,2 2,0 2,4","N":"0,4 0,0 2,4 2,0","O":".6,0 1.4,0 2,1 2,3 1.4,4 .6,4 0,3 0,1 .6,0","P":"0,4 0,0 1.4,0 2,.6 2,1.6 1.4,2.2 0,2.2","Q":".6,0 1.4,0 2,1 2,3 1.4,4 .6,4 0,3 0,1 .6,0;1.2,2.8 2,4","R":"0,4 0,0 1.4,0 2,.6 2,1.5 1.4,2.1 0,2.1;1,2.1 2,4","S":"2,.5 1.4,0 .6,0 0,.7 0,1.3 .6,2 1.4,2 2,2.7 2,3.3 1.4,4 .6,4 0,3.5","T":"0,0 2,0;1,0 1,4","U":"0,0 0,3 .6,4 1.4,4 2,3 2,0","V":"0,0 1,4 2,0","W":"0,0 .4,4 1,2 1.6,4 2,0","X":"0,0 2,4;2,0 0,4","Y":"0,0 1,2 2,0;1,2 1,4","Z":"0,0 2,0 0,4 2,4"};
function renderEditorial(){
  const get=id=>P[id], parts=id=>get(id).split('|');
  if(!sheetArt){sheetArt=createGraphics(W,H);sheetArt.pixelDensity(density);}
  sheetArt.clear();
  if(get('layout')==='no') return;
  const c=sheetArt.drawingContext, cream='#f3ecd4', ink='#141112';
  const beat=Math.max(0,sheetFrame);
  const jitter=n=>{const v=Math.sin(beat*91.7+n*47.3)*43758.5453;return v-Math.floor(v)-.5;};
  const fat=size=>c.font=size+'px Gordita, "Arial Black", sans-serif';
  const mono=size=>c.font='700 '+size+'px Maquina, monospace';
  // Paneles con borde de picos irregulares, que cambian con cada cuadro.
  const spikes=(edge,dir,seed)=>{
    const outer=dir>0?0:H, step=W/18;
    c.beginPath();c.moveTo(-20,outer);c.lineTo(-20,edge);
    for(let i=0;i<18;i++){
      const tip=edge+dir*(38+jitter(seed+i)*34);
      c.lineTo(i*step+step*(.5+jitter(seed+i+40)*.35),tip);
      c.lineTo((i+1)*step,edge);
    }
    c.lineTo(W+20,edge);c.lineTo(W+20,outer);c.closePath();
    c.fillStyle=cream;c.strokeStyle=ink;c.lineWidth=4;c.fill();c.stroke();
  };
  spikes(290,1,300);spikes(H-60,-1,400);
  c.textBaseline='alphabetic';c.fillStyle=ink;
  // Palabras repartidas de lado a lado.
  const spread=(words,y,size)=>{
    mono(size);
    const widths=words.map(word=>c.measureText(word).width);
    const space=(W-80-widths.reduce((sum,v)=>sum+v,0))/Math.max(1,words.length-1);
    let x=words.length>1?40:(W-widths[0])/2;
    words.forEach((word,i)=>{c.textAlign='left';c.fillText(word,x,y);x+=widths[i]+space;});
  };
  spread(get('t1').split(' '),62,40);
  const face=TYPES[P.tipo][1];
  // Palabra trazada con círculos encadenados, ajustada a su ancho.
  const circles=(word,middle,cy,maxWidth,ux,uy,radius,between,edge,seed)=>{
    const letters=[...word.toUpperCase()].map(l=>GLYPHS[l==='.'?l:l.normalize('NFD')[0]]||'');
    const widths=letters.map(g=>g?Math.max(...g.split(/[ ;]/).map(pt=>+pt.split(',')[0]))*ux+radius*2:ux);
    const total=widths.reduce((sum,v)=>sum+v,0)+between*(letters.length-1), fit=Math.min(1,maxWidth/total);
    let x=middle-total*fit/2;
    const placed=letters.map((glyph,i)=>{
      const w=widths[i], at=x+w*fit/2;
      const y=cy+Math.sin(i*.9+seed)*uy*.3+jitter(i+seed*20)*radius*.5;
      const turn=Math.sin(i*1.7+seed)*.06+jitter(i+seed+50)*.07;
      x+=(w+between)*fit;
      const dots=[];
      glyph.split(';').filter(Boolean).forEach(stroke=>{
        const points=stroke.split(' ').map(pt=>pt.split(',').map(Number)).map(([px,py])=>[px*ux-(w-radius*2)/2,(py-2)*uy]);
        for(let k=1;k<points.length;k++){
          const [x0,y0]=points[k-1],[x1,y1]=points[k], steps=Math.max(1,Math.round(Math.hypot(x1-x0,y1-y0)/(radius*1.18)));
          for(let t=k===1?0:1;t<=steps;t++) dots.push([x0+(x1-x0)*t/steps,y0+(y1-y0)*t/steps]);
        }
      });
      return {at,y,turn,dots};
    });
    for(const [grow,colour] of (edge?[[edge,cream],[0,ink]]:[[0,ink]])){
      c.fillStyle=colour;
      placed.forEach(({at,y,turn,dots})=>{
        c.save();c.translate(at,y);c.rotate(turn);c.scale(fit,fit);
        dots.forEach(([dx,dy])=>{c.beginPath();c.arc(dx,dy,radius+grow,0,Math.PI*2);c.fill();});
        c.restore();
      });
    }
    c.fillStyle=ink;
  };
  // Texto con fuente que se ajusta a su ancho.
  const blob=(text,x,y,size,width,turn=0,edge=0,fill=true)=>{
    c.save();c.translate(x,y);c.rotate(turn);c.font=size+'px '+face+', sans-serif';c.textAlign='center';c.lineJoin='round';
    const fit=Math.min(1,width/c.measureText(text).width);c.scale(fit,1);
    if(edge){c.strokeStyle=cream;c.lineWidth=edge+22;c.strokeText(text,0,0);}
    if(fill){c.strokeStyle=ink;c.lineWidth=edge?4:10;c.strokeText(text,0,0);c.fillStyle=ink;c.fillText(text,0,0);}
    c.restore();
  };
  const dates=parts('t2'), column=(W-60)/dates.length;
  dates.forEach((date,i)=>{
    const middle=30+column*(i+.5);
    if(!face) circles(date,middle,162,column-30,28,23,17,8,0,i);
    else blob(date,middle,212+jitter(i)*10,face==='Gordita'||face==='Cursiva'?150:110,column-26,jitter(i+9)*.07);
  });
  spread(parts('t3'),264,30);
  // Nombre gigante, en el estilo elegido.
  parts('t4').slice(0,2).forEach((word,row)=>{
    const y=1605+row*172;
    if(!face){circles(word,W/2,y,W-60,38,30,23,14,10,row*2);return;}
    // La cursiva va entera para no romper sus enlaces; las demás saltan letra por letra.
    if(face==='Cursiva'){
      const name=word.charAt(0)+word.slice(1).toLowerCase();
      blob(name,W/2+jitter(row+3)*14,y+62+jitter(row)*12,250,W-90,-.05+jitter(row+7)*.03,14);
      return;
    }
    const letters=[...word], size=face==='Bloque'?150:200;
    c.font=size+'px '+face+', sans-serif';
    const widths=letters.map(l=>c.measureText(l).width), gap=12;
    const total=widths.reduce((sum,v)=>sum+v,0)+gap*(letters.length-1), fit=Math.min(1,(W-70)/total);
    let x=(W-total*fit)/2;
    const placed=letters.map((letter,i)=>{
      const w=widths[i]*fit, at=x+w/2;
      x+=w+gap*fit;
      return [letter,at,y+68+jitter(i+row*20)*14,size*fit,w*1.04,jitter(i+row+50)*.09,14];
    });
    placed.forEach(args=>blob(...args,false));
    placed.forEach(args=>blob(...args.slice(0,6),0));
  });
  // Cinta amarilla sobre un arco, con contorno negro y letra gruesa en minúscula.
  const phrases=parts('t5').map(v=>v.trim().toLowerCase()).filter(Boolean).slice(0,2);
  phrases.forEach((phrase,k)=>{
    const two=phrases.length>1, cx=two?(k?790:285):275, r=two?430:540, top=1456, thick=two?58:74, limit=two?410:570;
    let size=two?40:52;
    const setFont=()=>c.font='700 '+size+'px Rubik, sans-serif';
    setFont();
    const wide=c.measureText(phrase).width;
    if(wide>limit){size*=limit/wide;setFont();}
    const letters=[...phrase], before=n=>c.measureText(letters.slice(0,n).join('')).width;
    const total=before(letters.length), half=(total/2+26)/r;
    // El tamaño escala desde el centro de la cinta; el trazo se queda siempre en 2 px.
    const grow=P.cintaTam/100;
    c.save();c.translate(cx+P.cintaX,top+P.cintaY);c.scale(grow,grow);c.translate(0,r);c.rotate((k?.05:-.07)+jitter(k+700)*.012);
    c.beginPath();
    c.arc(0,0,r+thick/2,-Math.PI/2-half,-Math.PI/2+half);
    c.arc(0,0,r-thick/2,-Math.PI/2+half,-Math.PI/2-half,true);
    c.closePath();
    c.fillStyle='#f6ec2c';c.strokeStyle=ink;c.lineWidth=2/grow;c.lineJoin='miter';c.fill();c.stroke();
    c.fillStyle=ink;c.textAlign='center';
    letters.forEach((letter,n)=>{
      const middle=(before(n)+before(n+1))/2-total/2;
      c.save();c.rotate(middle/r);c.fillText(letter,0,-r+size*.26);c.restore();
    });
    c.restore();
  });
  // Estrellas que giran a saltos.
  [[70,385,44],[1010,phrases.length>1?1310:1455,56],[1012,380,30]].forEach(([x,y,r],k)=>{
    c.save();c.translate(x,y);c.rotate(beat*.26+k);
    c.beginPath();
    for(let i=0;i<16;i++){const a=i*Math.PI/8,d=i%2?r*.36:r;c.lineTo(Math.cos(a)*d,Math.sin(a)*d);}
    c.closePath();c.fillStyle=cream;c.strokeStyle=ink;c.lineWidth=5;c.fill();c.stroke();c.restore();
  });
}
function drawEditorial(beat){
  if(!sheetArt || beat!==sheetFrame){sheetFrame=beat;renderEditorial();}
  const gl=drawingContext;
  gl.disable(gl.DEPTH_TEST);
  push();resetShader();noLights();image(sheetArt,-W/2,-H/2,W,H);pop();
  gl.enable(gl.DEPTH_TEST);
}
function smoothPrint(print){
  const gl=drawingContext;
  if(typeof WebGL2RenderingContext==='undefined'||!(gl instanceof WebGL2RenderingContext)) return;
  const texture=_renderer.getTexture(print);
  texture.bindTexture();
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  const sharp=gl.getExtension('EXT_texture_filter_anisotropic');
  if(sharp) gl.texParameterf(gl.TEXTURE_2D,sharp.TEXTURE_MAX_ANISOTROPY_EXT,gl.getParameter(sharp.MAX_TEXTURE_MAX_ANISOTROPY_EXT));
  texture.unbindTexture();
}
function setup(){
  pixelDensity(density);
  setAttributes({stencil:true,antialias:true});
  createCanvas(W,H,WEBGL).parent('sketch-holder');
  ortho(-W/2,W/2,-H/2,H/2,0,5000);
  studio=createShader(VERT,FRAG);
  noStroke();
  applyBlue();buildPrints();
  shader(studio);studio.setUniform('uFade',[1,1]);resetShader();
  Promise.all([loadArt('frente','/tools/chispitas/frente.webp'),loadArt('costado','/tools/chispitas/costado.webp')]).then(()=>{
    buildPrints();Chispitas.listo=true;if(paused) redraw();
  });
  Promise.all([['Gordita','gordita'],['Maquina','maquina'],['Cursiva','cursiva'],['Bloque','bloque'],['Rubik','rubik']].map(([name,file])=>
    new FontFace(name,`url(/tools/chispitas/${file}.woff2)`,name==='Rubik'?{weight:'700'}:{}).load().then(f=>document.fonts.add(f)).catch(()=>{}))).then(()=>{sheetFrame=-1;Chispitas.fuentes=true;});
}
function loadArt(face,src){
  return new Promise((ok,ko)=>{const i=new Image();i.onload=()=>{ART[face]=i;ok();};i.onerror=()=>ko(new Error('no se pudo leer la imagen'));i.src=src;}).catch(e=>{if(!src.startsWith('/')) throw e;});
}
// Ritmo: los controles de apertura y final estiran su tramo y el resto se acomoda; el bucle siempre dura 25 s.
const OPENING_END=4, FINALE_START=17.3, LOOP_DROP=[8.3,11.5];
const cycle=()=>LOOP;
let pace;
function setPace(){
  const x=[0,params.ticker,LOOP-params.dive,LOOP], y=[0,OPENING_END,FINALE_START,LOOP];
  const d=[0,1,2].map(i=>(y[i+1]-y[i])/(x[i+1]-x[i]));
  const mid=(a,b)=>2*a*b/(a+b), end=Math.min(1,3*d[0],3*d[2]);
  pace={x,y,m:[end,mid(d[0],d[1]),mid(d[1],d[2]),end]};
}
setPace();
function scoreTime(t){
  const {x,y,m}=pace;
  const i=t<x[1]?0:t<x[2]?1:2, h=x[i+1]-x[i], s=(t-x[i])/h, s2=s*s, s3=s2*s;
  return (2*s3-3*s2+1)*y[i]+(s3-2*s2+s)*h*m[i]+(3*s2-2*s3)*y[i+1]+(s3-s2)*h*m[i+1];
}
function realTime(score){
  let a=0,b=LOOP;
  for(let i=0;i<40;i++){const c=(a+b)/2;if(scoreTime(c)<score) a=c;else b=c;}
  return (a+b)/2;
}
let repeatDrop=false;
window.Chispitas={
  P, W, H, LOOP, listo:false, fuentes:false, alPintar:null, alAvanzar:null,
  get pausado(){return paused;}, set pausado(v){paused=!!v;},
  get tiempo(){return elapsed%LOOP;},
  ir(t){repeatDrop=false;elapsed=t;if(isLooping()===false) redraw();},
  get repetir(){return repeatDrop;},
  set repetir(on){repeatDrop=!!on;if(on){elapsed=realTime(LOOP_DROP[0]);paused=false;}},
  // Cambiar una duración no mueve la escena que se está viendo ni los 25 s del loop.
  poner(key,value){
    const here=scoreTime(elapsed%LOOP);
    P[key]=value;
    if(key==='ticker'||key==='dive'){setPace();elapsed=realTime(here);}
    if(key==='azul'){applyBlue();buildPrints();}
    sheetFrame=-1;
  },
  textura(face,src){return loadArt(face,src||`/tools/chispitas/${face}.webp`).then(()=>buildPrints());},
  calidad(d){density=d;pixelDensity(d);discard(sheetArt);sheetArt=null;sheetFrame=-1;},
  detener(){noLoop();}, seguir(){loop();},
  cuadro(t){const was=paused;paused=true;repeatDrop=false;elapsed=t;redraw();paused=was;}
};
const stageName=t=>t>=SCORE.erguir[0]?'07 / Cierre':t>=SCORE.soltar[0]?'06 / Regreso':t>=SCORE.diagonal[0]?'05 / Diagonal'
  :t>=SCORE.arquear[0]?'04 / Arco':t>=SCORE.bajar[0]?'03 / Descenso':t>=SCORE.inclinar[0]?'02 / Cascada':'01 / Apertura';
function draw(){
  if(!paused) elapsed+=Math.min(deltaTime,100)*params.speed/1000;
  const dropSpan=LOOP_DROP[1]-LOOP_DROP[0];
  const raw=elapsed%LOOP;
  let time=scoreTime(raw), looping=0;
  if(repeatDrop) looping=((elapsed-realTime(LOOP_DROP[0]))%dropSpan+dropSpan)%dropSpan/dropSpan;
  if(repeatDrop) time=LOOP_DROP[0];
  // La línea de tiempo maestra deja en S el avance de cada acción.
  master.time(time,true);
  if(Chispitas.alAvanzar) Chispitas.alAvanzar(raw,stageName(time));

  const gl=drawingContext, shade=params.shade/100;
  const frames=Math.max(1,Math.round(LOOP*params.sparkFps));
  const frame=Math.floor(elapsed%LOOP*params.sparkFps+1e-6)%frames;
  background(205);
  camera();ortho(-W/2,W/2,-H/2,H/2,0,5000);
  // Primer plano secuencia: solo la caja suspendida, igual por dentro y por fuera de la unión.
  const opening=time<SCORE.entrar[1];
  const start=hanging(time);
  gl.disable(gl.DEPTH_TEST);
  push();resetShader();noLights();drawBackdrop(frame,opening?start.backdrop:1);pop();
  // En cuanto la caja se vuelca hacia la cámara, el final se dibuja aparte.
  const finale=time>=SCORE.volcar[0], outro=time>=SCORE.salir[0];
  if(!(finale&&time>=SCORE.salir[1])){
    const travelNow=repeatDrop?2*loopTravel(looping):2*dropTravel(S.bajar);
    const yawNow=repeatDrop?looping:dropYaw(S.bajar);
    const drop=repeatDrop?1:S.separar*(1-S.juntar);
    const arc=arcShape(S.arquear);
    const release=S.soltar, roll=radians(52)*S.diagonal*(1-release), tilt=S.inclinar*(1-release);
    const angle=HALF_PI*tilt, cr=Math.cos(roll), sr=Math.sin(roll);
    const poseAngle=radians(Math.max(8,params.camera)), viewAngle=-poseAngle*tilt;
    // Los índices de fila son estables para que la cascada no dependa de la inclinación.
    const twistPitch=boxHeight*Math.sin(poseAngle)+depth*Math.cos(poseAngle)+gap+params.space;
    const firstRow=-Math.ceil(H/(2*twistPitch)-.5), lastRow=-firstRow-1;
    const roomy=Math.max(0,AIR-params.space)*S.airear*(1-release);
    const pitch=(params.space*(1-drop)+155*drop+roomy)*tilt+boxHeight*Math.cos(angle+viewAngle)+depth*Math.sin(angle+viewAngle)+gap;
    const descent=travelNow%1;
    const halfAcross=(Math.abs(cr)*W+Math.abs(sr)*H)/2, halfView=(Math.abs(cr)*H+Math.abs(sr)*W)/2;
    const radius=Math.hypot(boxWidth,boxHeight,depth)/2;
    const rowCount=Math.ceil((halfView+radius)/pitch)+1;
    const at=(name,delay,length)=>clamp01((time-SCORE[name][0]-delay)/length);
    // Cascada: desfase y duración se reparten la ventana de la partitura.
    const room=SCORE.cascada[1]-SCORE.cascada[0], fit=Math.min(1,room/(params.spread+params.turn));
    const poses=[];
    for(let row=-rowCount;row<rowCount;row++){
      const distance=Math.abs(row), side=distance%2?-1:1;
      const settle=opening?FX.enter(at('entrar',Math.min(distance*params.stair/1000,.6),1.3)):1;
      const leave=outro&&row!==0?FX.leave(at('salir',Math.min(distance,8)*.035,1.1)):0;
      const order=constrain((row-firstRow)/(lastRow-firstRow),0,1);
      const twist=FX.twist(at('cascada',order*params.spread*fit,params.turn*fit));
      const heightInRows=row+.5+descent, y=heightInRows*pitch;
      const lag=.09*Math.sin(heightInRows*.4);   // desfase periódico: sobrevive al reciclaje de filas
      const yaw=TAU*(params.turns*twist+yawNow)+drop*lag;
      const flip=TAU*FX.flip(at('voltear',(1-order)*FLIP_LAG,FLIP_TIME));
      const bend=arc*(1.6+.18*Math.cos(y/(H*.5)*3+2*(time-SCORE.arquear[0])));
      // Apertura lateral: cada fila despliega sus vecinas y las recoge en orden inverso.
      const lagRow=Math.min(.75,Math.max(0,Math.abs(row+.5)-.5)*.13);
      const open=FX.open(at('abrir',lagRow,1.45))*(1-FX.open(at('cerrar',.35-lagRow*.45,1.45)));
      const across=[0];
      if(open>0){
        const spacing=period+(1-open)*(halfAcross+radius);
        for(let x=spacing;x<=halfAcross+radius;x+=spacing) across.push(-x,x);
      }
      for(const x of across){
        const pose={x,y,z:0,yaw:yaw+Math.sign(x)*(1-open)**2*radians(48),faceAngle:angle-flip,bend};
        if(row===0&&x===0){
          if(opening){
            pose.stand=HALF_PI*(1-S.acostar);pose.spin=TAU*start.turn;
            pose.y=y*S.acostar+start.float;
          }
          if(outro) pose.stand=HALF_PI*S.erguir;
          // Mientras gira entre las demás va un poco adelante, para no atravesarlas.
          pose.z=LIFT*(opening?1-smooth(2.5,3.1,time):smooth(17,17.4,time));
          // Va por delante: mientras gira no recibe la sombra de sus vecinas.
          pose.lit=opening?smooth(2.65,3,time):1-smooth(17.25,17.5,time);
          if(finale) pose.hero=true;
        } else if(row!==0){
          pose.x+=side*1300*(1-settle)+side*1350*leave;
          pose.yaw+=side*.7*(1-settle);
        }
        pose.y-=.5*pitch*S.centrar;
        poses.push(pose);
      }
    }
    push();
    shader(studio);
    studio.setUniform('uShade',shade);studio.setUniform('uColor',BLUE_RGB);studio.setUniform('uFlat',0);
    if(opening){const zoom=(1+.2*(1-S.acostar))*start.zoom;scale(zoom,zoom,1);}
    const drawPose=({x,y,z,yaw,faceAngle,bend,stand,spin})=>{
      push();translate(x,y,z);
      rotateX(-viewAngle);
      if(stand!==undefined){rotateZ(stand);rotateX(spin||0);}
      rotateY(yaw);
      rotateX(-faceAngle);
      if(bend>.0001) drawBentPackage(bend);
      else drawPackage();
      pop();
    };
    gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
    rotateZ(roll);
    const wall=poses.filter(pose=>!pose.hero);
    wall.forEach(drawPose);
    contactShadows(wall,drawPose,cr,sr,P.sombra/100);
    pop();
  }
  if(finale) drawFinale(time,.5*(boxHeight+gap)*(1-S.centrar),frame,shade);
  drawEditorial(frame);
  if(Chispitas.alPintar) Chispitas.alPintar();
}
