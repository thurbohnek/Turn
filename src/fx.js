/* ===== SVING – BY: fx.js (Agent FX) =====
   Partikler (flammer, røyk, gnister, rusk, glass, vann, støv, eksos), eksplosjoner, dekaler i chunk-canvaser,
   dag/natt-belysning (lyskart med multiply), regn, og all lyd (WebAudio-syntese, posisjonslyd).
   Alt ligger i en IIFE for å unngå navnekollisjoner med andre moduler i samme <script>. */
(function(){
'use strict';
const TAU=Math.PI*2,R=Math.random,cl=(v,a,b)=>v<a?a:v>b?b:v,ok=v=>typeof v==='number'&&v===v&&v!==Infinity&&v!==-Infinity;
const FXS={wind:{x:1.2,y:.5},frame:0,amb:[255,255,255],dark:0,lastRT:0};
const _coreExplode=W.explode;

/* =====================================================================
   FARGER OG SPRITES
   ===================================================================== */
const _cc=document.createElement('canvas').getContext('2d'),_cols=new Map();
function rgbOf(col){if(typeof col!=='string')return[128,128,128];let v=_cols.get(col);if(v)return v;_cc.fillStyle='#000';_cc.fillStyle=col;const s=_cc.fillStyle;
 if(s[0]==='#'){const n=parseInt(s.slice(1),16);v=[n>>16&255,n>>8&255,n&255]}else{const m=s.match(/[\d.]+/g)||[0,0,0];v=[+m[0]|0,+m[1]|0,+m[2]|0]}
 if(_cols.size>500)_cols.clear();_cols.set(col,v);return v}
function mk(w,h){const c=document.createElement('canvas');c.width=w;c.height=h||w;return c}
function radial(rgb,stops,S){S=S||64;const c=mk(S),x=c.getContext('2d'),g=x.createRadialGradient(S/2,S/2,0,S/2,S/2,S/2);
 for(const s of stops)g.addColorStop(s[0],'rgba('+rgb[0]+','+rgb[1]+','+rgb[2]+','+s[1]+')');x.fillStyle=g;x.fillRect(0,0,S,S);return c}
function puff(rgb,seed){const S=64,c=mk(S),x=c.getContext('2d'),rs=E.seed(seed||7);
 for(let i=0;i<10;i++){const a=rs()*TAU,r=rs()*S*.17,cx=S/2+Math.cos(a)*r,cy=S/2+Math.sin(a)*r,rr=S*(.17+rs()*.15),g=x.createRadialGradient(cx,cy,0,cx,cy,rr);
  g.addColorStop(0,'rgba('+rgb+',.55)');g.addColorStop(.6,'rgba('+rgb+',.22)');g.addColorStop(1,'rgba('+rgb+',0)');x.fillStyle=g;x.fillRect(0,0,S,S)}
 // myk kant
 x.globalCompositeOperation='destination-in';const m=x.createRadialGradient(S/2,S/2,0,S/2,S/2,S/2);m.addColorStop(0,'rgba(0,0,0,1)');m.addColorStop(.6,'rgba(0,0,0,.85)');m.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=m;x.fillRect(0,0,S,S);return c}
const FLAME_RAMP=[[255,250,228],[255,238,165],[255,216,104],[255,184,62],[255,146,38],[244,108,26],[216,76,18],[178,52,14],[126,34,11],[70,20,8]];
const flameSpr=FLAME_RAMP.map(c=>radial(c,[[0,1],[.22,.8],[.5,.3],[1,0]],64));
// nitro: hvit-blå kjerne → cyan → dyp blå → fiolett → oransje ytterkant
const NIT_RAMP=[[235,248,255],[170,225,255],[95,175,255],[60,120,255],[70,80,240],[120,70,220],[255,140,60],[230,90,30]];
const nitSpr=NIT_RAMP.map(c=>radial(c,[[0,1],[.25,.75],[.55,.25],[1,0]],64));
const STAR_COL=['#ff4d6d','#ffd23d','#5ee0ff','#8dff6a','#ff9a3d','#c77dff','#ffffff','#ff6ad5'];
const starSpr=STAR_COL.map(h=>{const c=rgbOf(h);return radial([Math.min(255,c[0]*.6+110),Math.min(255,c[1]*.6+110),Math.min(255,c[2]*.6+110)],[[0,1],[.18,.85],[.45,.3],[1,0]],32)});
const GLOW=[[0,1],[.2,.6],[.5,.18],[1,0]];
const emberSpr=radial([255,160,60],GLOW,32),hotSpr=radial([255,244,214],GLOW,64),orangeSpr=radial([255,150,60],GLOW,64),mistSpr=radial([225,236,250],[[0,.85],[.5,.35],[1,0]],32);
const SMOKE_SH=[[236,238,242],[206,206,208],[172,170,168],[136,134,132],[102,100,98],[72,70,68],[46,44,43],[26,25,25]];
const smokeSpr=SMOKE_SH.map((c,i)=>[puff(c.join(','),11+i),puff(c.join(','),97+i)]);
const dustSpr=[puff('176,158,128',5),puff('150,136,112',6)];
// betongstøv (grå), murpuss (lys), jord (brun) – tegnes i høylaget over bygningene
const cdustSpr=[[puff('172,170,164',41),puff('150,147,140',42)],[puff('226,220,206',43),puff('206,198,184',44)],[puff('124,104,80',45),puff('100,84,64',46)]];
// lyskilder (hvit kjerne → farget) og kjegler for frontlys
const _lspr=new Map();
function lightSpr(col){let s=_lspr.get(col);if(s)return s;const c=rgbOf(col),w=[Math.min(255,c[0]*.5+128),Math.min(255,c[1]*.5+128),Math.min(255,c[2]*.5+128)];
 const S=128;s=mk(S);const x=s.getContext('2d'),g=x.createRadialGradient(S/2,S/2,0,S/2,S/2,S/2);
 g.addColorStop(0,'rgba('+(w[0]|0)+','+(w[1]|0)+','+(w[2]|0)+',1)');g.addColorStop(.2,'rgba('+c+',.82)');g.addColorStop(.5,'rgba('+c+',.42)');g.addColorStop(.78,'rgba('+c+',.13)');g.addColorStop(1,'rgba('+c+',0)');
 x.fillStyle=g;x.fillRect(0,0,S,S);if(_lspr.size>80)_lspr.clear();_lspr.set(col,s);return s}
/* (YTELSE-2) små lys «splattes» i JS rett i et Float32-buffer i stedet for én drawImage per lys: i programvare-raster koster hver
   tegneoperasjon 5–7 µs, og med kameraet langt ute i fart er det 300–500 lys i bildet (mest vinduslys). Samme profil som lightSpr
   (radial gradient med samme stopp, evaluert i pikselsenteret), lagt til additivt som 'lighter'. Store lys (> SPL_R px) tegnes fortsatt som sprite. */
const SPL_N=1024,SPL_R=16,_llut=new Map(),SPL_LE=new Uint8Array(new Uint32Array([1]).buffer)[0]===1;
// LUT: premultiplisert farge ×256 (heltall) indeksert med (avstand/r)²·1024; tre siste plasser: energi for de minste lysene
function lightLut(col){let L=_llut.get(col);if(L)return L;const c=rgbOf(col),w=[Math.min(255,c[0]*.5+128)|0,Math.min(255,c[1]*.5+128)|0,Math.min(255,c[2]*.5+128)|0];
 const st=[[0,w,1],[.2,c,.82],[.5,c,.42],[.78,c,.13],[1,c,0]];L=new Int32Array(SPL_N*3+3);const e=[0,0,0];
 for(let i=0;i<SPL_N;i++){const t=Math.sqrt((i+.5)/SPL_N);let k=0;while(k<3&&t>st[k+1][0])k++;const A=st[k],B=st[k+1],u=(t-A[0])/(B[0]-A[0]),a=A[2]+(B[2]-A[2])*u;
  for(let j=0;j<3;j++){const v=(A[1][j]+(B[1][j]-A[1][j])*u)*a*256;L[i*3+j]=Math.round(v);e[j]+=v}}
 // ∫∫ over kvadratet [-1,1]² av profilen = π·snitt over t² (lik vekt per indeks)
 for(let j=0;j<3;j++)L[SPL_N*3+j]=Math.round(e[j]/SPL_N*Math.PI);
 if(_llut.size>80)_llut.clear();_llut.set(col,L);return L}
// legg et lys (senter sx,sy, radius r i bufferpiksler, styrke ga) til A (Int32, w·h·3, verdier ×256)
function splatLight(A,w,h,sx,sy,r,col,ga){if(!(r>0)||!(ga>0))return;const L=lightLut(col),g=Math.round(ga*256);
 if(r<1.5){// lite lys: energibevarende bilineær fordeling (som en nedskalert sprite i snitt)
  const k=r*r*ga,fx=sx-.5,fy=sy-.5,ix=Math.floor(fx),iy=Math.floor(fy),ax=fx-ix,ay=fy-iy,er=L[SPL_N*3]*k,eg=L[SPL_N*3+1]*k,eb=L[SPL_N*3+2]*k;
  for(let q=0;q<4;q++){const x=ix+(q&1),y=iy+(q>>1);if(x<0||y<0||x>=w||y>=h)continue;const f=((q&1)?ax:1-ax)*((q>>1)?ay:1-ay),p=(y*w+x)*3;A[p]+=er*f|0;A[p+1]+=eg*f|0;A[p+2]+=eb*f|0}return}
 const y0=Math.max(0,Math.floor(sy-r)),y1=Math.min(h-1,Math.ceil(sy+r)),ir2=SPL_N/(r*r),r2=r*r;
 for(let y=y0;y<=y1;y++){const dy=y+.5-sy,d2=r2-dy*dy;if(d2<=0)continue;const hw=Math.sqrt(d2);let x0=Math.ceil(sx-hw-.5),x1=Math.floor(sx+hw-.5);if(x0<0)x0=0;if(x1>w-1)x1=w-1;
  const dy2=dy*dy*ir2;let p=(y*w+x0)*3;
  for(let x=x0;x<=x1;x++,p+=3){const dx=x+.5-sx;let q=(dx*dx*ir2+dy2)|0;if(q>=SPL_N)q=SPL_N-1;const i=q*3;A[p]+=(L[i]*g)>>8;A[p+1]+=(L[i+1]*g)>>8;A[p+2]+=(L[i+2]*g)>>8}}}
// buffer → ImageData (b0..b2: bakgrunnsfarge som legges til, alpha 255)
function splatOut(A,img,b0,b1,b2){const n=A.length/3;
 if(SPL_LE){const D=img._u32||(img._u32=new Uint32Array(img.data.buffer));for(let i=0,p=0;i<n;i++,p+=3){let r=b0+((A[p]+128)>>8),g=b1+((A[p+1]+128)>>8),b=b2+((A[p+2]+128)>>8);if(r>255)r=255;if(g>255)g=255;if(b>255)b=255;D[i]=(0xff000000|b<<16|g<<8|r)>>>0}}
 else{const D=img.data;for(let i=0,p=0,q=0;i<n;i++,p+=3,q+=4){D[q]=b0+((A[p]+128)>>8);D[q+1]=b1+((A[p+1]+128)>>8);D[q+2]=b2+((A[p+2]+128)>>8);D[q+3]=255}}}
const CONE_BASE=.42,CONE_TB=Math.tan(CONE_BASE),_cspr=new Map();
function coneSpr(col){let s=_cspr.get(col);if(s)return s;const c=rgbOf(col),S=128;s=mk(S);const x=s.getContext('2d'),id=x.createImageData(S,S),d=id.data;
 for(let j=0;j<S;j++)for(let i=0;i<S;i++){const dx=i+.5,dy=j+.5-S/2,r=Math.hypot(dx,dy),an=Math.abs(Math.atan2(dy,dx));
  let e=1-cl((an-CONE_BASE*.55)/(CONE_BASE*.45),0,1);e=e*e*(3-2*e);const f=Math.pow(cl(1-r/S,0,1),.85)*cl(r/5,0,1),a=e*f;const k=(j*S+i)*4;
  d[k]=Math.min(255,c[0]+(255-c[0])*f*.4);d[k+1]=Math.min(255,c[1]+(255-c[1])*f*.4);d[k+2]=Math.min(255,c[2]+(255-c[2])*f*.4);d[k+3]=a*255}
 x.putImageData(id,0,0);if(_cspr.size>24)_cspr.clear();_cspr.set(col,s);return s}
// svimerker og oljeflekker (forhåndstegnet)
function blotch(seed,rgb,mode){const S=128,c=mk(S),x=c.getContext('2d'),rs=E.seed(seed);
 if(mode==='scorch'){const g=x.createRadialGradient(S/2,S/2,0,S/2,S/2,S/2);g.addColorStop(0,'rgba(8,6,5,.92)');g.addColorStop(.35,'rgba(14,12,10,.75)');g.addColorStop(.7,'rgba(24,20,18,.32)');g.addColorStop(1,'rgba(30,26,22,0)');x.fillStyle=g;x.fillRect(0,0,S,S);
  // ujevne sotflekker og lyse askeprikker
  for(let i=0;i<22;i++){const a=rs()*TAU,r=Math.sqrt(rs())*S*.34,rr=3+rs()*11,cx=S/2+Math.cos(a)*r,cy=S/2+Math.sin(a)*r,g2=x.createRadialGradient(cx,cy,0,cx,cy,rr);g2.addColorStop(0,'rgba(6,5,4,'+(.25+rs()*.35)+')');g2.addColorStop(1,'rgba(6,5,4,0)');x.fillStyle=g2;x.fillRect(cx-rr,cy-rr,rr*2,rr*2)}
  for(let i=0;i<30;i++){const a=rs()*TAU,r=rs()*S*.3;x.fillStyle='rgba(120,110,100,'+(.15+rs()*.2)+')';x.fillRect(S/2+Math.cos(a)*r,S/2+Math.sin(a)*r,1+rs()*2,1+rs()*2)}}
 else{for(let i=0;i<9;i++){const a=rs()*TAU,r=rs()*S*.22,rr=S*(.1+rs()*.16);x.fillStyle='rgba('+rgb+',.85)';x.beginPath();x.ellipse(S/2+Math.cos(a)*r,S/2+Math.sin(a)*r,rr,rr*(.6+rs()*.4),rs()*3,0,TAU);x.fill()}
  // regnbueglans
  const g=x.createLinearGradient(S*.3,S*.3,S*.7,S*.7);g.addColorStop(0,'rgba(120,60,160,.18)');g.addColorStop(.5,'rgba(40,140,150,.16)');g.addColorStop(1,'rgba(170,150,40,.14)');x.globalCompositeOperation='source-atop';x.fillStyle=g;x.fillRect(0,0,S,S);
  x.fillStyle='rgba(255,255,255,.08)';x.beginPath();x.ellipse(S*.42,S*.4,S*.1,S*.05,-.5,0,TAU);x.fill()}
 return c}
const scorchSpr=[blotch(3,0,'scorch'),blotch(9,0,'scorch'),blotch(21,0,'scorch')];
const oilSpr=[blotch(5,'14,13,12','oil'),blotch(17,'18,16,14','oil')];

/* =====================================================================
   PARTIKKELSYSTEM (SoA, pooling, verdenskoordinater i meter, z = høyde)
   ===================================================================== */
const MAXP=6000;
const px=new Float32Array(MAXP),py=new Float32Array(MAXP),pz=new Float32Array(MAXP),pvx=new Float32Array(MAXP),pvy=new Float32Array(MAXP),pvz=new Float32Array(MAXP),
 pl=new Float32Array(MAXP),pm=new Float32Array(MAXP),ps=new Float32Array(MAXP),pg=new Float32Array(MAXP),pr=new Float32Array(MAXP),pvr=new Float32Array(MAXP),pa=new Float32Array(MAXP),
 pt=new Uint8Array(MAXP),pc=new Uint8Array(MAXP);
let NP=0;
const T_FLAME=0,T_CORE=1,T_EMBER=2,T_SMOKE=3,T_SPARK=4,T_DEBRIS=5,T_GLASS=6,T_WATER=7,T_DUST=8,T_EXH=9,T_MIST=10,T_CDUST=11,T_TSM=12,T_NIT=13,T_STAR=14,NT=15;
//            flame core ember smoke spark debris glass water dust exh mist
const DRAG=  [2.0, 3.2, 1.0,  .55, .5,  .35,  .45,  .25, 1.6, 2.4, 1.8, 1.05, 1.1, 4.5, 1.25];
const WINDK= [.9,  .4,  1.4,  .55, 0,   0,    0,    .05, .5,  .45, .9, .3, .32, .1, .05 ];
const BUOY=  [2.2, .8,  1.0,  .35, 0,   0,    0,    0,   .1,  .2,  .3, .1, .06, .3, 0 ];
const GRAV=  [0,   0,   0,    0,   7.5, 9.8,  9.8,  9.8, 0,   0,   0,  0, 0, 0, 3.2 ];
const REST=  [0,   0,   0,    0,   .38, .3,   .22,  0,   0,   0,   0,  0, 0, 0, 0 ];
const GAS=   [1,1,1,1,0,0,0,0,1,1,1,1,1,1,0];
const DK=new Float32Array(NT);
const pal=[],palIdx=new Map();
function palette(col){col=typeof col==='string'?col:'#55524e';let i=palIdx.get(col);if(i!=null)return i;if(pal.length>=250)return 0;const c=rgbOf(col);i=pal.length;
 pal.push({c:col,d:'rgb('+(c[0]*.62|0)+','+(c[1]*.62|0)+','+(c[2]*.62|0)+')'});palIdx.set(col,i);return i}
palette('#55524e');
const _shade=new Map();
function shadeOf(col,def){if(col==null)return def;if(typeof col==='number')return cl(Math.round(col*7),0,7);if(typeof col==='boolean')return col?6:1;
 let s=_shade.get(col);if(s!=null)return s;const c=rgbOf(col),lum=(c[0]*.3+c[1]*.59+c[2]*.11);s=cl(Math.round((1-lum/240)*7),0,7);_shade.set(col,s);return s}
function emit(t,x,y,z,vx,vy,vz,life,size,grow,col,alpha){if(NP>=MAXP)return -1;const i=NP++;
 px[i]=x;py[i]=y;pz[i]=z;pvx[i]=vx;pvy[i]=vy;pvz[i]=vz;pl[i]=pm[i]=life;ps[i]=size;pg[i]=grow;pr[i]=R()*TAU;pvr[i]=(R()-.5)*16;pa[i]=alpha==null?1:alpha;pt[i]=t;pc[i]=col||0;return i}
function kill(i){const j=--NP;if(i===j)return;px[i]=px[j];py[i]=py[j];pz[i]=pz[j];pvx[i]=pvx[j];pvy[i]=pvy[j];pvz[i]=pvz[j];pl[i]=pl[j];pm[i]=pm[j];ps[i]=ps[j];pg[i]=pg[j];pr[i]=pr[j];pvr[i]=pvr[j];pa[i]=pa[j];pt[i]=pt[j];pc[i]=pc[j]}
const budget=()=>NP/MAXP; // 0..1
const gauss=()=>(R()+R()+R()-1.5)*.8;

let cdN=0;
function updParts(dt){if(dt<=0)return;let cdc=0;const wx=FXS.wind.x,wy=FXS.wind.y,kz=Math.exp(-.9*dt);for(let t=0;t<NT;t++)DK[t]=Math.exp(-DRAG[t]*dt);
 for(let i=0;i<NP;i++){const l=pl[i]-dt;if(l<=0){kill(i);i--;continue}pl[i]=l;const t=pt[i];let vx=pvx[i]*DK[t],vy=pvy[i]*DK[t],vz=pvz[i],z=pz[i];
  if(t===T_CDUST)cdc++;
  if(GAS[t]){const wk=WINDK[t]*dt;vx+=(wx-vx)*wk;vy+=(wy-vy)*wk;vz=vz*kz+BUOY[t]*dt;
   if(t===T_EMBER){vx+=Math.sin(l*9+i)*5*dt;vy+=Math.cos(l*7.3+i*1.3)*5*dt}
   else if(t===T_FLAME){vx+=Math.sin(l*21+i*.7)*2.2*dt;vy+=Math.cos(l*17+i)*2.2*dt}
   z+=vz*dt;let s=ps[i]+pg[i]*dt;if(s<.02)s=.02;ps[i]=s}
  else{vz-=GRAV[t]*dt;z+=vz*dt;pr[i]+=pvr[i]*dt;
   if(z<=0){z=0;if(t===T_STAR){kill(i);i--;continue}
    if(t===T_WATER){if(R()<.06)puddle(px[i],py[i],.3+R()*.25,8+R()*8);kill(i);i--;continue}
    if(vz<-1.4){vz=-vz*REST[t];vx*=.62;vy*=.62;pvr[i]*=.5;if(t===T_GLASS&&R()<.3)pa[i]=1.6}
    else{vz=0;if(t===T_SPARK){vx*=.9;vy*=.9;if(pl[i]>.25)pl[i]=.25}
     else{const sp=vx*vx+vy*vy;if(sp<1.2){bakeBit(i);kill(i);i--;continue}vx*=.82;vy*=.82}}}}
  pvx[i]=vx;pvy[i]=vy;pvz[i]=vz;pz[i]=z;px[i]+=vx*dt;py[i]+=vy*dt}cdN=cdc}

/* --- tegning av partikler --- */
const sparkBuckets=[new Int32Array(MAXP),new Int32Array(MAXP),new Int32Array(MAXP)];
// lavoppløst lag for myke partikler (røyk, støv, dis, eksos): fyller 1/16 av pikslene ved dpr 2
const SLM=24;
// Lagene holder rede på skitne fliser (E.tiles) og blitter bare dem: en skalert fullskjerm-blit koster 10–14 ms ved programvare-raster.
function mkLayer(scale){const L={cv:null,x:null,s:scale,tm:E.tiles(16),k:1,ex:0,ey:0,
 begin(){const S=this.s,w=Math.ceil((E.W+2*SLM)*S),h=Math.ceil((E.H+2*SLM)*S);if(!this.cv){this.cv=mk(w,h);this.x=this.cv.getContext('2d')}if(this.cv.width!==w||this.cv.height!==h){this.cv.width=w;this.cv.height=h}
  const X=this.x;X.setTransform(1,0,0,1,0,0);X.globalAlpha=1;X.globalCompositeOperation='source-over';this.tm.reset(w,h);this.tm.clearPrev(X);const k=W.cam.z*S;this.k=k;const T=this.T=W.camMat(k,(E.W/2+SLM)*S,(E.H/2+SLM)*S);this.ex=T[4];this.ey=T[5];X.setTransform(T[0],T[1],T[2],T[3],T[4],T[5]);return X}, // KAMERA: skjermjustert lag (roterer med kameraet)
 mark(x,y,r){const T=this.T,X=T[0]*x+T[2]*y+T[4],Y=T[1]*x+T[3]*y+T[5],R=r*this.k+1;this.tm.mark(X-R,Y-R,X+R,Y+R)},
 bbox(){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;this.tm.runs((x,y,w,h)=>{if(x<x0)x0=x;if(y<y0)y0=y;if(x+w>x1)x1=x+w;if(y+h>y1)y1=y+h});return x1>x0?[x0,y0,x1-x0,y1-y0]:null},
 end(c,op){const cv=this.cv,tm=this.tm;c.globalAlpha=1;c.globalCompositeOperation=op||'source-over';W.layerBlit(c,cv,this.T,fn=>tm.runs(fn))}};return L}
const softL=mkLayer(.5),flameL=mkLayer(.75);
const softBegin=()=>softL.begin(),softEnd=c=>softL.end(c);
function drawPartsMid(c0){if(!NP)return;const v=W.cam.view,K=W.PERS,cx=W.cam.x,cy=W.cam.y,m=3;let c=null,cnt=0;
 for(let i=0;i<NP;i++){const t=pt[i];if(t!==T_DUST&&t!==T_EXH)continue;if(!c)c=softBegin();cnt++;const z=pz[i],x=px[i]+(px[i]-cx)*z*K,y=py[i]+(py[i]-cy)*z*K,s=ps[i];if(x+s<v.x0-m||x-s>v.x1+m||y+s<v.y0-m||y-s>v.y1+m)continue;
  const age=1-pl[i]/pm[i],a=pa[i]*(age<.12?age/.12:1)*(1-age);if(a<.01)continue;c.globalAlpha=a;
  const spr=t===T_DUST?dustSpr[i&1]:smokeSpr[pc[i]][i&1];c.drawImage(spr,x-s,y-s,s*2,s*2);softL.mark(x,y,s)}
 if(c){c0.save();softEnd(c0);c0.restore()}}
function drawTireSmoke(c){if(!NP)return;const v=W.cam.view,K=W.PERS,cx=W.cam.x,cy=W.cam.y,m=4;let sc=null;
 for(let i=0;i<NP;i++){if(pt[i]!==T_TSM)continue;const z=pz[i],x=px[i]+(px[i]-cx)*z*K,y=py[i]+(py[i]-cy)*z*K,s=ps[i];if(x+s<v.x0-m||x-s>v.x1+m||y+s<v.y0-m||y-s>v.y1+m)continue;
  const age=1-pl[i]/pm[i];let a=pa[i]*(age<.08?age/.08:1)*Math.pow(1-age,1.1);if(a<.008)continue;if(!sc)sc=softBegin();sc.globalAlpha=a;sc.drawImage(smokeSpr[pc[i]][i&1],x-s,y-s,s*2,s*2);softL.mark(x,y,s)}
 if(sc){const sm=W.render&&W.render.shadowMask&&W.render._shA>0?W.render.shadowMask():null;if(sm&&sm.cv){const bb=softL.bbox();if(bb){sc.save();sc.setTransform(1,0,0,1,0,0);sc.beginPath();sc.rect(bb[0],bb[1],bb[2],bb[3]);sc.clip();{const T=softL.T;sc.setTransform(T[0],T[1],T[2],T[3],T[4],T[5])}sc.globalCompositeOperation='source-atop';sm.end(sc,W.render._shA*.9);sc.restore()}}c.save();softEnd(c);c.restore()}}
function drawPartsHigh(c){if(!NP)return;const v=W.cam.view,K=W.PERS,cx=W.cam.x,cy=W.cam.y,m=4,dark=FXS.dark;c.save();c.globalCompositeOperation='source-over';
 // 1) røyk og dis (lavoppløst lag)
 {let sc=null;for(let i=0;i<NP;i++){const t=pt[i];if(t!==T_SMOKE&&t!==T_MIST&&t!==T_CDUST)continue;const z=pz[i],x=px[i]+(px[i]-cx)*z*K,y=py[i]+(py[i]-cy)*z*K,s=ps[i];if(x+s<v.x0-m||x-s>v.x1+m||y+s<v.y0-m||y-s>v.y1+m)continue;
  const age=1-pl[i]/pm[i];let a=pa[i]*(age<.15?age/.15:1)*Math.pow(1-age,1.25);if(a<.008)continue;
  if(!sc)sc=softBegin();sc.globalAlpha=a;sc.drawImage(t===T_MIST?mistSpr:t===T_CDUST?cdustSpr[pc[i]%3][i&1]:smokeSpr[pc[i]][i&1],x-s,y-s,s*2,s*2);softL.mark(x,y,s)}
 if(sc)softEnd(c)}
 // 2) faste biter: rusk, glass, vann
 for(let i=0;i<NP;i++){const t=pt[i];if(t!==T_DEBRIS&&t!==T_GLASS&&t!==T_WATER)continue;const z=pz[i],x=px[i]+(px[i]-cx)*z*K,y=py[i]+(py[i]-cy)*z*K,s=ps[i]*(1+z*.04);if(x<v.x0-m||x>v.x1+m||y<v.y0-m||y>v.y1+m)continue;
  const lt=pl[i];c.globalAlpha=lt<.4?lt/.4:1;
  if(t===T_WATER){c.fillStyle='rgba(196,224,255,.8)';c.fillRect(x-s*.5,y-s*.5,s,s);continue}
  if(z>.05){c.globalAlpha*=.35;c.fillStyle='#000';c.fillRect(px[i]-s*.5+z*.15,py[i]-s*.3+z*.25,s,s*.6);c.globalAlpha=lt<.4?lt/.4:1}
  const co=Math.cos(pr[i])*s,si=Math.sin(pr[i])*s;
  if(t===T_DEBRIS){c.fillStyle=pal[pc[i]].c;c.beginPath();c.moveTo(x+co-si*.55,y+si+co*.55);c.lineTo(x-co-si*.55,y-si+co*.55);c.lineTo(x-co+si*.55,y-si-co*.55);c.lineTo(x+co+si*.55,y+si-co*.55);c.closePath();c.fill()}
  else{c.fillStyle=pc[i]?'rgba(170,210,235,.85)':'rgba(220,240,255,.8)';c.beginPath();c.moveTo(x+co,y+si);c.lineTo(x-co*.6-si*.7,y-si*.6+co*.7);c.lineTo(x-co*.4+si*.8,y-si*.4-co*.8);c.closePath();c.fill()}}
 // 3) additivt: flammer, kjerner, gløder, gnister, glassglimt
 c.globalCompositeOperation='lighter';const flA=1-dark*.2;
 // gløder: to stier (lys/svak) i stedet for én tegning per glød
 c.globalAlpha=1;for(let pass=0;pass<2;pass++){c.fillStyle=pass?'rgba(255,120,40,.55)':'rgba(255,214,120,.95)';c.beginPath();let any=false;
  for(let i=0;i<NP;i++){if(pt[i]!==T_EMBER)continue;const f=Math.sin(pl[i]*23+i),age=1-pl[i]/pm[i];if((f>0&&age<.6)===!!pass)continue;const z=pz[i],x=px[i]+(px[i]-cx)*z*K,y=py[i]+(py[i]-cy)*z*K;if(x<v.x0-m||x>v.x1+m||y<v.y0-m||y>v.y1+m)continue;
   const r=ps[i]*(pass?1.3:1)*(1-age*.5);c.rect(x-r,y-r,r*2,r*2);any=true}if(any)c.fill()}
 // flammetunger: strukket og lent etter vinden (felles 2x2-matrise, bare translasjon per partikkel)
 let fc=null;for(let i=0;i<NP;i++)if(pt[i]<=T_CORE||pt[i]===T_NIT){fc=flameL.begin();fc.globalCompositeOperation='lighter';break}
 if(fc){const c=fc;const B0=c.getTransform(),wa=Math.atan2(FXS.wind.y,FXS.wind.x),ws=Math.hypot(FXS.wind.x,FXS.wind.y),sx=1+Math.min(.6,ws*.25),sy=.82,co=Math.cos(wa),si=Math.sin(wa),
  M0=co*sx,M1=si*sx,M2=-si*sy,M3=co*sy,ta=B0.a*M0+B0.c*M1,tb=B0.b*M0+B0.d*M1,tc=B0.a*M2+B0.c*M3,td=B0.b*M2+B0.d*M3;
 for(let i=0;i<NP;i++){const t=pt[i];if(t>T_CORE&&t!==T_NIT)continue;const z=pz[i],x=px[i]+(px[i]-cx)*z*K,y=py[i]+(py[i]-cy)*z*K,s=ps[i];if(x+s<v.x0-m||x-s>v.x1+m||y+s<v.y0-m||y-s>v.y1+m)continue;
  if(t===T_NIT){const age=1-pl[i]/pm[i],ri=Math.min(7,(age*8)|0),a=pa[i]*(age>.5?(1-age)*2:1);if(a<.01)continue;c.globalAlpha=a;const r=s*(1+age*.8);c.setTransform(B0);c.drawImage(nitSpr[ri],x-r,y-r,r*2,r*2);flameL.mark(x,y,r);continue}
  const age=1-pl[i]/pm[i],ri=t===T_CORE?Math.min(9,(age*4)|0):Math.min(9,(1.5+age*8.5)|0),a=pa[i]*(age<.1?age/.1:1)*(age>.6?(1-age)/.4:1)*flA;if(a<.01)continue;c.globalAlpha=a;const r=s*(t===T_CORE?1:1-age*.4);
  c.setTransform(ta,tb,tc,td,B0.a*x+B0.c*y+B0.e,B0.b*x+B0.d*y+B0.f);c.drawImage(flameSpr[ri],-r,-r,r*2,r*2);flameL.mark(x,y,r*1.75)}
 c.setTransform(B0);}
 if(fc)flameL.end(c,'lighter'); // gnister som linjer med spor (tre temperaturer)
 const nb=[0,0,0];for(let i=0;i<NP;i++){if(pt[i]!==T_SPARK)continue;const x=px[i];if(x<v.x0-m||x>v.x1+m||py[i]<v.y0-m||py[i]>v.y1+m)continue;const age=1-pl[i]/pm[i],b=age<.3?0:age<.65?1:2;sparkBuckets[b][nb[b]++]=i}
 const SC=['rgba(255,250,215,1)','rgba(255,190,80,.95)','rgba(255,110,40,.8)'],SW=[.09,.075,.06];c.lineCap='round';c.globalAlpha=1;
 for(let b=0;b<3;b++){if(!nb[b])continue;c.strokeStyle=SC[b];c.lineWidth=SW[b];c.beginPath();const B=sparkBuckets[b];
  for(let k=0;k<nb[b];k++){const i=B[k],z=pz[i],x=px[i]+(px[i]-cx)*z*K,y=py[i]+(py[i]-cy)*z*K,tl=.028;c.moveTo(x,y);c.lineTo(x-pvx[i]*tl,y-pvy[i]*tl-pvz[i]*tl*.3)}c.stroke()}
 if(nb[0]>0){c.globalAlpha=.5;for(let k=0;k<nb[0];k+=2){const i=sparkBuckets[0][k],z=pz[i],x=px[i]+(px[i]-cx)*z*K,y=py[i]+(py[i]-cy)*z*K;c.drawImage(hotSpr,x-.22,y-.22,.44,.44)}}
 for(let i=0;i<NP;i++){if(pt[i]!==T_STAR)continue;const z=pz[i],x=px[i]+(px[i]-cx)*z*K,y=py[i]+(py[i]-cy)*z*K;if(x<v.x0-m||x>v.x1+m||y<v.y0-m||y>v.y1+m)continue;
  const age=1-pl[i]/pm[i],tw=age>.6?(.5+.5*Math.sin(pl[i]*40+i)):1,a=pa[i]*(1-age*age)*tw;if(a<.02)continue;const r=ps[i]*(1-age*.5);c.globalAlpha=Math.min(1,a);c.drawImage(starSpr[pc[i]&7],x-r,y-r,r*2,r*2);
  if(age<.5){c.globalAlpha=a*.35;c.drawImage(starSpr[pc[i]&7],x-pvx[i]*.06-r*.6,y-pvy[i]*.06-pvz[i]*.02-r*.6,r*1.2,r*1.2)}}
 for(let i=0;i<NP;i++){if(pt[i]!==T_GLASS||pa[i]<=1)continue;pa[i]-=.08;const x=px[i],y=py[i];if(!W.inView(x,y,1))continue;c.globalAlpha=(pa[i]-1)*1.6;c.drawImage(hotSpr,x-.3,y-.3,.6,.6)}
 c.restore()}

/* =====================================================================
   DEKALER: chunk-canvaser (32 m, 8 px/m) + dynamiske vannpytter
   ===================================================================== */
const DCS=32,DPPM=8,DPX=DCS*DPPM,chunks=new Map();let MAXCH=56;let fadeIdx=0,fadeT=0;
function getChunk(ix,iy){MAXCH=W.track?84:56;if(ix<-2||iy<-2||ix>W.SIZE/DCS+2||iy>W.SIZE/DCS+2)return null;const k=(ix+10)*1000+(iy+10);let ch=chunks.get(k);
 if(!ch){if(chunks.size>=MAXCH)evictChunk();const cv=mk(DPX),x=cv.getContext('2d');x.setTransform(DPPM,0,0,DPPM,-ix*DCS*DPPM,-iy*DCS*DPPM);x.lineCap='round';x.lineJoin='round';ch={cv,x,ix,iy,used:FXS.frame,k,occ:new Uint8Array(64)};chunks.set(k,ch)}
 ch.used=FXS.frame;return ch}
function evictChunk(){let best=null;for(const ch of chunks.values()){if(W.inView((ch.ix+.5)*DCS,(ch.iy+.5)*DCS,DCS))continue;if(!best||ch.used<best.used)best=ch}if(!best)best=chunks.values().next().value;if(best){best.cv.width=1;chunks.delete(best.k)}}
// celler (4 m) med innhold per chunk: bare de tegnes (skalert drawImage av hele chunker koster mye ved programvare-raster)
function occMark(ch,x0,y0,x1,y1){const ox=ch.ix*DCS,oy=ch.iy*DCS,i0=Math.max(0,Math.floor((x0-ox)/4)),i1=Math.min(7,Math.floor((x1-ox)/4)),j0=Math.max(0,Math.floor((y0-oy)/4)),j1=Math.min(7,Math.floor((y1-oy)/4));
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)ch.occ[j*8+i]=1}
function chunksFor(x0,y0,x1,y1,fn,a,b,c2,d,e,f){const i0=Math.floor(x0/DCS),i1=Math.floor(x1/DCS),j0=Math.floor(y0/DCS),j1=Math.floor(y1/DCS);
 for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const ch=getChunk(i,j);if(ch){occMark(ch,x0,y0,x1,y1);fn(ch.x,a,b,c2,d,e,f)}}}
