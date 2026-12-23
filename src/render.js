/* ===== SVING – gatekamp: render.js (Agent GRAFIKK) =====
   Sol og skygger (bygninger, biler, trær, lykter, sperringer), lys etter mørket (vinduer, lens flare),
   etterbehandling (bloom i flere skalaer, fargegradering per tid på døgnet, vignett, fartsuskarphet,
   kromatisk aberrasjon via WebGL på 'høy' med 2D-reserve), fartslinjer og konfetti i skjermrom,
   automatisk kvalitetsvalg. Pakker inn W.drawBuildings (destruction.js beholder all skadevisning).
   API: se notes/race-api.md (GRAFIKK). */
(function(){
'use strict';
const TAU=Math.PI*2,cl=(v,a,b)=>v<a?a:v>b?b:v,ok=v=>typeof v==='number'&&v===v&&v!==Infinity&&v!==-Infinity,
 sstep=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)},lerp=(a,b,t)=>a+(b-a)*t;
function mk(w,h){const c=document.createElement('canvas');c.width=Math.max(1,w|0);c.height=Math.max(1,(h==null?w:h)|0);return c}

/* =====================================================================
   KVALITET
   ===================================================================== */
// dpr: tak på lerretsoppløsningen per kvalitet (programvare-raster og svake GPU-er er pikselbundne; HUD-tekst holdes skarp nok på 1,5)
const QS={
 'høy':  {dpr:2,sh:.5, small:1,bloom:2,blur:0,grade:2,flare:1,gl:1,win:1,ao:1},
 medium: {dpr:1.5,direct:1,sh:.3,small:1,bloom:1,blur:0,grade:1,flare:1,gl:0,win:1,ao:1}, // direkte skygger: skalert skyggelag koster ~8 ms ved programvare-raster
 lav:    {dpr:1.25,direct:1,sh:.25,small:0,bloom:0,blur:0,grade:0,flare:0,gl:0,win:1,ao:0}};
const ORDER=['lav','medium','høy'];
let saved=null;try{saved=localStorage.getItem('sving_quality')}catch(e){}
const RS={bloomBlit:null,_q:saved&&QS[saved]?saved:'høy',auto:!(saved&&QS[saved]),post:{bloom:1,grade:1,vignette:1,ca:1,blur:0},carShadows:true,drawRamps:false,
 dbg:{},stats:{ft:16.7,shadow:0,post:0,win:0,casters:0,gl:false,glFail:''},
 _bb:0,_bbT:0,_sl:0,_slT:0,_ceil:2,_slowT:0,_fastT:0,_last:0};
Object.defineProperty(RS,'quality',{get(){return RS._q},set(q){RS.setQuality(q)},enumerable:true});
RS.setQuality=function(q){if(q==='auto'){RS.auto=true;RS._ceil=2;try{localStorage.removeItem('sving_quality')}catch(e){}return}
 if(!QS[q])return;RS._q=q;RS.auto=false;try{localStorage.setItem('sving_quality',q)}catch(e){}};
RS.blurBoost=function(k,t){RS._bb=Math.max(RS._bb,cl(+k||0,0,1.5));RS._bbT=Math.max(RS._bbT,+t||.5)};
const Q=()=>QS[RS._q]||QS['høy'];
W.render=RS;
// automatisk kvalitet: glattet bildetid (rAF-intervall). Ned ved varig treghet, forsiktig opp igjen.
function autoQuality(){const now=performance.now(),d=now-(RS._last||now);RS._last=now;if(!(d>0&&d<250))return;
 RS.stats.ft=RS.stats.ft*.95+d*.05;if(!RS.auto||E.mode!=='play')return;const ft=RS.stats.ft,i=ORDER.indexOf(RS._q);
 if(ft>21){RS._slowT+=d;RS._fastT=0;if(RS._slowT>1800&&i>0){RS._q=ORDER[i-1];RS._ceil=Math.min(RS._ceil,i);RS._slowT=0;RS.stats.ft=16.7}}
 else{RS._slowT=Math.max(0,RS._slowT-d*.5);if(ft<17.6){RS._fastT+=d;if(RS._fastT>9000&&i<ORDER.length-1&&i+1<RS._ceil+1&&i+1<=RS._ceil){RS._q=ORDER[i+1];RS._fastT=0}}else RS._fastT=0}}

/* =====================================================================
   SOL
   ===================================================================== */
const TIMES={dag:13.2,middag:13.2,morgen:8.2,formiddag:10.5,ettermiddag:16,skumring:18.55,solnedgang:18.55,kveld:19.9,natt:23.4,soloppgang:6.2};
const SUN={a:-2.2,elev:.8,len:1,col:'#fff4e0',amb:[255,255,255],k:1,dir:{x:0,y:0},rgb:[255,244,224],warm:0,night:0,dusk:0,dawn:0};
W.sun=SUN;
function updSun(){const T=W.track;if(T){let h=null;if(ok(T.clock))h=T.clock;else if(T.time&&TIMES[T.time]!=null)h=TIMES[T.time];if(h!=null)W.clock=h}
 const h=((W.clock%24)+24)%24,rise=5.4,set=19.7,u=(h-rise)/(set-rise);
 const el=u>0&&u<1?Math.sin(Math.PI*u)*.92:0;
 // sola går øst → sør → vest; skygger kastes motsatt vei (litt skrått så de ser best ut ovenfra)
 const az=.15+Math.PI*cl(u,0,1)*1.0;SUN.a=az+Math.PI;SUN.elev=el;
 SUN.len=el>.02?Math.min(5.2,1/Math.tan(Math.max(.17,el))):5.2;
 const rain=W.weather?W.weather.rain||0:0;SUN.k=sstep(.0,.16,el)*(1-.7*rain);
 SUN.dir.x=Math.cos(SUN.a)*SUN.len;SUN.dir.y=Math.sin(SUN.a)*SUN.len;
 const warm=1-sstep(.12,.55,el);SUN.warm=warm;
 const r=255,g=lerp(246,150,warm),b=lerp(232,80,warm);SUN.rgb[0]=r;SUN.rgb[1]=g|0;SUN.rgb[2]=b|0;SUN.col='rgb('+r+','+(g|0)+','+(b|0)+')';
 const am=W.fx&&W.fx.ambient?W.fx.ambient():null;if(am){SUN.amb[0]=am[0];SUN.amb[1]=am[1];SUN.amb[2]=am[2]}
 const dl=W.daylight?W.daylight():1;SUN.night=1-dl;SUN.dusk=h>=12?warm*(el>0?1:dl):0;SUN.dawn=h<12?warm*(el>0?1:dl):0}

/* =====================================================================
   SKYGGELAG (lavoppløst offscreen, verdenskoordinater)
   ===================================================================== */
// Lavoppløst lag med skitne fliser (E.tiles): bare fliser med innhold viskes og blittes (skalert fullskjerm-blit er dyrt i programvare).
function mkLayer(M){return{cv:null,x:null,M,s:.5,tm:E.tiles(16),k:1,ex:0,ey:0,
 begin(s){this.s=s;const M=this.M,w=Math.ceil((E.W+2*M)*s),h=Math.ceil((E.H+2*M)*s);if(!this.cv){this.cv=mk(w,h);this.x=this.cv.getContext('2d')}
  if(this.cv.width!==w||this.cv.height!==h){this.cv.width=w;this.cv.height=h}const X=this.x;X.setTransform(1,0,0,1,0,0);X.globalAlpha=1;X.globalCompositeOperation='source-over';this.tm.reset(w,h);this.tm.clearPrev(X);
  // KAMERA: laget er skjermjustert (roteres med kameraet), matrisen T = verden → lagpiksler; blitten regner seg fram til målets transform (W.layerBlit)
  const k=W.cam.z*s;this.k=k;const T=this.T=W.camMat(k,(E.W/2+M)*s,(E.H/2+M)*s);this.ex=T[4];this.ey=T[5];X.setTransform(T[0],T[1],T[2],T[3],T[4],T[5]);return X},
 markW(x0,y0,x1,y1){const T=this.T;if(!T[1]&&!T[2]){const k=this.k;this.tm.mark(x0*k+this.ex-1,y0*k+this.ey-1,x1*k+this.ex+1,y1*k+this.ey+1);return}
  const ax=T[0]*x0+T[2]*y0+T[4],ay=T[1]*x0+T[3]*y0+T[5],bx=T[0]*x1+T[2]*y0+T[4],by=T[1]*x1+T[3]*y0+T[5],cx=T[0]*x1+T[2]*y1+T[4],cy=T[1]*x1+T[3]*y1+T[5],dx=T[0]*x0+T[2]*y1+T[4],dy=T[1]*x0+T[3]*y1+T[5];
  this.tm.mark(Math.min(ax,bx,cx,dx)-1,Math.min(ay,by,cy,dy)-1,Math.max(ax,bx,cx,dx)+1,Math.max(ay,by,cy,dy)+1)},
 end(c,a){const cv=this.cv,tm=this.tm;c.globalAlpha=a;c.imageSmoothingEnabled=true;W.layerBlit(c,cv,this.T,fn=>tm.runs(fn));c.globalAlpha=1}}}
const shL=mkLayer(40);
RS.shadowMask=()=>shL;
const PXs=new Float32Array(32),PYs=new Float32Array(32);
// Sveip et konvekst polygon (PXs/PYs, n hjørner, positiv orientering) fra høyde z0 til z1 langs solretningen.
let SWL=null;// lag som får bbox-merking fra sweep (null = direkte tegning)
// (YTELSE-2) Sveipet konvekst polygon = konveks innhylling av grunnflate og topp (Minkowski-sum med solretningen): én sekskant i stedet for
// topp + to sidekvadrater (+ grunnflate). Samme dekning (fill er union); for z0≈0 blir også grunnflaten med, men den ligger under kasteren selv.
// Brukes når hel=true (hele bygninger, biler, rekvisitter); skadde celler/murer bruker den gamle formen.
const HXs=new Float32Array(16),HYs=new Float32Array(16);
function sweepHull(X,n,z0,z1){const ox=SUN.dir.x,oy=SUN.dir.y,ax=ox*z0,ay=oy*z0,bx=ox*z1,by=oy*z1,dx=bx-ax,dy=by-ay;
 if(SWL){let x0=PXs[0],x1=x0,y0=PYs[0],y1=y0;for(let i=1;i<n;i++){const x=PXs[i],y=PYs[i];if(x<x0)x0=x;else if(x>x1)x1=x;if(y<y0)y0=y;else if(y>y1)y1=y}
  SWL.markW(x0+Math.min(ax,bx),y0+Math.min(ay,by),x1+Math.max(ax,bx),y1+Math.max(ay,by))}
 let cx=0,cy=0;for(let i=0;i<n;i++){cx+=PXs[i];cy+=PYs[i]}cx/=n;cy/=n;
 // kant i: utovernormal · d > 0 → forkant (flyttes til b), ellers bakkant (flyttes til a)
 let m=0;const lead=EDG;for(let i=0;i<n;i++){const j=i+1===n?0:i+1,ex=PXs[j]-PXs[i],ey=PYs[j]-PYs[i];let nx=ey,ny=-ex;if(nx*((PXs[i]+PXs[j])/2-cx)+ny*((PYs[i]+PYs[j])/2-cy)<0){nx=-nx;ny=-ny}lead[i]=nx*dx+ny*dy>0?1:0}
 for(let i=0;i<n;i++){const p=i===0?n-1:i-1,lp=lead[p],li=lead[i];
  if(lp===li){HXs[m]=PXs[i]+(li?bx:ax);HYs[m]=PYs[i]+(li?by:ay);m++}else{HXs[m]=PXs[i]+(lp?bx:ax);HYs[m]=PYs[i]+(lp?by:ay);m++;HXs[m]=PXs[i]+(li?bx:ax);HYs[m]=PYs[i]+(li?by:ay);m++}}
 X.moveTo(HXs[0],HYs[0]);for(let i=1;i<m;i++)X.lineTo(HXs[i],HYs[i])}
const EDG=new Uint8Array(16);
function sweep(X,n,z0,z1,hel){if(hel&&RS.hull!==false)return sweepHull(X,n,z0,z1);const ox=SUN.dir.x,oy=SUN.dir.y,ax=ox*z0,ay=oy*z0,bx=ox*z1,by=oy*z1,dx=bx-ax,dy=by-ay;
 if(SWL){let x0=PXs[0],x1=x0,y0=PYs[0],y1=y0;for(let i=1;i<n;i++){const x=PXs[i],y=PYs[i];if(x<x0)x0=x;else if(x>x1)x1=x;if(y<y0)y0=y;else if(y>y1)y1=y}
  SWL.markW(x0+Math.min(ax,bx),y0+Math.min(ay,by),x1+Math.max(ax,bx),y1+Math.max(ay,by))}
 // (YTELSE-2) ingen closePath: fill() lukker delstiene selv, og closePath koster O(stilengde) i Chrome – med hundrevis av delstier ble det ~2 ms per bilde
 X.moveTo(PXs[0]+bx,PYs[0]+by);for(let i=1;i<n;i++)X.lineTo(PXs[i]+bx,PYs[i]+by);
 if(z0>.05){X.moveTo(PXs[0]+ax,PYs[0]+ay);for(let i=1;i<n;i++)X.lineTo(PXs[i]+ax,PYs[i]+ay)}
 for(let i=0;i<n;i++){const j=i+1===n?0:i+1,ex=PXs[j]-PXs[i],ey=PYs[j]-PYs[i];if(ex*dy-ey*dx>=0){X.moveTo(PXs[i]+ax,PYs[i]+ay);X.lineTo(PXs[j]+ax,PYs[j]+ay);X.lineTo(PXs[j]+bx,PYs[j]+by);X.lineTo(PXs[i]+bx,PYs[i]+by)}}}
