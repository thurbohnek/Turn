'use strict';
/* ===== Grane-motor: felles kjerne for Studio.grane-prototyper ===== */
const E={W:0,H:0,dpr:1,rt:0,ts:1,baseTs:1,tsK:10,slowT:0,slowS:1,hit:0,trauma:0,sx:0,sy:0,sr:0,shakeMax:14,flA:0,flC:'#fff',mode:'title',modeT:0,parts:[],floats:[],muted:false,ov:null};
E.cv=document.getElementById('c');E.ctx=E.cv.getContext('2d');
let G=null;
const FONT="'Outfit',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif";
E.resize=function(){E.dpr=Math.min(2,window.devicePixelRatio||1);E.W=innerWidth;E.H=innerHeight;E.cv.width=Math.round(E.W*E.dpr);E.cv.height=Math.round(E.H*E.dpr);E.cv.style.width=E.W+'px';E.cv.style.height=E.H+'px';
 const v=document.createElement('canvas');v.width=Math.max(1,E.W>>1);v.height=Math.max(1,E.H>>1);const x=v.getContext('2d'),r=Math.hypot(v.width,v.height)/2,g=x.createRadialGradient(v.width/2,v.height/2,r*.45,v.width/2,v.height/2,r);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.55)');x.fillStyle=g;x.fillRect(0,0,v.width,v.height);E.vig=v;
 if(G&&G.resize)G.resize()};
addEventListener('resize',E.resize);E.resize();

/* --- matte --- */
E.clamp=(v,a,b)=>v<a?a:v>b?b:v;E.lerp=(a,b,t)=>a+(b-a)*t;E.rnd=(a,b)=>a+Math.random()*(b-a);E.ri=(a,b)=>Math.floor(E.rnd(a,b+1));
E.damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));E.angDiff=(a,b)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d};
E.outCubic=t=>1-Math.pow(1-t,3);E.outBack=t=>{const c=1.70158;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)};E.outElastic=t=>t===0||t===1?t:Math.pow(2,-10*t)*Math.sin((t*10-.75)*2.0944)+1;
E.seed=function(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
E.segDist=(px,py,ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy;let t=l?((px-ax)*dx+(py-ay)*dy)/l:0;t=t<0?0:t>1?1:t;return Math.hypot(px-ax-t*dx,py-ay-t*dy)};

/* --- grafikk --- */
const glowC={};
E.glow=function(c){if(glowC[c])return glowC[c];const s=64,g=document.createElement('canvas');g.width=g.height=s;const x=g.getContext('2d'),gr=x.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);gr.addColorStop(0,c);gr.addColorStop(.22,c);gr.addColorStop(.5,c.startsWith('#')?c+'55':c);gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(0,0,s,s);glowC[c]=g;return g};
E.drawGlow=function(c,x,y,r,col,a){c.globalAlpha=a==null?1:a;c.drawImage(E.glow(col),x-r,y-r,r*2,r*2);c.globalAlpha=1};
E.txt=function(s,x,y,size,col,align,weight,alpha,ls){const c=E.ctx;c.font=(weight||600)+' '+size+'px '+FONT;c.fillStyle=col||'#fff';c.textAlign=align||'center';c.textBaseline='middle';if(alpha!=null)c.globalAlpha=alpha;if('letterSpacing' in c)c.letterSpacing=(ls||0)+'px';c.fillText(s,x,y);if('letterSpacing' in c)c.letterSpacing='0px';c.globalAlpha=1};
E.rr=function(c,x,y,w,h,r){c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h)};

/* --- partikler --- */
E.emit=function(o){const n=o.n||8;for(let i=0;i<n;i++){const a=(o.a==null?Math.random()*6.283:o.a)+(Math.random()-.5)*(o.spread==null?6.283:o.spread),s=(o.s==null?200:o.s)*(.35+Math.random()*.9),life=(o.life||.6)*(.6+Math.random()*.6);
 E.parts.push({x:o.x+(Math.random()-.5)*(o.jit||0),y:o.y+(Math.random()-.5)*(o.jit||0),vx:Math.cos(a)*s+(o.vx||0),vy:Math.sin(a)*s+(o.vy||0),life,max:life,size:(o.size||4)*(.6+Math.random()*.7),c:o.c||'#fff',drag:o.drag==null?3:o.drag,g:o.g||0,glow:o.glow!==false,shape:o.shape||'dot',rot:Math.random()*6.28,vr:(Math.random()-.5)*(o.vr||12),un:!!o.un,grow:o.grow||0})}
 if(E.parts.length>1200)E.parts.splice(0,E.parts.length-1200)};