function _skid(g,x1,y1,x2,y2,w){g.lineWidth=w;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()}
function skid(x1,y1,x2,y2,width,alpha,col){if(!ok(x1)||!ok(y1)||!ok(x2)||!ok(y2))return;const dx=x2-x1,dy=y2-y1;if(dx*dx+dy*dy>36)return;width=width||.22;const a=cl(alpha==null?.35:alpha,0,1);if(a<.01)return;
 const cs=col||'#141414';const p=width;
 chunksFor(Math.min(x1,x2)-p,Math.min(y1,y2)-p,Math.max(x1,x2)+p,Math.max(y1,y2)+p,(g)=>{g.globalAlpha=a;g.strokeStyle=cs;g.globalCompositeOperation='source-over';_skid(g,x1,y1,x2,y2,width)})}
function stamp(spr,x,y,r,rot,alpha,op){chunksFor(x-r,y-r,x+r,y+r,(g)=>{g.save();g.globalAlpha=alpha;g.globalCompositeOperation=op||'source-over';g.translate(x,y);g.rotate(rot);g.drawImage(spr,-r,-r,r*2,r*2);g.restore()})}
function scorch(x,y,r){if(!ok(x)||!ok(y))return;r=cl(r||2,.3,30);stamp(scorchSpr[(R()*3)|0],x,y,r,R()*TAU,.9)}
function oil(x,y,r){if(!ok(x)||!ok(y))return;r=cl(r||1,.2,12);stamp(oilSpr[(R()*2)|0],x,y,r,R()*TAU,.85)}
function bakeBit(i){const x=px[i],y=py[i],s=ps[i],t=pt[i],ch=getChunk(Math.floor(x/DCS),Math.floor(y/DCS));if(!ch)return;occMark(ch,x-s,y-s,x+s,y+s);const g=ch.x;g.globalCompositeOperation='source-over';
 if(t===T_GLASS){g.globalAlpha=.75;g.fillStyle=pc[i]?'#9cc4dc':'#cfe6f5';g.fillRect(x-s*.4,y-s*.4,s*.8,s*.8);return}
 const co=Math.cos(pr[i])*s,si=Math.sin(pr[i])*s;g.globalAlpha=.92;g.fillStyle=pal[pc[i]].d;g.beginPath();g.moveTo(x+co-si*.55,y+si+co*.55);g.lineTo(x-co-si*.55,y-si+co*.55);g.lineTo(x-co+si*.55,y-si-co*.55);g.lineTo(x+co+si*.55,y+si-co*.55);g.closePath();g.fill()}