// strek (skygge av stolpe/tre/tank) med bbox-merking
function segW(X,x0,y0,x1,y1,lw){if(SWL){const r=lw/2;SWL.markW(Math.min(x0,x1)-r,Math.min(y0,y1)-r,Math.max(x0,x1)+r,Math.max(y0,y1)+r)}}
function rectPts(x0,y0,x1,y1){PXs[0]=x0;PYs[0]=y0;PXs[1]=x1;PYs[1]=y0;PXs[2]=x1;PYs[2]=y1;PXs[3]=x0;PYs[3]=y1;return 4}
function boxPts(x,y,a,l,w){const c=Math.cos(a),s=Math.sin(a),hl=l/2,hw=w/2;
 PXs[0]=x-c*hl+s*hw;PYs[0]=y-s*hl-c*hw;PXs[1]=x+c*hl+s*hw;PYs[1]=y+s*hl-c*hw;PXs[2]=x+c*hl-s*hw;PYs[2]=y+s*hl+c*hw;PXs[3]=x-c*hl-s*hw;PYs[3]=y-s*hl+c*hw;return 4}
function bShadowH(b){if(b.ruined&&!b.collapsing)return b.rubH||1.5;let h=b.hgt||6;if(b.collapsing){const k=Math.min(1,b.colT||0);h*=Math.max(.05,1-k*k*1.2)}return h}
const visB=[];
/* Ett skyggelag per bilde (tegnes under bilene): bygninger, murer, biler, rekvisitter, registrerte kastere.
   Biler som står i bygningsskygge mørknes etterpå (shadeCars) – billigere enn et eget lag over bilene. */
function drawShadowLayer(c){const q=Q(),v=W.cam.view,L=SUN.len,mx=Math.abs(SUN.dir.x),my=Math.abs(SUN.dir.y),t0=performance.now();visB.length=0;let n=0;
 if(SUN.k<.02||RS.dbg.big){fcN=0;RS._shA=0;return}
 const direct=!!q.direct||!!RS.dbg.direct,a=SUN.k*(.5+.12*SUN.warm);RS._shA=direct?0:a;let X;if(direct){X=c;c.save();const sc=SHC();X.fillStyle=X.strokeStyle=sc.replace('rgb','rgba').replace(')',','+a.toFixed(3)+')')}else{X=shL.begin(q.sh);SWL=shL;X.fillStyle=X.strokeStyle=SHC()}X.beginPath();
 for(const b of W.buildings){const h=bShadowH(b),ex=mx*h+2,ey=my*h+2;if(b.x1+ex<v.x0||b.x0-ex>v.x1||b.y1+ey<v.y0||b.y0-ey>v.y1)continue;b._sh=h;visB.push(b);if(b.round)continue;n++;
  const G=b.G;
  if(G&&G.nb>0&&!b.ruined&&G.st){const nx=G.nx;for(let k=0;k<G.n;k++){if(G.st[k])continue;const i=k%nx,j=(k/nx)|0,x0=b.x0+i*G.cw,y0=b.y0+j*G.ch;rectPts(x0,y0,x0+G.cw,y0+G.ch);sweep(X,4,0,h*(G.hf?G.hf[k]:1))}}
  else{rectPts(b.x0,b.y0,b.x1,b.y1);sweep(X,4,0,h,!b.ruined&&!b.collapsing)}}
 if(W.propSpots&&q.small){for(const s of W.propSpots){if(s.type!=='mur'||s.broken)continue;const mxp=(s.x0+s.x1)/2,myp=(s.y0+s.y1)/2;if(!W.inView(mxp,myp,30))continue;const h=s.h||1,dx=SUN.dir.x*h,dy=SUN.dir.y*h,t2=(s.thick||.5)/2,hor=Math.abs(s.y1-s.y0)<Math.abs(s.x1-s.x0);
  rectPts(Math.min(s.x0,s.x1)-(hor?0:t2),Math.min(s.y0,s.y1)-(hor?t2:0),Math.max(s.x0,s.x1)+(hor?0:t2),Math.max(s.y0,s.y1)+(hor?t2:0));sweep(X,4,0,h)}}
 if(!RS.dbg.small){
  for(const veh of W.vehicles){if(!veh.body||veh._dead||veh.inWater||veh.sunk)continue;const z=Math.max(0,veh.z||0),h=veh.h||(veh.len>7?3:1.45),r=veh.len+(h+z)*L;if(!W.inView(veh.x,veh.y,r))continue;
   boxPts(veh.x,veh.y,veh.a||0,(veh.len||4.4)*.96,(veh.wid||1.9)*.94);sweep(X,4,z+.25,z+h,true);n++}
  for(const r of W.props){if(r._dead||r.state==='gone'||r.shadow)continue;const t=r.type;if(t==='tre'||t==='lykt'||t==='signal'||t==='skilt')continue;if(!W.inView(r.x,r.y,8))continue;
   const D=r.D||{},h=PROPH[t]!=null?PROPH[t]:r.h||1;if(D.bx){boxPts(r.x,r.y,r.a||0,t==='container'?r.w:D.bx[0],t==='container'?r.h:D.bx[1]);sweep(X,4,0,h);n++}
   else if(t==='gjerde'){boxPts(r.x,r.y,r.a||0,r.len||2.4,.12);sweep(X,4,0,h);n++}
   else if(D.r){const rr=D.r;boxPts(r.x,r.y,0,rr*1.8,rr*1.8);sweep(X,4,0,h);n++}}
  for(const e of casters){if(e._dead){casters.delete(e);continue}const s=e.shadow;if(!s||!W.inView(e.x,e.y,(s.l||1)+(s.h||1)*L))continue;boxPts(e.x,e.y,e.a||0,s.l||1,s.w||1);sweep(X,4,s.z||0,(s.z||0)+(s.h||1));n++}
  for(let i=0;i<fcN;i++){const o=frameCasters[i];boxPts(o.x,o.y,o.a,o.l,o.w);sweep(X,4,o.z,o.z+o.h);n++}}
 X.fill();
 // runde bygninger (tanker), trær (krone + stamme), lykter, skilt og signalmaster som streker
 X.lineCap='round';
 for(const b of visB){if(!b.round)continue;X.lineWidth=b.w;X.beginPath();X.moveTo(b.x,b.y);X.lineTo(b.x+SUN.dir.x*b._sh,b.y+SUN.dir.y*b._sh);X.stroke();segW(X,b.x,b.y,b.x+SUN.dir.x*b._sh,b.y+SUN.dir.y*b._sh,b.w)}
 if(!RS.dbg.small)for(const r of W.props){const t=r.type;if(r.state!=='ok'||(t!=='tre'&&t!=='lykt'&&t!=='signal'&&t!=='skilt'))continue;if(!W.inView(r.x,r.y,t==='tre'?26:18))continue;const dx=SUN.dir.x,dy=SUN.dir.y;n++;if(SWL){const H=t==='tre'?(r.small?5:7.5):t==='lykt'?8:t==='signal'?4.2:2.6,rr=t==='tre'?(r.small?1.6:2.7):1.6;segW(X,r.x,r.y,r.x+dx*H,r.y+dy*H,rr*2)}
  if(t==='tre'){const sm=r.small,H=sm?5:7.5,R0=sm?1.5:2.6,sh=r.shakeT?Math.sin(W.t*30)*r.shakeT*.3:0;X.lineWidth=sm?.25:.4;X.beginPath();X.moveTo(r.x,r.y);X.lineTo(r.x+dx*H*.45,r.y+dy*H*.45);X.stroke();
   X.lineWidth=R0*2;X.beginPath();X.moveTo(r.x+dx*H*.5+sh,r.y+dy*H*.5);X.lineTo(r.x+dx*H*.85+sh,r.y+dy*H*.85);X.stroke()}
  else{const H=t==='lykt'?6.5:t==='signal'?4.2:2.6;X.lineWidth=t==='lykt'?.2:.16;X.beginPath();X.moveTo(r.x,r.y);X.lineTo(r.x+dx*H,r.y+dy*H);
   if(t==='lykt'&&r.arm!=null){X.lineTo(r.x+dx*H+Math.cos(r.arm)*1.5,r.y+dy*H+Math.sin(r.arm)*1.5)}X.stroke();if(t==='skilt'){X.lineWidth=.7;X.beginPath();X.moveTo(r.x+dx*H*.85,r.y+dy*H*.85);X.lineTo(r.x+dx*H,r.y+dy*H);X.stroke()}}}
 // farge: kald blå skygge om dagen, fiolett i skumring
 SWL=null;if(direct){c.restore();RS._shDirA=a}else{RS._shDirA=0;c.save();shL.end(c,a);c.restore()}fcN=0;
 RS.stats.casters=n;RS.stats.shadow=RS.stats.shadow*.9+(performance.now()-t0)*.1}
const SHC=()=>SUN.warm>.3?'rgb(34,18,58)':'rgb(12,22,48)';
// biler (og andre store kastere) som står i skyggen av en bygning: mørkne bilen (0–3 prøvepunkter)
function inBShadow(px,py,hc){const ox=SUN.dir.x,oy=SUN.dir.y;for(const b of visB){if(b.round)continue;const H=b._sh-hc;if(H<=.2)continue;const vx=ox*H,vy=oy*H;
  let t0=0,t1=1;if(Math.abs(vx)<1e-6){if(px<b.x0||px>b.x1)continue}else{let a=(px-b.x1)/vx,c=(px-b.x0)/vx;if(a>c){const q=a;a=c;c=q}t0=Math.max(t0,a);t1=Math.min(t1,c)}
  if(Math.abs(vy)<1e-6){if(py<b.y0||py>b.y1)continue}else{let a=(py-b.y1)/vy,c=(py-b.y0)/vy;if(a>c){const q=a;a=c;c=q}t0=Math.max(t0,a);t1=Math.min(t1,c)}
  if(t0<=t1)return true}return false}
function shadeCars(c){const shA=RS._shA||RS._shDirA;if(SUN.k<.02||!visB.length||!shA)return;let any=false;
 for(const veh of W.vehicles){if(!veh.body||veh._dead||veh.inWater)continue;if(!W.inView(veh.x,veh.y,veh.len||5))continue;const a=veh.a||0,co=Math.cos(a),si=Math.sin(a),hl=(veh.len||4.4)*.38,hc=1.2+Math.max(0,veh.z||0);
  const f=(inBShadow(veh.x+co*hl,veh.y+si*hl,hc)?1:0)+(inBShadow(veh.x,veh.y,hc)?1:0)+(inBShadow(veh.x-co*hl,veh.y-si*hl,hc)?1:0);if(!f)continue;
  if(!any){c.save();c.fillStyle=SHC();any=true}c.globalAlpha=shA*.95*f/3;boxPts(veh.x,veh.y,a,(veh.len||4.4)*1.01,(veh.wid||1.9)*1.02);c.beginPath();c.moveTo(PXs[0],PYs[0]);c.lineTo(PXs[1],PYs[1]);c.lineTo(PXs[2],PYs[2]);c.lineTo(PXs[3],PYs[3]);c.closePath();c.fill()}
 if(any)c.restore()}