function updParts(dt,rdt){const P=E.parts;for(let i=P.length-1;i>=0;i--){const p=P[i],d=p.un?rdt:dt;p.life-=d;if(p.life<=0){P[i]=P[P.length-1];P.pop();continue}const k=Math.exp(-p.drag*d);p.vx*=k;p.vy*=k;p.vy+=p.g*d;p.x+=p.vx*d;p.y+=p.vy*d;p.rot+=p.vr*d;p.size+=p.grow*d}}
E.drawParts=function(c){c.save();for(const p of E.parts){const t=p.life/p.max,a=Math.min(1,t*1.6);
  if(p.shape==='dot'){if(p.glow){c.globalCompositeOperation='lighter';E.drawGlow(c,p.x,p.y,p.size*2.6*(.4+.6*t),p.c,a)}else{c.globalCompositeOperation='source-over';c.globalAlpha=a;c.fillStyle=p.c;c.beginPath();c.arc(p.x,p.y,p.size*(.3+.7*t),0,7);c.fill()}}
  else if(p.shape==='line'){c.globalCompositeOperation=p.glow?'lighter':'source-over';c.globalAlpha=a;c.strokeStyle=p.c;c.lineWidth=p.size*.5;c.lineCap='round';c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x-p.vx*.04,p.y-p.vy*.04);c.stroke()}
  else if(p.shape==='shard'){c.globalCompositeOperation='source-over';c.globalAlpha=a;c.fillStyle=p.c;c.save();c.translate(p.x,p.y);c.rotate(p.rot);const s=p.size;c.beginPath();c.moveTo(-s,-s*.6);c.lineTo(s,0);c.lineTo(-s*.4,s*.8);c.closePath();c.fill();c.restore()}
  else if(p.shape==='ring'){c.globalCompositeOperation='lighter';c.globalAlpha=a;c.strokeStyle=p.c;c.lineWidth=2.5*t+.5;c.beginPath();c.arc(p.x,p.y,p.size,0,7);c.stroke()}
  else if(p.shape==='smoke'){c.globalCompositeOperation='source-over';c.globalAlpha=a*.35;c.fillStyle=p.c;c.beginPath();c.arc(p.x,p.y,p.size,0,7);c.fill()}}
 c.restore()};
E.float=function(s,x,y,col,size){E.floats.push({s,x,y,c:col||'#fff',size:size||18,t:0})};
function updFloats(rdt){for(let i=E.floats.length-1;i>=0;i--){const f=E.floats[i];f.t+=rdt;f.y-=40*rdt;if(f.t>1)E.floats.splice(i,1)}}
E.drawFloats=function(c){for(const f of E.floats){const s=f.t<.15?E.outBack(f.t/.15):1;c.save();c.translate(f.x,f.y);c.scale(s,s);E.txt(f.s,0,0,f.size,f.c,'center',900,Math.min(1,(1-f.t)*2));c.restore()}};

/* --- juice --- */
E.shake=a=>{E.trauma=Math.min(1,E.trauma+a)};E.stop=s=>{E.hit=Math.max(E.hit,s)};E.slow=(s,d)=>{E.slowS=s;E.slowT=d};E.flash=(c,a)=>{E.flC=c;E.flA=Math.max(E.flA,a)};
E.vib=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};

/* --- lyd --- */
const A=E.A={ctx:null,ok:false};
E.audioInit=function(){if(A.ctx){if(A.ctx.state==='suspended')A.ctx.resume();return}try{const C=window.AudioContext||window.webkitAudioContext;A.ctx=new C();const c=A.ctx;A.master=c.createGain();A.master.gain.value=E.muted?0:.8;const comp=c.createDynamicsCompressor();comp.threshold.value=-12;comp.ratio.value=4;A.master.connect(comp);comp.connect(c.destination);
 A.rev=c.createConvolver();const len=Math.floor(c.sampleRate*1.6),b=c.createBuffer(2,len,c.sampleRate);for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6)}A.rev.buffer=b;A.revG=c.createGain();A.revG.gain.value=.3;A.rev.connect(A.revG);A.revG.connect(A.master);
 const nb=c.createBuffer(1,c.sampleRate,c.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;A.noise=nb;A.ok=true;if(G&&G.audioReady)G.audioReady()}catch(e){A.ok=false}};
E.now=()=>A.ok?A.ctx.currentTime:0;
E.tone=function(o){if(!A.ok)return;const c=A.ctx,t=o.t==null?c.currentTime:o.t,d=o.d||.2,os=c.createOscillator(),g=c.createGain();os.type=o.type||'sine';os.frequency.setValueAtTime(o.f,t);if(o.f2)os.frequency.exponentialRampToValueAtTime(Math.max(1,o.f2),t+(o.sd||d));if(o.det)os.detune.value=o.det;
 const v=o.v==null?.25:o.v,at=o.at||.004;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+at);if(o.hold)g.gain.setValueAtTime(v,t+at+o.hold);g.gain.exponentialRampToValueAtTime(.0001,t+d);
 let n=os;if(o.lp){const f=c.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(o.lp,t);if(o.lp2)f.frequency.exponentialRampToValueAtTime(o.lp2,t+d);f.Q.value=o.q||1;os.connect(f);n=f}
 n.connect(g);g.connect(o.dest||A.master);if(o.rev){const s=c.createGain();s.gain.value=o.rev;g.connect(s);s.connect(A.rev)}os.start(t);os.stop(t+d+.05)};