function fadeDecals(dt){fadeT+=dt;if(W.track&&fadeT<20)return;if(fadeT<1||!chunks.size)return;fadeT=0;const arr=[...chunks.values()];fadeIdx=(fadeIdx+1)%arr.length;const g=arr[fadeIdx].x;g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='destination-out';g.globalAlpha=.06;g.fillStyle='#000';g.fillRect(0,0,DPX,DPX);g.restore()}
// vannpytter (tørker)
const puddles=[],ripples=[];
function puddle(x,y,r,life){if(!ok(x)||!ok(y))return;for(const p of puddles){const d=Math.hypot(p.x-x,p.y-y);if(d<p.r*.9){p.r=Math.min(3.5,Math.sqrt(p.r*p.r+r*r*.35));p.life=Math.max(p.life,life||12);p.max=Math.max(p.max,p.life);return}}
 if(puddles.length>=90)puddles.shift();puddles.push({x,y,r,life:life||12,max:life||12,a:R()*TAU,e:.6+R()*.35})}
function drawDecals(c){const v=W.cam.view,i0=Math.floor(v.x0/DCS),i1=Math.floor(v.x1/DCS),j0=Math.floor(v.y0/DCS),j1=Math.floor(v.y1/DCS);c.save();c.globalAlpha=1;c.imageSmoothingEnabled=true;
 for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const ch=chunks.get((i+10)*1000+(j+10));if(ch){ch.used=FXS.frame;const o=ch.occ,X=i*DCS,Y=j*DCS,P=DPX/8;for(let r=0;r<8;r++){let q=0;while(q<8){if(!o[r*8+q]){q++;continue}const a=q;while(q<8&&o[r*8+q])q++;c.drawImage(ch.cv,a*P,r*P,(q-a)*P,P,X+a*4,Y+r*4,(q-a)*4,4)}}}}
 // regnpytter i veibanen
 const wet=W.weather?W.weather.wet||0:0;if(wet>.05){const g=5,B=W.B,hr=W.RW/2-.6;c.fillStyle='rgba(38,52,72,'+(wet*.38).toFixed(3)+')';c.beginPath();
  for(let gx=Math.floor(v.x0/g);gx<=Math.ceil(v.x1/g);gx++)for(let gy=Math.floor(v.y0/g);gy<=Math.ceil(v.y1/g);gy++){let h=Math.imul(gx*374761393+gy*668265263,1274126177);h=((h^(h>>>13))>>>0)/4294967296;if(h>.16)continue;
   const x=gx*g+h*30%g,y=gy*g+(h*71)%g,ax=Math.abs(x-Math.round(x/B)*B),ay=Math.abs(y-Math.round(y/B)*B);if(ax>hr&&ay>hr)continue;const r=(.6+h*9)*Math.min(1,wet*1.4);c.moveTo(x+r,y);c.ellipse(x,y,r,r*.55,h*20,0,TAU)}c.fill()}
 // dynamiske vannpytter
 if(ripples.length){c.lineWidth=.12;for(let i=ripples.length-1;i>=0;i--){const q=ripples[i];q.t+=1/60;if(q.t>q.life){ripples.splice(i,1);continue}if(!W.inView(q.x,q.y,8))continue;const k=q.t/q.life,r=q.r+q.s*E.outCubic(k)*1.7;c.globalAlpha=(1-k)*.6;c.strokeStyle='#d8ecff';c.beginPath();c.ellipse(q.x,q.y,r,r*.8,0,0,TAU);c.stroke();if(r>1){c.globalAlpha=(1-k)*.3;c.beginPath();c.ellipse(q.x,q.y,r*.6,r*.48,0,0,TAU);c.stroke()}}c.globalAlpha=1}
 for(const p of puddles){if(!W.inView(p.x,p.y,p.r+1))continue;const a=Math.min(1,p.life/p.max*1.6);c.globalAlpha=a*.5;c.fillStyle='#283a4e';c.beginPath();c.ellipse(p.x,p.y,p.r,p.r*p.e,p.a,0,TAU);c.fill();
  c.globalAlpha=a*.22;c.fillStyle='#c8dcf0';c.beginPath();c.ellipse(p.x-p.r*.2,p.y-p.r*.15,p.r*.45,p.r*.18,p.a,0,TAU);c.fill()}
 c.restore()}

/* =====================================================================
   FLAMMER, EKSPLOSJONER, RØYKSØYLER
   ===================================================================== */
const fires=[],booms=[],plumes=[],MAXF=160;let lampSpots=[],lampProps=false,lampChk=0;
function fire(x,y,size){const f={x:ok(x)?x:0,y:ok(y)?y:0,size:ok(size)?size:1,alive:ok(x)&&ok(y),h:null,smoke:1,ttl:0,t:0,_ef:0,_ee:0,_es:0,_ec:0,_z:0,_zc:0,seed:R()*100};
 if(!f.alive)return f;fires.push(f);if(fires.length>MAXF){const o=fires.shift();o.alive=false}return f}
function fireBaseZ(f){if(f.h!=null)return f.h;const b=W.buildingAt(f.x,f.y,0);return b?(b.ruined?1.2:b.hgt):0}
function updFires(dt){for(let i=fires.length-1;i>=0;i--){const f=fires[i];if(f.ttl>0){f.ttl-=dt;if(f.ttl<=0)f.alive=false}if(!f.alive||!(f.size>0)||!ok(f.x)||!ok(f.y)){fires.splice(i,1);continue}
  f.t+=dt;const s=Math.min(f.size,14);const fl=.82+.18*Math.sin(f.t*17+f.seed)*Math.sin(f.t*6.3+f.seed*2);
  if(W.inView(f.x,f.y,40+s*4))W.light(f.x,f.y,4+s*4.5,'#ff9548',Math.min(1.25,.75+s*.1)*fl,{bloom:1,fire:s});
  if(dt<=0)continue;f._zc-=dt;if(f._zc<=0){f._zc=1.5;f._z=fireBaseZ(f)}
  const vis=W.inView(f.x,f.y,6+s*3),visS=vis||W.inView(f.x,f.y,40+s*4);if(!visS)continue;
  const bz=f._z,area=s*(s>3?.7:.45),bud=budget(),lod=bud>.8?.4:bud>.6?.7:1;
  if(vis){f._ef+=dt*Math.min(150,17*Math.pow(s,1.2))*lod;while(f._ef>=1){f._ef--;const a=R()*TAU,r=Math.sqrt(R())*area;
    emit(T_FLAME,f.x+Math.cos(a)*r,f.y+Math.sin(a)*r,bz+R()*.3,FXS.wind.x*.2+gauss()*.6,FXS.wind.y*.2+gauss()*.6,(1.2+R()*1.6)*Math.sqrt(s),.45+R()*.45,(.36+R()*.3)*Math.pow(s,.72),-.14,0,.4+R()*.25)}
   f._ec+=dt*Math.min(40,7*s)*lod;while(f._ec>=1){f._ec--;const a=R()*TAU,r=Math.sqrt(R())*area*.6;emit(T_CORE,f.x+Math.cos(a)*r,f.y+Math.sin(a)*r,bz,gauss()*.3,gauss()*.3,.6+R(),.18+R()*.2,(.2+R()*.16)*Math.pow(s,.6),.2,0,.45)}
   f._ee+=dt*Math.min(30,3.5*s)*lod;while(f._ee>=1){f._ee--;emit(T_EMBER,f.x+gauss()*area,f.y+gauss()*area,bz+s*.4,gauss()*1.5,gauss()*1.5,2.5+R()*3.5,1.2+R()*1.8,.04+R()*.04,0,0,1)}}
  f._es+=dt*Math.min(40,4.5*Math.pow(s,1.1))*f.smoke*lod;while(f._es>=1){f._es--;const sh=5+((R()*3)|0);
   emit(T_SMOKE,f.x+gauss()*area,f.y+gauss()*area,bz+s*.9,FXS.wind.x*.5+gauss()*.4,FXS.wind.y*.5+gauss()*.4,1.6+R()*1.4,3.5+R()*3.5,(.55+R()*.35)*Math.pow(s,.7),.6+R()*.5,Math.min(7,sh),.6)}}}
function explosion(x,y,power){if(!ok(x)||!ok(y))return;power=cl(ok(power)?power:1,.15,6);const Rr=2.2+2.1*power;
 booms.push({x,y,t:0,p:power,R:Rr,rot:R()*TAU});if(booms.length>14)booms.shift();
 const d=Math.hypot(x-W.cam.x,y-W.cam.y),k=cl(1-d/(50+35*power),0,1);
 if(k>0){E.shake(Math.min(.95,(.16+.24*power)*k));if(d<30+12*power)E.flash('#ffe8c4',Math.min(.42,.13*power*k));if(power>=.9&&k>.35)E.stop(Math.min(.11,.03+.025*power)*k);E.vib(Math.round(20+35*Math.min(3,power)*k))}
 scorch(x,y,Rr*.85);if(power>.6&&R()<.6)oil(x+gauss()*Rr*.3,y+gauss()*Rr*.3,Rr*.3);
 plumes.push({x,y,t:0,dur:5+3*power,rate:5+4*power,size:Rr*.32,acc:0});if(plumes.length>18)plumes.shift();
 if(!W.inView(x,y,Rr*3+25))return;
 const n=Math.round(20+18*power),ws=Math.sqrt(power);
 for(let i=0;i<n;i++){const a=R()*TAU,sp=(3+R()*9)*ws,r=R()*Rr*.25;emit(T_FLAME,x+Math.cos(a)*r,y+Math.sin(a)*r,.3+R(),Math.cos(a)*sp,Math.sin(a)*sp,(2+R()*6)*ws,.55+R()*.6,Rr*(.28+R()*.25),Rr*.25,0,.85)}
 for(let i=0;i<8+6*power;i++){const a=R()*TAU,sp=R()*4*ws;emit(T_CORE,x+gauss()*.5,y+gauss()*.5,.5,Math.cos(a)*sp,Math.sin(a)*sp,1+R()*3,.25+R()*.25,Rr*(.25+R()*.2),Rr*.6,0,1)}
 for(let i=0;i<14*power+10;i++){const a=R()*TAU,sp=(8+R()*22)*ws;emit(T_SPARK,x,y,.5+R(),Math.cos(a)*sp,Math.sin(a)*sp,2+R()*8,.5+R()*.8,.05,0,0,1)}
 for(let i=0;i<12*power+6;i++){const a=R()*TAU,sp=(2+R()*6)*ws;emit(T_EMBER,x+gauss(),y+gauss(),1+R()*2,Math.cos(a)*sp,Math.sin(a)*sp,3+R()*6,1.5+R()*2.5,.05+R()*.05,0,0,1)}
 const dc=[palette('#2b2724'),palette('#4a4440'),palette('#6b6158')];
 for(let i=0;i<Math.min(40,10+9*power);i++){const a=R()*TAU,sp=(5+R()*16)*ws;emit(T_DEBRIS,x+gauss(),y+gauss(),.6,Math.cos(a)*sp,Math.sin(a)*sp,3+R()*9,4+R()*3,.1+R()*.22*ws,0,dc[(R()*3)|0],1)}
 // røyk som henger igjen + støvring langs bakken
 for(let i=0;i<Math.round(14+12*power);i++){const a=R()*TAU,sp=R()*5*ws;emit(T_SMOKE,x+gauss()*Rr*.4,y+gauss()*Rr*.4,1+R()*3,Math.cos(a)*sp,Math.sin(a)*sp,2+R()*3,6+R()*6,Rr*(.3+R()*.25),.5+R()*.4,5+((R()*3)|0),.5)}
 for(let i=0;i<Math.round(18+10*power);i++){const a=i/(18+10*power)*TAU+R()*.2,sp=(9+R()*6)*ws;emit(T_DUST,x+Math.cos(a)*Rr*.4,y+Math.sin(a)*Rr*.4,0,Math.cos(a)*sp,Math.sin(a)*sp,0,1+R()*.8,.8+R()*.6,1.6,0,.45)}}
function updBooms(dt){for(let i=booms.length-1;i>=0;i--){const b=booms[i];b.t+=dt;if(b.t>1.4){booms.splice(i,1);continue}const k=1-b.t/1.4;
  W.light(b.x,b.y,b.R*(b.t<.15?7:5)*(.4+.6*k),b.t<.12?'#fff0d0':'#ff9a48',Math.min(1.4,1.6*k*k+.15),{bloom:1})}
 for(let i=plumes.length-1;i>=0;i--){const p=plumes[i];p.t+=dt;if(p.t>p.dur){plumes.splice(i,1);continue}if(dt<=0||!W.inView(p.x,p.y,50))continue;const k=1-p.t/p.dur;p.acc+=dt*p.rate*k;
  while(p.acc>=1){p.acc--;emit(T_SMOKE,p.x+gauss()*p.size,p.y+gauss()*p.size,.5+R(),FXS.wind.x*.4+gauss()*.5,FXS.wind.y*.4+gauss()*.5,1.5+R()*2,5+R()*5,p.size*(.9+R()*.6),.6+R()*.4,k>.4?7:5,.45*Math.min(1,k*2+.2))}}}
function drawBooms(c){if(!booms.length)return;c.save();c.globalCompositeOperation='lighter';
 for(const b of booms){if(!W.inView(b.x,b.y,b.R*4))continue;const t=b.t;
  if(t<.22){const k=1-t/.22;c.globalAlpha=k;const r=b.R*(1.4+2.4*E.outCubic(t/.22));c.drawImage(hotSpr,b.x-r,b.y-r,r*2,r*2);c.globalAlpha=k*.7;c.drawImage(orangeSpr,b.x-r*1.6,b.y-r*1.6,r*3.2,r*3.2)}
  if(t<.55){const k=t/.55,r=b.R*(.4+1.9*E.outCubic(k));c.globalAlpha=(1-k)*(1-k)*.55;c.strokeStyle='rgba(255,240,215,1)';c.lineWidth=.15+.3*b.p*(1-k);c.beginPath();c.arc(b.x,b.y,r,0,TAU);c.stroke();
   c.globalAlpha=(1-k)*(1-k)*.14;c.lineWidth=1.1*b.p*(1-k)+.2;c.strokeStyle='rgba(255,200,140,1)';c.beginPath();c.arc(b.x,b.y,r*.94,0,TAU);c.stroke()}
  if(t<1){const k=1-t;c.globalAlpha=k*k*.6;const r=b.R*1.3;c.drawImage(orangeSpr,b.x-r,b.y-r,r*2,r*2)}}
 c.restore()}

/* =====================================================================
   RACINGEFFEKTER: eksosrør, raketter (fyrverkeri), korte lysblink, hendelser
   ===================================================================== */
const _ex1=[{x:0,y:0}],_ex2=[{x:0,y:0},{x:0,y:0}];
function exhaustsOf(veh){if(veh.exhausts&&veh.exhausts.length)return veh.exhausts;const hl=(veh.len||4.4)/2,hw=(veh.wid||1.9)/2;
 if(veh.car&&veh.car.exhaust===1||veh.len>7){_ex1[0].x=-hl-.05;_ex1[0].y=hw*.5;return _ex1}_ex2[0].x=-hl-.05;_ex2[0].y=-hw*.42;_ex2[1].x=-hl-.05;_ex2[1].y=hw*.42;return _ex2}