/* --- små kastere: registrering --- */
const casters=new Set(),frameCasters=[];let fcN=0;
W.shadowCaster=function(ent,on){if(!ent)return;if(on===false)casters.delete(ent);else casters.add(ent)};
RS.shadow=function(x,y,a,l,w,h,z){if(!ok(x)||!ok(y))return;if(fcN>=200)return;let o=frameCasters[fcN];if(!o){o={};frameCasters[fcN]=o}o.x=x;o.y=y;o.a=a||0;o.l=l||1;o.w=w||1;o.h=h||1;o.z=z||0;fcN++};
const PROPH={tonne:1,soppel:1,hydrant:.8,benk:.55,pall:.2,container:2.6,pumpe:1.9,trafo:2.2,busskur:2.6,postkasse:1.2,kjegle:.7,dekk:.9,dekkstabel:1.1,betong:.9,betongblokk:.9,sperring:1,gjerde:1.1,barriere:1,flagg:4,banner:3};
let aoSpr=null;function mkAO(){const S=64,c=mk(S),x=c.getContext('2d'),g=x.createRadialGradient(S/2,S/2,0,S/2,S/2,S/2);g.addColorStop(0,'rgba(0,0,0,.85)');g.addColorStop(.55,'rgba(0,0,0,.5)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,S,S);return c}
// kontaktskygge (AO) under biler – også om natta; hoppende biler uten skyggelag får en forskjøvet klatt
function drawAO(c){if(!Q().ao&&SUN.k>.02)return;if(!aoSpr)aoSpr=mkAO();const sun=SUN.k>.02,lay=sun&&!RS.dbg.big;
 c.save();const B=c.getTransform();for(const veh of W.vehicles){if(!veh.body||veh._dead||veh.inWater)continue;if(!W.inView(veh.x,veh.y,veh.len||5))continue;const z=Math.max(0,veh.z||0),k=1/(1+z*.6),l=(veh.len||4.4)*1.12*(1+z*.08),w=(veh.wid||1.9)*1.3*(1+z*.08),a=veh.a||0;
  c.setTransform(B);c.globalAlpha=(lay?.5:.45)*k;c.translate(veh.x,veh.y);c.rotate(a);c.drawImage(aoSpr,-l/2,-w/2,l,w);
  if(!lay&&z>.15&&sun){c.setTransform(B);c.globalAlpha=.3*k;c.translate(veh.x+SUN.dir.x*(z+.7),veh.y+SUN.dir.y*(z+.7));c.rotate(a);c.drawImage(aoSpr,-l/2,-w/2,l,w)}}
 c.restore()}
function drawSmallShadows(c){drawShadowLayer(c);drawAO(c)}

/* =====================================================================
   RAMPER (W.track.ramps) – 2.5D-kile med pilmerking
   ===================================================================== */
function drawRamps(c){const T=W.track;if(!T||!T.ramps||!T.ramps.length)return;W.rampsDrawn=!!RS.drawRamps;if(!RS.drawRamps){for(const r of T.ramps){if(!ok(r.x))continue;const a=r.a||0,l=r.len||8;RS.shadow(r.x+Math.cos(a)*l*.25,r.y+Math.sin(a)*l*.25,a,l*.5,r.w||5,(r.h||1.2)*.8,0)}return}const K=W.PERS,CX=W.cam.x,CY=W.cam.y;
 for(const r of T.ramps){if(!ok(r.x)||!W.inView(r.x,r.y,(r.len||8)+4))continue;const a=r.a||0,l=r.len||8,w=r.w||5,h=r.h||1.2,co=Math.cos(a),si=Math.sin(a),hl=l/2,hw=w/2;
  // hjørner: bak (bakkenivå) og front (topp i høyde h)
  const bx0=r.x-co*hl+si*hw,by0=r.y-si*hl-co*hw,bx1=r.x-co*hl-si*hw,by1=r.y-si*hl+co*hw,fx0=r.x+co*hl+si*hw,fy0=r.y+si*hl-co*hw,fx1=r.x+co*hl-si*hw,fy1=r.y+si*hl+co*hw;
  const P=(x,y,z)=>[x+(x-CX)*z*K,y+(y-CY)*z*K],t0=P(fx0,fy0,h),t1=P(fx1,fy1,h);
  c.fillStyle='#3a3530';c.beginPath();c.moveTo(fx0,fy0);c.lineTo(fx1,fy1);c.lineTo(t1[0],t1[1]);c.lineTo(t0[0],t0[1]);c.closePath();c.fill();
  c.fillStyle='#5b5650';c.beginPath();c.moveTo(bx0,by0);c.lineTo(t0[0],t0[1]);c.lineTo(fx0,fy0);c.closePath();c.fill();c.beginPath();c.moveTo(bx1,by1);c.lineTo(t1[0],t1[1]);c.lineTo(fx1,fy1);c.closePath();c.fill();
  const g=c.createLinearGradient(r.x-co*hl,r.y-si*hl,(t0[0]+t1[0])/2,(t0[1]+t1[1])/2);g.addColorStop(0,'#6d6a66');g.addColorStop(1,'#a9a49a');c.fillStyle=g;
  c.beginPath();c.moveTo(bx0,by0);c.lineTo(bx1,by1);c.lineTo(t1[0],t1[1]);c.lineTo(t0[0],t0[1]);c.closePath();c.fill();
  // gul/svarte striper og piler
  c.save();c.globalAlpha=.85;c.strokeStyle='#ffcf33';c.lineWidth=.22;for(let k=1;k<4;k++){const u=k/4,cx=lerp(r.x-co*hl,(t0[0]+t1[0])/2,u),cy=lerp(r.y-si*hl,(t0[1]+t1[1])/2,u),ww=hw*.55;c.beginPath();c.moveTo(cx+si*ww-co*.8,cy-co*ww-si*.8);c.lineTo(cx+co*.3,cy+si*.3);c.lineTo(cx-si*ww-co*.8,cy+co*ww-si*.8);c.stroke()}c.restore();
  c.fillStyle='#ffcf33';c.beginPath();c.moveTo(t0[0],t0[1]);c.lineTo(t1[0],t1[1]);c.lineTo(lerp(t1[0],fx1,.25),lerp(t1[1],fy1,.25));c.lineTo(lerp(t0[0],fx0,.25),lerp(t0[1],fy0,.25));c.closePath();c.fill();
  RS.shadow(r.x+co*hl*.5,r.y+si*hl*.5,a,l*.5,w,h*.8,0)}}

/* =====================================================================
   VINDUSLYS OM NATTA (etter mørket – additivt) – samme rutenett som destruction.js
   ===================================================================== */
function drawWindowsLit(c){const night=SUN.night;if(night<.3||!Q().win)return;const t0=performance.now(),v=W.cam.view,K=W.PERS,CX=W.cam.x,CY=W.cam.y,z=W.cam.z;
 c.save();W.camApply(c,z);
 c.globalCompositeOperation='lighter';
 // FIKS3-FX (P2-F): langt ute (z < 3,6 px/m, dvs. høy fart) lyser bare annethvert vindu i dette laget, litt sterkere (vinduene i destruction.js er uendret)
 const thin=RS.winThin===false?1:z<3.6?2:1,a1=Math.min(1,(night-.3)*1.6)*(thin>1?1.35:1);
 const PX=(x,h)=>x+(x-CX)*h*K,PY=(y,h)=>y+(y-CY)*h*K;
 c.beginPath();let n=0;
 for(const b of W.buildings){if(b.ruined||b.collapsing||b.round||b.power===false||(b.burning||0)>.05)continue;const mg=W.viewMargin&&!(W.DS&&W.DS.cull===false)?W.viewMargin(1.5):30;if(b.x1<v.x0-mg||b.x0>v.x1+mg||b.y1<v.y0-mg||b.y0>v.y1+mg)continue;const h=b.hgt;if(h<=5)continue;if(b.hp<b.hpMax*.75)continue;
  const fl=Math.floor(h/3.2);const gnx=b.gnx||Math.max(1,Math.round(b.w/3.5)),gny=b.gny||Math.max(1,Math.round(b.h/3.5));
  const face=(ax,ay,bx,by,ncol)=>{const mx=(ax+bx)/2,my=(ay+by)/2,proj=Math.hypot(PX(mx,h)-mx,PY(my,h)-my)/(h/3.2);if(proj<.45)return;const ew=Math.abs(ax-bx)<.01,colW=Math.hypot(bx-ax,by-ay)/ncol,ws=Math.min(1,colW*.42),wh=Math.min(.8,proj*.55),WW=(ew?wh:ws)*1.25,WH=(ew?ws:wh)*1.25;
   for(let f=0;f<fl;f++){const hh=(f+.55)*3.2*(h/(fl*3.2));if(hh<.4||hh>h-.4)continue;for(let q=0;q<ncol;q++){const rnd1=((b.id*31+f*7+q*13)%10)/10;if(!(rnd1<.45+(b.res?.2:0)))continue;if(thin>1&&((b.id*7+f*3+q*5)%thin))continue;const u=(q+.5)/ncol,X=PX(lerp(ax,bx,u),hh),Y=PY(lerp(ay,by,u),hh);c.rect(X-WW/2,Y-WH/2,WW,WH);n++}}};
  if(CY>b.y1)face(b.x0,b.y1,b.x1,b.y1,gnx);else if(CY<b.y0)face(b.x0,b.y0,b.x1,b.y0,gnx);
  if(CX>b.x1)face(b.x1,b.y0,b.x1,b.y1,gny);else if(CX<b.x0)face(b.x0,b.y0,b.x0,b.y1,gny)}
 if(n){c.fillStyle='rgba(255,176,92,'+((Q().bloom>=2?.18:.28)*a1).toFixed(3)+')';c.fill()}
 c.restore();RS.stats.win=RS.stats.win*.9+(performance.now()-t0)*.1;RS.stats.windows=n}

/* =====================================================================
   LENS FLARE OG LYSSTREKER (skjermrom)
   ===================================================================== */
let streakSpr=null,ghostSpr=null,ringSpr=null;
function mkFlareSpr(){const S=128;streakSpr=mk(S,16);let x=streakSpr.getContext('2d'),g=x.createLinearGradient(0,0,S,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,S,16);
 x.globalCompositeOperation='destination-in';g=x.createLinearGradient(0,0,0,16);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.5,'rgba(0,0,0,1)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,S,16);
 ghostSpr=mk(64);x=ghostSpr.getContext('2d');g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,.0)');g.addColorStop(.6,'rgba(255,255,255,.25)');g.addColorStop(.85,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);
 ringSpr=mk(64);x=ringSpr.getContext('2d');g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,.7)');g.addColorStop(.25,'rgba(255,255,255,.25)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64)}
const _tint=new Map();function tinted(spr,col){const k=col;let m=_tint.get(spr);if(!m){m=new Map();_tint.set(spr,m)}let s=m.get(k);if(s)return s;s=mk(spr.width,spr.height);const x=s.getContext('2d');x.drawImage(spr,0,0);x.globalCompositeOperation='source-in';x.fillStyle=col;x.fillRect(0,0,s.width,s.height);if(m.size>40)m.clear();m.set(k,s);return s}
const flareL=[];
function drawFlares(c){const q=Q();if(!q.flare)return;if(!streakSpr)mkFlareSpr();const night=SUN.night,L=W.lights,Z=W.cam.z,cx=E.W/2,cy=E.H/2;flareL.length=0;
 for(let i=0;i<L.length;i++){const l=L[i];if(!ok(l.x)||!ok(l.y))continue;const la=l.a==null?1:l.a;let s=0;
  if(l.flare)s=+l.flare*la;else if(l.bloom>=1&&l.r>=12)s=la*.35*(.35+night);else if(l.cone&&night>.3)s=la*.22;
  if(s<.08)continue;const sp0=W.toScreen(l.x,l.y),sx=sp0.x,sy=sp0.y;if(sx<-40||sx>E.W+40||sy<-40||sy>E.H+40)continue;flareL.push({sx,sy,s,c:l.c,r:l.r,ghost:!!l.flare||l.bloom>=1})}
 if(!flareL.length)return;flareL.sort((a,b)=>b.s-a.s);const N=Math.min(flareL.length,10);
 c.save();c.setTransform(E.dpr,0,0,E.dpr,0,0);c.globalCompositeOperation='lighter';
 for(let i=0;i<N;i++){const f=flareL[i],len=Math.min(E.W*.9,(40+f.r*Z*.9)*(.6+f.s)),st=tinted(streakSpr,f.c);
  c.globalAlpha=Math.min(.4,f.s*.32);c.drawImage(st,f.sx-len/2,f.sy-len*.018-2,len,len*.036+4);
  c.globalAlpha=Math.min(.3,f.s*.22);const rr=5+f.s*10;c.drawImage(tinted(ringSpr,f.c),f.sx-rr,f.sy-rr,rr*2,rr*2);
  if(f.ghost&&i<4){const dx=cx-f.sx,dy=cy-f.sy;for(const [t,sz,al,col] of GH){const gx=f.sx+dx*t,gy=f.sy+dy*t,g=sz*(20+f.s*30);c.globalAlpha=Math.min(.35,f.s*al);c.drawImage(tinted(ghostSpr,col),gx-g,gy-g,g*2,g*2)}}}
 c.restore()}
const GH=[[.6,.5,.22,'#8fb8ff'],[1.25,.8,.14,'#ffb070'],[1.7,.35,.2,'#b0ff9a'],[2.1,1.2,.08,'#c890ff']];

/* =====================================================================
   ETTERBEHANDLING – 2D (bloom i tre skalaer, gradering, vignett, fartsuskarphet)
   ===================================================================== */
