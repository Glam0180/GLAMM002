// Fresh — loop Frutiger Aero (burbujas, hojas y la chica) en 1080×1440.
const A={"img": {"bg": "/tools/fresh/bg.jpg", "title": "/tools/fresh/title.webp", "c0": "/tools/fresh/c0.webp", "c1": "/tools/fresh/c1.webp", "b0": "/tools/fresh/b0.webp", "b1": "/tools/fresh/b1.webp", "b2": "/tools/fresh/b2.webp", "f0": "/tools/fresh/f0.webp", "f1": "/tools/fresh/f1.webp", "f2": "/tools/fresh/f2.webp", "girl": "/tools/fresh/girl.webp", "shadow": "/tools/fresh/shadow.webp", "bg2": "/tools/fresh/bg2.jpg", "girl2": "/tools/fresh/girl2.webp"}, "chats": [{"x": 86.0, "y": 271.5, "w": 193.5, "h": 52.0}, {"x": 200.5, "y": 359.5, "w": 378.0, "h": 53.0}], "title": {"x": 75.5, "y": 1116.5, "w": 602.5, "h": 215.5}};
const $=id=>document.getElementById(id);
function goHome(){ try{ if(window.top&&window.top!==window) window.top.location.href='/'; else window.location.href='/'; }catch(e){ window.location.href='/'; } }
$('mhouse').addEventListener('click',goHome); $('mclose').addEventListener('click',goHome); $('wclose').addEventListener('click',goHome);

const c=$('poster'),g=c.getContext('2d'),W=1080,H=1440,RW=W,RH=H,TAU=Math.PI*2;

/* ─────────── encaje del lienzo 3:4 en el viewport ─────────── */
const frameEl=$('frame'),viewportEl=$('viewport'),sidebarEl=$('sidebar'),winBarEl=document.querySelector('#viewport .win__bar');
function fitStage(){
  frameEl.style.width='';frameEl.style.height='';viewportEl.style.width='';
  if(window.matchMedia('(max-width: 768px)').matches) return;
  const sb=$('stage').getBoundingClientRect(),pad=20,bw=2,gap=5,sw=sidebarEl.offsetWidth,cw=bw*2,ch=winBarEl.offsetHeight+bw*2;
  const maxW=sb.width-8-pad*2-gap-sw-cw,maxH=sb.height-8-pad*2-ch;let h=maxH,w=h*RW/RH;if(w>maxW){w=maxW;h=w*RH/RW;}
  w=Math.max(120,Math.floor(w));h=Math.max(160,Math.floor(h));
  viewportEl.style.width=(w+cw)+'px';frameEl.style.width=(w+cw+gap+sw+pad*2)+'px';frameEl.style.height=(h+ch+pad*2)+'px';}
addEventListener('resize',fitStage); fitStage(); addEventListener('load',fitStage);

/* ─────────── panel ─────────── */
const P={}, sliders={};
const DEF=[['bri','Brillo',.5,1.5,.01,1],['con','Contraste',.5,1.5,.01,1],['sat','Saturación',0,2,.02,1],['hue','Tono (grados)',-180,180,1,0],['sway','Movimiento de la chica',0,30,1,10],['dots','Puntitos halftone',0,1,.05,0],['wind','Viento (dirección y vueltas)',-2,2,1,1],['gust','Ráfagas',0,200,5,70],['variety','Variedad de tamaños',0,1,.05,.85],['grav','Gravedad al presionar',.1,2,.05,.45],['leaves','Hojas',0,20,1,6],['halo','Halo de burbujas',0,1,.05,.35],['T','Duración del loop (s)',4,16,1,8],['n','Cantidad de burbujas',0,30,1,12],['size','Tamaño burbujas',.4,2,.05,1],['float','Flotación',0,100,1,35],['rise','Vueltas subiendo',0,2,1,1],['force','Fuerza del mouse',0,3,.1,1.2],['radius','Radio del mouse',20,250,5,90],['spring','Rebote / regreso',.005,.08,.005,.02],['jumps','Saltos del chat por loop',0,12,1,4],['jh','Altura del salto',0,80,1,26],['wig','Wiggle (grados)',0,20,.5,6],['spark','Brillos',0,60,1,20],['flare','Destello del sol',0,1.5,.05,.25],['bloom','Bloom / glow',0,.8,.02,0],['grain','Grano análogo',0,.4,.01,0],['scan','Scanlines',0,.4,.01,0]];
const SECCIONES={bri:'color',sway:'escena',n:'burbujas',force:'interacción',jumps:'chat',spark:'luz y textura'};
for(const [k,l,a,b,st,v] of DEF){
  P[k]=v;
  if(SECCIONES[k]){const h=document.createElement('div');h.className='y-sec';h.textContent=SECCIONES[k];$('sliders').append(h)}
  const row=document.createElement('label');row.className='y-row';
  row.innerHTML='<span class="y-lab"><span></span><output></output></span><input type="range">';
  const input=row.querySelector('input'),out=row.querySelector('output');
  row.querySelector('.y-lab span').textContent=l;
  Object.assign(input,{min:a,max:b,step:st,value:v});
  const pinta=()=>{P[k]=+input.value;out.value=P[k];input.style.setProperty('--val',(P[k]-a)/(b-a)*100+'%')};
  input.addEventListener('input',pinta);pinta();
  sliders[k]={input,pinta,def:v};$('sliders').append(row);
}