const rockets=[],flashes=[],rings=[],jets=[];let jetN=0;
function jet(x,y,a,len,wid,kind,alpha){if(jetN>=40)return;let j=jets[jetN];if(!j){j={};jets[jetN]=j}j.x=x;j.y=y;j.a=a;j.l=len;j.w=wid;j.k=kind;j.al=alpha==null?1:alpha;jetN++}
const bfire=[];
function drawJets(c){if(!jetN&&!bfire.length)return;c.save();c.globalCompositeOperation='lighter';const B=c.getTransform();
 for(let i=0;i<bfire.length;i++){const b=bfire[i];const k=1-b.t/b.d;jet(b.x,b.y,b.a,b.l*(.6+.4*k),b.w,1,k)}
 for(let i=0;i<jetN;i++){const j=jets[i];if(!W.inView(j.x,j.y,j.l+1))continue;c.setTransform(B);c.translate(j.x,j.y);c.rotate(j.a);const fl=.85+.15*Math.sin(W.t*90+i*1.7),L=j.l*fl,w=j.w;
  if(j.k===0){c.globalAlpha=.4*j.al;c.drawImage(nitSpr[7],L*.35,-w*1.1,L*1.0,w*2.2);c.globalAlpha=.75*j.al;c.drawImage(nitSpr[4],-L*.1,-w*1.05,L*1.1,w*2.1);c.globalAlpha=.7*j.al;c.drawImage(nitSpr[2],-L*.06,-w*.6,L*.65,w*1.2);c.globalAlpha=.55*j.al;c.drawImage(nitSpr[0],-w*.3,-w*.3,w*.6,w*.6)}
  else{c.globalAlpha=.8*j.al;c.drawImage(flameSpr[5],-L*.1,-w*1.3,L*1.15,w*2.6);c.globalAlpha=j.al;c.drawImage(flameSpr[2],-L*.05,-w*.7,L*.7,w*1.4);c.drawImage(flameSpr[0],-w*.5,-w*.5,w,w)}}
 c.restore();jetN=0}
function updRockets(dt){if(dt<=0)return;for(let i=rockets.length-1;i>=0;i--){const r=rockets[i];if(r.delay>0){r.delay-=dt;continue}r.t+=dt;
  r.vz-=9.8*dt*.9;r.x+=r.vx*dt;r.y+=r.vy*dt;r.z+=r.vz*dt;
  emit(T_SPARK,r.x,r.y,r.z,gauss()*1.5,gauss()*1.5,-2-R()*2,.35+R()*.3,.05,0,0,1);if(R()<.5)emit(T_SMOKE,r.x,r.y,r.z,gauss()*.3,gauss()*.3,0,1.2,.25,.5,1,.18);
  if(r.vz<=2||r.t>2.4){rockets.splice(i,1);burst(r)}}}
function burst(r){const n=r.kind===2?90:70,sp0=r.kind===1?9:12;flashes.push({x:r.x,y:r.y,z:r.z,t:0,d:.5,r:30,c:STAR_COL[r.col],flare:1.2});
 W.event('firework',r.x,r.y,60,{z:r.z});
 if(budget()>.85)return;for(let i=0;i<n;i++){const u=R()*2-1,th=R()*TAU,q=Math.sqrt(1-u*u),sp=sp0*(r.kind===1?(.9+R()*.15):(.5+R()*.6)),c=r.kind===2&&i&1?r.col2:r.col;
  emit(T_STAR,r.x,r.y,r.z,Math.cos(th)*q*sp,Math.sin(th)*q*sp,u*sp+2,1.3+R()*1.1,.28+R()*.2,0,c,1)}
 for(let i=0;i<14;i++)emit(T_SMOKE,r.x+gauss()*3,r.y+gauss()*3,r.z,gauss(),gauss(),0,3+R()*2,1.2+R(),.6,1,.12)}
// grus/gress-støv bak racere som kjører utenfor asfalten (billig: bare racere i bildet)
function autoDust(dt){if(dt<=0||!W.groundAt)return;const L=W.racers||W.vehicles;for(let i=0;i<L.length&&i<14;i++){const v=L[i];if(!v||!v.body||v._dead||v.wrecked||(v.z||0)>.2||!W.inView(v.x,v.y,8))continue;let sp=0;try{const lv=v.body.getLinearVelocity();sp=Math.hypot(lv.x,lv.y)}catch(_){continue}
  if(sp<5||R()>dt*Math.min(14,sp*.5))continue;const g=W.groundAt(v.x,v.y);if(g!=='grass'&&g!=='lot')continue;const a=v.a||0,s=R()<.5?-1:1,bx=v.x-Math.cos(a)*(v.len||4.4)*.4-Math.sin(a)*(v.wid||1.9)*.4*s,by=v.y-Math.sin(a)*(v.len||4.4)*.4+Math.cos(a)*(v.wid||1.9)*.4*s;
  W.fx.gravel(bx,by,-Math.cos(a)*sp*.15,-Math.sin(a)*sp*.15,g==='grass'?2:4)}}
/* FIKS2-FX: ved høy fart – svake dekkspor når bilen ligger i en sving (lett skrens), gnister fra understellet over ~165 km/t og mer med nitro */
function speedFx(dt){if(dt<=0||!W.racers||!W.racers.length)return;const P=W.player;let n=0;
 for(const v of W.racers){if(!v||v._dead||!v.body||v.wrecked||(v.z||0)>.15||v.inWater)continue;if(!W.inView(v.x,v.y,6))continue;if(++n>8)break;let vx=0,vy=0;try{const lv=v.body.getLinearVelocity();vx=lv.x;vy=lv.y}catch(_){continue}
  const sp=Math.hypot(vx,vy);
  // FIKS3-FX: eksosrøyk ved full gass (mest i lav/middels fart når bilen drar) og gnister når bunnen tar i etter hopp (v._botT settes ved 'land')
  {const a=v.a||0,co=Math.cos(a),si=Math.sin(a),mine=v===(P&&P.veh),th=+v.throttle||0;
   if(th>.85&&(v.rpm||0)>.45&&sp>2){const rate=(mine?22:7)*(1-.6*cl((sp-35)/20,0,1))*(W.render&&W.render.quality==='lav'?.6:1);if(R()<dt*rate){const ex=exhaustsOf(v),e=ex[(R()*ex.length)|0],x=v.x+co*e.x-si*e.y,y=v.y+si*e.x+co*e.y;
     const dk=sp<15?.75:(v.rpm||0)>.8?.5:.3;W.fx.exhaust(x,y,-co*(2+R()*2)+vx*.55,-si*(2+R()*2)+vy*.55,dk);if(mine&&sp<20)W.fx.exhaust(x-co*.3,y-si*.3,-co*(1+R()*2)+vx*.5,-si*(1+R()*2)+vy*.5,dk)}}
   if(v._botT>0){v._botT-=dt;const k=v._botK||1,len0=v.len||4.4;if(R()<dt*60){const x=v.x-co*len0*(R()*.5-.1)+gauss()*.3,y=v.y-si*len0*(R()*.5-.1)+gauss()*.3;
     for(let i=0;i<4+((k*5)|0);i++){const f=.35+R()*.5;emit(T_SPARK,x,y,.06,vx*f+gauss()*2.5-si*gauss()*2,vy*f+gauss()*2.5+co*gauss()*2,.4+R()*1.6,.2+R()*.35,.045,0,0,1)}
     W.light(x,y,6+k*3,'#ffb050',.9*k,{day:.8})}}}
  if(sp<28){v._hsW=null;continue}const a=v.a||0,co=Math.cos(a),si=Math.sin(a),lat=Math.abs(-si*vx+co*vy),len=v.len||4.4,wid=v.wid||1.9;
  // dekkspor: sideglidning > ~1 m/s i fart gir et svakt gummispor fra bakhjulene
  const tk=cl((lat-.8)/3,0,1)*cl((sp-28)/20,0,1);const W0=v._hsW||(v._hsW=[null,null]);
  for(let s2=0;s2<2;s2++){const sd=s2?1:-1,x=v.x-co*len*.32-si*sd*wid*.42,y=v.y-si*len*.32+co*sd*wid*.42,o=W0[s2];if(tk>.05&&o&&(x-o.x)*(x-o.x)+(y-o.y)*(y-o.y)<9)skid(o.x,o.y,x,y,.2,.07+.16*tk);W0[s2]={x,y}}
  // gnister fra understellet (bunnplata tar asfalten i dumper/skjøter), mest med nitro
  const sk=cl((sp-44)/14,0,1)+(v.nitroOn&&sp>30?.6:0);if(sk>0&&R()<dt*(1.2+sk*5)*(v===(P&&P.veh)?1.4:.6)){const x=v.x-co*len*(.1+R()*.35)+gauss()*.3,y=v.y-si*len*(.1+R()*.35)+gauss()*.3;
   for(let i=0;i<3+((sk*5)|0);i++){const s3=(.45+R()*.5)*sp;emit(T_SPARK,x,y,.08,vx*.25-co*s3*.35+gauss()*3,vy*.25-si*s3*.35+gauss()*3,.6+R()*1.5,.18+R()*.3,.04,0,0,1)}}}}
function updFlashes(dt){for(let i=bfire.length-1;i>=0;i--){const b=bfire[i];b.t+=dt;if(b.t>b.d)bfire.splice(i,1)}for(let i=flashes.length-1;i>=0;i--){const f=flashes[i];f.t+=dt;if(f.t>f.d){flashes.splice(i,1);continue}const k=1-f.t/f.d;
  let x=f.x,y=f.y;if(f.z){x+= (x-W.cam.x)*f.z*W.PERS;y+=(y-W.cam.y)*f.z*W.PERS}W.light(x,y,f.r*(.6+.4*k),f.c,1.3*k,{bloom:1,day:.9,flare:f.flare?f.flare*k:.4*k})}
 for(let i=rings.length-1;i>=0;i--){const g=rings[i];g.t+=dt;if(g.t>g.d)rings.splice(i,1)}}
function drawRings(c){if(!rings.length)return;c.save();c.globalCompositeOperation='lighter';for(const g of rings){if(!W.inView(g.x,g.y,g.R))continue;const k=g.t/g.d,r=g.R*E.outCubic(k);c.globalAlpha=(1-k)*(1-k)*.8;c.strokeStyle=g.c;c.lineWidth=g.w*(1-k)+.05;c.beginPath();c.arc(g.x,g.y,r,0,TAU);c.stroke()}c.restore()}
const seenEv=new WeakSet();
function onEvents(){const P=W.player;for(const e of W.events){if(seenEv.has(e))continue;seenEv.add(e);const t=e.type;
 if(t==='nitro_on'){const v=e.veh||(P&&P.veh);if(v&&ok(v.x)){const a=v.a||0;rings.push({x:v.x-Math.cos(a)*(v.len||4.4)*.6,y:v.y-Math.sin(a)*(v.len||4.4)*.6,t:0,d:.45,R:7,w:.6,c:'rgba(120,190,255,1)'});flashes.push({x:v.x-Math.cos(a)*3,y:v.y-Math.sin(a)*3,t:0,d:.25,r:14,c:'#7ab8ff',flare:1});
   if(W.render&&v===(P&&P.veh))W.render.blurBoost(.7,.5)}}
 else if(t==='land'){const v=e.veh;if(v&&ok(v.x)){const imp=+e.imp||1,k=cl(imp>20?imp/40:imp,0,2);W.fx.dust(v.x,v.y,Math.round(6+k*8));rings.push({x:v.x,y:v.y,t:0,d:.4,R:4+k*2,w:.35,c:'rgba(230,220,200,.8)'});
   if(k>.6){const a=v.a||0;W.fx.sparks(v.x-Math.cos(a)*1.5,v.y-Math.sin(a)*1.5,-Math.cos(a)*6,-Math.sin(a)*6,Math.round(6+k*6))}
   // FIKS3-FX: bunnen tar i ved landing → gnistregn fra understellet i 0,2–0,45 s, med skrapemerke og oransje lys
   if(k>.45){v._botT=.2+.25*Math.min(1,k);v._botK=Math.min(1.6,k);const a=v.a||0,co=Math.cos(a),si=Math.sin(a);let vx=0,vy=0;try{const lv=v.body.getLinearVelocity();vx=lv.x;vy=lv.y}catch(_){}
    const sx=v.x-co*.6,sy=v.y-si*.6;skid(sx,sy,sx+vx*.1,sy+vy*.1,.35,.35);flashes.push({x:sx,y:sy,t:0,d:.18,r:7,c:'#ffb35a'})}}}
 else if(t==='crash'){const imp=+e.imp||0;if(imp>9000&&ok(e.x))flashes.push({x:e.x,y:e.y,t:0,d:.1,r:6+Math.min(10,imp/4000),c:'#fff2d8'})}
 else if(t==='backfire'){if(e.veh)W.fx.backfire(e.veh,e.big)}
 else if(t==='finish'&&!W.race){const v=e.veh,mine=v&&P&&v===P.veh;if(mine||(e.pos!=null&&e.pos<=1)){const x=ok(e.x)?e.x:(v?v.x:W.cam.x),y=ok(e.y)?e.y:(v?v.y:W.cam.y);W.fx.fireworks(x+gauss()*10,y-8+gauss()*6,mine&&e.pos<=3?9:5)}}
 else if(t==='podium'&&!W.race){W.fx.confetti(220);W.fx.fireworks(W.cam.x,W.cam.y-10,8)}}}

/* =====================================================================
   OFFENTLIG API: W.fx
   ===================================================================== */