let B1=null,B2=null,B3=null,SB=null,VG=null,vgKey='';
function ensure(cv,w,h){if(!cv)return mk(w,h);if(cv.width!==(w|0)||cv.height!==(h|0)){cv.width=Math.max(1,w|0);cv.height=Math.max(1,h|0)}return cv}
function speedK(){const P=W.player,sp=Math.hypot(P.vx||0,P.vy||0),v=P.veh,nit=v&&(v.nitroOn||v.boost>0)?1:0;let k=sstep(32,62,sp)*.75+nit*.55;if(RS._bbT>0)k+=RS._bb;return cl(k,0,1.4)}
// emissiv bloom fra lyskildene (billig: ingen tilbakelesing av hovedlerretet)
const BT=E.tiles(8);// skitne fliser i B1 (bloom blittes bare der det finnes lys)
// (YTELSE-2) spl: B1 er svart (medium) → lysene splattes i JS og legges inn med én putImageData i stedet for én drawImage per lys
let EA=null,EI=null;
function emissive(x,bw,bh,night,spl){const L=W.lights,sprF=W.fx&&W.fx._lightSpr,SP=spl&&W.fx&&W.fx._splat;if(!sprF||!L.length)return false;const k=W.cam.z*bw/E.W,ox=bw/2,oy=bh/2,cx=W.cam.x,cy=W.cam.y,cr=W.cam.cr,sr=W.cam.sr;x.globalCompositeOperation='lighter';
 if(SP&&(!EA||EA.length!==bw*bh*3)){EA=new Int32Array(bw*bh*3);EI=x.createImageData(bw,bh)}let nS=0;
 for(let i=0;i<L.length;i++){const l=L[i];if(!ok(l.x)||!ok(l.y))continue;const la=Math.min(1.3,l.a==null?1:l.a),w=l.bloom||l.day||l.flare?1:night>.25?night*.8:0;if(w<=0)continue;
  let r=(l.cone?2.6:Math.min(14,Math.max(1.4,l.r*.45)))*k;if(r<.6)r=.6;const dx=l.x-cx,dy=l.y-cy,sx=(cr*dx-sr*dy)*k+ox,sy=(sr*dx+cr*dy)*k+oy;if(sx<-r||sx>bw+r||sy<-r||sy>bh+r)continue;
  const ga=Math.min(1,la*w*(l.r<4.5?.9:.4));
  if(SP){if(!nS)EA.fill(0);SP.light(EA,bw,bh,sx,sy,r,l.c,ga);nS++}else{x.globalAlpha=ga;x.drawImage(sprF(l.c),sx-r,sy-r,r*2,r*2)}BT.mark(sx-r-10,sy-r-10,sx+r+10,sy+r+10)}
 if(SP&&nS){SP.out(EA,EI,0,0,0);x.putImageData(EI,0,0)}x.globalAlpha=1;return nS>0}
// fx.js kaller denne mens lyskartet (multiply) bygges: vignett og varm solside bakes inn gratis
let VM=null;
// FIKS3-FX (P2-F): også motorens vignett (E.drawVig: svart 0→0,55 fra 0,45·R til R, R = halve diagonalen) bakes inn her som grå multiply
// (gradient i lyskartets oppløsning, ~0,1 ms mot ~1 ms for E.drawVig i full oppløsning). Returnerer true → fx.js setter E.noVig for bildet.
RS.bakeVig=true;
RS.bakeLM=function(x,w,h,LM,LS){if(RS.dbg.off)return false;x.setTransform(1,0,0,1,0,0);let baked=false;
 if(RS.bakeVig&&E.vig&&LS>0){const cx=(E.W/2+(LM||0))*LS,cy=(E.H/2+(LM||0))*LS,R=Math.hypot(E.W,E.H)/2*LS,g=x.createRadialGradient(cx,cy,R*.45,cx,cy,R);g.addColorStop(0,'rgb(255,255,255)');g.addColorStop(1,'rgb(115,115,115)');
  x.globalCompositeOperation='multiply';x.globalAlpha=1;x.fillStyle=g;x.fillRect(0,0,w,h);baked=true}
 const k=(SUN.night*.45+SUN.warm*.2)*RS.post.vignette;if(k>.02){if(!VM){VM=mk(128,128);const v=VM.getContext('2d');v.fillStyle='#fff';v.fillRect(0,0,128,128);const g=v.createRadialGradient(64,64,34,64,64,91);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.7,'rgba(0,0,0,.3)');g.addColorStop(1,'rgba(0,0,0,1)');v.fillStyle=g;v.fillRect(0,0,128,128)}
  x.globalCompositeOperation='multiply';x.globalAlpha=Math.min(1,k);x.drawImage(VM,0,0,w,h)}
 const ws=SUN.warm*SUN.k;if(ws>.05){const ax=-Math.cos(SUN.a+(W.cam.r||0)),ay=-Math.sin(SUN.a+(W.cam.r||0)),gx=w/2+ax*w*.7,gy=h/2+ay*h*.7,g=x.createRadialGradient(gx,gy,0,gx,gy,Math.hypot(w,h)*.8);
  g.addColorStop(0,'rgba(255,170,90,'+(.45*ws).toFixed(3)+')');g.addColorStop(.5,'rgba(255,120,70,'+(.12*ws).toFixed(3)+')');g.addColorStop(1,'rgba(0,0,0,0)');x.globalCompositeOperation='lighter';x.globalAlpha=1;x.fillStyle=g;x.fillRect(0,0,w,h)}
 x.globalCompositeOperation='source-over';x.globalAlpha=1;return baked};
// vignetter i full lerretsoppløsning, tegnet 1:1 og bare utenfor den gjennomsiktige midten (VG: indre radius 70/256)
const FV=[null,null],FVk=['',''];let FVR=null,FVRk='';
function fullVig(c,src,slot,cw,ch){const key=cw+'x'+ch;if(FVk[slot]!==key||!FV[slot]){const v=FV[slot]||mk(cw,ch);v.width=cw;v.height=ch;const x=v.getContext('2d');x.imageSmoothingEnabled=true;x.drawImage(src,0,0,cw,ch);FV[slot]=v;FVk[slot]=key}
 if(FVRk!==key){FVR=E.ellRects(cw,ch,cw*70/256,ch*70/256);FVRk=key}const v=FV[slot];for(const r of FVR)c.drawImage(v,r.x,r.y,r.w,r.h,r.x,r.y,r.w,r.h)}
function post2D(c,dt){const q=Q(),P=RS.post,cw=E.cv.width,ch=E.cv.height,night=SUN.night;
 c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.imageSmoothingEnabled=true;
 // --- fartsuskarphet (radial zoom, skarp midt) ---
 const sk=speedK()*P.blur;RS.stats.speedK=sk;
 if(q.blur&&sk>.04&&!glActive){const sw=cw>>1,sh=ch>>1;SB=ensure(SB,sw,sh);const x=SB.getContext('2d');x.globalCompositeOperation='copy';x.globalAlpha=1;x.drawImage(E.cv,0,0,sw,sh);
  x.globalCompositeOperation='destination-in';const g=x.createRadialGradient(sw/2,sh/2,Math.min(sw,sh)*.18,sw/2,sh/2,Math.hypot(sw,sh)*.55);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,1)');x.fillStyle=g;x.fillRect(0,0,sw,sh);
  const pv=W.player.veh,cs=pv?carScr(pv):null,fx=cs?cl(cs.x,0,E.W)*E.dpr:cw/2,fy=cs?cl(cs.y,0,E.H)*E.dpr:ch/2;for(let i=1;i<=q.blur;i++){const s=1+.018*i*sk;c.globalAlpha=Math.min(.5,.34*sk)/Math.sqrt(i);c.drawImage(SB,fx-cw*s/2,fy-ch*s/2,cw*s,ch*s)}c.globalAlpha=1}
 // --- bloom: nedskalering, x^4 (myk terskel), tre skalaer, additivt ---
 // (YTELSE-2) Blitten av bloom lå ved et uhell inne i en kommentar fra FIKS-LØP (9a3913c) til c0554f7, så bloom har ikke vært synlig siden.
 // Etter lederens beslutning: bloom blittes (og beregnes) bare på 'høy' (også når auto lander på høy); medium/lav verken beregner eller viser den.
 // RS.bloomBlit=true/false overstyrer (null = etter kvalitet). Se notes/ytelse2-rapport.md.
 if(q.bloom&&P.bloom>0&&!RS.dbg.nobloom&&(RS.bloomBlit==null?RS._q==='høy':RS.bloomBlit)){const t0=performance.now(),bw=Math.max(8,(E.W*.25)|0),bh=Math.max(8,(E.H*.25)|0);B1=ensure(B1,bw,bh);B2=ensure(B2,bw>>1,bh>>1);B3=ensure(B3,bw>>2,bh>>2);
  const x1=B1.getContext('2d');x1.setTransform(1,0,0,1,0,0);x1.globalAlpha=1;x1.imageSmoothingEnabled=true;BT.reset(bw,bh);
  if(q.bloom>=2){BT.markAll();x1.globalCompositeOperation='copy';x1.drawImage(E.cv,0,0,bw,bh);x1.globalCompositeOperation='multiply';x1.drawImage(B1,0,0);x1.drawImage(B1,0,0);if(night<.5)x1.drawImage(B1,0,0)} // terskel: x^4 natt, x^8 dag
  const spl=q.bloom<2&&RS.splat!==false&&!RS.dbg.noem;let put=false;
  if(spl)put=emissive(x1,bw,bh,night,true); // putImageData skriver hele B1 (svart der det ikke er lys)
  if(q.bloom<2&&!put){x1.globalCompositeOperation='copy';x1.fillStyle='#000';x1.fillRect(0,0,bw,bh)}
  if(!spl&&!RS.dbg.noem)emissive(x1,bw,bh,night,false);
  const x2=B2.getContext('2d');x2.globalCompositeOperation='copy';x2.drawImage(B1,0,0,B2.width,B2.height);const x3=B3.getContext('2d');x3.globalCompositeOperation='copy';x3.drawImage(B2,0,0,B3.width,B3.height);
  x2.globalCompositeOperation='lighter';x2.globalAlpha=.8;x2.drawImage(B3,0,0,B2.width,B2.height);
  // samle skalaene i B1 (én fullskjerms-blit): B1 = .45·B1 + .75·(B2+B3)
  x1.globalCompositeOperation='copy';x1.globalAlpha=.45;x1.drawImage(B1,0,0);x1.globalCompositeOperation='lighter';x1.globalAlpha=.75;x1.drawImage(B2,0,0,bw,bh);x1.globalAlpha=1;
  const s=P.bloom*(RS.bloomMul==null?1:RS.bloomMul)*(q.bloom>=2?(.35+night*.12+SUN.warm*.1):(.55+night*.35)); // bloomMul: race.js demper på pallen (FIKS-LØP)
  c.globalCompositeOperation='lighter';c.globalAlpha=Math.min(1,s);if(!RS.dbg.noblit){const fx=cw/bw,fy=ch/bh;BT.runs((sx,sy,sw,sh)=>c.drawImage(B1,sx,sy,sw,sh,sx*fx,sy*fy,sw*fx,sh*fy))}c.globalAlpha=1;RS.stats.bloomTiles=BT.full?-1:BT.n;
  RS.stats.bloom=(RS.stats.bloom||0)*.9+(performance.now()-t0)*.1}
 // --- fargegradering ---
 if(q.grade&&P.grade>0&&!glActive&&!RS.dbg.nograde){const g=P.grade;let col=null,a=0;
  if(night>.6){col='rgb(40,80,150)';a=.32*g}else if(SUN.dusk>.2){col='rgb(255,120,60)';a=.30*SUN.dusk*g}else if(SUN.dawn>.2){col='rgb(255,170,140)';a=.22*SUN.dawn*g}else if(q.grade>=2){col='rgb(255,236,205)';a=.16*g}
  if(a>.01&&q.grade>=2){c.globalCompositeOperation='soft-light';c.globalAlpha=a;c.fillStyle=col;c.fillRect(0,0,cw,ch)}
  // varm lysdis fra sola i skumring/morgen (fra motsatt side av skyggene)
  const w=q.grade>=2?SUN.warm*SUN.k:0;if(w>.05){const ax=-Math.cos(SUN.a+(W.cam.r||0)),ay=-Math.sin(SUN.a+(W.cam.r||0)),gx=cw/2+ax*cw*.7,gy=ch/2+ay*ch*.7,g2=c.createRadialGradient(gx,gy,0,gx,gy,Math.hypot(cw,ch)*.75);
   g2.addColorStop(0,'rgba(255,170,90,'+(.35*w).toFixed(3)+')');g2.addColorStop(.45,'rgba(255,120,70,'+(.12*w).toFixed(3)+')');g2.addColorStop(1,'rgba(255,100,60,0)');c.globalCompositeOperation='screen';c.globalAlpha=1;c.fillStyle=g2;c.fillRect(0,0,cw,ch)}}
 // --- vignett (ekstra: natt og nitro får fargede kanter) ---
 if(P.vignette>0){const v=W.player.veh,nit=v&&v.nitroOn?1:0,k=(night*.45+SUN.warm*.15)*P.vignette,key=(cw|0)+'x'+(ch|0);if(!VG||vgKey!==key){vgKey=key;VG=mk(256,256);const x=VG.getContext('2d'),g=x.createRadialGradient(128,128,70,128,128,182);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.7,'rgba(0,0,0,.35)');g.addColorStop(1,'rgba(0,0,0,1)');x.fillStyle=g;x.fillRect(0,0,256,256)}
  if(k>.03&&(q.grade>=2||SUN.amb[0]>250&&SUN.amb[2]>250)){c.globalCompositeOperation='source-over';c.globalAlpha=Math.min(1,k);fullVig(c,VG,0,cw,ch)}
  /* nitro-kantene tegnes nå av drawNitroEdges (FIKS2-FX) */}
 c.restore()}

/* =====================================================================
   ETTERBEHANDLING – WebGL ('høy'): gradering, kromatisk aberrasjon, radial uskarphet, vignett
   ===================================================================== */