const rnd=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const I={};
const B=Array.from({length:45},(_,i)=>({ox:0,oy:0,vx:0,vy:0,x:0,y:0,r:0,type:i<6?i:[0,3,0,1,0,4,0,2,5,0][i%10]}));
const homes=[[140,700],[960,180],[330,160],[1000,760],[420,940],[80,110],[760,1330]];
let mouse=null,px=null,att=null;
const gustAt=(u,y)=>P.gust*(Math.sin(TAU*(u+y/1900))+.4*Math.sin(TAU*(3*u+y/700)));
function glow(x,y,r,col,a){const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(${col},${a})`);q.addColorStop(1,`rgba(${col},0)`);g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)}
function leaf(u){for(let i=0;i<P.leaves;i++){const s=18+rnd(i+200)*55,sp=W+200,dir=P.wind||1,x=((rnd(i+210)*sp+u*dir*sp)%sp+sp)%sp-100,hh=H+200,y=((rnd(i+220)*hh+u*hh*(i%3?1:0))%hh)-100+Math.sin(TAU*(2*u+rnd(i)))*40;
  g.save();g.translate(x+gustAt(u,y),y);g.rotate(TAU*(u*(i%2?1:-1)+rnd(i+230)));g.scale(1,.35+.65*Math.abs(Math.cos(TAU*(2*u+rnd(i+240)))));
  const q=g.createLinearGradient(-s,-s*.4,s,s*.4),h=75+rnd(i+250)*50;q.addColorStop(0,`hsl(${h},90%,28%)`);q.addColorStop(.5,`hsl(${h},85%,50%)`);q.addColorStop(1,`hsl(${h-10},100%,76%)`);
  g.fillStyle=q;g.beginPath();g.moveTo(-s,0);g.quadraticCurveTo(0,-s*.8,s,0);g.quadraticCurveTo(0,s*.65,-s,0);g.fill();
  g.strokeStyle='#efffc0bb';g.lineWidth=2;g.beginPath();g.moveTo(-s*1.2,0);g.quadraticCurveTo(0,-s*.08,s*.8,0);for(let k=-2;k<3;k++){g.moveTo(k*s*.22,-s*.03);g.lineTo(k*s*.22+s*.22,-s*.25);g.moveTo(k*s*.22,0);g.lineTo(k*s*.22+s*.22,s*.2)}g.stroke();g.restore()}}
function physics(t){
  const u=t/P.T,mvx=mouse&&px?mouse.x-px.x:0,mvy=mouse&&px?mouse.y-px.y:0;
  for(let i=0;i<P.n;i++){const b=B[i];
    const base=30+Math.pow(rnd(i+1),2)*125,k=i<6?[100,115,105,95,80,90][i]:base;
    b.r=(70+(k-70)*P.variety)*P.size;
    const h=homes[i]||[rnd(i+9)*W,rnd(i+40)*H],spy=H+b.r*2,spx=W+b.r*2,wrap=(v,s)=>((v+b.r)%s+s)%s-b.r;
    const y=wrap(h[1]-u*P.rise*spy,spy),x=wrap(h[0]+u*P.wind*spx,spx);
    const bx=x+Math.sin(TAU*(u+rnd(i)))*P.float+gustAt(u,y)*(1.3-b.r/220),by=y+Math.sin(TAU*(2*u+rnd(i+3)))*P.float*.5;
    if(att){const dx=att.x-bx-b.ox,dy=att.y-by-b.oy,d=Math.hypot(dx,dy)||1;
      b.vx=(b.vx+(dx*.0025+dx/d*.1)*P.grav)*.9;b.vy=(b.vy+(dy*.0025+dy/d*.1)*P.grav)*.9}
    else{if(mouse){const dx=bx+b.ox-mouse.x,dy=by+b.oy-mouse.y,d=Math.hypot(dx,dy)||1,min=b.r+P.radius;
      if(d<min){const f=(min-d)/min*P.force*5;b.vx+=dx/d*f+mvx*.04*P.force;b.vy+=dy/d*f+mvy*.04*P.force}}
      b.vx=(b.vx-b.ox*P.spring*.2)*.94;b.vy=(b.vy-b.oy*P.spring*.2)*.94}
    b.ox+=b.vx;b.oy+=b.vy;b.x=bx+b.ox;b.y=by+b.oy;
  }
  if(att){for(let i=0;i<P.n;i++)for(let j=i+1;j<P.n;j++){const a=B[i],b=B[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,o=(a.r+b.r)*.85-d;
      if(o>0){const sx=dx/d*o*.25,sy=dy/d*o*.25;a.ox-=sx;a.oy-=sy;b.ox+=sx;b.oy+=sy;a.x-=sx;a.y-=sy;b.x+=sx;b.y+=sy}}}
  for(let i=0;i<P.n;i++)for(let j=i+1;j<P.n;j++){const a=B[i],b=B[j];if(!a.vx&&!b.vx)continue;
    const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,o=(a.r+b.r)*.9-d;
    if(o>0&&Math.hypot(a.vx-b.vx,a.vy-b.vy)>1){const f=o*.004;a.vx-=dx/d*f;a.vy-=dy/d*f;b.vx+=dx/d*f;b.vy+=dy/d*f}}
  px=mouse&&{...mouse};
}
function star(x,y,r,a){if(r<1)return;g.save();g.translate(x,y);g.globalAlpha=Math.min(1,a);
  const gr=g.createRadialGradient(0,0,0,0,0,r);gr.addColorStop(0,'#fff');gr.addColorStop(.15,'#dff6ffaa');gr.addColorStop(1,'#8fd8ff00');
  g.fillStyle=gr;g.beginPath();g.arc(0,0,r*.45,0,TAU);g.fill();
  for(let k=0;k<4;k++){g.rotate(TAU/4);g.beginPath();g.moveTo(0,-r*.06);g.lineTo(r,0);g.lineTo(0,r*.06);g.fill()}g.restore()}
const small=document.createElement('canvas');small.width=135;small.height=180;const sg=small.getContext('2d');
const noise=Array.from({length:8},()=>{const n=document.createElement('canvas');n.width=n.height=256;const x=n.getContext('2d'),d=x.createImageData(256,256);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data.set([v,v,v,255],i)}x.putImageData(d,0,0);return n});
let mx=0,my=0;
const adj=document.createElement('canvas');adj.width=W;adj.height=H;const ag=adj.getContext('2d');
let op=1;
function draw(t){
  const u=t/P.T;
  const sx=Math.sin(TAU*u),sy=Math.sin(TAU*2*u);
  g.drawImage(op===1?I.bg:I.bg2,0,0,W,H);
  if(P.dots){g.fillStyle='#fff';const dot=(x,y,r,a)=>{if(r<.5||a<=0)return;g.globalAlpha=a*P.dots;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()};
    for(let y=600;y<1000;y+=22)for(let x=(y/22%2)*11;x<W;x+=22)dot(x,y,3.2*Math.sin(Math.PI*(y-600)/400),.7);
    for(const[cx,cy]of[[0,0],[W,H]])for(let y=0;y<400;y+=34)for(let x=(y/34%2)*17;x<400;x+=34){const q=1-Math.hypot(x,y)/400;dot(Math.abs(cx-x),Math.abs(cy-y),15*q,.55)}g.globalAlpha=1}
  const gx=sx*P.sway*.6,gy=0;
  if(op===1)g.drawImage(I.shadow,gx*.3,0,W,H);
  g.save();g.translate(820+gx,1340+gy);g.rotate(sx*P.sway*.0007);g.scale(1,1+sy*P.sway*.0006);g.drawImage(op===1?I.girl:I.girl2,-820,-1340,W,H);g.restore();
  g.drawImage(I.title,A.title.x,A.title.y,A.title.w,A.title.h);
  A.chats.forEach((m,i)=>{const q=((u*P.jumps-i*.3)%1+1)%1,a=P.jumps&&q<.45?q/.45:0,j=Math.sin(Math.PI*a),r=Math.sin(a*TAU*3)*(1-a)*P.wig*Math.PI/180,sq=a?Math.sin(a*TAU)*.08:0;
    g.save();g.translate(m.x+m.w/2,m.y+m.h-j*P.jh);g.rotate(r);g.scale(1-sq,1+sq);g.drawImage(I['c'+i],-m.w/2,-m.h,m.w,m.h);g.restore()});
  leaf(u);
  for(let i=0;i<P.n;i++){const b=B[i],w=b.r*2,sq=Math.min(.12,Math.hypot(b.vx,b.vy)*.008),ang=Math.atan2(b.vy,b.vx);
    g.save();g.globalCompositeOperation='screen';glow(b.x,b.y,b.r*1.45,i%3?'150,225,255':'190,255,160',P.halo*.5);g.restore();
    g.save();g.translate(b.x,b.y);g.rotate(ang);g.scale(1+sq,1-sq);g.rotate(-ang+Math.sin(TAU*(u+rnd(i+7)))*.12);
    const put=(im,s)=>{const k=s/Math.max(im.width,im.height);g.drawImage(im,-im.width*k/2,-im.height*k/2,im.width*k,im.height*k)};
    if(b.type>2){put(I['f'+(b.type-3)],w*.68);put(I.b0,w)}else put(I['b'+b.type],w);
    g.globalCompositeOperation='screen';g.globalAlpha=P.halo;put(I.b0,w);
    g.globalAlpha=1;star(-b.r*.45,-b.r*.55,b.r*.5*(.6+.4*Math.sin(TAU*(2*u+rnd(i)))),P.halo+.3);g.restore()}
  g.save();g.globalCompositeOperation='screen';
  const fx=990,fy=90,pu=1+.08*Math.sin(TAU*2*u);
  if(P.flare){g.save();g.translate(fx,fy);g.rotate(TAU*u/12);
    for(let k=0;k<12;k++){g.rotate(TAU/12);g.fillStyle=`rgba(255,255,255,${.12*P.flare})`;g.beginPath();g.moveTo(0,0);g.lineTo((k%2?260:460)*pu,-9);g.lineTo((k%2?260:460)*pu,9);g.fill()}g.restore();
    star(fx,fy,230*P.flare*pu,P.flare)}
  for(let i=0;i<P.spark;i++){const k=1+Math.floor(rnd(i+70)*3),s=Math.pow(Math.max(0,Math.sin(TAU*(k*u+rnd(i+80)))),4);
    star(rnd(i+50)*W,rnd(i+60)*H*.9,(14+rnd(i+90)*48)*s,s)}
  for(let i=0;i<4;i++){const x=[820,180,940,330][i],y=[260,120,760,1020][i],a=.5+.5*Math.sin(TAU*(u+i/4));
    g.save();g.translate(x,y);g.rotate(-.5);g.scale(1,.07);const q=g.createLinearGradient(-200,0,200,0);
    ['#f0f0','#f6c8','#ff6a','#6fca','#0ff0'].forEach((col,k)=>q.addColorStop(k/4,col));g.globalAlpha=a*P.flare*.8;g.fillStyle=q;g.beginPath();g.arc(0,0,200,0,TAU);g.fill();g.restore()}
  for(let i=0;i<P.spark;i++){const x=(rnd(i+300)*W+u*P.wind*W+W*4)%W,y=850+rnd(i+310)*560;glow(x,y,5+rnd(i+320)*14,'200,255,120',.6*Math.pow(Math.sin(Math.PI*(2*u+rnd(i+330))),2))}
  [[720,400],[75,75],[520,250],[960,1180],[60,1010]].forEach(([x,y],i)=>{const a=Math.pow(.5+.5*Math.sin(TAU*(2*u+i*.23)),2),l=60+90*a;glow(x,y,45,'255,255,255',a);g.fillStyle=`rgba(255,255,255,${a})`;g.fillRect(x-l,y-1.5,l*2,3);g.fillRect(x-1.5,y-l,3,l*2)});
  g.restore();
  if(P.bloom){sg.filter='brightness(.7) contrast(2) blur(3px)';sg.drawImage(c,0,0,135,180);g.save();g.globalCompositeOperation='screen';g.globalAlpha=P.bloom;g.drawImage(small,0,0,W,H);g.restore()}
  if(P.bri!==1||P.con!==1||P.sat!==1||P.hue){ag.drawImage(c,0,0);g.filter=`brightness(${P.bri}) contrast(${P.con}) saturate(${P.sat}) hue-rotate(${P.hue}deg)`;g.drawImage(adj,0,0);g.filter='none'}
  if(P.grain){g.save();g.globalCompositeOperation='overlay';g.globalAlpha=P.grain;g.fillStyle=g.createPattern(noise[Math.floor(t*18)%8],'repeat');g.fillRect(0,0,W,H);g.restore()}
  if(P.scan){g.fillStyle=`rgba(0,20,60,${P.scan})`;for(let y=0;y<H;y+=4)g.fillRect(0,y,W,2)}
}

/* ─────────── manito ─────────── */
const manos={apunta:{src:'/tools/cursor-point.png',hx:9,hy:1},cerrada:{src:'/tools/cursor-pinch.png',hx:9,hy:5}};
for(const m of Object.values(manos)){m.img=new Image();m.img.src=m.src}
function pintarMano(p){
  const m=p.down?manos.cerrada:manos.apunta, s=W/(c.getBoundingClientRect().width||W);
  if(!m.img.naturalWidth) return;
  g.save();g.imageSmoothingEnabled=false;g.drawImage(m.img,p.x-m.hx*s,p.y-m.hy*s,24*s,24*s);g.restore();
}

/* ─────────── puntero ─────────── */
const punto=e=>{const r=c.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}};
let exporting=false;
c.addEventListener('pointerdown',e=>{if(exporting||e.button!==0)return;c.setPointerCapture(e.pointerId);mouse=punto(e);att={...mouse}});
c.addEventListener('pointermove',e=>{if(exporting)return;mouse=punto(e);if(att)att={...mouse}});
for(const t of ['pointerup','pointercancel','lostpointercapture']) c.addEventListener(t,e=>{att=null;if(e.pointerType==='touch')mouse=px=null});
c.addEventListener('pointerleave',()=>{if(!exporting)mouse=px=null});
addEventListener('blur',()=>att=null);

/* ─────────── reproducción (física a 60 pasos por segundo) ─────────── */
let paused=false,time=0,prev=performance.now(),acc=0,historia=[];
const fase=t=>((t%P.T)+P.T)%P.T;
function loop(now){
  const dt=Math.min(.1,(now-prev)/1000);prev=now;
  if(!exporting){
    if(!paused){
      acc+=dt;
      while(acc>=1/60){
        acc-=1/60;time+=1/60;physics(fase(time));
        historia.push({time,phase:fase(time)/P.T,p:mouse&&{x:mouse.x,y:mouse.y,down:!!att}});
      }
      while(historia.length&&historia[0].time<=time-P.T) historia.shift();
    }
    draw(fase(time));
  }
  requestAnimationFrame(loop)}

$('color').onclick=()=>['bri','con','sat','hue'].forEach(k=>{sliders[k].input.value=sliders[k].def;sliders[k].pinta()});
$('fondo').onclick=()=>{op=3-op;$('fondo').textContent='FONDO: OPCIÓN '+op};
$('play').onclick=()=>{paused=!paused;$('play').textContent=paused?'REANUDAR LOOP':'PAUSAR LOOP'};

GlamRec.montar({contenedor:$('recSlot'),clase:'cam-btn',nombre:'fresh',manual:false,ancho:W,alto:H,aspecto:W/H,info:'lienzo + manito',
  dibujar(ctx,w,h){ctx.drawImage(c,0,0,w,h)},zonaCursor:()=>c,
  alIniciar(){$('bLoop').disabled=true},alTerminar(){$('bLoop').disabled=false}});
GlamRec.montar({contenedor:$('recSlot'),clase:'cam-btn',nombre:'fresh-pantalla',etiqueta:'● TODA LA VENTANA',info:'toda la ventana',fuente:'pestaña',manual:false});

/* ─────────── loop MP4 cuadro por cuadro (repite el recorrido de la manito) ─────────── */
$('bLoop').onclick=async()=>{
  if(exporting) return;
  const btn=$('bLoop'),info=$('loopInfo');
  const controls=[...document.querySelectorAll('#sidebar button, #sidebar input')], antes=controls.map(e=>e.disabled);
  const fps=60,total=Math.round(P.T*fps);
  const ruta=historia.slice().sort((a,b)=>a.phase-b.phase);
  const en=f=>{let lo=0,hi=ruta.length-1;while(lo<hi){const m=(lo+hi)>>1;if(ruta[m].phase<f)lo=m+1;else hi=m}const r=ruta[lo];return r&&Math.abs(r.phase-f)*P.T<.1?r.p:null};
  const paso=i=>{const p=en(i/total);mouse=p&&{x:p.x,y:p.y};att=p&&p.down?{x:p.x,y:p.y}:null;physics(i/fps);return p};
  let encoder,failure;
  exporting=true;controls.forEach(e=>e.disabled=true);
  try{
    if(!window.VideoEncoder) throw Error('para exportar mp4 abre la herramienta en chrome o edge');
    let config;
    for(const codec of ['avc1.640033','avc1.4D0033','avc1.420033']){
      const cand={codec,width:W,height:H,framerate:fps,bitrate:40e6,avc:{format:'avc'}};
      if((await VideoEncoder.isConfigSupported(cand)).supported){config=cand;break}
    }
    if(!config) throw Error('h.264 no está disponible. usa GRABAR');
    const muxer=new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget(),video:{codec:'avc',width:W,height:H,frameRate:fps},fastStart:'in-memory'});
    encoder=new VideoEncoder({output:(k,m)=>muxer.addVideoChunk(k,m),error:e=>failure=e});
    encoder.configure(config);
    B.forEach(b=>b.ox=b.oy=b.vx=b.vy=0);px=null;
    for(let i=0;i<total;i++) paso(i);   // vuelta de calentamiento: el final empalma con el inicio
    for(let i=0;i<total;i++){
      if(failure) throw failure;
      const p=paso(i);draw(i/fps);if(p) pintarMano(p);
      const v=new VideoFrame(c,{timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)});
      try{encoder.encode(v,{keyFrame:i%fps===0})}finally{v.close()}
      if(encoder.encodeQueueSize>6) await encoder.flush();
      if(i%6===0){info.textContent='exportando '+Math.floor(i/total*100)+' %';await new Promise(ok=>setTimeout(ok,0))}
    }
    await encoder.flush();muxer.finalize();
    const a=document.createElement('a'),url=URL.createObjectURL(new Blob([muxer.target.buffer],{type:'video/mp4'}));
    a.href=url;a.download='fresh-loop-'+P.T+'s.mp4';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
    info.textContent='mp4 listo · '+total+' cuadros · 1080×1440';
  }catch(e){info.textContent=e.message}
  finally{
    if(encoder&&encoder.state!=='closed') encoder.close();
    mouse=px=att=null;exporting=false;controls.forEach((e,i)=>e.disabled=antes[i]);
  }
};

Promise.all(Object.entries(A.img).map(([k,s])=>new Promise((ok,ko)=>{const i=new Image();i.onload=ok;i.onerror=ko;i.src=s;I[k]=i})))
  .then(()=>{prev=performance.now();requestAnimationFrame(loop)})
  .catch(()=>{$('loopInfo').textContent='no se pudieron cargar las imágenes, recarga la página'});