const inV=(x,y,r)=>ok(x)&&ok(y)&&W.inView(x,y,r);
W.fx={
 explosion,fire,scorch,oil,skid,
 smoke(x,y,amount,col){if(!inV(x,y,45))return;let n=amount==null?1:+amount;if(!(n>0))return;n=Math.min(n,30);if(budget()>.85)n*=.4;let cnt=n|0;if(R()<n-cnt)cnt++;const sh=shadeOf(col,3);
  for(let i=0;i<cnt;i++)emit(T_SMOKE,x+gauss()*.3,y+gauss()*.3,.3+R()*.4,FXS.wind.x*.3+gauss()*.5,FXS.wind.y*.3+gauss()*.5,.8+R()*1.2,2.4+R()*2.6,.35+R()*.3,.75+R()*.5,sh,sh<2?.3:.38)},
 sparks(x,y,dx,dy,n){if(!inV(x,y,15))return;n=cl(n==null?8:n|0,0,70);if(budget()>.85)n=n>>1;dx=+dx||0;dy=+dy||0;let s=Math.hypot(dx,dy),a0;if(s<.01){a0=null;s=10}else{a0=Math.atan2(dy,dx);if(s<=1.5)s=13}
  for(let i=0;i<n;i++){const a=a0==null?R()*TAU:a0+(R()-.5)*1.2,sp=s*(.35+R()*.9);emit(T_SPARK,x,y,.25+R()*.4,Math.cos(a)*sp,Math.sin(a)*sp,.5+R()*3.5,.25+R()*.5,.05,0,0,1)}},
 debris(x,y,col,n,size){if(!inV(x,y,15))return;n=cl(n==null?6:n|0,0,50);const ci=palette(col),sz=cl(size||.22,.03,1.5);
  for(let i=0;i<n;i++){const a=R()*TAU,sp=1.5+R()*6;emit(T_DEBRIS,x+gauss()*.3,y+gauss()*.3,.3+R()*.4,Math.cos(a)*sp,Math.sin(a)*sp,1.5+R()*4,3+R()*2,sz*(.5+R()*.8),0,ci,1)}},
 glass(x,y,n){if(!inV(x,y,15))return;n=cl(n==null?10:n|0,0,60);for(let i=0;i<n;i++){const a=R()*TAU,sp=1+R()*6;emit(T_GLASS,x+gauss()*.3,y+gauss()*.3,.4+R()*.5,Math.cos(a)*sp,Math.sin(a)*sp,1+R()*3.5,3,.05+R()*.11,0,R()<.4?1:0,1.6)}},
 water(x,y,dx,dy,amount){if(!inV(x,y,15))return;let n=amount==null?4:+amount;n=Math.min(40,n);if(budget()>.8)n*=.5;let cnt=n|0;if(R()<n-cnt)cnt++;dx=+dx||0;dy=+dy||0;let s=Math.hypot(dx,dy);const ux=s>0?dx/s:0,uy=s>0?dy/s:0;if(s>0&&s<1.5)s=6;
  for(let i=0;i<cnt;i++){const sp=s*(.6+R()*.6),sx=gauss()*1.2,sy=gauss()*1.2;emit(T_WATER,x,y,.4+R()*.3,ux*sp+sx-uy*gauss()*sp*.15,uy*sp+sy+ux*gauss()*sp*.15,3+R()*4.5,1.6,.07+R()*.08,0,0,1)}
  if(R()<.35)emit(T_MIST,x+ux*s*.25,y+uy*s*.25,.8,ux*s*.4+gauss(),uy*s*.4+gauss(),.5,.8+R()*.6,.4+R()*.3,1.4,0,.3)},
 dust(x,y,n){if(!inV(x,y,15))return;n=cl(n==null?4:n|0,0,30);if(budget()>.7)n=n>>1;for(let i=0;i<n;i++){const a=R()*TAU,sp=.5+R()*2;emit(T_DUST,x+gauss()*.4,y+gauss()*.4,0,Math.cos(a)*sp,Math.sin(a)*sp,.2,.8+R()*1,.3+R()*.35,1.1,0,.38)}},
 exhaust(x,y,dx,dy,dark){if(!inV(x,y,6))return;const b=budget();if(b>.6&&R()<b)return;const dk=typeof dark==='number'?cl(dark,0,1):dark?1:0,sh=dk>0?Math.round(2+dk*5):1;
  emit(T_EXH,x,y,.25,(+dx||0)+gauss()*.3,(+dy||0)+gauss()*.3,.2,.45+R()*.4+dk*.6,.12+R()*.08+dk*.12,.7+dk*.6,sh,.2+dk*.3)},
 puddle(x,y,r,life){puddle(x,y,r||1,life||20)},
 // --- ødeleggelse (runde 2) ---
 concrete(x,y,n,z,kind){if(!inV(x,y,25))return;n=cl(n==null?6:n|0,0,40);if(budget()>.6)n=n>>1;if(cdN>260)n=n>>1;if(cdN>420)n=Math.min(n,1);const k=kind==null?0:kind|0,z0=ok(z)?z:.2;
  for(let i=0;i<n;i++){const a=R()*TAU,sp=.8+R()*3.5;cdN++;emit(T_CDUST,x+gauss()*.6,y+gauss()*.6,z0+R()*.6,Math.cos(a)*sp,Math.sin(a)*sp,.2+R()*.5,2.5+R()*3,.5+R()*.8,.8+R()*.8,k,.5)}
  const ci=palette(k===1?'#d9d2c2':k===2?'#6e5a40':'#8d8a84'),cj=palette(k===1?'#bdb4a2':k===2?'#4e4030':'#a9a59c');
  for(let i=0;i<Math.min(budget()>.5?3:7,n);i++){const a=R()*TAU,sp=1.5+R()*5;emit(T_DEBRIS,x+gauss()*.4,y+gauss()*.4,z0+R()*.8,Math.cos(a)*sp,Math.sin(a)*sp,1+R()*4,3+R()*2,.06+R()*.2,0,i&1?ci:cj,1)}},
 plaster(x,y,n,z){W.fx.concrete(x,y,n,z,1)},
 dirt(x,y,n){W.fx.concrete(x,y,n,.1,2)},
 dustCloud(x,y,r,amount,kind){if(!inV(x,y,(r||4)+40))return;r=cl(ok(r)?r:4,.5,40);let n=cl(ok(amount)?amount|0:20,0,55);if(budget()>.6)n=n>>1;if(cdN>300)n=n>>1;cdN+=n;const k=kind==null?0:kind|0;
  for(let i=0;i<n;i++){const a=R()*TAU,u=Math.sqrt(R()),rr=u*r,sp=(1.5+R()*4)*(u*.8+.3);emit(T_CDUST,x+Math.cos(a)*rr,y+Math.sin(a)*rr,.3+R()*Math.min(8,r*.35),Math.cos(a)*sp,Math.sin(a)*sp,.2+R()*.8,4+R()*5,cl(r*(.1+R()*.14),.8,4.5),.4+R()*.6,k,.55)}},
 splinters(x,y,dx,dy,n){if(!inV(x,y,15))return;n=cl(n==null?10:n|0,0,40);dx=+dx||0;dy=+dy||0;const s=Math.hypot(dx,dy),a0=s>.01?Math.atan2(dy,dx):null,c1=palette('#c9a66b'),c2=palette('#7a5232'),c3=palette('#e0c590');
  for(let i=0;i<n;i++){const a=a0==null?R()*TAU:a0+(R()-.5)*1.6,sp=(2+R()*7)*(a0==null?1:1.3);const j=emit(T_DEBRIS,x+gauss()*.3,y+gauss()*.3,.3+R()*1.2,Math.cos(a)*sp,Math.sin(a)*sp,1.5+R()*4,3+R()*2,.05+R()*.16,0,i%3===0?c1:i%3===1?c2:c3,1);if(j>=0)pvr[j]*=2.2}},
 glassRain(x,y,z,n){if(!inV(x,y,25))return;n=cl(n==null?14:n|0,0,40);if(budget()>.5)n=n>>1;const z0=cl(ok(z)?z:6,.3,70),life=2.2+Math.sqrt(z0/4);
  for(let i=0;i<n;i++){const a=R()*TAU,sp=.4+R()*3;emit(T_GLASS,x+gauss()*.6,y+gauss()*.6,z0*(.6+R()*.4),Math.cos(a)*sp,Math.sin(a)*sp,R()*1.5,life,.05+R()*.12,0,R()<.4?1:0,1.6)}},
 splash(x,y,size){if(!inV(x,y,25))return;size=cl(ok(size)?size:1,.2,6);const n=Math.min(70,Math.round(8+size*20)),q=Math.sqrt(size);
  for(let i=0;i<n;i++){const a=R()*TAU,sp=(.6+R()*3.2)*q;emit(T_WATER,x+gauss()*q*.5,y+gauss()*q*.5,.1+R()*.4,Math.cos(a)*sp,Math.sin(a)*sp,(3+R()*6)*q,2.4,.08+R()*.12,0,0,1)}
  for(let i=0;i<Math.round(3+size*3);i++){const a=R()*TAU;emit(T_MIST,x+gauss()*q,y+gauss()*q,.5+R()*q,Math.cos(a)*q*1.5,Math.sin(a)*q*1.5,.6,1+R()*1.2,.6*q+R()*.5,1.4,0,.4)}
  ripples.push({x,y,r:.3*q,s:1.2+q*1.6,t:0,life:1.4+size*.5});if(ripples.length>30)ripples.shift()},
 geyser(x,y,k){if(!inV(x,y,20))return;k=cl(ok(k)?k:1,0,1.5);const n=(R()<1.1*k?1:0)+(R()<.3*k&&budget()<.5?1:0);for(let i=0;i<n;i++)emit(T_WATER,x+gauss()*.3,y+gauss()*.3,.3,gauss()*1.6,gauss()*1.6,(9+R()*5)*k,2.6,.09+R()*.1,0,0,1);if(R()<.4*k)emit(T_MIST,x+gauss(),y+gauss(),2+R()*6*k,FXS.wind.x*.5,FXS.wind.y*.5,.4,1.2+R(),.8+R()*.6,1.2,0,.3)},
 bubbles(x,y,n){if(!inV(x,y,15))return;n=cl(n==null?2:n|0,0,10);for(let i=0;i<n;i++)emit(T_WATER,x+gauss()*.6,y+gauss()*.6,.05,gauss()*.3,gauss()*.3,1.2+R()*1.4,.5,.06+R()*.06,0,0,1);if(R()<.3){ripples.push({x:x+gauss()*.5,y:y+gauss()*.5,r:.1,s:.8,t:0,life:.9});if(ripples.length>30)ripples.shift()}},
 // --- racing (runde 3) ---
 tireSmoke(x,y,amount,col){if(!inV(x,y,30))return;let n=amount==null?1:+amount;if(!(n>0))return;n=Math.min(n,4)*1.6;const b=budget();if(b>.75)n*=.35;else if(b>.55)n*=.65;
  let cnt=n|0;if(R()<n-cnt)cnt++;const sh=shadeOf(col,0);
  for(let i=0;i<cnt;i++)emit(T_TSM,x+gauss()*.35,y+gauss()*.35,.15+R()*.3,gauss()*1.2,gauss()*1.2,.15+R()*.25,3.5+R()*4.5,.45+R()*.35,.55+R()*.55,sh,.26+R()*.12)},
 nitro(veh,k){if(!veh||!ok(veh.x)||!ok(veh.y)||veh._nitF===FXS.frame)return;veh._nitF=FXS.frame;k=k==null?1:cl(+k,0,1.5);const a=veh.a||0,co=Math.cos(a),si=Math.sin(a),hl=(veh.len||4.4)/2,hw=(veh.wid||1.9)/2,ex=exhaustsOf(veh);
  let vx=0,vy=0;try{if(veh.body){const lv=veh.body.getLinearVelocity();vx=lv.x;vy=lv.y}}catch(_){}
  W.light(veh.x-co*(hl+1.5),veh.y-si*(hl+1.5),9*k,'#4f9dff',.95*k,{bloom:.8,day:.9,flare:.35*k});
  if(!inV(veh.x,veh.y,12))return;const fl=.8+.2*Math.sin(W.t*60),zb=cl(7.5/(W.cam.z||7.5),1,1.9),sp0=Math.hypot(vx,vy),kl=k*zb*(1+cl(sp0/60,0,.6));
  // FIKS2-FX: lengre og bredere stråle (skaleres når kameraet zoomer ut i fart), hvit kjerne og blå glorie
  for(const e of ex){const wx=veh.x+co*e.x-si*e.y,wy=veh.y+si*e.x+co*e.y,n=2+((R()*2)|0);jet(wx,wy,a+Math.PI+gauss()*.05,(2.6+R()*1.3)*kl,.36*Math.min(1.3,k)*Math.sqrt(zb),0,1);jet(wx,wy,a+Math.PI+gauss()*.12,(1.3+R()*.7)*kl,.62*Math.min(1.3,k)*Math.sqrt(zb),0,.45);
   for(let i=0;i<n;i++){const sp=9+R()*8;emit(T_NIT,wx-co*.1,wy-si*.1,.35,vx-co*sp+gauss()*.8,vy-si*sp+gauss()*.8,0,.07+R()*.09,(.14+R()*.12)*k*fl,1.6,0,.6)}
   if(R()<.7)emit(T_FLAME,wx-co*.5,wy-si*.5,.4,vx-co*7+gauss(),vy-si*7+gauss(),.5,.12+R()*.1,.2*k,-.3,0,.5);
   if(R()<.15)emit(T_SPARK,wx,wy,.3,vx-co*(10+R()*8)+gauss()*3,vy-si*(10+R()*8)+gauss()*3,1+R()*2,.25,.05,0,0,1)}
  if(R()<.25)emit(T_MIST,veh.x-co*(hl+2),veh.y-si*(hl+2),.6,vx*.3-co*3,vy*.3-si*3,.4,.5,.5,1.5,0,.08)},
 backfire(veh,big){if(!veh||!ok(veh.x))return;const a=veh.a||0,co=Math.cos(a),si=Math.sin(a),ex=exhaustsOf(veh),k=big?1.5:1;
  let vx=0,vy=0;try{if(veh.body){const lv=veh.body.getLinearVelocity();vx=lv.x;vy=lv.y}}catch(_){}
  for(const e of ex){const wx=veh.x+co*e.x-si*e.y,wy=veh.y+si*e.x+co*e.y;bfire.push({x:wx,y:wy,a:a+Math.PI+gauss()*.15,l:(1.1+R()*.6)*k,w:.3*k,t:0,d:.14+.06*k});if(bfire.length>16)bfire.shift();flashes.push({x:wx-co*.6,y:wy-si*.6,t:0,d:.09+.05*k,r:5*k,c:'#ffb050'});
   if(!inV(wx,wy,10))continue;for(let i=0;i<5*k;i++){const sp=5+R()*7;emit(T_FLAME,wx,wy,.35,vx-co*sp+gauss()*1.5,vy-si*sp+gauss()*1.5,.3,.1+R()*.12,(.22+R()*.2)*k,.6,0,.9)}
   for(let i=0;i<2*k;i++)emit(T_CORE,wx-co*.2,wy-si*.2,.35,vx-co*4,vy-si*4,.2,.07,.2*k,.8,0,1);
   for(let i=0;i<3*k;i++)emit(T_SPARK,wx,wy,.3,vx-co*(8+R()*10)+gauss()*4,vy-si*(8+R()*10)+gauss()*4,1+R()*2,.2+R()*.2,.05,0,0,1);
   emit(T_SMOKE,wx-co*.8,wy-si*.8,.3,vx*.4-co*2,vy*.4-si*2,.5,1.2,.25,.7,5,.25)}},
 fireworks(x,y,n){if(!ok(x)||!ok(y))return;n=cl(n==null?5:n|0,1,14);for(let i=0;i<n;i++)rockets.push({x:x+gauss()*6,y:y+gauss()*6,z:0,vx:gauss()*1.5,vy:gauss()*1.5,vz:24+R()*12,delay:i*(.18+R()*.35),col:(R()*8)|0,col2:(R()*8)|0,kind:(R()*3)|0,t:0});
  if(rockets.length>60)rockets.splice(0,rockets.length-60)},
 confetti(n){if(W.render&&W.render.confetti)W.render.confetti(n)},
 speedLines(k){if(W.render){W.render._sl=cl(+k||0,0,1.5);W.render._slT=.25}},
 heat(x,y,r){if(!inV(x,y,10)||budget()>.5)return;r=cl(r||1,.3,4);if(R()<.4)emit(T_MIST,x+gauss()*r*.5,y+gauss()*r*.5,.3,gauss()*.3,gauss()*.3,.6,.5,.3*r,.6,0,.05)},
 gravel(x,y,dx,dy,n){if(!inV(x,y,15))return;n=cl(n==null?4:n|0,0,24);if(budget()>.6)n=n>>1;dx=+dx||0;dy=+dy||0;const c1=palette('#8a7a62'),c2=palette('#6b5d4a');
  for(let i=0;i<n;i++){const sp=.5+R();emit(T_DEBRIS,x+gauss()*.2,y+gauss()*.2,.1,dx*sp+gauss()*2,dy*sp+gauss()*2,1+R()*2.5,1.5,.04+R()*.06,0,i&1?c1:c2,1)}
  for(let i=0;i<Math.max(1,n>>1);i++)emit(T_DUST,x+gauss()*.4,y+gauss()*.4,.1,dx*.2+gauss(),dy*.2+gauss(),.3,1.5+R()*1.5,.45+R()*.4,1.3,0,.4)},
 cones(x,y,dx,dy){if(!inV(x,y,15))return;dx=+dx||0;dy=+dy||0;const c1=palette('#ff6a1a'),c2=palette('#f2f2f2');for(let i=0;i<7;i++){const a=R()*TAU,sp=1+R()*4;emit(T_DEBRIS,x,y,.3,dx*.4+Math.cos(a)*sp,dy*.4+Math.sin(a)*sp,2+R()*3,3,.08+R()*.12,0,i%3?c1:c2,1)}},
 tireBits(x,y,dx,dy,n){if(!inV(x,y,15))return;n=cl(n==null?5:n|0,0,20);dx=+dx||0;dy=+dy||0;const c1=palette('#1c1c1c'),c2=palette('#2e2e2e');for(let i=0;i<n;i++){const a=R()*TAU,sp=1+R()*4;emit(T_DEBRIS,x,y,.3,dx*.5+Math.cos(a)*sp,dy*.5+Math.sin(a)*sp,1+R()*3,4,.06+R()*.1,0,i&1?c1:c2,1)}},
 flash(x,y,r,col,d){if(ok(x)&&ok(y))flashes.push({x,y,t:0,d:d||.12,r:r||8,c:col||'#ffffff'})},
 ambient(){return ambient()},
 _dark(){return FXS.dark},
 _set(k,v){FXS[k]=v}, // FIKS3-FX: testbrytere (lmSmooth, thin, cone1, splRL, splat, ltFlush)
 _lt(flush){if(flush!=null)FXS.ltFlush=!!flush;const o={};for(const k in FXS.lt||{})o[k]=+FXS.lt[k].toFixed(2);return o}, // FIKS3-FX: tid per del av lyskartet (ms, glattet); flush=true tvinger raster per del (måling)
 _lightSpr:lightSpr,
 _splat:{light:splatLight,out:splatOut,R:SPL_R,S:FXS}, // (YTELSE-2) brukes av render.js (bloom-emissiv)
 _drawTireSmoke(c){drawTireSmoke(c)},
 wind:FXS.wind,
 types(){const o=new Array(NT).fill(0);for(let i=0;i<NP;i++)o[pt[i]]++;return o},
 stats(){return{parts:NP,max:MAXP,fires:fires.length,booms:booms.length,plumes:plumes.length,chunks:chunks.size,puddles:puddles.length,voices:A_live.length,engines:engHandles.length}},
 clear(){NP=0;fires.length=0;booms.length=0;plumes.length=0;puddles.length=0;ripples.length=0;for(const ch of chunks.values())ch.cv.width=1;chunks.clear()}
};

/* =====================================================================
   LYD (WebAudio-syntese, posisjonslyd)
   ===================================================================== */
let AC=null,bus=null,ambBus=null,NB=null,BB=null,built=false;
const A_live=[];
function aOk(){return built&&E.A.ok&&AC&&AC.state!=='closed'}
function buildAudio(){if(built||!E.A.ok)return;AC=E.A.ctx;try{
 bus=AC.createGain();bus.gain.value=.9;bus.connect(E.A.master);ambBus=AC.createGain();ambBus.gain.value=.8;ambBus.connect(E.A.master);
 const sr=AC.sampleRate,n=Math.floor(sr*2.5);NB=AC.createBuffer(1,n,sr);BB=AC.createBuffer(1,n,sr);const d=NB.getChannelData(0),b=BB.getChannelData(0);let l=0;
 for(let i=0;i<n;i++){d[i]=R()*2-1;l=(l+.02*(R()*2-1))/1.02;b[i]=l*3.5}
 // myk overgang i løkkepunktet
 for(let i=0;i<256;i++){const k=i/256;d[n-256+i]=d[n-256+i]*(1-k)+d[i]*k;b[n-256+i]=b[n-256+i]*(1-k)+b[i]*k}
 built=true;buildVoices()}catch(e){console.warn('fx audio',e);built=false}}
// posisjon → {g,pan,lp,far}
function sp(x,y,range){if(x==null||!ok(x)||!ok(y))return{g:1,pan:0,lp:20000,far:0,d:0};const rg=range||1,dx=x-W.cam.x,dy=y-W.cam.y,d=Math.sqrt(dx*dx+dy*dy+49)/rg;
 return{g:1.25/(1+Math.pow(d/16,1.7)),pan:cl(dx/(36*rg),-1,1)*.85,lp:280+19500*Math.exp(-d/42),far:cl(d/90,0,1),d:d*rg}}
function voiceOK(v,dur){const t=AC.currentTime;for(let i=A_live.length-1;i>=0;i--)if(A_live[i]<t)A_live.splice(i,1);if(A_live.length>40&&v<.2)return false;if(A_live.length>56)return false;A_live.push(t+dur);return true}
function chain(x,y,vol,dur,rev,range){if(!aOk())return null;const s=sp(x,y,range),v=vol*s.g;if(v<.004)return null;if(!voiceOK(v,dur))return null;
 const g=AC.createGain();g.gain.value=v;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=s.lp;g.connect(f);let last=f,p=null;
 if(AC.createStereoPanner){p=AC.createStereoPanner();p.pan.value=s.pan;f.connect(p);last=p}last.connect(bus);let r=null;const rv=(rev||0)+s.far*.35;
 if(rv>.01&&E.A.rev){r=AC.createGain();r.gain.value=rv;last.connect(r);r.connect(E.A.rev)}
 setTimeout(()=>{try{g.disconnect();f.disconnect();p&&p.disconnect();r&&r.disconnect()}catch(e){}},(dur+.6)*1000);return{n:g,t:AC.currentTime,s}}
function env(g,t,v,at,hold,d){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+at);if(hold)g.gain.setValueAtTime(v,t+at+hold);g.gain.exponentialRampToValueAtTime(.0001,t+d)}
function O(dest,o){const t=o.t,d=o.d||.2,os=AC.createOscillator(),g=AC.createGain();os.type=o.type||'sine';os.frequency.setValueAtTime(Math.max(1,o.f),t);if(o.f2)os.frequency.exponentialRampToValueAtTime(Math.max(1,o.f2),t+(o.sd||d));if(o.det)os.detune.value=o.det;
 env(g,t,o.v==null?.3:o.v,o.at||.003,o.hold,d);let n=os;if(o.lp||o.bp){const f=AC.createBiquadFilter();f.type=o.bp?'bandpass':'lowpass';f.frequency.setValueAtTime(o.bp||o.lp,t);if(o.lp2)f.frequency.exponentialRampToValueAtTime(o.lp2,t+d);f.Q.value=o.q||1;os.connect(f);n=f}
 if(o.vib){const l=AC.createOscillator(),lg=AC.createGain();l.frequency.value=o.vib;lg.gain.value=o.vd||10;l.connect(lg);lg.connect(os.frequency);l.start(t);l.stop(t+d+.05)}
 n.connect(g);g.connect(dest);os.start(t);os.stop(t+d+.05)}