E.noise=function(o){if(!A.ok)return;const c=A.ctx,t=o.t==null?c.currentTime:o.t,d=o.d||.2,s=c.createBufferSource();s.buffer=A.noise;s.playbackRate.value=o.rate||1;const f=c.createBiquadFilter();f.type=o.ft||'bandpass';f.frequency.setValueAtTime(o.f||1000,t);if(o.f2)f.frequency.exponentialRampToValueAtTime(o.f2,t+d);f.Q.value=o.q||1;
 const g=c.createGain(),v=o.v==null?.25:o.v;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+(o.at||.003));g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f);f.connect(g);g.connect(o.dest||A.master);if(o.rev){const r=c.createGain();r.gain.value=o.rev;g.connect(r);r.connect(A.rev)}s.start(t,Math.random()*.5);s.stop(t+d+.05)};
function toggleMute(){E.muted=!E.muted;E.set('muted',E.muted);if(A.ok)A.master.gain.setTargetAtTime(E.muted?0:.8,A.ctx.currentTime,.02)}

/* --- lagring --- */
E.get=(k,d)=>{try{const v=localStorage.getItem('sg_'+(G?G.key:'')+'_'+k);return v==null?d:JSON.parse(v)}catch(e){return d}};
E.set=(k,v)=>{try{localStorage.setItem('sg_'+(G?G.key:'')+'_'+k,JSON.stringify(v))}catch(e){}};

/* --- tilstander og løkke --- */
E.play=function(){E.mode='play';E.modeT=0;E.parts.length=0;E.floats.length=0;G.start()};
E.over=function(o){E.ov=o;E.mode='over';E.modeT=0};
E.toTitle=function(){E.mode='title';E.modeT=0};
const MB=()=>({x:E.W-46,y:10,w:36,h:36});
function inR(r,x,y){return x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h}E.inR=inR;
function drawMute(c){const r=MB();c.save();c.globalAlpha=.6;c.fillStyle='rgba(0,0,0,.35)';E.rr(c,r.x,r.y,r.w,r.h,10);c.fill();c.fillStyle='#fff';c.strokeStyle='#fff';c.lineWidth=2;const x=r.x+10,y=r.y+18;c.beginPath();c.moveTo(x,y-4);c.lineTo(x+4,y-4);c.lineTo(x+9,y-9);c.lineTo(x+9,y+9);c.lineTo(x+4,y+4);c.lineTo(x,y+4);c.closePath();c.fill();
 if(E.muted){c.beginPath();c.moveTo(x+13,y-5);c.lineTo(x+19,y+5);c.moveTo(x+19,y-5);c.lineTo(x+13,y+5);c.stroke()}else{c.beginPath();c.arc(x+10,y,6,-.8,.8);c.stroke();c.beginPath();c.arc(x+10,y,10,-.8,.8);c.stroke()}c.restore()}
function overlay(c){const W=E.W,H=E.H,col=G.col||'#7cf';
 if(E.mode==='title'){c.fillStyle='rgba(4,5,10,.5)';c.fillRect(0,0,W,H);const y0=H*.28,a=Math.min(1,E.modeT*2.5);c.globalAlpha=a;
  E.txt('STUDIO.GRANE',W/2,y0-64,11,'rgba(255,255,255,.5)','center',600,a,5);
  c.globalCompositeOperation='lighter';E.drawGlow(c,W/2,y0,Math.min(200,W*.5),col,.18);c.globalCompositeOperation='source-over';
  const s=1+Math.sin(E.rt*2)*.015;c.save();c.translate(W/2,y0);c.scale(s,s);E.txt(G.name.toUpperCase(),0,0,Math.min(66,W*.15),'#fff','center',900,a,3);c.restore();
  E.txt(G.sub,W/2,y0+44,16,col,'center',600,a);
  G.how.forEach((l,i)=>E.txt(l,W/2,y0+92+i*24,14,'rgba(230,236,255,.78)','center',400,a));
  const b=G.bestText?G.bestText():null;if(b)E.txt(b,W/2,y0+102+G.how.length*24,14,'rgba(255,255,255,.55)','center',600,a);
  if(G.titleExtra)G.titleExtra(c);
  E.txt(G.startText||'TRYKK FOR Å STARTE',W/2,H*.84,15,'#fff','center',800,a*(.45+.55*Math.abs(Math.sin(E.rt*2.6))),3);c.globalAlpha=1}
 if(E.mode==='over'){const o=E.ov,a=Math.min(1,E.modeT*3);c.globalAlpha=a*.72;c.fillStyle='#04050a';c.fillRect(0,0,W,H);c.globalAlpha=1;
  const sc=E.outBack(Math.min(1,E.modeT*2.5));c.save();c.translate(W/2,H*.34);c.scale(sc,sc);E.txt(o.title,0,0,Math.min(46,W*.11),o.tcol||'#fff','center',900,a,2);c.restore();
  (o.lines||[]).forEach((l,i)=>E.txt(l,W/2,H*.34+56+i*30,i===0?22:15,i===0?col:'rgba(230,236,255,.82)','center',i===0?800:500,a*Math.min(1,Math.max(0,(E.modeT-.15-i*.08)*4))));
  if(E.modeT>.7)E.txt(o.btn||'TRYKK FOR Å PRØVE IGJEN',W/2,H*.8,15,'#fff','center',800,.45+.55*Math.abs(Math.sin(E.rt*2.6)),3);
  if(o.extra)o.extra(c)}}