let GL=null,glActive=false,glTried=false;
const VS='attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FS=`precision mediump float;varying vec2 uv;uniform sampler2D t;uniform float ca,blur,sat,con;uniform vec3 lift,gain;uniform vec2 res,cen;uniform vec4 h0,h1,h2;uniform float tm;
vec2 heat(vec4 h,vec2 p){if(h.w<=0.)return vec2(0.);vec2 q=(p-h.xy)*vec2(1.,res.y/res.x);float f=1.-smoothstep(0.,h.z,length(q));return f*f*h.w*vec2(sin(p.y*res.y*.16+tm*31.),cos(p.x*res.x*.13+tm*27.))*.0035;}
void main(){vec2 uv0=uv;vec2 uv=uv0+heat(h0,uv0)+heat(h1,uv0)+heat(h2,uv0);vec2 d=uv-cen;float r=length(d);vec2 dir=d*(1.0/max(r,1e-4));
 float m=smoothstep(.12,.62,r);float bl=blur*m;vec3 col=vec3(0.);
 for(int i=0;i<6;i++){float f=float(i)/5.0;vec2 o=d*(bl*.06*f);float ab=ca*r*r*.012;
  col.r+=texture2D(t,uv-o+dir*ab).r;col.g+=texture2D(t,uv-o).g;col.b+=texture2D(t,uv-o-dir*ab).b;}
 col/=6.0;
 float l=dot(col,vec3(.299,.587,.114));col=mix(vec3(l),col,sat);col=(col-.5)*con+.5;col=col*gain+lift*(1.0-col);
 gl_FragColor=vec4(clamp(col,0.,1.),1.);}`;
function glProbe(){try{const cv=document.createElement('canvas'),gl=cv.getContext('webgl');if(!gl)return{ok:false,soft:true,r:'ingen'};const ext=gl.getExtension('WEBGL_debug_renderer_info'),r=ext?String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)):'';
 const soft=/swiftshader|llvmpipe|software|softpipe|basic render/i.test(r);const lose=gl.getExtension('WEBGL_lose_context');if(lose)lose.loseContext();return{ok:true,soft,r}}catch(e){return{ok:false,soft:true,r:String(e)}}}
const PROBE=glProbe();RS.stats.renderer=PROBE.r;
if(RS.auto){const px=innerWidth*innerHeight*Math.min(2,devicePixelRatio||1)**2;RS._q=PROBE.soft?'medium':px>4.2e6?'medium':'høy';RS._ceil=ORDER.indexOf(RS._q)}
function glInit(){glTried=true;try{if(PROBE.soft&&!RS.forceGL)throw new Error('programvare-GL ('+PROBE.r+')');const cv=document.createElement('canvas'),gl=cv.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,premultipliedAlpha:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
 if(!gl)throw new Error('ingen webgl');const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
 const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error('link');gl.useProgram(pr);
 const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const loc=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
 const tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
 const U={};for(const n of['t','ca','blur','sat','con','lift','gain','res','cen','h0','h1','h2','tm'])U[n]=gl.getUniformLocation(pr,n);
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();GL=null;glActive=false;RS.stats.glFail='tapt'});
 GL={cv,gl,U,tx,ms:0};RS.stats.gl=true}catch(e){GL=null;RS.stats.gl=false;RS.stats.glFail=String(e&&e.message||e)}}
const GRADE={lift:[0,0,0],gain:[1,1,1]};
function gradeFor(){const n=SUN.night,du=SUN.dusk,dw=SUN.dawn,L=GRADE.lift,G=GRADE.gain;let sat=1.12,con=1.07;
 // dag: lett varm, mettet · skumring: oransje høylys, fiolette skygger · natt: kald blå, teal skygger
 L[0]=.0;L[1]=.0;L[2]=.015;G[0]=1.03;G[1]=1.0;G[2]=.96;
 if(du>0){L[0]=lerp(L[0],.035,du);L[1]=lerp(L[1],.0,du);L[2]=lerp(L[2],.06,du);G[0]=lerp(G[0],1.1,du);G[1]=lerp(G[1],.93,du);G[2]=lerp(G[2],.8,du);sat=lerp(sat,1.2,du);con=lerp(con,1.1,du)}
 if(dw>0){L[2]=lerp(L[2],.04,dw);G[0]=lerp(G[0],1.06,dw);G[1]=lerp(G[1],.97,dw);G[2]=lerp(G[2],.92,dw)}
 if(n>.5){const k=(n-.5)*2;L[0]=lerp(L[0],.0,k);L[1]=lerp(L[1],.025,k);L[2]=lerp(L[2],.06,k);G[0]=lerp(G[0],.95,k);G[1]=lerp(G[1],1.0,k);G[2]=lerp(G[2],1.1,k);sat=lerp(sat,1.05,k);con=lerp(con,1.12,k)}
 return{sat:sat*(1-.25*(RS.post.grade<1?1-RS.post.grade:0)),con}}
function postGL(c){if(!GL)return false;const t0=performance.now(),gl=GL.gl,cw=E.cv.width,ch=E.cv.height;
 try{if(GL.cv.width!==cw||GL.cv.height!==ch){GL.cv.width=cw;GL.cv.height=ch}gl.viewport(0,0,cw,ch);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,E.cv);
  const sk=speedK()*RS.post.blur,g=gradeFor(),U=GL.U;gl.uniform1i(U.t,0);gl.uniform1f(U.ca,(.35+sk*1.6)*RS.post.ca);gl.uniform1f(U.blur,sk);gl.uniform1f(U.sat,g.sat);gl.uniform1f(U.con,g.con);
  gl.uniform3fv(U.lift,GRADE.lift);gl.uniform3fv(U.gain,GRADE.gain);gl.uniform2f(U.res,cw,ch);{const pv=W.player.veh,cs=pv?carScr(pv):null;gl.uniform2f(U.cen,cs?cl(cs.x/E.W,0,1):.5,cs?cl(1-cs.y/E.H,0,1):.5);const hu=RS._heatU();for(let i=0;i<3;i++){const h=hu[i];gl.uniform4f(U['h'+i],h?h[0]:0,h?h[1]:0,h?h[2]:0,h?h[3]:0)}gl.uniform1f(U.tm,W.t%100)}gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='copy';c.drawImage(GL.cv,0,0);c.restore()}catch(e){GL=null;glActive=false;RS.stats.glFail=String(e&&e.message||e);return false}
 GL.ms=GL.ms*.9+(performance.now()-t0)*.1;RS.stats.glMs=GL.ms;return true}

/* =====================================================================
   FARTSLINJER OG KONFETTI (skjermrom, over alt utenom HUD)
   ===================================================================== */
/* ---------- FARTSFØLELSE (FIKS2-FX) ----------
   Alt følger bilens bevegelse, ikke skjermsenteret:
   • bakkestriper: verdensfaste punkter på veimerking, kantstein og asfalt tegnes som streker langs farten (bevegelsesuskarphet på det som suser forbi)
   • vindlinjer: lange streker parallelt med fartsretningen som farer bakover forbi bilen (tettest ved kantene, fri korridor rundt bilen)
   • bilspor: luftkjølvann og «etterbilder» bak racerne, baklysstriper i mørket
   • varmeflimmer bak eksosen, vibrasjon over ~150 km/t og ved nitro, blå/hvite nitrokanter
   Strekene er få og billige (ingen fullskjermlag), antallet følger W.render.quality. */
// FIKS3-FX: auto lander på 'lav' i stående modus (QA-3 P2-G) → lav får samme mengde streker og vindlinjer som medium (de koster 0,2–0,5 ms),
// og alle nivåer får «fartsrus» (ru): få, store streker + mørke kantbånd langs fartsretningen, tegnet 1:1 (se drawSpeedRush)
const SPQ={'høy':{g:80,w:30,tr:8,heat:3,ghost:2,ru:14},medium:{g:60,w:22,tr:6,heat:2,ghost:2,ru:12},lav:{g:60,w:22,tr:4,heat:1,ghost:1,ru:9}};
const GP=[],WL=[];const SPV={k:0,kh:0,nit:0,li:-1,sp:0,ux:1,uy:0,vib:0,t:0,cin:0};RS.speedFx={on:true,ground:0,wind:0,trail:0,heat:1,vib:1,edge:1,rush:0,goose:1}; // Ørjan 23.12: striper i lufta (vind, fartsrus, kjølvann, bakkestriper) av – slå på med 1
const R=Math.random;
function spdQ(){return SPQ[RS._q]||SPQ.medium}
function nearLine(L,x,y){const n=L.length;let li=SPV.li,bd=1e9;if(li>=0&&li<n){for(let d=-10;d<=10;d++){const i=(li+d+n)%n,p=L[i],q=(p.x-x)*(p.x-x)+(p.y-y)*(p.y-y);if(q<bd){bd=q;SPV._b=i}}if(bd<400){SPV.li=SPV._b;return SPV.li}}
 bd=1e9;for(let i=0;i<n;i+=2){const p=L[i],q=(p.x-x)*(p.x-x)+(p.y-y)*(p.y-y);if(q<bd){bd=q;li=i}}SPV.li=li;return li}
function gpSpawn(p,P,fresh){const T=W.track,v=W.cam.view,vw=v.x1-v.x0,vh=v.y1-v.y0;p.age=fresh?0:.2;p.l=.6+R()*.7;p.lw=1.1+R()*1.5;p.col=null;
 if(T&&T.line&&T.line.length>8&&R()<.72){const L=T.line,n=L.length,li=nearLine(L,P.x,P.y),fw=(P.vx*Math.cos(L[li].a||0)+P.vy*Math.sin(L[li].a||0))>=0?1:-1;
  const ahead=Math.max(8,Math.min(46,(Math.hypot(vw,vh)*.5+20)/3)),i=(li+fw*(((R()*ahead)|0)-6)+n*4)%n,q=L[i],a=q.a||0,co=Math.cos(a),si=Math.sin(a),w=(q.w||10)/2,r=R();let o,t;
  if(r<.28){o=0;t=1}else if(r<.68){o=(R()<.5?-1:1)*(w-.35);t=2}else if(r<.84){o=(R()<.5?-1:1)*w*.5;t=2}else{o=(R()<.5?-1:1)*(w+.25);t=4;p.col='#d9d5cc';p.lw*=1.3}
  const j=(R()-.5)*3;p.x=q.x+co*j-si*o;p.y=q.y+si*j+co*o;p.t=t;p.lw*=t===1?1.25:1}
 else{p.x=v.x0+R()*vw+P.vx*.35;p.y=v.y0+R()*vh+P.vy*.35;p.t=R()<.55?0:3}
 // sperringer i nærheten (betong rød/hvit, dekkstabler, gjerder): streker langs sperringa
 if(SPV.bar&&SPV.bar.length&&R()<.22){const b=SPV.bar[(R()*SPV.bar.length)|0],u=R();p.x=b.x0+(b.x1-b.x0)*u;p.y=b.y0+(b.y1-b.y0)*u;p.t=4;p.lw=2+R()*1.6;p.col=b.kind==='dekk'?'#1c1c1e':b.kind==='gjerde'?'#c9ccd2':(R()<.5?'#ece8e0':'#d8382c')}}
function barNear(P){if(SPV.t-(SPV.barT||-9)<.5)return;SPV.barT=SPV.t;const T=W.track,o=SPV.bar||(SPV.bar=[]);o.length=0;if(!T||!T.barriers)return;
 for(const b of T.barriers){if(!ok(b.x0))continue;const mx=(b.x0+b.x1)/2,my=(b.y0+b.y1)/2;if(Math.abs(mx-P.x)<70&&Math.abs(my-P.y)<70)o.push(b)}}
function speedUpd(dt){const P=W.player,v=P.veh,cin=!!(W.camDirector&&W.camDirector.cin),on=RS.speedFx.on&&v&&!v._dead&&(W.raceMode||P.mode==='car')&&!cin;
 const sp=on?Math.hypot(P.vx||0,P.vy||0):0,nit=on&&(v.nitroOn||v.boost>.5&&v.nitroOn!==false&&v.nitroOn)?1:0;SPV.sp=sp;SPV.t+=dt;
 if(sp>3){const C=W.cam,wx=P.vx/sp,wy=P.vy/sp;SPV.ux=C.cr*wx-C.sr*wy;SPV.uy=C.sr*wx+C.cr*wy} // KAMERA: skjermretning (roterer med kameraet)
 const sl=RS._slT>0?RS._sl:0;// W.fx.speedLines(k) fra kameraregissøren gir et ekstra løft
 SPV.k=E.damp(SPV.k,cl(sstep(20,42,sp)*(1+nit*.25),0,1.2),5,dt);
 SPV.kh=E.damp(SPV.kh,cl(Math.max(sstep(27,50,sp),(sl-.45)*.55)+nit*.75*sstep(8,25,sp),0,1.4),nit>SPV.nit?14:4,dt);
 SPV.nit=E.damp(SPV.nit,nit,nit?10:3,dt);
 // vibrasjon: høyfrekvent, liten (px), over ~150 km/t og ved nitro. Legges oppå kameraristingen (E.sx/E.sy) for dette bildet.
 if(on&&RS.speedFx.vib&&dt>0){const a=(sstep(38,60,sp)*1.5+SPV.nit*1.1*sstep(15,35,sp))*RS.speedFx.vib;SPV.vib=a;
  if(a>.05){const t=E.rt,n1=Math.sin(t*93.1)+Math.sin(t*151.7)*.6+(R()-.5)*.8,n2=Math.sin(t*87.3+2)+Math.sin(t*139.9+1)*.6+(R()-.5)*.8;E.sx+=a*n1*.6;E.sy+=a*n2*.6;E.sr+=a*.0009*Math.sin(t*71.3)}
  // haptikk på mobil: korte, svake pulser under nitro og over ~190 km/t (W.settings.vib===false slår av)
  if(E.vib&&!(W.settings&&W.settings.vib===false)){const hz=nit?3.6:sp>53?1.4:0;if(hz&&E.rt-(SPV.hT||0)>1/hz){SPV.hT=E.rt;E.vib(nit?14:8)}}}else SPV.vib=0}
function carScr(v){return W.toScreen(v.x,v.y)}
// bakkestriper (verdensfaste): veimerking, kantstein, asfaltflekker → streker langs farten
function drawGroundStreaks(c,dt){const k=SPV.k*RS.speedFx.ground,P=W.player,v=P.veh;if(k<.03||!v){return}
 const q=spdQ(),N=Math.round(q.g*cl(k*1.2,.25,1)),z=W.cam.z,cx=W.cam.x,cy=W.cam.y,hw=E.W/2,hh=E.H/2,cs=carScr(v),vw=W.cam.view,mx=12;
 barNear(P);while(GP.length<N){const p={};gpSpawn(p,P,true);GP.push(p)}if(GP.length>N)GP.length=N;
 const tau=.09+.13*k,Cm=W.cam,dx=(Cm.cr*P.vx-Cm.sr*P.vy)*tau*z,dy=(Cm.sr*P.vx+Cm.cr*P.vy)*tau*z,ln=Math.hypot(dx,dy);if(ln<2)return;
 c.lineCap='round';c.globalCompositeOperation='source-over';
 for(const p of GP){p.age+=dt;if(p.x<vw.x0-mx-30||p.x>vw.x1+mx+30||p.y<vw.y0-mx-30||p.y>vw.y1+mx+30){gpSpawn(p,P,true);continue}
  const q0=W.toScreen(p.x,p.y),sx=q0.x,sy=q0.y;if(sx<-ln-4||sx>E.W+ln+4||sy<-ln-4||sy>E.H+ln+4)continue;
  const d=Math.hypot(sx-cs.x,sy-cs.y),aw=sstep(10,48,d),fa=Math.min(1,p.age/.12);if(aw<.02)continue;
  const base=p.t===1?.62:p.t===2?.6:p.t===4?.55:p.t===3?.34:.45;c.globalAlpha=Math.min(.85,k*base*aw*fa);
  c.strokeStyle=p.col||(p.t===1?'#ffd75a':p.t===3?'#000000':'#ffffff');c.lineWidth=p.lw*(.8+k*.6);
  c.beginPath();c.moveTo(sx,sy);c.lineTo(sx+dx*p.l,sy+dy*p.l);c.stroke()}
 c.globalAlpha=1}
// vindlinjer: parallelle med farten, farer bakover forbi bilen; blå/hvite ved nitro
function drawWindLines(c,dt){const kh=SPV.kh*RS.speedFx.wind,P=W.player,v=P.veh;if(kh<.03||!v)return;
 const q=spdQ(),N=Math.round(q.w*cl(kh,.3,1.2)),ux=SPV.ux,uy=SPV.uy,nx=-uy,ny=ux,cs=carScr(v),D=Math.hypot(E.W,E.H)*.62,sp=SPV.sp,z=W.cam.z,nit=SPV.nit;
 while(WL.length<N)WL.push({a:(R()*2-1)*D,o:0,s:0,l:0,w:0,c:0,dead:1});if(WL.length>N)WL.length=N;
 const S=sp*z*2.2+500;c.lineCap='round';
 for(const l of WL){if(l.dead||l.a<-D-l.l){l.dead=0;l.a=D*(.6+R()*.5);let o=0;for(let t=0;t<4;t++){o=(R()*2-1)*D;if(Math.abs(o)>45)break}l.o=o;l.s=.75+R()*.6;l.l=(60+R()*130)*(.6+kh*.6);l.w=1+R()*1.8;l.c=R()<.5?1:0}
  l.a-=S*l.s*dt;const x0=cs.x+ux*l.a+nx*l.o,y0=cs.y+uy*l.a+ny*l.o,x1=x0+ux*l.l,y1=y0+uy*l.l;
  if((x0<-20&&x1<-20)||(x0>E.W+20&&x1>E.W+20)||(y0<-20&&y1<-20)||(y0>E.H+20&&y1>E.H+20))continue;
  const ow=sstep(26,150,Math.abs(l.o)),ed=Math.max(Math.abs(x0-E.W/2)/(E.W/2),Math.abs(y0-E.H/2)/(E.H/2)),ew=.55+.45*cl(ed,0,1);
  const a=Math.min(.8,kh*.7*ow*ew);if(a<.02)continue;const w=l.w*(.8+kh*.7+nit*.6);
  c.globalAlpha=a*.45;c.strokeStyle='#000000';c.lineWidth=w+1.6;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();
  c.globalAlpha=a;c.strokeStyle=nit>.3?(l.c?'#8fd3ff':'#f2fbff'):'#ffffff';c.lineWidth=w;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke()}
 c.globalAlpha=1}
// veimerking og kantstein «smøres ut» i fart: midtstripa blir en sammenhengende strek og kantene får lyse striper (som bevegelsesuskarphet)
function drawRoadSmear(c){const k=SPV.k*RS.speedFx.ground,T=W.track,P=W.player;if(k<.05||!T||!T.line||T.line.length<8||!P.veh)return;const L=T.line,n=L.length,li=nearLine(L,P.x,P.y),cl0=!!L.closed;
 const seg=(off,col,lw,al,dash)=>{c.globalAlpha=al;c.strokeStyle=col;c.lineWidth=lw;c.beginPath();let st=false;
  for(let d=-34;d<=40;d++){let i=li+d;if(cl0)i=(i+n)%n;else if(i<0||i>=n){st=false;continue}const q=L[i],a=q.a||0,x=q.x-Math.sin(a)*off,y=q.y+Math.cos(a)*off;if(!W.inView(x,y,4)){st=false;continue}if(!st){c.moveTo(x,y);st=true}else c.lineTo(x,y)}c.stroke()};
 c.save();c.lineCap='round';c.lineJoin='round';
 const mpx=1.4/Math.max(.5,W.cam.z); // FIKS3-FX: minst ~1,4 px bred også når kameraet er langt ute (før < 1 px ved 200 km/t)
 seg(0,'#f2c94c',Math.max(mpx*1.2,.16+.1*k),.55*k);                       // midtstripa
 const w=(L[li].w||10)/2;seg(w-.3,'#ffffff',Math.max(mpx,.14+.12*k),.4*k);seg(-(w-.3),'#ffffff',Math.max(mpx,.14+.12*k),.4*k); // kantlinjer
 seg(w+.15,'#e6e2da',Math.max(mpx,.35),.28*k);seg(-(w+.15),'#e6e2da',Math.max(mpx,.35),.28*k);                                    // kantstein
 c.restore();c.globalAlpha=1}
// bilspor (i verdensrom, under bilene): luftkjølvann, etterbilder og dekkstriper
function drawTrails(c){if(!RS.speedFx.on||!RS.speedFx.trail)return;const L=W.racers&&W.racers.length?W.racers:null;if(!L)return;const q=spdQ(),pv=W.player.veh;let n=0;
 c.save();c.lineCap='round';
 for(const v of L){if(!v||v._dead||!v.body||!ok(v.x))continue;if(!W.inView(v.x,v.y,12))continue;let vx=0,vy=0;try{const lv=v.body.getLinearVelocity();vx=lv.x;vy=lv.y}catch(_){continue}
  const sp=Math.hypot(vx,vy),k=sstep(18,44,sp)*(v.nitroOn?1.25:1);if(k<.04)continue;if(++n>q.tr)break;
  const ux=vx/sp,uy=vy/sp,nx=-uy,ny=ux,len=v.len||4.4,wid=(v.wid||1.9),mine=v===pv,a=v.a||0,co=Math.cos(a),si=Math.sin(a),z0=v.z||0;
  const rx=v.x-co*len*.48,ry=v.y-si*len*.48,Lt=sp*(.09+.09*k)*(mine?1.7:1); // FIKS3-FX: spillerens kjølvann ~50 % lengre og lysere
  // etterbilder i bilens farge (bevegelsesuskarphet på selve bilen)
  if(q.ghost&&v.color){c.fillStyle=v.color;for(let g=1;g<=q.ghost;g++){const o=sp*.03*g*(.6+k*.6);c.globalAlpha=(.3/g)*k;c.save();c.translate(v.x-ux*o,v.y-uy*o-z0*.3);c.rotate(a);c.fillRect(-len/2,-wid/2,len,wid);c.restore()}}
  // luftkjølvann: lys kile bak bilen
  const g=c.createLinearGradient(rx,ry,rx-ux*Lt,ry-uy*Lt),ka=(mine?.72:.5)*k,hw0=wid*(mine?.55:.45),hw1=wid*(mine?.2:.12);g.addColorStop(0,'rgba(255,255,255,'+Math.min(1,ka).toFixed(3)+')');g.addColorStop(.35,'rgba(235,245,255,'+(ka*.45).toFixed(3)+')');g.addColorStop(1,'rgba(255,255,255,0)');
  c.globalAlpha=1;c.fillStyle=g;c.beginPath();c.moveTo(rx+nx*hw0,ry+ny*hw0);c.lineTo(rx-nx*hw0,ry-ny*hw0);c.lineTo(rx-ux*Lt-nx*hw1,ry-uy*Lt-ny*hw1);c.lineTo(rx-ux*Lt+nx*hw1,ry-uy*Lt+ny*hw1);c.closePath();c.fill();
  // FIKS3-FX: to virvelstriper fra hjørnene bak (luft som rives løs) – bare spillerens bil
  if(mine&&k>.3){c.strokeStyle='#ffffff';c.lineWidth=Math.max(.12,1.2/W.cam.z);c.globalAlpha=.45*k;for(const sd of[-1,1]){const wx=rx+nx*sd*wid*.5,wy=ry+ny*sd*wid*.5;c.beginPath();c.moveTo(wx,wy);c.lineTo(wx-ux*Lt*.8+nx*sd*wid*.35,wy-uy*Lt*.8+ny*sd*wid*.35);c.stroke()}}
  // dekkstriper: to mørke streker fra bakhjulene (gummi og asfaltstøv som suser forbi)
  c.strokeStyle='rgba(20,20,22,1)';c.lineWidth=.22;c.globalAlpha=.32*k;for(const sd of[-1,1]){const wx=v.x-co*len*.3-si*sd*wid*.4,wy=v.y-si*len*.3+co*sd*wid*.4;c.beginPath();c.moveTo(wx,wy);c.lineTo(wx-ux*Lt*.7,wy-uy*Lt*.7);c.stroke()}}
 c.restore();c.globalAlpha=1}
// baklysstriper i mørket (lyses opp, over lyskartet)
function drawTailStreaks(c){const dark=W.fx&&W.fx._dark?W.fx._dark():(SUN.night||0);if(dark<.25||!W.racers)return;const z=W.cam.z,cx=W.cam.x,cy=W.cam.y,hw=E.W/2,hh=E.H/2;
 c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
 for(const v of W.racers){if(!v||v._dead||!v.body||!W.inView(v.x,v.y,15))continue;let vx=0,vy=0;try{const lv=v.body.getLinearVelocity();vx=lv.x;vy=lv.y}catch(_){continue}
  const sp=Math.hypot(vx,vy),k=sstep(14,40,sp);if(k<.05)continue;const a=v.a||0,co=Math.cos(a),si=Math.sin(a),len=v.len||4.4,wid=v.wid||1.9,L=sp*.16*z;
  const C=W.cam,svx=(C.cr*vx-C.sr*vy)/sp,svy=(C.sr*vx+C.cr*vy)/sp;for(const sd of[-1,1]){const q=W.toScreen(v.x-co*len*.5-si*sd*wid*.36,v.y-si*len*.5+co*sd*wid*.36),x=q.x,y=q.y,ex=x-svx*L,ey=y-svy*L;
   const g=c.createLinearGradient(x,y,ex,ey);g.addColorStop(0,'rgba(255,40,30,'+(.85*k*dark).toFixed(3)+')');g.addColorStop(1,'rgba(255,20,10,0)');c.strokeStyle=g;c.lineWidth=Math.max(1.2,.3*z);c.beginPath();c.moveTo(x,y);c.lineTo(ex,ey);c.stroke()}}
 c.restore()}
// varmeflimmer bak eksosen: på 'høy' med WebGL forvrenges bildet i skyggeleggeren; ellers bølgende lys/mørke striper (billig «flimmer»)
const HEAT=[];let heatSpr=null;
function mkHeat(){const w=64,h=32,cv=mk(w,h),x=cv.getContext('2d'),id=x.createImageData(w,h),d=id.data;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const u=i/w,vv=j/h,env=Math.sin(Math.PI*u)*Math.pow(Math.sin(Math.PI*vv),1.5)*(1-u*.55),s=Math.sin(vv*TAU*3+Math.sin(u*TAU*2)*1.4+u*7),o=(j*w+i)*4,b=s>0?255:0;d[o]=b;d[o+1]=b;d[o+2]=b;d[o+3]=Math.round(cl(Math.abs(s)*env,0,1)*255)}
 x.putImageData(id,0,0);return cv}
function collectHeat(){HEAT.length=0;if(!RS.speedFx.on||!RS.speedFx.heat||!W.racers)return;const q=spdQ(),pv=W.player.veh;
 const L=pv?[pv].concat(W.racers.filter(v=>v!==pv)):W.racers;
 for(const v of L){if(HEAT.length>=q.heat)break;if(!v||v._dead||!v.body||!W.inView(v.x,v.y,6))continue;const th=Math.max(v.throttle||0,v.nitroOn?1.4:0,(v.rpm||0)>.8?.7:0);if(th<.35)continue;
  const a=v.a||0,co=Math.cos(a),si=Math.sin(a),len=v.len||4.4;let ex=v.x-co*len*.55,ey=v.y-si*len*.55;
  HEAT.push({x:ex-co*1.1,y:ey-si*1.1,a,k:cl(th,0,1.4),r:1.6+(v.nitroOn?1:0)})}}
function drawHeatFake(c){if(!HEAT.length||glActive)return;if(!heatSpr)heatSpr=mkHeat();const t=W.t;c.save();
 for(let i=0;i<HEAT.length;i++){const h=HEAT[i];c.save();c.translate(h.x,h.y);c.rotate(h.a+Math.PI);const L=h.r*1.9,Wd=h.r*1.05,ph=(t*3.2+i*.37)%1;
  c.globalCompositeOperation='soft-light';c.globalAlpha=.5*Math.min(1,h.k);c.drawImage(heatSpr,-L*.15,-Wd/2+Math.sin(t*23+i)*.06,L,Wd);
  c.globalCompositeOperation='overlay';c.globalAlpha=.16*Math.min(1,h.k);c.scale(1,-1);c.drawImage(heatSpr,-L*.1+ph*.2,-Wd/2,L,Wd);c.restore()}
 c.restore()}
RS._heatU=function(){// til WebGL: opptil 3 kilder i uv (y opp), radius i uv-x og styrke
 const o=[];if(!HEAT.length)return o;const z=W.cam.z;for(const h of HEAT){const q=W.toScreen(h.x,h.y),sx=q.x/E.W,sy=q.y/E.H;o.push([sx,1-sy,h.r*z*1.3/E.W,h.k])}return o};
// nitro: blå/hvite skimrende kanter (lette streker langs skjermkantene; vignetten i post2D gir glorien)
const NE=[];for(let i=0;i<22;i++)NE.push({p:R(),s:.6+R()*.9,l:.06+R()*.16,e:i&3,w:1.5+R()*2.5,c:R()<.5});
// nitroglød: forhåndstegnet i full oppløsning (én gang per størrelse) og tegnet 1:1 bare i kantbåndene; erstatter den gamle blå fullVig-vignetten
let NEG=null,NEGk='';
function nitroGlow(c,k){const cw=E.cv.width,ch=E.cv.height,b=Math.round(Math.min(cw,ch)*.1),key=cw+'x'+ch;
 if(NEGk!==key||!NEG){NEGk=key;NEG=NEG||mk(cw,ch);NEG.width=cw;NEG.height=ch;const x=NEG.getContext('2d');x.clearRect(0,0,cw,ch);
  const mkG=(x0,y0,x1,y1)=>{const g=x.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,'rgba(140,200,255,1)');g.addColorStop(.3,'rgba(70,140,255,.5)');g.addColorStop(1,'rgba(40,90,255,0)');return g};
  x.fillStyle=mkG(0,0,0,b);x.fillRect(0,0,cw,b);x.fillStyle=mkG(0,ch,0,ch-b);x.fillRect(0,ch-b,cw,b);
  x.globalCompositeOperation='lighter';x.fillStyle=mkG(0,0,b,0);x.fillRect(0,0,b,ch);x.fillStyle=mkG(cw,0,cw-b,0);x.fillRect(cw-b,0,b,ch);NEG._b=b}
 const B=NEG._b,fl=.75+.25*Math.sin(SPV.t*37)*Math.sin(SPV.t*13.7);c.save();c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='lighter';c.globalAlpha=Math.min(1,k*.75*fl);
 c.drawImage(NEG,0,0,cw,B,0,0,cw,B);c.drawImage(NEG,0,ch-B,cw,B,0,ch-B,cw,B);c.drawImage(NEG,0,B,B,ch-2*B,0,B,B,ch-2*B);c.drawImage(NEG,cw-B,B,B,ch-2*B,cw-B,B,B,ch-2*B);c.restore()}
function drawNitroEdges(c,dt){const k=SPV.nit*RS.speedFx.edge;if(k<.04)return;const Wd=E.W,H=E.H,u=SPV.ux,v=SPV.uy;c.save();c.globalCompositeOperation='lighter';c.lineCap='round';nitroGlow(c,k);
 for(const e of NE){// langs kanten, mot fartsretningen projisert på kanten
  const horiz=e.e<2,dir=horiz?(u>=0?-1:1):(v>=0?-1:1);e.p+=dir*dt*e.s*(1.2+SPV.sp/30);if(e.p>1.1)e.p-=1.2;if(e.p<-.1)e.p+=1.2;
  const inset=3+((e.e*7+e.l*90)%22),Ls=e.l*(horiz?Wd:H)*(1+k*.6);let x0,y0,x1,y1;
  if(e.e===0){x0=e.p*Wd;y0=inset;x1=x0-dir*Ls;y1=y0}else if(e.e===1){x0=e.p*Wd;y0=H-inset;x1=x0-dir*Ls;y1=y0}else if(e.e===2){x0=inset;y0=e.p*H;x1=x0;y1=y0-dir*Ls}else{x0=Wd-inset;y0=e.p*H;x1=x0;y1=y0-dir*Ls}
  c.globalAlpha=k*(.45+.35*Math.sin(SPV.t*31+e.p*20));c.strokeStyle=e.c?'#9fd8ff':'#ffffff';c.lineWidth=e.w;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke()}
 c.restore()}
/* ---------- FIKS3-FX: FARTSRUS (alle kvalitetsnivåer) ----------
   Få, store former i skjermrom: mørke kantbånd med mange streker langs de to skjermkantene som er parallelle med farten (forhåndstegnet i lerretsoppløsning, rullet mot farten
   og tegnet 1:1 – ingen skalert blit) og 10–14 lange, myke streker med mørk kant som farer bakover, mest i kantbåndene.
   Kostnad: 2–4 drawImage 1:1 + ~12 små sprites ≈ 0,1–0,3 ms. Bryter: W.render.speedFx.rush. */
const RU=[];let RUS=null;
function mkRushSpr(){const w=256,h=16,cv=mk(w,h),x=cv.getContext('2d');
 // lyst hode til venstre (x0 = bakerste ende, den som farer først bakover) → lang hale mot høyre (fartsretningen); vertikalt: mørk kant – hvit kjerne – mørk kant
 const id=x.createImageData(w,h),d=id.data;for(let j=0;j<h;j++){const v=Math.abs((j+.5)/h*2-1);for(let i=0;i<w;i++){const u=1-i/(w-1),lon=Math.pow(u,1.6)*(1-sstep(.9,1,u)),o=(j*w+i)*4;
  const core=1-sstep(.18,.42,v),edge=sstep(.3,.5,v)*(1-sstep(.62,1,v));const a=lon*Math.max(core,edge*.3);const wh=core>edge*.3?1:0;d[o]=d[o+1]=d[o+2]=wh?255:8;d[o+3]=Math.round(cl(a,0,1)*255)}}
 x.putImageData(id,0,0);return cv}
// kantbånd: mørk gradient + mange forhåndstegnede streker i én tekstur per kant (lerretsoppløsning), rullet mot farten og tegnet 1:1 med heltallsforskyvning
const RT={key:'',b:0,o:0};
function mkRushTex(w,h,horiz,flip){const cv=mk(w,h),x=cv.getContext('2d'),L=horiz?w:h,T=horiz?h:w;
 const g=horiz?x.createLinearGradient(0,flip?h:0,0,flip?0:h):x.createLinearGradient(flip?w:0,0,flip?0:w,0);g.addColorStop(0,'rgba(4,6,12,.8)');g.addColorStop(.4,'rgba(4,6,12,.38)');g.addColorStop(1,'rgba(4,6,12,0)');x.fillStyle=g;x.fillRect(0,0,w,h);
 const sc=E.dpr||1,n=Math.round(L/(26*sc));x.lineCap='round';
 for(let i=0;i<n;i++){const d=Math.pow(R(),1.5)*T*.92,dd=flip?T-d:d,len=(90+R()*330)*sc,p0=R()*L,lw=(1.5+R()*4.5)*sc*(1-.5*d/T),al=(.35+.6*R())*(1-.6*d/T);
  for(const off of[0,-L]){const a0=p0+off,a1=a0+len;if(a1<0||a0>L)continue;const gg=horiz?x.createLinearGradient(a0,0,a1,0):x.createLinearGradient(0,a0,0,a1);gg.addColorStop(0,'rgba(255,255,255,'+al.toFixed(3)+')');gg.addColorStop(1,'rgba(255,255,255,0)');
   x.strokeStyle='rgba(0,0,0,'+(al*.5).toFixed(3)+')';x.lineWidth=lw+2*sc;x.beginPath();if(horiz){x.moveTo(a0,dd);x.lineTo(a1,dd)}else{x.moveTo(dd,a0);x.lineTo(dd,a1)}x.stroke();
   x.strokeStyle=gg;x.lineWidth=lw;x.beginPath();if(horiz){x.moveTo(a0,dd);x.lineTo(a1,dd)}else{x.moveTo(dd,a0);x.lineTo(dd,a1)}x.stroke()}}
 return cv}
function rushBands(c,k,dt){const cw=E.cv.width,ch=E.cv.height,key=cw+'x'+ch;
 // båndbredden følger skjermmålet på tvers av farten: 13 % av høyden for vannrett fart, 16 % av bredden for loddrett
 if(RT.key!==key){RT.key=key;const b=Math.round(ch*.13),bv=Math.round(cw*.16);RT.b=b;RT.bv=bv;RT.T=mkRushTex(cw,b,true,false);RT.Bo=mkRushTex(cw,b,true,true);RT.Lf=mkRushTex(bv,ch,false,false);RT.Ri=mkRushTex(bv,ch,false,true);RT.ox=0;RT.oy=0}
 const B=RT.b,BV=RT.bv,ux=SPV.ux,uy=SPV.uy,th=k*ux*ux,lr=k*uy*uy,S=(SPV.sp*W.cam.z*2.4+650)*E.dpr*dt;
 RT.ox=((RT.ox-ux*S)%cw+cw)%cw;RT.oy=((RT.oy-uy*S)%ch+ch)%ch;
 c.save();c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';
 // båndene legges i kanten av feltet som er fritt for HUD (W.camDirector.safe: innrykk i px) – ellers skjules de bak HUD-en øverst og knappene nederst i stående modus
 const Sf=(W.camDirector&&W.camDirector.safe)||null,dp=E.dpr,iT=Sf?cl(Math.round((Sf.t||0)*dp),0,ch-2*B):0,iB=Sf?cl(Math.round((Sf.b||0)*dp),0,ch-2*B-iT):0,iL=Sf?cl(Math.round((Sf.l||0)*dp),0,cw-2*BV):0,iR=Sf?cl(Math.round((Sf.r||0)*dp),0,cw-2*BV-iL):0;
 const blitH=(tex,y)=>{const o=Math.round(RT.ox)%cw;if(o>0)c.drawImage(tex,cw-o,0,o,B,0,y,o,B);c.drawImage(tex,0,0,cw-o,B,o,y,cw-o,B)};
 const blitV=(tex,x)=>{const o=Math.round(RT.oy)%ch;if(o>0)c.drawImage(tex,0,ch-o,BV,o,x,0,BV,o);c.drawImage(tex,0,0,BV,ch-o,x,o,BV,ch-o)};
 if(th>.03){c.globalAlpha=Math.min(1,th);blitH(RT.T,iT);blitH(RT.Bo,ch-iB-B)}
 if(lr>.03){c.globalAlpha=Math.min(1,lr);blitV(RT.Lf,iL);blitV(RT.Ri,cw-iR-BV)}c.restore();return (B*ux*ux+BV*uy*uy)/E.dpr}
function drawSpeedRush(c,dt){const kh=Math.max(0,SPV.kh-.12)*RS.speedFx.rush,P=W.player,v=P.veh;if(kh<.03||!v){RU.length=0;return}
 const q=spdQ(),N=Math.round(q.ru*.6*cl(kh,.35,1)),ux=SPV.ux,uy=SPV.uy,nx=-uy,ny=ux,cs=carScr(v),Wd=E.W,H=E.H,D=Math.hypot(Wd,H)*.62,sp=SPV.sp,z=W.cam.z,nit=SPV.nit,dpr=E.dpr;
 const bw=RS.speedFx.rushBand===0?0:rushBands(c,Math.min(1,kh*1.1+nit*.25),dt);if(!RUS)RUS=mkRushSpr();if(RS.speedFx.rushStreak===0)return;
 // kantbåndenes avstand fra bilen på tvers av farten (streker plasseres mest der, ellers i det frie feltet utenfor korridoren rundt bilen)
 const halfN=Math.abs(nx)*Wd/2+Math.abs(ny)*H/2,cOff=(cs.x-Wd/2)*nx+(cs.y-H/2)*ny;
 while(RU.length<N)RU.push({a:0,o:0,s:1,l:0,w:0,dead:1});if(RU.length>N)RU.length=N;
 const S=sp*z*2.4+650;
 for(const r of RU){if(r.dead||r.a<-D-r.l){r.dead=0;r.a=D*(.5+R()*.6);const side=R()<.5?-1:1;
   r.o=side*(55+R()*Math.max(10,halfN-bw-40));r.s=.8+R()*.5;r.l=(220+R()*320)*(.7+kh*.5);r.w=8+R()*8}
  r.a-=S*r.s*dt;const x0=cs.x+ux*r.a+nx*r.o,y0=cs.y+uy*r.a+ny*r.o,x1=x0+ux*r.l,y1=y0+uy*r.l;
  if((x0<-40&&x1<-40)||(x0>Wd+40&&x1>Wd+40)||(y0<-40&&y1<-40)||(y0>H+40&&y1>H+40))continue;
  const a=Math.min(.85,kh*(.5+.3*nit));if(a<.03)continue;const w=r.w*(.8+kh*.4+nit*.5);
  c.setTransform(ux*dpr,uy*dpr,-uy*dpr,ux*dpr,x0*dpr,y0*dpr);c.globalAlpha=a;c.drawImage(nit>.3?RUSb():RUS,0,-w/2,r.l,w)}
 c.setTransform(dpr,0,0,dpr,0,0);c.globalAlpha=1}
let RUSB=null;function RUSb(){if(!RUSB){RUSB=mk(256,16);const x=RUSB.getContext('2d');x.drawImage(RUS,0,0);x.globalCompositeOperation='multiply';x.fillStyle='#a8dcff';x.fillRect(0,0,256,16);x.globalCompositeOperation='destination-in';x.drawImage(RUS,0,0)}return RUSB}
/* ---------- FIKS3-FX: GÅSEHUD ----------
   • nitrostart: kort hvitt blink over hele skjermen (0,16 s) og en trykkbølge (to ringer) fra bilen
   • lysstriper fra gatelys som glir over bilene om natta (additivt, etter lyskartet) */
const GO={t:9,x:0,y:0};const seenG=new WeakSet();
function gooseEvents(){const P=W.player;if(!W.events)return;for(const e of W.events){if(seenG.has(e))continue;seenG.add(e);if(e.type==='nitro_on'&&P&&e.veh&&e.veh===P.veh&&RS.speedFx.goose){GO.t=0}}}
function drawNitroBurst(c,dt){if(GO.t>.6)return;GO.t+=dt;const P=W.player,v=P.veh;if(!v)return;const cs=carScr(v),t=GO.t;c.save();
 if(t<.16){const k=1-t/.16;c.globalCompositeOperation='lighter';c.globalAlpha=.42*k*k;c.fillStyle='#eaf4ff';c.fillRect(0,0,E.W,E.H)}
 c.globalCompositeOperation='lighter';c.lineCap='round';for(const [d0,R0,wd,col] of[[0,1,22,'#9fd2ff'],[.07,.75,9,'#ffffff']]){const u=(t-d0)/.5;if(u<=0||u>=1)continue;const r=40+Math.max(E.W,E.H)*R0*E.outCubic(u);
  c.globalAlpha=.7*(1-u)*(1-u);c.strokeStyle=col;c.lineWidth=wd*(1-u)+1.5;c.beginPath();c.arc(cs.x,cs.y,r,0,TAU);c.stroke()}
 c.restore()}
let lampL=[];let bandSpr=null;
function mkBand(){const w=32,h=8,cv=mk(w,h),x=cv.getContext('2d'),g=x.createLinearGradient(0,0,w,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,h);return cv}
function drawCarSweeps(c){const dark=W.fx&&W.fx._dark?W.fx._dark():(SUN.night||0);if(dark<.3||!W.racers||!RS.speedFx.goose)return;const L=W.lights;lampL.length=0;
 for(let i=0;i<L.length;i++){const l=L[i];if(l.cone||!(l.r>=5)||!ok(l.x))continue;if(!W.inView(l.x,l.y,l.r))continue;lampL.push(l)}if(!lampL.length)return;if(!bandSpr)bandSpr=mkBand();
 const K=W.PERS,CX=W.cam.x,CY=W.cam.y,z=W.cam.z;c.save();W.camApply(c,z);
 c.globalCompositeOperation='lighter';const B=c.getTransform();let n=0;
 for(const v of W.racers){if(!v||v._dead||!ok(v.x)||!W.inView(v.x,v.y,4))continue;if(++n>10)break;const a=v.a||0,co=Math.cos(a),si=Math.sin(a),len=v.len||4.4,wid=v.wid||1.9,hh=(v.h||1.45)*.85+(v.z||0);
  const rx=v.x+(v.x-CX)*hh*K,ry=v.y+(v.y-CY)*hh*K;
  for(const l of lampL){const dx=l.x-v.x,dy=l.y-v.y,rr=l.r*.75;if(dx*dx+dy*dy>rr*rr)continue;const u=dx*co+dy*si,s2=-dx*si+dy*co;if(Math.abs(u)>len*.5+1.2)continue;
   const k=(1-Math.hypot(dx,dy)/rr)*Math.min(1,(l.a==null?1:l.a))*dark*(1-sstep(len*.5,len*.5+1.2,Math.abs(u)));if(k<.03)continue;
   c.setTransform(B);c.translate(rx,ry);c.rotate(a);c.globalAlpha=Math.min(.85,k*1.25);c.drawImage(bandSpr,u-.9,-wid*.46+Math.max(-.2,Math.min(.2,s2*.03)),1.8,wid*.92)}}
 c.restore()}
RS._spv=SPV;// feilsøking/test
RS.speedState=()=>({ms:+(RS.stats.spd||0).toFixed(2),k:+SPV.k.toFixed(2),kh:+SPV.kh.toFixed(2),nit:+SPV.nit.toFixed(2),vib:+SPV.vib.toFixed(2),ground:GP.length,wind:WL.length,heat:HEAT.length});
function drawSpeedLines(c,dt){const t0=performance.now();drawSpeedLines0(c,dt);RS.stats.spd=(RS.stats.spd||0)*.9+(performance.now()-t0+(RS._spLow||0))*.1}
function drawSpeedLines0(c,dt){if(RS._slT>0){RS._slT-=dt;if(RS._slT<=0)RS._sl=0}RS._slV=SPV.kh;if(!RS.speedFx.on)return;c.save();c.setTransform(E.dpr,0,0,E.dpr,0,0);
 // samme risting som verden (bakkestriper ligger fast i verden)
 c.translate(E.W/2+E.sx,E.H/2+E.sy);c.rotate(E.sr);c.translate(-E.W/2,-E.H/2);
 const D=RS.stats.sp||(RS.stats.sp={tail:0,ground:0,wind:0,rush:0}),PN=()=>performance.now(),tt=(k,t)=>{if(RS.ltFlush)c.getImageData(0,0,1,1);const n=PN();D[k]+=(n-t-D[k])*.1;return n};
 try{let t=PN();drawTailStreaks(c);t=tt('tail',t);drawGroundStreaks(c,dt);t=tt('ground',t);drawWindLines(c,dt);t=tt('wind',t);drawSpeedRush(c,dt);tt('rush',t)}finally{c.restore()}
 c.save();c.setTransform(E.dpr,0,0,E.dpr,0,0);try{drawNitroEdges(c,dt);drawNitroBurst(c,dt)}finally{c.restore()}}
const CF=[];const CFC=['#ff3d6e','#ffd23d','#3dd6ff','#7dff6a','#ff8a3d','#c77dff','#ffffff'];
RS.confetti=function(n){n=cl(n==null?160:n|0,1,400);for(let i=0;i<n;i++){if(CF.length>500)CF.shift();CF.push({x:Math.random()*E.W,y:-20-Math.random()*E.H*.6,vx:(Math.random()-.5)*60,vy:60+Math.random()*120,r:Math.random()*TAU,vr:(Math.random()-.5)*12,s:4+Math.random()*5,c:CFC[(Math.random()*CFC.length)|0],ph:Math.random()*TAU,t:0})}};
function drawConfetti(c,dt){if(!CF.length)return;c.save();c.setTransform(E.dpr,0,0,E.dpr,0,0);c.globalCompositeOperation='source-over';
 for(let i=CF.length-1;i>=0;i--){const p=CF[i];p.t+=dt;p.vy+=40*dt;p.vy*=Math.exp(-.8*dt);p.vx+=Math.sin(p.t*3+p.ph)*30*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=p.vr*dt;if(p.y>E.H+20||p.t>9){CF.splice(i,1);continue}
  const fl=Math.abs(Math.cos(p.r));c.globalAlpha=Math.min(1,(9-p.t));c.fillStyle=p.c;c.save();c.translate(p.x,p.y);c.rotate(p.ph+p.t);c.fillRect(-p.s/2,-p.s*.3*fl,p.s,p.s*.6*fl+.5);c.restore()}
 c.restore()}

/* =====================================================================
   INNPAKNING AV W.drawBuildings: skygger før, bygninger (destruction.js) etterpå
   ===================================================================== */
function wrapBuildings(){const cur=W.drawBuildings;if(!cur||cur._grafikk)return;const base=cur;
 const f=function(c){try{shadeCars(c);if(W.fx&&W.fx._drawTireSmoke)W.fx._drawTireSmoke(c)}catch(e){console.error(e)}base.call(W,c)};f._grafikk=true;f._base=base;W.drawBuildings=f}

/* =====================================================================
   MODULER: før (sol, skygger under) og etter (lys, etterbehandling)
   ===================================================================== */
let lastRT=0;
W.mods.push({name:'render-pre',order:11,
 init(){wrapBuildings();casters.clear();fcN=0;CF.length=0;RS._sl=0;RS._bb=0;RS._bbT=0;GP.length=0;WL.length=0;SPV.k=SPV.kh=SPV.nit=0;SPV.li=-1},
 update(dt){updSun();wrapBuildings();if(E.setDprMax){let d=RS.dprMax||Q().dpr||2;
   // FIKS3-FX (P2-F, valgfritt – AV som standard): W.render.nightDpr=true lar medium tegne i 1,25 i stedet for 1,5 om natta (som lav).
   // Målt bare ~5–10 % billigere bilde (natt-kostnaden er mest per operasjon, ikke per piksel), så det er ikke verdt den mykere HUD-teksten. Hysterese i skumringen.
   if(RS.nightDpr===true&&RS._q==='medium'&&!RS.dprMax){if(SUN.night>.7)RS._nd=true;else if(SUN.night<.5)RS._nd=false;if(RS._nd)d=Math.min(d,1.25)}
   if(d!==E.dprMax)E.setDprMax(d)}W.carShadowsDrawn=RS.carShadows&&!RS.dbg.off;if(RS._bbT>0)RS._bbT-=dt;try{speedUpd(dt);gooseEvents()}catch(e){console.error(e)}},
 drawLow(c){if(RS.dbg.off)return;try{drawRamps(c);drawSmallShadows(c)}catch(e){console.error(e)}const t0=performance.now();try{drawRoadSmear(c);drawTrails(c);collectHeat();drawHeatFake(c)}catch(e){console.error(e)}RS._spLow=performance.now()-t0}});
W.mods.push({name:'render',order:95,
 drawLight(c){const rdt=Math.min(.05,Math.max(0,E.rt-lastRT));lastRT=E.rt;autoQuality();if(RS.dbg.off)return;const t0=performance.now();
  // FIKS3-FX: tid per del (RS.stats.dl, ms glattet; RS.ltFlush=true tvinger raster per del ved måling)
  const D=RS.stats.dl||(RS.stats.dl={win:0,sweep:0,flare:0,post:0,spd:0}),fl=()=>{if(RS.ltFlush)c.getImageData(0,0,1,1)},PN=()=>performance.now(),tt=(k,t)=>{fl();const n=PN();D[k]+=(n-t-D[k])*.1;return n};
  try{let t=PN();drawWindowsLit(c);t=tt('win',t);drawCarSweeps(c);t=tt('sweep',t);drawFlares(c);t=tt('flare',t);
   const q=Q();glActive=false;if(q.gl&&RS.post.grade>0){if(!glTried)glInit();glActive=!!GL}
   post2D(c,rdt);if(glActive&&!postGL(c)){glActive=false}t=tt('post',t);
   drawSpeedLines(c,rdt);drawConfetti(c,rdt);tt('spd',t)}catch(e){console.error(e)}
  RS.stats.post=RS.stats.post*.9+(performance.now()-t0)*.1}});
})();