function N(dest,o){const t=o.t,d=o.d||.2,s=AC.createBufferSource();s.buffer=o.brown?BB:NB;s.loop=true;s.playbackRate.value=o.rate||1;const f=AC.createBiquadFilter();f.type=o.ft||'bandpass';f.frequency.setValueAtTime(o.f||1000,t);
 if(o.f2)f.frequency.exponentialRampToValueAtTime(Math.max(20,o.f2),t+(o.sd||d));f.Q.value=o.q||1;const g=AC.createGain();env(g,t,o.v==null?.3:o.v,o.at||.002,o.hold,d);s.connect(f);f.connect(g);g.connect(dest);s.start(t,R()*2);s.stop(t+d+.05)}

const MAT={metal:'metal',car:'metal',steel:'metal',stål:'metal',glass:'glass',wood:'wood',tre:'wood',trær:'wood',stone:'stone',concrete:'stone',building:'stone',stein:'stone',betong:'stone',soft:'soft',person:'soft',animal:'soft',bush:'soft',myk:'soft',plast:'soft',plastic:'soft'};
const lastCrash={};
function crash(imp,x,y,material){if(!aOk())return;imp=+imp||0;let k=imp<=1?imp:Math.log(imp/60)/Math.log(20000/60);if(imp>1&&imp<60)return;k=cl(k,0,1);const m=MAT[material]||'metal';
 const now=AC.currentTime,L=lastCrash[m];if(L&&now-L.t<.07&&k<L.k*1.5+.05)return;lastCrash[m]={t:now,k};
 const ch=chain(x,y,.35+.75*k,1.6,.12+.25*k);if(!ch)return;const D=ch.n,t=now+.005;
 if(m==='metal'){N(D,{t,ft:'lowpass',f:500+1500*k,f2:110,d:.16+.3*k,v:.9});O(D,{t,f:105+R()*20,f2:42,d:.22+.3*k,v:.8});N(D,{t,f:1800+R()*900,q:1.3,d:.07+.22*k,v:.55});
  const b=300+R()*320;for(const [m2,vv] of[[1,.12],[2.76,.08],[5.4,.05],[8.9,.03]])O(D,{t,type:'triangle',f:b*m2*(1+(R()-.5)*.02),d:.25+.9*k,v:vv*(.4+k)});
  if(k>.45){for(let i=0;i<4+k*8;i++)N(D,{t:t+.03+R()*.4*k,f:1400+R()*4000,q:3,d:.03+R()*.05,v:.15+R()*.15})}
  if(k>.7)N(D,{t,ft:'lowpass',f:240,d:.6,v:.6,brown:true})}
 else if(m==='glass'){glassSnd(D,t,.4+.6*k)}
 else if(m==='wood'){O(D,{t,f:170+R()*40,f2:70,d:.16+.1*k,v:.85});N(D,{t,f:520,q:2,d:.12+.12*k,v:.75});N(D,{t,ft:'highpass',f:2600,d:.03,v:.5});
  if(k>.55)for(let i=0;i<3+k*5;i++)N(D,{t:t+.04+R()*.25,f:900+R()*2200,q:4,d:.025+R()*.04,v:.2})}
 else if(m==='stone'){N(D,{t,ft:'lowpass',f:900,f2:140,d:.28+.4*k,v:.95,brown:true});O(D,{t,f:72,f2:34,d:.35+.3*k,v:.9});N(D,{t,f:1700,q:.9,d:.18+.15*k,v:.3});
  if(k>.5)for(let i=0;i<5;i++)N(D,{t:t+.05+R()*.4,f:600+R()*1500,q:2,d:.04+R()*.06,v:.18})}
 else{N(D,{t,ft:'lowpass',f:380,f2:120,d:.14+.05*k,v:.75});O(D,{t,f:95,f2:55,d:.12,v:.5})}}
function glassSnd(D,t,k){N(D,{t,ft:'highpass',f:3800,d:.14,v:.75*k});N(D,{t,f:6200,q:.8,d:.45*k+.1,v:.3*k});
 for(let i=0;i<8+14*k;i++)O(D,{t:t+R()*.55*k,f:2400+R()*5200,d:.04+R()*.12,v:.06+R()*.1,type:R()<.3?'triangle':'sine'})}
function explosionSnd(x,y,power){if(!aOk())return;power=cl(+power||1,.15,6);const k=cl(power/2.5,.25,1.4),s0=sp(x,y,1+power*.5),delay=Math.min(.45,s0.d/343);
 const ch=chain(x,y,.75+.45*k,4.5,.55+.2*k,1+power*.5);if(!ch)return;const D=ch.n,t=AC.currentTime+.01+delay;
 N(D,{t,ft:'highpass',f:1200,d:.09,v:.9});N(D,{t,f:2600,q:.7,d:.25,v:.5});
 O(D,{t,f:78,f2:30,sd:.7,d:1.5+.6*k,v:1});O(D,{t,f:46,f2:22,d:2.2+.5*k,v:.8,at:.01});
 N(D,{t,ft:'lowpass',f:2200,f2:110,sd:1.6,d:2.6+1.2*k,v:1,brown:true,at:.004,hold:.08});N(D,{t,ft:'lowpass',f:600,f2:60,d:3.4+k,v:.7,brown:true,rate:.7});
 for(let i=0;i<8+8*k;i++)N(D,{t:t+.15+R()*1.6,f:700+R()*2600,q:3,d:.03+R()*.08,v:.08+R()*.14});
 if(k>.6)for(let i=0;i<6;i++)O(D,{t:t+.3+R()*1.2,type:'triangle',f:600+R()*1800,d:.15+R()*.3,v:.04})}
const HORN={personbil:[370,466],sportsbil:[440,554],varebil:[330,415],lastebil:[196,247],tankbil:[185,233],buss:[208,262],ambulanse:[392,494],brannbil:[220,277],politibil:[392,494],traktor:[294,349]};
function hornOne(x,y,type,len){const h=HORN[type]||HORN.personbil,ch=chain(x,y,.42,len+.3,.15);if(!ch)return;const t=AC.currentTime+.005;
 for(const f of h)O(ch.n,{t,type:'square',f,d:len,v:.22,at:.012,hold:len-.1,lp:1900,q:1.5})}
/* --- navngitte lyder --- */
const SOUNDS={
 door(D,t){N(D,{t,ft:'lowpass',f:320,f2:80,d:.2,v:.85,brown:true});O(D,{t,f:88,f2:48,d:.16,v:.6});N(D,{t:t+.015,ft:'highpass',f:2400,d:.025,v:.3});N(D,{t:t+.05,f:1500,q:4,d:.03,v:.15})},
 splash(D,t){N(D,{t,ft:'lowpass',f:3200,f2:280,d:.55,v:.75});N(D,{t,ft:'highpass',f:3000,d:.25,v:.25});for(let i=0;i<6;i++)O(D,{t:t+.05+R()*.45,f:300+R()*500,f2:800+R()*900,d:.05,v:.1})},
 wood(D,t){O(D,{t,f:180,f2:80,d:.16,v:.8});N(D,{t,f:560,q:2,d:.14,v:.7});N(D,{t,ft:'highpass',f:2500,d:.03,v:.45})},
 metal(D,t){O(D,{t,f:110,f2:60,d:.2,v:.6});N(D,{t,f:2200,q:1.5,d:.08,v:.5});const b=420+R()*200;for(const [m,v] of[[1,.2],[2.76,.12],[5.4,.07],[8.9,.04]])O(D,{t,type:'triangle',f:b*m,d:.9,v})},
 pop(D,t){O(D,{t,f:900,f2:180,d:.09,v:.45});N(D,{t,ft:'highpass',f:2000,d:.025,v:.3})},
 click(D,t){N(D,{t,ft:'highpass',f:3200,d:.014,v:.4});O(D,{t,type:'square',f:2100,d:.012,v:.08})},
 cash(D,t){N(D,{t,f:5200,q:1.5,d:.12,v:.25});O(D,{t:t+.02,type:'triangle',f:1319,d:.35,v:.25});O(D,{t:t+.1,type:'triangle',f:1760,d:.6,v:.25});O(D,{t:t+.1,f:3520,d:.35,v:.06});for(let i=0;i<4;i++)O(D,{t:t+.03+R()*.12,f:3000+R()*3000,d:.05,v:.06})},
 alarm(D,t){for(let i=0;i<10;i++){O(D,{t:t+i*.24,type:'square',f:i&1?720:960,d:.22,v:.14,at:.005,hold:.17,lp:2600})}},
 bird(D,t){const n=2+(R()*3|0),b=2800+R()*1600;for(let i=0;i<n;i++)O(D,{t:t+i*(.09+R()*.05),f:b*(.9+R()*.2),f2:b*(1.3+R()*.4),sd:.05,d:.07,v:.12,vib:40,vd:120})},
 dog(D,t){const p=R()*.25+.85;for(let i=0;i<2;i++){const tt=t+i*(.2+R()*.06);O(D,{t:tt,type:'sawtooth',f:520*p,f2:260*p,sd:.08,d:.13,v:.5,bp:950*p,q:2.2});N(D,{t:tt,f:1300*p,q:1.5,d:.07,v:.3})}},
 moo(D,t){const p=.9+R()*.2;O(D,{t,type:'sawtooth',f:118*p,f2:96*p,sd:1.2,d:1.35,v:.45,at:.12,hold:.7,lp:520,lp2:380,q:3,vib:5,vd:2});O(D,{t,type:'sawtooth',f:118*p,f2:96*p,sd:1.2,d:1.3,v:.18,at:.15,hold:.6,bp:900,q:5})},
 scream(D,t){const p=R()<.5?1:.7+R()*.15,f=560*p;O(D,{t,type:'sawtooth',f,f2:f*.82,sd:.35,d:.38,v:.2,at:.03,hold:.12,bp:950*p,q:3,vib:7,vd:14});O(D,{t,type:'sawtooth',f,f2:f*.82,sd:.35,d:.36,v:.1,at:.03,hold:.1,bp:1750*p,q:5});N(D,{t,f:2000,q:1,d:.25,v:.05})},
 cheer(D,t){for(let i=0;i<9;i++){const f=230+R()*260,tt=t+R()*.25;O(D,{t:tt,type:'sawtooth',f,f2:f*(1.15+R()*.2),sd:.4,d:.75+R()*.4,v:.06,at:.06,hold:.25,bp:750+R()*500,q:3,vib:5+R()*3,vd:8})}
  for(let i=0;i<26;i++)N(D,{t:t+.1+R()*1.1,f:1800+R()*2500,q:2,d:.02+R()*.03,v:.08+R()*.08});N(D,{t,f:1100,q:.6,d:1.3,v:.08,at:.2})},
 glass(D,t){glassSnd(D,t,.7)},
 crunch(D,t){N(D,{t,f:1400,q:1,d:.25,v:.5});for(let i=0;i<6;i++)N(D,{t:t+R()*.25,f:900+R()*3000,q:3,d:.03,v:.2})},
 beep(D,t){O(D,{t,type:'square',f:1400,d:.09,v:.08,lp:3000})},
 fuel(D,t){N(D,{t,f:900,q:3,d:1.2,v:.12,at:.1,hold:.8,ft:'bandpass'})},
 // --- ødeleggelse ---
 collapse(D,t){N(D,{t,ft:'lowpass',f:460,f2:70,sd:3.2,d:4.4,v:1,brown:true,at:.2,hold:1.3});O(D,{t,f:48,f2:24,d:3.8,v:.85,at:.3,hold:1});N(D,{t,ft:'lowpass',f:1500,f2:220,d:2.8,v:.5,at:.04});
  N(D,{t,ft:'lowpass',f:220,d:3.6,v:.8,brown:true,rate:.6,at:.5,hold:1.2});for(let i=0;i<30;i++)N(D,{t:t+R()*3.2,f:250+R()*1700,q:2,d:.05+R()*.14,v:.14+R()*.22});for(let i=0;i<10;i++)O(D,{t:t+.3+R()*2.4,f:2400+R()*4200,d:.04+R()*.1,v:.035})},
 rumble(D,t){N(D,{t,ft:'lowpass',f:340,f2:80,d:1.7,v:.9,brown:true,at:.05,hold:.3});O(D,{t,f:52,f2:30,d:1.3,v:.7,at:.05});for(let i=0;i<10;i++)N(D,{t:t+R()*1.1,f:300+R()*1300,q:2,d:.04+R()*.1,v:.15+R()*.2})},
 snap(D,t){N(D,{t,ft:'highpass',f:1900,d:.06,v:.95});O(D,{t,type:'triangle',f:240,f2:90,d:.2,v:.7});for(let i=0;i<6;i++)N(D,{t:t+R()*.14,f:500+R()*2000,q:5,d:.025+R()*.03,v:.45});
  O(D,{t:t+.08,type:'sawtooth',f:160,f2:92,sd:.75,d:.85,v:.11,bp:520,q:4,vib:9,vd:14});N(D,{t:t+.25,ft:'highpass',f:3200,d:.95,v:.2,at:.25});
},
 creak(D,t){O(D,{t,type:'sawtooth',f:150+R()*60,f2:100,sd:.6,d:.75,v:.12,bp:560,q:4,vib:8,vd:16,at:.05})},
 thud(D,t){O(D,{t,f:78,f2:36,d:.32,v:.8});N(D,{t,ft:'lowpass',f:480,d:.26,v:.7,brown:true});N(D,{t,f:1200,q:1,d:.06,v:.25})},
 rubble(D,t){N(D,{t,ft:'lowpass',f:650,f2:150,d:.9,v:.55,brown:true});for(let i=0;i<14;i++)N(D,{t:t+R()*.8,f:380+R()*1500,q:2.5,d:.04+R()*.1,v:.22+R()*.3})},
 crumble(D,t){N(D,{t,ft:'lowpass',f:900,f2:200,d:.5,v:.7,brown:true});for(let i=0;i<8;i++)N(D,{t:t+R()*.4,f:600+R()*2000,q:3,d:.03+R()*.06,v:.25})},
 brick(D,t){N(D,{t,ft:'lowpass',f:1300,f2:220,d:.32,v:.85,brown:true});O(D,{t,f:96,f2:50,d:.22,v:.55});for(let i=0;i<7;i++)N(D,{t:t+R()*.22,f:700+R()*1900,q:3,d:.03+R()*.05,v:.3})},
 bigsplash(D,t){N(D,{t,ft:'lowpass',f:2800,f2:180,d:1.5,v:.95});N(D,{t,ft:'lowpass',f:520,f2:80,d:1.3,v:.85,brown:true});O(D,{t,f:92,f2:40,d:.45,v:.55});N(D,{t,ft:'highpass',f:2500,d:.6,v:.3,at:.02});
  for(let i=0;i<16;i++)O(D,{t:t+.3+R()*1.7,f:240+R()*520,f2:600+R()*900,d:.05,v:.08})},
 clank(D,t){const b=520+R()*380;O(D,{t,type:'triangle',f:b,d:.28,v:.22});O(D,{t,type:'triangle',f:b*2.76,d:.18,v:.1});N(D,{t,f:2400,q:2,d:.04,v:.4});O(D,{t,f:120,f2:70,d:.1,v:.3})},
 geyser(D,t){N(D,{t,ft:'highpass',f:1400,d:1.7,v:.55,at:.05,hold:1});N(D,{t,ft:'lowpass',f:700,d:1.5,v:.55,brown:true,at:.05,hold:.9})}
};
const SVOL={collapse:1,rumble:.85,snap:.85,creak:.45,thud:.7,rubble:.7,crumble:.65,brick:.75,bigsplash:.9,clank:.5,geyser:.5,door:.8,splash:.8,wood:.8,metal:.7,pop:.6,click:.5,cash:.7,alarm:.7,bird:.25,dog:.65,moo:.7,scream:.32,cheer:.6,glass:.8,crunch:.7,beep:.5,fuel:.6};
const SDUR={collapse:4.6,rumble:2,snap:1.5,creak:1,thud:.5,rubble:1,crumble:.6,brick:.5,bigsplash:2.1,clank:.4,geyser:1.9,alarm:2.6,moo:1.5,cheer:1.6,metal:1,splash:.7,fuel:1.3};

/* --- vedvarende stemmer: motor, dekk, skraping, sirener, tut, ambiens --- */
function gainN(v){const g=AC.createGain();g.gain.value=v;return g}
function pvoice(dest){const g=gainN(0),f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=18000;g.connect(f);let last=f,p=null;if(AC.createStereoPanner){p=AC.createStereoPanner();f.connect(p);last=p}last.connect(dest||bus);return{in:g,g,f,p}}
function pset(v,x,y,vol,tc){const s=sp(x,y),t=AC.currentTime;v.g.gain.setTargetAtTime(Math.max(0,vol*s.g),t,tc||.05);v.f.frequency.setTargetAtTime(s.lp,t,.06);if(v.p)v.p.pan.setTargetAtTime(s.pan,t,.06);return s}
function poff(v,tc){v.g.gain.setTargetAtTime(0,AC.currentTime,tc||.08)}
function loopSrc(buf,rate){const s=AC.createBufferSource();s.buffer=buf;s.loop=true;s.playbackRate.value=rate||1;s.start(0,R()*2);return s}
function tanhCurve(k){const n=1024,c=new Float32Array(n);for(let i=0;i<n;i++){const x=i/(n-1)*2-1;c[i]=Math.tanh(x*k)/Math.tanh(k)}return c}
const engVoices=[],tireVoices=[],scrapeVoices=[],sirenVoices=[];let hornV=null,amb=null;
function mkEngine(){const v=pvoice(),mix=gainN(1);const o1=AC.createOscillator(),o2=AC.createOscillator(),o3=AC.createOscillator(),lfo=AC.createOscillator();o1.type='sawtooth';o2.type='sawtooth';o2.detune.value=11;o3.type='sine';lfo.type='sine';
 const g1=gainN(.45),g2=gainN(.3),g3=gainN(.7);o1.connect(g1);g1.connect(mix);o2.connect(g2);g2.connect(mix);o3.connect(g3);g3.connect(mix);
 const nz=loopSrc(NB),nf=AC.createBiquadFilter();nf.type='bandpass';nf.Q.value=1.4;nf.frequency.value=700;const ng=gainN(0);nz.connect(nf);nf.connect(ng);ng.connect(mix);
 const sh=AC.createWaveShaper();sh.curve=tanhCurve(2.2);const lp=AC.createBiquadFilter();lp.type='lowpass';lp.Q.value=2.2;lp.frequency.value=500;
 const am=gainN(.75),ld=gainN(.2);lfo.connect(ld);ld.connect(am.gain);mix.connect(sh);sh.connect(lp);lp.connect(am);am.connect(v.in);
 for(const o of[o1,o2,o3,lfo]){o.frequency.value=40;o.start()}return{v,o1,o2,o3,lfo,ld,nf,ng,lp,h:null}}