let last=performance.now();
function frame(now){let rdt=Math.min(1/30,Math.max(0,(now-last)/1000));last=now;E.rt+=rdt;E.modeT+=rdt;
 if(E.slowT>0)E.slowT-=rdt;const tgt=E.baseTs*(E.slowT>0?E.slowS:1);E.ts=E.damp(E.ts,tgt,E.tsK,rdt);
 let dt=rdt*E.ts;if(E.hit>0){E.hit-=rdt;dt=0}
 E.trauma=Math.max(0,E.trauma-1.5*rdt);const tr=E.trauma*E.trauma,M=E.shakeMax;E.sx=M*tr*(Math.sin(E.rt*61.3)+Math.sin(E.rt*37.1)*.6)*.65;E.sy=M*tr*(Math.sin(E.rt*53.7+1)+Math.sin(E.rt*29.3)*.6)*.65;E.sr=.035*tr*Math.sin(E.rt*41.7);
 try{if(E.mode==='title'){if(G.idle)G.idle(dt,rdt)}else G.update(dt,rdt);}catch(err){console.error(err)}
 updParts(dt,rdt);updFloats(rdt);E.flA=Math.max(0,E.flA-rdt*3);
 const c=E.ctx;c.setTransform(E.dpr,0,0,E.dpr,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';
 c.save();c.translate(E.W/2+E.sx,E.H/2+E.sy);c.rotate(E.sr);c.translate(-E.W/2,-E.H/2);try{G.draw(c)}catch(err){console.error(err)}c.restore();
 c.globalAlpha=1;c.globalCompositeOperation='source-over';if(E.vig)c.drawImage(E.vig,0,0,E.W,E.H);
 if(E.flA>0){c.globalAlpha=Math.min(1,E.flA);c.fillStyle=E.flC;c.fillRect(0,0,E.W,E.H);c.globalAlpha=1}
 if(E.mode!=='title'&&G.hud)G.hud(c);overlay(c);drawMute(c);
 requestAnimationFrame(frame)}
E.cv.addEventListener('pointerdown',e=>{e.preventDefault();E.audioInit();const x=e.clientX,y=e.clientY;
 if(inR(MB(),x,y)){toggleMute();return}try{E.cv.setPointerCapture(e.pointerId)}catch(_){}
 if(E.mode==='title'){if(G.titleTap&&G.titleTap(x,y))return;E.play();return}
 if(E.mode==='over'){if(E.modeT>.7){const o=E.ov;if(o.onTap)o.onTap(x,y);else E.play()}return}
 G.down&&G.down(x,y,e.pointerId)},{passive:false});
E.cv.addEventListener('pointermove',e=>{if(E.mode==='play'&&G.move)G.move(e.clientX,e.clientY,e.pointerId)});
const pu=e=>{if(G.up)G.up(e.clientX,e.clientY,e.pointerId)};E.cv.addEventListener('pointerup',pu);E.cv.addEventListener('pointercancel',pu);
addEventListener('keydown',e=>{if(e.repeat)return;E.audioInit();if(E.mode==='title'&&(e.code==='Space'||e.code==='Enter')){E.play();return}if(E.mode==='over'&&E.modeT>.7&&(e.code==='Space'||e.code==='Enter')){const o=E.ov;if(o.onTap)o.onTap(-1,-1);else E.play();return}if(G.key)G.key(e.code,true)});
addEventListener('keyup',e=>{if(G.key)G.key(e.code,false)});
document.addEventListener('visibilitychange',()=>{if(!A.ok)return;if(document.hidden)A.ctx.suspend();else A.ctx.resume()});
E.run=function(g){G=g;E.muted=E.get('muted',false);if(g.init)g.init();requestAnimationFrame(t=>{last=t;frame(t)})};