function mkTire(){const v=pvoice(),n=loopSrc(NB),f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=1600;f.Q.value=5;const ng=gainN(.8);n.connect(f);f.connect(ng);ng.connect(v.in);
 const o=AC.createOscillator();o.type='triangle';o.frequency.value=980;const l=AC.createOscillator();l.frequency.value=7.5;const lg=gainN(35);l.connect(lg);lg.connect(o.frequency);const og=gainN(.16);o.connect(og);og.connect(v.in);o.start();l.start();return{v,o,f,on:0}}
function mkScrape(){const v=pvoice(),n=loopSrc(NB,.8),f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=2600;f.Q.value=1.6;const ng=gainN(.9);n.connect(f);f.connect(ng);ng.connect(v.in);
 const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=120;const of=AC.createBiquadFilter();of.type='bandpass';of.frequency.value=900;of.Q.value=3;const og=gainN(.2);o.connect(of);of.connect(og);og.connect(v.in);o.start();
 const n2=loopSrc(BB,1.3),f2=AC.createBiquadFilter();f2.type='lowpass';f2.frequency.value=500;const g2=gainN(.5);n2.connect(f2);f2.connect(g2);g2.connect(v.in);return{v,o,f}}
function mkSiren(){const v=pvoice(),o=AC.createOscillator();o.type='sawtooth';const o2=AC.createOscillator();o2.type='square';const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=2400;f.Q.value=1.2;const g1=gainN(.5),g2=gainN(.18);
 o.connect(g1);o2.connect(g2);g1.connect(f);g2.connect(f);f.connect(v.in);o.frequency.value=600;o2.frequency.value=600;o.start();o2.start();return{v,o,o2,h:null}}
function mkHorn(){const v=pvoice(),f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=1900;f.Q.value=1.5;f.connect(v.in);const os=[0,1].map(()=>{const o=AC.createOscillator();o.type='square';const g=gainN(.22);o.connect(g);g.connect(f);o.start();return o});return{v,os,until:0,type:''}}
function mkAmb(){const traffic=pvoice(ambBus),tn=loopSrc(BB,.6),tf=AC.createBiquadFilter();tf.type='lowpass';tf.frequency.value=380;tn.connect(tf);tf.connect(traffic.in);
 const hiss=pvoice(ambBus),hn=loopSrc(NB,.5),hf=AC.createBiquadFilter();hf.type='bandpass';hf.frequency.value=900;hf.Q.value=.5;const hg=gainN(.25);hn.connect(hf);hf.connect(hg);hg.connect(hiss.in);
 const rain=pvoice(ambBus),rn=loopSrc(NB),rf=AC.createBiquadFilter();rf.type='highpass';rf.frequency.value=1800;const rf2=AC.createBiquadFilter();rf2.type='lowpass';rf2.frequency.value=9000;rn.connect(rf);rf.connect(rf2);rf2.connect(rain.in);
 const rn2=loopSrc(BB,1.5),rl=AC.createBiquadFilter();rl.type='lowpass';rl.frequency.value=700;const rg=gainN(.8);rn2.connect(rl);rl.connect(rg);rg.connect(rain.in);
 const fireV=pvoice(),fn=loopSrc(BB,1.1),ff=AC.createBiquadFilter();ff.type='lowpass';ff.frequency.value=900;fn.connect(ff);ff.connect(fireV.in);
 const fn2=loopSrc(NB,.7),ff2=AC.createBiquadFilter();ff2.type='bandpass';ff2.frequency.value=2200;ff2.Q.value=.7;const fg2=gainN(.12);fn2.connect(ff2);ff2.connect(fg2);fg2.connect(fireV.in);
 return{traffic,hiss,rain,fireV,nextCricket:0,nextBird:3,nextCrackle:0,nextDist:20}}
function buildVoices(){for(let i=0;i<4;i++)engVoices.push(mkEngine());for(let i=0;i<2;i++){tireVoices.push(mkTire());scrapeVoices.push(mkScrape());sirenVoices.push(mkSiren())}hornV=mkHorn();amb=mkAmb()}

// motorprofiler: f0/f1 = grunnfrekvens tomgang/makspådrag, lp = filter, am = pulsdybde, nz = suselyd
const EPROF={personbil:{f0:30,f1:142,v:.34,lp0:380,lp1:1700,am:.22,nz:.10},sportsbil:{f0:40,f1:215,v:.4,lp0:520,lp1:2600,am:.16,nz:.14},varebil:{f0:27,f1:118,v:.36,lp0:340,lp1:1400,am:.24,nz:.1},
 lastebil:{f0:19,f1:74,v:.5,lp0:260,lp1:1050,am:.34,nz:.18},tankbil:{f0:19,f1:72,v:.5,lp0:260,lp1:1000,am:.34,nz:.18},buss:{f0:21,f1:80,v:.46,lp0:280,lp1:1100,am:.3,nz:.16},
 traktor:{f0:15,f1:52,v:.5,lp0:230,lp1:850,am:.5,nz:.12},ambulanse:{f0:27,f1:120,v:.36,lp0:340,lp1:1400,am:.24,nz:.1},politibil:{f0:32,f1:160,v:.36,lp0:420,lp1:2000,am:.2,nz:.12},brannbil:{f0:19,f1:76,v:.5,lp0:260,lp1:1050,am:.34,nz:.18}};
const engHandles=[];
function engine(veh){const h={veh,rpm:0,load:0,boost:0,t:E.rt,dead:false,
 set(rpm,load,boost){this.rpm=cl(+rpm||0,0,1.2);this.load=cl(+load||0,0,1);this.boost=cl(+boost||0,0,1);this.t=E.rt;if(this.dead){this.dead=false;engHandles.push(this)}},
 stop(){if(!this.dead){this.dead=true;const i=engHandles.indexOf(this);if(i>=0)engHandles.splice(i,1)}}};
 // én handle per kjøretøy
 for(let i=engHandles.length-1;i>=0;i--)if(engHandles[i].veh===veh){engHandles[i].dead=true;engHandles.splice(i,1)}
 engHandles.push(h);if(engHandles.length>200){const o=engHandles.shift();o.dead=true}return h}
function vel(e){try{if(e&&e.body){const v=e.body.getLinearVelocity();return v}}catch(_){ }return{x:0,y:0}}
function doppler(e,s){if(!e||!s||s.d<3)return 1;const v=vel(e),dx=e.x-W.cam.x,dy=e.y-W.cam.y,d=Math.hypot(dx,dy)||1,lv=W.player||{vx:0,vy:0};
 const vr=((v.x-(lv.vx||0))*dx+(v.y-(lv.vy||0))*dy)/d;return cl(343/(343+vr),.8,1.25)}
const tireReq=[],scrapeReq=[];let tireN=0,scrapeN=0;for(let i=0;i<12;i++){tireReq.push({x:0,y:0,v:0});scrapeReq.push({x:0,y:0,v:0})}
function tire(x,y,slip){if(!ok(x)||!ok(y))return;const v=cl(((+slip||0)-.12)*1.4,0,1);if(v<=0)return;const d2=(x-W.cam.x)**2+(y-W.cam.y)**2;if(d2>8000)return;const w=v/(1+d2/400);
 if(tireN<12){const r=tireReq[tireN++];r.x=x;r.y=y;r.v=v;r.w=w}else{let mi=0;for(let i=1;i<12;i++)if(tireReq[i].w<tireReq[mi].w)mi=i;if(tireReq[mi].w<w){const r=tireReq[mi];r.x=x;r.y=y;r.v=v;r.w=w}}}
function scrape(x,y,intensity){if(!ok(x)||!ok(y))return;const v=cl(+intensity||0,0,1);if(v<=.02)return;const d2=(x-W.cam.x)**2+(y-W.cam.y)**2;if(d2>8000)return;const w=v/(1+d2/400);
 if(scrapeN<12){const r=scrapeReq[scrapeN++];r.x=x;r.y=y;r.v=v;r.w=w}}
const sirens=new Set();
function siren(veh,on){if(!veh)return;if(on===false)sirens.delete(veh);else sirens.add(veh)}
function horn(veh){if(!veh)return;if(!aOk())return;const type=veh.type||'personbil';
 if(W.player&&veh===W.player.veh){hornV.until=AC.currentTime+.28;hornV.type=type;const h=HORN[type]||HORN.personbil;hornV.os[0].frequency.setValueAtTime(h[0],AC.currentTime);hornV.os[1].frequency.setValueAtTime(h[1],AC.currentTime);return}
 hornOne(veh.x,veh.y,type,.25+R()*.3)}
function play(name,x,y){if(!aOk())return;const f=SOUNDS[name];if(!f){if(name)crash(.4,x,y,name);return}const pos=ok(x)&&ok(y);const ch=chain(pos?x:null,pos?y:null,SVOL[name]||.6,SDUR[name]||.8,.12);if(!ch)return;f(ch.n,AC.currentTime+.005)}

function updAudio(dt){if(!E.A.ok)return;if(W.sfx!==FX_SFX&&!engHandles.length&&!tireN&&!scrapeN&&!sirens.size&&!(hornV&&AC&&AC.currentTime<hornV.until)){if(built&&amb){for(const ev of engVoices)poff(ev.v);poff(amb.traffic);poff(amb.hiss);poff(amb.rain);poff(amb.fireV)}return}if(!built)buildAudio();if(!built)return;const t=AC.currentTime,P=W.player;
 // motorer: spilleren først, så de nærmeste
 const cand=[];for(let i=engHandles.length-1;i>=0;i--){const h=engHandles[i],v=h.veh;if(!v||v._dead||v.wrecked){h.dead=true;engHandles.splice(i,1);continue}if(E.rt-h.t>.5||!ok(v.x))continue;
  const d=Math.hypot(v.x-W.cam.x,v.y-W.cam.y);if(d>110)continue;h._p=(P&&v===P.veh)?-1:d;cand.push(h)}
 cand.sort((a,b)=>a._p-b._p);const sel=cand.slice(0,engVoices.length);
 for(const ev of engVoices)if(ev.h&&!sel.includes(ev.h))ev.h=null;
 for(const h of sel){if(engVoices.some(ev=>ev.h===h))continue;const ev=engVoices.find(e=>!e.h);if(ev)ev.h=h}
 for(const ev of engVoices){const h=ev.h;if(!h){poff(ev.v);continue}const v=h.veh,pr=EPROF[v.type]||EPROF.personbil,s=sp(v.x,v.y),dp=doppler(v,s);
  const f=(pr.f0+(pr.f1-pr.f0)*Math.min(1,h.rpm))*dp*(1+h.boost*.06);ev.o1.frequency.setTargetAtTime(f,t,.04);ev.o2.frequency.setTargetAtTime(f*1.5,t,.04);ev.o3.frequency.setTargetAtTime(f*.5,t,.04);ev.lfo.frequency.setTargetAtTime(f*.5,t,.04);
  ev.ld.gain.setTargetAtTime(pr.am*(.5+.5*h.load),t,.05);ev.lp.frequency.setTargetAtTime(pr.lp0+pr.lp1*(.3*h.rpm+.7*h.load)+h.boost*800,t,.05);ev.nf.frequency.setTargetAtTime(f*5,t,.05);ev.ng.gain.setTargetAtTime(pr.nz*(.25+.75*h.load)+h.boost*.15,t,.05);
  const vol=pr.v*(.35+.4*h.load+.25*Math.min(1,h.rpm))*(h._p<0?1:.75);pset(ev.v,v.x,v.y,vol)}
 // dekkhyl
 tireReq.length=12;const tr=tireReq.slice(0,tireN).sort((a,b)=>b.w-a.w);
 tireVoices.forEach((tv,i)=>{const r=tr[i];if(!r){poff(tv.v,.06);return}pset(tv.v,r.x,r.y,.5*r.v,.03);tv.o.frequency.setTargetAtTime(900+r.v*260,t,.05);tv.f.frequency.setTargetAtTime(1300+r.v*700,t,.05)});tireN=0;
 const sr=scrapeReq.slice(0,scrapeN).sort((a,b)=>b.w-a.w);
 scrapeVoices.forEach((sv,i)=>{const r=sr[i];if(!r){poff(sv.v,.05);return}pset(sv.v,r.x,r.y,.42*r.v,.02);sv.o.frequency.setTargetAtTime(90+R()*80,t,.02);sv.f.frequency.setTargetAtTime(1800+R()*1600,t,.02)});scrapeN=0;
 // sirener
 const sl=[];for(const v of sirens){if(!v||v._dead||v.wrecked){sirens.delete(v);continue}if(ok(v.x))sl.push(v)}sl.sort((a,b)=>Math.hypot(a.x-W.cam.x,a.y-W.cam.y)-Math.hypot(b.x-W.cam.x,b.y-W.cam.y));
 sirenVoices.forEach((sv,i)=>{const v=sl[i];if(!v){poff(sv.v,.1);return}const s=pset(sv.v,v.x,v.y,.42),dp=doppler(v,s),ph=(E.rt+(v._sph||(v._sph=R()*4)));let f;
  if(v.type==='ambulanse')f=(ph%1.1<.55)?660:880;else if(v.type==='brannbil')f=(ph%1.3<.65)?440:587;else{const q=(ph%2.4)/2.4;f=620+640*(q<.5?q*2:2-q*2)}
  sv.o.frequency.setTargetAtTime(f*dp,t,v.type==='politibil'||!v.type?.03:.008);sv.o2.frequency.setTargetAtTime(f*dp*.5,t,.01)});
 // spillerens tut (holdes mens H/TUT holdes)
 if(hornV){const pv=P&&P.mode==='car'?P.veh:null,on=pv&&(W.input.horn||t<hornV.until);if(on){pset(hornV.v,pv.x,pv.y,.5,.012)}else poff(hornV.v,.03)}
 if(W.sfx===FX_SFX)updAmbience(dt,t)}
function updAmbience(dt,t){if(!amb)return;const dl=W.daylight(),night=1-dl,rain=W.weather?W.weather.rain||0:0,cx=W.cam.x,cy=W.cam.y,k=W.blockAt(cx,cy),d=k?k.d:'res';
 const urb=d==='downtown'?1:d==='industry'?.8:d==='res'?.55:.25;
 pset(amb.traffic,null,null,(.05+.09*dl)*urb,.5);pset(amb.hiss,null,null,(.02+.03*dl)*urb+.01,.5);pset(amb.rain,null,null,rain*.16,.4);
 // brann i nærheten
 let fv=0,fx=cx,fy=cy,best=0;for(const f of fires){const dd=Math.hypot(f.x-cx,f.y-cy);if(dd>70)continue;const w=Math.min(6,f.size)/(1+dd/8);fv+=w;if(w>best){best=w;fx=f.x;fy=f.y}}
 pset(amb.fireV,fx,fy,Math.min(.6,fv*.22),.2);
 if(fv>.05&&t>amb.nextCrackle){amb.nextCrackle=t+.03+R()*.18/Math.min(3,fv+.3);const ch=chain(fx+gauss()*2,fy+gauss()*2,Math.min(.5,.15+fv*.1),.2,.05);if(ch)N(ch.n,{t:t+.005,ft:'highpass',f:1500+R()*3000,d:.012+R()*.03,v:.6+R()*.4})}
 // sirisser om natta
 const nat=d==='res'||d==='park'||d==='farm'||d==='forest';
 if(night>.6&&rain<.3&&nat&&t>amb.nextCricket){amb.nextCricket=t+.18+R()*.6;const ch=chain(cx+gauss()*30,cy+gauss()*30,.12*(night-.5)*2,.4,.1);if(ch){const f=4100+R()*700,n=2+(R()*3|0);for(let i=0;i<n;i++)O(ch.n,{t:t+i*.05,f,d:.028,v:.3,at:.004})}}
 // fugler om dagen
 if(dl>.6&&rain<.3&&(nat||d==='downtown')&&t>amb.nextBird){amb.nextBird=t+3+R()*8;if(d!=='downtown'||R()<.3)play('bird',cx+gauss()*25,cy+gauss()*25)}
 // fjern hund / tut i det fjerne (sjeldent)
 if(t>amb.nextDist){amb.nextDist=t+12+R()*25;if(dl>.4&&urb>.5&&R()<.5)hornOne(cx+gauss()*80,cy+gauss()*80,W.pick?W.pick(['personbil','varebil','buss']):'personbil',.2+R()*.3);else if(nat&&R()<.4)play('dog',cx+gauss()*60,cy+gauss()*60)}}

const FX_SFX=W.sfx={crash,scrape,explosion:explosionSnd,glass(x,y){if(!aOk())return;const ch=chain(x,y,.8,.9,.15);if(ch)glassSnd(ch.n,AC.currentTime+.005,.8)},horn,siren,play,engine,tire,
 tone(o,x,y){if(!aOk())return;const ch=chain(x,y,1,(o&&o.d||.3)+.1,.1);if(ch){o=Object.assign({t:AC.currentTime},o);O(ch.n,o)}}};

/* =====================================================================
   VÆR (regn)
   ===================================================================== */
const drops=[];for(let i=0;i<420;i++)drops.push({x:R(),y:R(),l:.6+R()*.8,s:.8+R()*.5});
const splashes=[];for(let i=0;i<70;i++)splashes.push({x:0,y:0,t:9});let splI=0;
function updWeather(dt){const w=W.weather;if(!w)return;if(w.auto!==false&&dt>0){const hr=Math.floor(W.clock);if(hr!==w._hr){w._hr=hr;
  if(w.target>0){w._left=(w._left||0)-1;if(w._left<=0)w.target=0}else if(R()<.07){w.target=.18+R()*.22;w._left=1+(R()*3|0)}}
  w.rain=E.damp(w.rain||0,w.target||0,.25,dt)}
 w.rain=cl(+w.rain||0,0,1);w.wet=cl((w.wet||0)+(w.rain>.05?w.rain*.12:-.012)*dt,0,1);
 if(w.rain>.6&&dt>0&&R()<w.rain*dt*.02)play('thunder')}
SOUNDS.thunder=function(D,t){N(D,{t:t+.5+R(),ft:'lowpass',f:500,f2:60,d:4,v:.9,brown:true,at:.3});N(D,{t:t+.6+R(),ft:'lowpass',f:300,d:3,v:.6,brown:true,rate:.6,at:.5})};SVOL.thunder=.5;SDUR.thunder=6;

/* =====================================================================
   BELYSNING (lyskart i halv oppløsning, multiply) + regn og refleksjoner
   ===================================================================== */
let LC=null,LX=null,LA=null,LI=null;const LM=24,LS=.5,BIG=[];
// FIKS3-FX (P2-F): frontlyskjeglene og de store lysene tegnes med én drawImage av en forhåndsdoblet sprite i stedet for to 'lighter'-strøk (samme sum når 2·s < 255).
const _cspr2=new Map();
const _lspr2=new Map();function lightSpr2(col){let s=_lspr2.get(col);if(s)return s;const a=lightSpr(col);s=mk(a.width,a.height);const x=s.getContext('2d');x.globalCompositeOperation='lighter';x.drawImage(a,0,0);x.drawImage(a,0,0);if(_lspr2.size>40)_lspr2.clear();_lspr2.set(col,s);return s}
function coneSpr2(col){let s=_cspr2.get(col);if(s)return s;const a=coneSpr(col);s=mk(a.width,a.height);const x=s.getContext('2d');x.globalCompositeOperation='lighter';x.drawImage(a,0,0);x.drawImage(a,0,0);if(_cspr2.size>40)_cspr2.clear();_cspr2.set(col,s);return s}
const C_NIGHT=[30,40,84],C_DUSK=[250,158,110],C_DAWN=[230,170,178],C_DAY=[255,255,255];
function ambient(){const dl=W.daylight(),h=W.clock%24,D=h<12?C_DAWN:C_DUSK,rain=W.weather?W.weather.rain||0:0;let a,b,t;
 if(dl>=.5){a=D;b=C_DAY;t=(dl-.5)*2;t=t*t*(3-2*t)}else{a=C_NIGHT;b=D;t=dl*2;t=t*t}
 const o=FXS.amb;for(let i=0;i<3;i++)o[i]=a[i]+(b[i]-a[i])*t;
 // gylden time: lav sol gir varmere lys selv før skumringen
 const su=W.sun;if(su&&su.warm>0&&su.k>0&&dl>.3){const w=su.warm*su.k*Math.min(1,(dl-.3)*2);o[1]*=1-.13*w;o[2]*=1-.3*w}if(rain>0){o[0]*=1-.24*rain;o[1]*=1-.19*rain;o[2]*=1-.1*rain}return o}
function drawLight(c){const am=ambient(),dark=1-(am[0]*.3+am[1]*.59+am[2]*.11)/255;FXS.dark=dark;const rain=W.weather?W.weather.rain||0:0,wet=W.weather?W.weather.wet||0:0;
 const rdt=Math.min(.05,Math.max(0,E.rt-FXS.lastRT));FXS.lastRT=E.rt;
 const PN=performance.now.bind(performance),LT=FXS.lt||(FXS.lt={build:0,blit:0,bloom:0,small:0,front:0,n:0}),tA=PN();
 if(dark>.004){const w=Math.ceil((E.W+2*LM)*LS),h=Math.ceil((E.H+2*LM)*LS);if(!LC){LC=mk(w,h);LX=LC.getContext('2d')}if(LC.width!==w||LC.height!==h){LC.width=w;LC.height=h}
  const x=LX;x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over';x.globalAlpha=1;
  const z=W.cam.z*LS,ox=(E.W/2+LM)*LS,oy=(E.H/2+LM)*LS,cx=W.cam.x,cy=W.cam.y,cr=W.cam.cr,sr=W.cam.sr,rr0=W.cam.r||0,boost=.55+dark*1.1,a0=am[0]|0,a1=am[1]|0,a2=am[2]|0;
  // (YTELSE-2) små lys splattes i JS (én putImageData), store lys og frontlyskjegler tegnes etterpå som før ('lighter' er additivt, rekkefølgen spiller ingen rolle)
  const spl=FXS.splat!==false;if(spl&&(!LA||LA.length!==w*h*3)){LA=new Int32Array(w*h*3);LI=x.createImageData(w,h)}let nS=0;BIG.length=0;
  const tS0=PN(),L=W.lights;for(let i=0;i<L.length;i++){const l=L[i];if(!ok(l.x)||!ok(l.y))continue;const dx=l.x-cx,dy=l.y-cy,sx=(cr*dx-sr*dy)*z+ox,sy=(sr*dx+cr*dy)*z+oy,la=l.a==null?1:l.a;
   if(l.cone){BIG.push(i);continue}
   const r=(l.r||0)*z;if(r<.7||sx<-r||sx>w+r||sy<-r||sy>h+r)continue;
   if(spl&&r<=(FXS.splRL||SPL_R)){let g=0;for(let k=Math.min(2,la*boost);k>.02;k-=1)g+=Math.min(1,k);if(g>0){if(!nS)LA.fill(0);splatLight(LA,w,h,sx,sy,r,l.c,g);nS++}}else BIG.push(i)}
  LT.spl=(LT.spl||0)*.9+(PN()-tS0)*.1;const tA1=PN();if(nS){splatOut(LA,LI,a0,a1,a2);const tA2=PN();LT.out=(LT.out||0)*.9+(tA2-tA1)*.1;x.putImageData(LI,0,0);if(FXS.ltFlush)x.getImageData(0,0,1,1);LT.put=(LT.put||0)*.9+(PN()-tA2)*.1}else{x.fillStyle='rgb('+a0+','+a1+','+a2+')';x.fillRect(0,0,w,h)}
  x.globalCompositeOperation='lighter';
  for(const i of BIG){const l=L[i],dx=l.x-cx,dy=l.y-cy,sx=(cr*dx-sr*dy)*z+ox,sy=(sr*dx+cr*dy)*z+oy,la=l.a==null?1:l.a;
   if(l.cone){const cn=l.cone,len=(cn.len||16)*z;if(sx>-len&&sx<w+len&&sy>-len&&sy<h+len){const an=(cn.a||0)+rr0,spd=cl(cn.spread||.4,.05,1.2),hh=len*Math.tan(spd)/(2*CONE_TB);const co=Math.cos(an),si=Math.sin(an),k=Math.min(2,la*boost*1.3);x.setTransform(co,si,-si,co,sx,sy);if(k>1.02||FXS.cone1===false){if(FXS.cone1===false){for(let kk=k;kk>.02;kk-=1){x.globalAlpha=Math.min(1,kk);x.drawImage(coneSpr(l.c),0,-hh,len,hh*2)}}else{x.globalAlpha=k/2;x.drawImage(coneSpr2(l.c),0,-hh,len,hh*2)}}else if(k>.02){x.globalAlpha=k;x.drawImage(coneSpr(l.c),0,-hh,len,hh*2)}x.setTransform(1,0,0,1,0,0)}}
   const r=(l.r||0)*z*(l.cone?.12:1);if(r<.7||sx<-r||sx>w+r||sy<-r||sy>h+r)continue;const k=Math.min(2,la*boost);
   if(k>1.02&&FXS.cone1!==false){x.globalAlpha=k/2;x.drawImage(lightSpr2(l.c),sx-r,sy-r,r*2,r*2)}else{const ls=lightSpr(l.c);for(let kk=k;kk>.02;kk-=1){x.globalAlpha=Math.min(1,kk);x.drawImage(ls,sx-r,sy-r,r*2,r*2)}}}
  if(FXS.ltFlush)x.getImageData(0,0,1,1);const tBg=PN();LT.big=(LT.big||0)*.9+(tBg-tA1-(LT.out||0)-(LT.put||0))*.1;
  // FIKS3-FX: render.js baker motorvignetten (E.drawVig, ~1 ms) inn i lyskartet og slår av E.drawVig for dette bildet (bakeLM returnerer true)
  let vigBaked=false;if(W.render&&W.render.bakeLM){try{vigBaked=W.render.bakeLM(x,w,h,LM,LS)===true}catch(e){}}E.noVig=vigBaked;
  // FIKS3-FX (P2-F): oppskaleringen av lyskartet er den dyre delen av multiply-blitten i Skia (bilineær sampling per målpiksel: ~2,5 av ~3,3 ms).
  // På lav/medium skaleres det med nærmeste nabo (målt ~60 % billigere); lyskartet er glatt, så trappetrinn på 2 CSS-px syns knapt. 'høy' beholder bilineær.
  const smooth=FXS.lmSmooth!=null?!!FXS.lmSmooth:!(W.render&&W.render.quality!=='høy');
  if(FXS.ltFlush){x.getImageData(0,0,1,1);c.getImageData(0,0,1,1)}const tB=PN();c.save();c.globalCompositeOperation='multiply';c.globalAlpha=1;if(!smooth)c.imageSmoothingEnabled=false;c.drawImage(LC,-LM,-LM,E.W+2*LM,E.H+2*LM);c.imageSmoothingEnabled=true;if(FXS.ltFlush)c.getImageData(0,0,1,1);const tC=PN();
  // bloom og våte refleksjoner
  // bloom og våte refleksjoner: få, små sprites rett på hovedlerretet (billigere enn et fullskjermlag)
  c.globalCompositeOperation='lighter';const Z=W.cam.z,ox2=E.W/2,oy2=E.H/2,refl=wet>.12?wet:0;
  for(let i=0;i<L.length;i++){const l=L[i];if(!ok(l.x)||!(l.r>=2.5)||l.cone)continue;const bl=+l.bloom||0,hz=l.r>=5&&dark>.3,rf=refl&&dark>.25&&l.r>=3.5;if(!bl&&!hz&&!rf)continue;
   const dx=l.x-cx,dy=l.y-cy,sx=(cr*dx-sr*dy)*Z+ox2,sy=(sr*dx+cr*dy)*Z+oy2,r=l.r*Z;if(sx<-r||sx>E.W+r||sy<-r||sy>E.H+r)continue;const la=Math.min(1.2,l.a==null?1:l.a),ls=lightSpr(l.c);
   if(bl){const rr=r*(bl>=1?.42:.2);c.globalAlpha=Math.min(1,la*(.2+dark*.35)*bl);c.drawImage(ls,sx-rr,sy-rr,rr*2,rr*2)}else if(hz){const rr=r*.28;c.globalAlpha=la*dark*.22;c.drawImage(ls,sx-rr,sy-rr,rr*2,rr*2)}
   if(rf){c.globalAlpha=Math.min(1,la*refl*dark*.5);c.drawImage(ls,sx-r*.13,sy-r*.05,r*.26,r*1.5)}}
  if(FXS.ltFlush)c.getImageData(0,0,1,1);const tD=PN();
  // små lys (baklys, bremselys, signaler, vinduer): glød og en kjerne som lyser over mørket
  // FIKS3-FX (P2-F): når kameraet er langt ute (z < 4,2 px/m) tegnes bare hver 2. (z < 3,6: hver 3.) svake lille lys (vinduer, r ≤ 3, a ≤ 0,4) – litt sterkere, så summen er omtrent lik
  if(dark>.2){const thin=FXS.thin===false?1:Z<3.6?3:Z<4.2?2:1,tk=Math.sqrt(thin);for(let i=0;i<L.length;i++){const l=L[i];if(!ok(l.x)||l.cone||!(l.r<4.5))continue;const dx=l.x-cx,dy=l.y-cy,sx=(cr*dx-sr*dy)*Z+ox2,sy=(sr*dx+cr*dy)*Z+oy2,r=Math.max(3,l.r*Z*.75);if(sx<-r||sx>E.W+r||sy<-r||sy>E.H+r)continue;
    let la=Math.min(1.2,l.a==null?1:l.a);if(thin>1&&l.r<=3&&la<=.4){if((((l.x*7.31+l.y*13.17)|0)&0x7fffffff)%thin)continue;la*=tk}c.globalAlpha=Math.min(1,la*dark*1.1);c.drawImage(lightSpr(l.c),sx-r,sy-r,r*2,r*2)}}
  if(FXS.ltFlush)c.getImageData(0,0,1,1);const tE=PN();
  // frontlys: refleks på asfalten rett foran lyktene og en hvit kjerne
  if(dark>.25){for(let i=0;i<L.length;i++){const l=L[i];if(!l.cone||!ok(l.x))continue;const dx=l.x-cx,dy=l.y-cy,sx=(cr*dx-sr*dy)*Z+ox2,sy=(sr*dx+cr*dy)*Z+oy2,an=(l.cone.a||0)+rr0,co=Math.cos(an),si=Math.sin(an),r=2.2*Z;if(sx<-60||sx>E.W+60||sy<-60||sy>E.H+60)continue;
    const la=Math.min(1,l.a==null?1:l.a);c.globalAlpha=la*dark*.5;c.drawImage(lightSpr('#fff2d8'),sx+co*r*1.4-r*1.5,sy+si*r*1.4-r*1.5,r*3,r*3);c.globalAlpha=la*dark*.8;c.drawImage(lightSpr('#ffffff'),sx-r*.35,sy-r*.35,r*.7,r*.7)}}
  c.restore();if(FXS.ltFlush)c.getImageData(0,0,1,1);const tF=PN(),m=.1;LT.build+=(tB-tA-LT.build)*m;LT.blit+=(tC-tB-LT.blit)*m;LT.bloom+=(tD-tC-LT.bloom)*m;LT.small+=(tE-tD-LT.small)*m;LT.front+=(tF-tE-LT.front)*m;LT.n=nS}
 // dagslys: sterke lys (nitro, eksplosjoner, blink) lyser opp bakken også om dagen (additivt)
 if(dark<.5){const L=W.lights,Z=W.cam.z,cx=W.cam.x,cy=W.cam.y,cr=W.cam.cr,sr=W.cam.sr;let s0=false;for(let i=0;i<L.length;i++){const l=L[i];if(!l.day||!ok(l.x))continue;const dx=l.x-cx,dy=l.y-cy,sx=(cr*dx-sr*dy)*Z+E.W/2,sy=(sr*dx+cr*dy)*Z+E.H/2,r=l.r*Z*.6;if(sx<-r||sx>E.W+r||sy<-r||sy>E.H+r)continue;
   if(!s0){c.save();c.globalCompositeOperation='lighter';s0=true}c.globalAlpha=Math.min(1,(l.a==null?1:l.a)*l.day*.42*(1-dark));c.drawImage(lightSpr(l.c),sx-r,sy-r,r*2,r*2)}if(s0)c.restore()}
 if(!(dark>.004)&&E.noVig)E.noVig=false;
 if(rain>.02)drawRain(c,rain,rdt,dark)}
function drawRain(c,rain,rdt,dark){const W2=E.W,H2=E.H,n=Math.round(drops.length*rain),wx=.18+FXS.wind.x*.03;c.save();c.globalCompositeOperation='source-over';
 c.strokeStyle=dark>.4?'rgba(150,170,205,.38)':'rgba(205,218,235,.42)';c.lineWidth=1;c.beginPath();
 for(let i=0;i<n;i++){const d=drops[i];d.y+=rdt*d.s*2.2;d.x+=rdt*d.s*2.2*wx*H2/W2;if(d.y>1){d.y-=1;d.x=R()}if(d.x>1)d.x-=1;const x=d.x*W2,y=d.y*H2,L=d.l*20;c.moveTo(x,y);c.lineTo(x-L*wx,y-L)}c.stroke();
 const ns=Math.round(rain*5*(rdt*60));for(let i=0;i<ns;i++){const s=splashes[splI=(splI+1)%splashes.length];s.x=R()*W2;s.y=R()*H2;s.t=0}
 c.strokeStyle=dark>.4?'rgba(160,180,210,.5)':'rgba(220,230,245,.55)';c.beginPath();for(const s of splashes){if(s.t>.25)continue;s.t+=rdt;const r=(.04+s.t*.9)*W.cam.z*LS;c.moveTo(s.x+r,s.y);c.ellipse(s.x,s.y,r,r*.45,0,0,TAU)}c.stroke();c.restore()}

/* =====================================================================
   MODUL
   ===================================================================== */
function updWind(){const t=W.t,a=.4+Math.sin(t*.031)*.7+Math.sin(t*.0137)*.5,s=1.1+Math.sin(t*.11)*.45+Math.sin(t*.043)*.3;FXS.wind.x=Math.cos(a)*s;FXS.wind.y=Math.sin(a)*s}
function lampFallback(){lampChk-=1/60;if(lampChk<=0){lampChk=1;lampProps=W.props.some(p=>p.type==='lykt')||!!W.spawnVehicle}if(lampProps)return;const dl=W.daylight();if(dl>.85)return;const v=W.cam.view;
 for(const s of lampSpots){if(s.x<v.x0-12||s.x>v.x1+12||s.y<v.y0-12||s.y>v.y1+12)continue;W.light(s.x,s.y,9,'#ffd7a0',.7*(1-dl),{bloom:.5})}}
W.mods.push({name:'fx',order:10,
 init(){W.fx.clear();rockets.length=0;bfire.length=0;jetN=0;flashes.length=0;rings.length=0;for(const ev of engVoices)ev.h=null;engHandles.length=0;sirens.clear();tireN=0;scrapeN=0;
  const w0=W.weather||{};W.weather={rain:0,wet:0,target:0,auto:!!(W.settings&&W.settings.rain),_hr:Math.floor(W.clock)};
  lampSpots=(W.propSpots||[]).filter(s=>s.type==='lykt');lampChk=0;
  if(W.explode===_coreExplode)W.explode=function(x,y,power){W.event('explosion',x,y,(power||1)*8,{power:power||1});W.fx.explosion(x,y,power);W.sfx.explosion(x,y,power)}},
 update(dt){FXS.frame++;updWind();updWeather(dt);updFires(dt);updBooms(dt);try{onEvents();updRockets(dt);updFlashes(dt);autoDust(dt);speedFx(dt)}catch(e){console.error(e)}updParts(dt);for(let i=puddles.length-1;i>=0;i--){const p=puddles[i];p.life-=dt*(W.weather&&W.weather.rain>.2?.2:1);if(p.life<=0)puddles.splice(i,1)}
  fadeDecals(dt);lampFallback();try{updAudio(dt)}catch(e){console.warn('fx audio',e)}},
 contact(info){if(W.spawnVehicle||info.sensor)return;const a=info.a,b=info.b;if((a&&a.kind==='building')||(b&&b.kind==='building')){if(info.imp>.6){W.sfx.crash(info.imp*500,info.x,info.y,'stone');W.fx.dust(info.x,info.y,3)}}},
 drawDecal(c){drawDecals(c)},
 drawMid(c){drawPartsMid(c)},
 drawHigh(c){if(!W.render)drawTireSmoke(c);drawPartsHigh(c);drawJets(c);drawBooms(c);drawRings(c)},
 drawLight(c){drawLight(c)}
});
})();
