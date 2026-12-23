/* ===== SVING – GATEKAMP: RACERE (Agent BIL) =====
   Bilutvalg (W.CARS), oppgraderinger, racerbiler (W.spawnRacer), ideallinje med fartsprofil, AI-førere med personlighet,
   nitro, slipstrøm, hendelser (near_miss, overtake, nitro_on/off) og fysiske baneelementer (sperringer, dekkstabler, kjegler, ramper).
   Krever vehicles.js. Enheter: meter, sekunder, radianer. Lokalt bilrom: +x forover, +y høyre. */
(function(){
'use strict';
const TAU=Math.PI*2,GR=9.81,cos=Math.cos,sin=Math.sin,abs=Math.abs,hyp=Math.hypot,clamp=(v,a,b)=>v<a?a:v>b?b:v,sgn=v=>v<0?-1:v>0?1:0,rnd=(a,b)=>a+Math.random()*(b-a);
const RC={lineCache:new Map(),props:[],blocks:[],trackRef:null,order:[],nmT:{},num:1,evT:0};
W.RC=RC;W.racers=[];

/* ---------------- bilutvalget ---------------- */
// P = effekt ved hjul (W), vmax (m/s), mu = dekkgrep, drive = [andel foran, bak], driftC = hvor lett bakenden slipper (0..0,5), tq = maks trekkraft i 1. gir (g)
W.CARS=[
 {id:'spire',navn:'Spire GTi',klasse:'Hot hatch',pris:0,motor:'i4turbo',beskr:'Kvikk forhjulstrekker. Lett å kjøre, griper som en terrier.',
  len:4.1,wid:1.8,mass:1180,P:182e3,vmax:60,mu:1.15,drive:[1,0],driftC:0,tq:1.08,turbo:true,gears:6,redline:7000,steer:.62,h:.47,wbF:1.04,wbR:1.48,rg:1.0,brake:1.1,hp:110,tough:1.5,df:0,
  form:'hatch',farger:['#e8402a','#f2f2f2','#2f6fe0','#ffcf2a','#1d1d1f'],look:{stripe:'dobbel',col2:'#ffffff',spoiler:'lav',lamp:'firkant',tail:'firkant'},exhaust:[{x:-2.05,y:.45}]},
 {id:'bolt',navn:'Bolt Rallye R4',klasse:'Rallybil',pris:18000,motor:'boxer',beskr:'Firehjulstrekk og boxermotor. Elsker grus, sladd og hopp.',
  len:4.3,wid:1.85,mass:1310,P:205e3,vmax:60,mu:1.17,drive:[.4,.6],driftC:.14,tq:1.15,lg:.85,turbo:true,gears:6,redline:7600,steer:.62,h:.52,wbF:1.32,wbR:1.3,rg:1.02,brake:1.12,hp:130,tough:1.8,df:.15,loose:1.12,
  form:'rally',farger:['#1e5bd8','#f4f4f4','#ffb000','#d8262a'],look:{stripe:'rally',col2:'#ffd23a',col3:'#111',spoiler:'vinge',lamp:'rund',tail:'firkant',lightPod:true,roofScoop:true},exhaust:[{x:-2.15,y:-.55}]},
 {id:'hammer',navn:'Hammer V8 Bandit',klasse:'Muskelbil',pris:26000,motor:'v8',beskr:'Tung, rå og høylytt. Bakhjulsspinn når du bare tenker på gass.',
  len:4.85,wid:1.96,mass:1640,P:370e3,vmax:70,mu:1.13,drive:[0,1],driftC:.3,tq:1.0,turbo:false,gears:5,redline:6300,steer:.58,h:.53,wbF:1.5,wbR:1.42,rg:.98,brake:1.0,hp:150,tough:2.1,df:0,
  form:'muscle',farger:['#111214','#c81d25','#f2b705','#2a6e3a','#e8e8e8'],look:{stripe:'dobbel',col2:'#f4f4f4',spoiler:'and',lamp:'rund',tail:'bar',scoop:true},exhaust:[{x:-2.42,y:-.5},{x:-2.42,y:.5}]},
 {id:'kaze',navn:'Kaze RX',klasse:'Lett sportsbil',pris:22000,motor:'rotary',beskr:'Fjærlett med wankelmotor som hyler til 9000. Kjøres med fingerspissene.',
  len:4.3,wid:1.78,mass:1140,P:215e3,vmax:64,mu:1.14,drive:[0,1],driftC:.2,tq:.85,turbo:false,gears:6,redline:9000,steer:.62,h:.46,wbF:1.25,wbR:1.25,rg:1.02,brake:1.15,hp:110,tough:1.5,df:.1,
  form:'rotary',farger:['#f7c600','#e8e8e8','#c0182a','#3a3f47','#2dbf8f'],look:{stripe:'side',col2:'#1a1a1a',spoiler:'hoy',lamp:'smal',tail:'bar'},exhaust:[{x:-2.15,y:.4}]},
 {id:'sabel',navn:'Sabel S15 Drift',klasse:'Drift-bil',pris:30000,motor:'i4turbo',beskr:'Bygget for sideveis fart. Stor turbo, låst diff og vinkel for dager.',
  len:4.45,wid:1.86,mass:1240,P:300e3,vmax:66,mu:1.14,drive:[0,1],driftC:.46,tq:1.0,turbo:true,gears:6,redline:7800,steer:.7,h:.48,wbF:1.32,wbR:1.32,rg:.97,brake:1.08,hp:120,tough:1.7,df:.05,hbMu:.72,
  form:'drift',farger:['#ff4fa3','#7d3cff','#18c3e8','#f2f2f2','#121212'],look:{stripe:'flamme',col2:'#121212',spoiler:'hoy',lamp:'smal',tail:'bar',vents:true},exhaust:[{x:-2.25,y:.55}]},
 {id:'nordlys',navn:'Nordlys GT8',klasse:'Grand tourer',pris:52000,motor:'v8',beskr:'Biturbo V8 og lang akselavstand. Stabil i høy fart, brutal ut av svingene.',
  len:4.75,wid:1.98,mass:1560,P:410e3,vmax:79,mu:1.17,drive:[0,1],driftC:.18,tq:1.0,turbo:true,gears:7,redline:7000,steer:.58,h:.47,wbF:1.48,wbR:1.42,rg:1.0,brake:1.2,hp:140,tough:1.9,df:.35,
  form:'gt',farger:['#0f3d2e','#9a9fa5','#1b2a5a','#e9e4d8','#7a0e1a'],look:{stripe:'ingen',spoiler:'lav',lamp:'smal',tail:'bar',vents:true},exhaust:[{x:-2.38,y:-.45},{x:-2.38,y:-.3},{x:-2.38,y:.3},{x:-2.38,y:.45}]},
 {id:'falk',navn:'Falk Veloce V12',klasse:'Superbil',pris:85000,motor:'v12',beskr:'Midtmotor V12, firehjulstrekk og vinger som presser den i asfalten.',
  len:4.55,wid:2.04,mass:1430,P:530e3,vmax:89,mu:1.27,drive:[.32,.68],driftC:.08,tq:1.2,turbo:false,gears:7,redline:8800,steer:.58,h:.4,wbF:1.38,wbR:1.32,rg:1.0,brake:1.3,hp:130,tough:1.8,df:1.0,stance:.04,tireW:.36,
  form:'super',farger:['#ff6a00','#e0001b','#f5f5f5','#0c0c0e','#8fe000'],look:{stripe:'bred',col2:'#111111',spoiler:'vinge',wingCol:'#151515',lamp:'smal',tail:'bar',vents:true},exhaust:[{x:-2.3,y:-.18},{x:-2.3,y:.18}]},
 {id:'trofast',navn:'Gamle Trofast',klasse:'Gammel pickup',pris:6000,motor:'diesel',beskr:'Rusten diesel-pickup med lasteplan. Treg, tung og nesten umulig å knuse.',
  len:5.3,wid:2.0,mass:2150,P:125e3,vmax:46,mu:.97,drive:[0,1],driftC:.25,tq:.66,turbo:true,gears:5,redline:4400,idle:650,steer:.58,h:.75,wbF:1.7,wbR:1.6,rg:1.0,brake:.9,hp:220,tough:3.2,df:0,tireW:.34,
  form:'pickup',farger:['#7a8f5a','#a3442f','#5a6f8a','#c8b27a','#e0ddd2'],look:{stripe:'ingen',spoiler:'ingen',lamp:'rund',tail:'firkant'},exhaust:[{x:-2.62,y:.7}]}];
W.CAR={};for(const c of W.CARS)W.CAR[c.id]=c;

/* ---------------- oppgraderinger (nivå 0–3) ---------------- */
W.UPGRADES={
 motor:{navn:'Motor',beskr:'Mer effekt og høyere toppfart.',nivaaer:[{navn:'Standard',pris:0},{navn:'Gatetrim',pris:2500},{navn:'Sport',pris:6000},{navn:'Racing',pris:12000}]},
 turbo:{navn:'Turbo',beskr:'Mer trykk – og turbo-sus. Gir turbo til sugemotorer.',nivaaer:[{navn:'Ingen/standard',pris:0},{navn:'Liten turbo',pris:3000},{navn:'Stor turbo',pris:7000},{navn:'Twin-turbo',pris:14000}]},
 nitro:{navn:'Nitro',beskr:'Kraftigere og lengre nitro-støt.',nivaaer:[{navn:'1 flaske',pris:0},{navn:'2 flasker',pris:2000},{navn:'Racing-nitro',pris:5000},{navn:'Rakett',pris:10000}]},
 dekk:{navn:'Dekk',beskr:'Mer grep i svinger og under bremsing.',nivaaer:[{navn:'Gatedekk',pris:0},{navn:'Sportsdekk',pris:2000},{navn:'Semi-slicks',pris:5000},{navn:'Slicks',pris:9000}]},
 fjaering:{navn:'Fjæring',beskr:'Lavere og stivere: mindre krenging, skarpere styring.',nivaaer:[{navn:'Standard',pris:0},{navn:'Senket',pris:1800},{navn:'Coilovers',pris:4500},{navn:'Racing',pris:8500}]},
 vekt:{navn:'Vekt',beskr:'Fjern vekt: bedre akselerasjon, bremsing og svingevne.',nivaaer:[{navn:'Standard',pris:0},{navn:'Strippet',pris:2200},{navn:'Karbon',pris:6500},{navn:'Racing-skall',pris:12000}]}};
const UPK=Object.keys(W.UPGRADES);
function lvl(up,k){return clamp(Math.round((up&&up[k])||0),0,3)}

/* fartsskala (runde 4, «mer fart»): alle racere raskere, kortere giring, mindre luftmotstand, mer grep og sterkere nitro */
/* RESPONS: mu 1,28 → 1,34 (+5 % grep: kvikkere sving, kraftigere start og nedbremsing for alle) */
W.SPEEDK=Object.assign({v:1.42,P:1.75,tq:1.3,tqX:.8,mu:1.34,dfA:.0012,gexp:.9,nitro:1.45,nitroV:1.22,regen:2.2},W.SPEEDK||{});
W.carSpec=function(carId,up){const C=W.CAR[carId]||W.CARS[0],m=lvl(up,'motor'),t=lvl(up,'turbo'),n=lvl(up,'nitro'),d=lvl(up,'dekk'),f=lvl(up,'fjaering'),w=lvl(up,'vekt');
 const S={n:C.navn,type:'racer',race:true,style:'race',form:C.form,look:C.look,carId:C.id,engineType:C.motor,
  len:C.len,wid:C.wid,mass:C.mass*(1-.05*w),P:C.P*(1+.085*m)*(1+(C.turbo?.065:.055)*t),vmax:C.vmax*(1+.022*m+.012*t),mu:C.mu*(1+.04*d),
  wbF:C.wbF,wbR:C.wbR,h:C.h*(1-.08*f),steer:C.steer*(1+.03*f),brake:C.brake*(1+.03*d+.02*w),drive:C.drive.slice(),gears:C.gears,hp:C.hp,tough:C.tough,cap:2,fuel:999,
  boom:1.4,shift:C.motor==='diesel'?.22:.1-.012*f,tcs:false,cols:C.farger,turbo:C.turbo||t>0,driftC:C.driftC,drift:clamp(C.driftC*2.2,0,1),tq:C.tq*(1+.04*m+.04*t)*(1+.03*w),
  Bk:14+f*1.2+d*.6,df:(C.df||0)*(1+.15*f),redline:C.redline,idle:C.idle||900,nitroP:.42+.13*n,nitroDrain:1/(2.8+n*.9),exhaust:C.exhaust,
  tireW:(C.tireW||.3)+d*.012,tireL:.72,stance:(C.stance||0)+f*.01,hbMu:C.hbMu||.78,rim:'#aab0b6',loose:C.loose||1,fwdT:C.drive[0]>.7?(C.fwdT||1.1):0,lg:C.lg||0};
 {const K=W.SPEEDK;S.vmax*=K.v;S.P*=K.P;S.tq*=K.tq;S.mu*=K.mu;S.df+=S.mass*K.dfA;S.gexp=K.gexp;S.nitroP*=K.nitro;S.nitroV=K.nitroV;S.shift*=W.shiftK!=null?W.shiftK:.45; /* RESPONS: raskere girskift (var ×0,7) */S.Bk*=1.05;
  // FIKS2 «rått raskt»: momenttaket var så lavt at effekten nesten aldri betydde noe (Falk 530 kW var bare 6 % raskere enn Spire).
  // Nå er bilen effektbegrenset over ca. K.tqX (andel av hvert girs toppfart), momentbegrenset under. Bilens egen tq gir litt karakter.
  if(K.tqX){const g1=S.vmax*Math.pow(1/S.gears,S.gexp||.78)*1.04,tqP=(S.P/S.mass)/(K.tqX*GR*g1);S.tq=Math.max(S.tq,tqP*Math.pow((C.tq||1)/1.05,.5))}}
 S.wb=S.wbF+S.wbR;S.wF=S.wbR/S.wb;S.rg=(C.rg||1)*(1+.005*f);S.track=S.wid*.86;S.kDrag=S.P*.88/Math.pow(S.vmax,3);S.vlo=Math.max(2.2,S.vmax*.085);S.rr=.0095;
 S.inertia=S.mass*(S.len*S.len+S.wid*S.wid)/12*1.05;return S};
W.carStats=function(carId,up){const K=W.SPEEDK,S0=W.carSpec(carId,up),S=Object.assign({},S0,{P:S0.P/K.P,vmax:S0.vmax/K.v,mu:S0.mu/K.mu,df:S0.df-S0.mass*K.dfA,tq:S0.tq/K.tq}),pw=S.P/S.mass;
 return{kraft:clamp(S.P/60e3,0,10),vekt:clamp((2300-S.mass)/120,0,10),grep:clamp((S.mu-.9)/.045+S.df*.8,0,10),toppfart:clamp((S.vmax-40)/5.2,0,10),akselerasjon:clamp(pw/42+S.tq*2,0,10),drift:clamp(S.driftC*20+(S.drive[0]<.2?1:0),0,10)}};
W.upgradeCost=(k,lv)=>W.UPGRADES[k]&&W.UPGRADES[k].nivaaer[lv]?W.UPGRADES[k].nivaaer[lv].pris:0;

/* forhåndsvisning (garasje/meny), skjermrom */
const preview={};
W.drawCarPreview=function(c,carId,x,y,scale,ang,color,up){const C=W.CAR[carId];if(!C||!W.VK||!W.VK.drawVehBody)return;const key=carId+'|'+(color||'');let v=preview[key];
 if(!v){const S=W.carSpec(carId,up);v={spec:S,len:S.len,wid:S.wid,color:color||C.farger[0],delta:.12,flat:[false,false,false,false],wheelOff:[false,false,false,false],parts:{bf:true,bb:true,hood:true,dl:true,dr:true,trunk:true},
  lightsOk:[true,true,true,true],glass:{f:0,b:0,l:0,r:0},dents:[],zone:{f:0,b:0,l:0,r:0},id:7,lights:true,brakeOn:false,revOn:false,wrecked:false,burning:false,racer:null};W.VK.buildRaceOutline(v);preview[key]=v}
 c.save();c.translate(x,y);c.rotate(ang||0);c.scale(scale,scale);c.fillStyle='rgba(0,0,0,.35)';c.save();c.translate(.18,.26);c.beginPath();const o=v.outline;c.moveTo(o[0],o[1]);for(let i=2;i<o.length;i+=2)c.lineTo(o[i],o[i+1]);c.closePath();c.fill();c.restore();
 W.VK.drawVehBody(c,v,false);c.restore()};

/* ---------------- ideallinje ---------------- */
const DS=2;
function prepLine(src){if(!src||src.length<2)return null;let raw=src.map(p=>({x:p.x,y:p.y,w:p.w||9}));
 let closed=src.closed!=null?!!src.closed:hyp(raw[0].x-raw[raw.length-1].x,raw[0].y-raw[raw.length-1].y)<20&&raw.length>3;
 if(closed&&hyp(raw[0].x-raw[raw.length-1].x,raw[0].y-raw[raw.length-1].y)<1)raw.pop();
 // jevn oppsampling (DS m)
 const P=[],segs=closed?raw.length:raw.length-1;let carry=0;
 for(let i=0;i<segs;i++){const a=raw[i],b=raw[(i+1)%raw.length],l=hyp(b.x-a.x,b.y-a.y);if(l<1e-3)continue;let t=carry;while(t<l){const u=t/l;P.push({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,w:a.w+(b.w-a.w)*u});t+=DS}carry=t-l}
 if(!closed){const e=raw[raw.length-1];P.push({x:e.x,y:e.y,w:e.w})}
 const N=P.length;if(N<4)return null;const at=i=>closed?(i%N+N)%N:clamp(i,0,N-1);
 const cx=new Float32Array(N),cy=new Float32Array(N),nx=new Float32Array(N),ny=new Float32Array(N),hw=new Float32Array(N),o=new Float32Array(N),W2=new Float32Array(N);
 for(let i=0;i<N;i++){cx[i]=P[i].x;cy[i]=P[i].y;W2[i]=P[i].w}
 for(let i=0;i<N;i++){const a=P[at(i-1)],b=P[at(i+1)];let tx=b.x-a.x,ty=b.y-a.y;const l=hyp(tx,ty)||1;tx/=l;ty/=l;nx[i]=-ty;ny[i]=tx;hw[i]=Math.max(.3,P[i].w/2-1.9)}
 // FIKS3: faste ting langs banen (lyktestolper, trær, skilt, hydranter …) – linja holder avstand til dem (AI-en klippet lyktestolper i 190 km/t)
 const lo=new Float32Array(N),hi=new Float32Array(N);for(let i=0;i<N;i++){lo[i]=-hw[i];hi[i]=hw[i]}
 try{const PR=W.VK&&W.VK.props;if(PR&&PR.length){const G=new Map(),cs=8,key=(x,y)=>Math.floor(x/cs)*65536+Math.floor(y/cs);
   for(const r of PR){if(r.state==='gone'||r.state==='broken'||!r.D||!(r.D.st||r.D.r))continue;const k=key(r.x,r.y);let b=G.get(k);if(!b)G.set(k,b=[]);b.push(r)}
   for(let i=0;i<N;i++){const x=cx[i],y=cy[i],R=P[i].w/2+3;for(let gx=Math.floor((x-R)/cs);gx<=Math.floor((x+R)/cs);gx++)for(let gy=Math.floor((y-R)/cs);gy<=Math.floor((y+R)/cs);gy++){const b=G.get(gx*65536+gy);if(!b)continue;
     for(const r of b){const dx=r.x-x,dy=r.y-y,al=-dx*ny[i]+dy*nx[i];if(abs(al)>3.1)continue;const q=dx*nx[i]+dy*ny[i],rr=(r.D.r||.4)+(W.aiPropGap!=null?W.aiPropGap:2.1);if(abs(q)>R)continue;
      if(q>0)hi[i]=Math.min(hi[i],q-rr);else lo[i]=Math.max(lo[i],q+rr)}}
    if(lo[i]>hi[i]){const m=(lo[i]+hi[i])/2;lo[i]=hi[i]=clamp(m,-hw[i],hw[i])}}
   }}catch(e){console.error(e)}
 // FIKS3: ramper i en kurve kjøres rundt (flyturen går rett fram og ender i sperringa); ramper på rett strekke hoppes
 try{const T=W.track;if(T&&T.ramps&&src===T.line){const ang=(i,j)=>{const a1=Math.atan2(cy[at(i+1)]-cy[at(i-1)],cx[at(i+1)]-cx[at(i-1)]),a2=Math.atan2(cy[at(j+1)]-cy[at(j-1)],cx[at(j+1)]-cx[at(j-1)]);let d=a2-a1;while(d>Math.PI)d-=TAU;while(d<-Math.PI)d+=TAU;return d};
   for(const r of T.ramps){let i0=-1,bd=1e9;for(let i=0;i<N;i++){const d=hyp(cx[i]-r.x,cy[i]-r.y);if(d<bd){bd=d;i0=i}}if(i0<0||bd>P[i0].w/2+3)continue;
    const n=Math.round(70/DS),kk=abs(ang(i0,closed?i0+n:Math.min(N-2,i0+n)))/70;r.curveK=kk;if(kk<.0015){r.aiJump=true;continue}r.aiJump=false;
    const qr=(r.x-cx[i0])*nx[i0]+(r.y-cy[i0])*ny[i0],ext=r.w/2+1.25;let side=qr>.4?-1:qr<-.4?1:(ang(i0,i0+n)>0?1:-1);
    for(let q=-Math.ceil((r.len/2+9)/DS);q<=Math.ceil((r.len/2+3)/DS);q++){const i=at(i0+q),qi=(r.x-cx[i])*nx[i]+(r.y-cy[i])*ny[i];if(side>0)lo[i]=Math.max(lo[i],Math.min(hw[i],qi+ext));else hi[i]=Math.min(hi[i],Math.max(-hw[i],qi-ext));if(lo[i]>hi[i])lo[i]=hi[i]}}}}catch(e){console.error(e)}
 try{{
   // jevn ut grensene langs linja (ingen hakk)
   for(let pass=0;pass<2;pass++)for(let i=0;i<N;i++){const a=at(i-1),b=at(i+1);hi[i]=Math.min(hi[i],(hi[a]+hi[b])/2+.25);lo[i]=Math.max(lo[i],(lo[a]+lo[b])/2-.25);if(lo[i]>hi[i])lo[i]=hi[i]}}}catch(e){console.error(e)}
 // elastisk bånd: minimer krumning innenfor banebredden (gir apeks, inngang og utgang)
 const rx=new Float32Array(N),ry=new Float32Array(N);const upd=()=>{for(let i=0;i<N;i++){rx[i]=cx[i]+nx[i]*o[i];ry[i]=cy[i]+ny[i]*o[i]}};upd();
 for(const [k,its] of[[12,80],[6,120],[3,160],[2,160],[1,200]]){for(let it=0;it<its;it++){for(let i=0;i<N;i++){if(!closed&&(i<2*k+1||i>N-2*k-2))continue;const a=at(i-k),b=at(i+k),a2=at(i-2*k),b2=at(i+2*k);const mx=(4*(rx[a]+rx[b])-rx[a2]-rx[b2])/6,my=(4*(ry[a]+ry[b])-ry[a2]-ry[b2])/6;const t=(mx-cx[i])*nx[i]+(my-cy[i])*ny[i];
   o[i]=clamp(o[i]+(t-o[i])*.55,lo[i],hi[i]);rx[i]=cx[i]+nx[i]*o[i];ry[i]=cy[i]+ny[i]*o[i]}}}
 upd();
 // lengde, krumning (+ = høresving), retning
 const s=new Float32Array(N),k=new Float32Array(N),tx=new Float32Array(N),ty=new Float32Array(N);let acc=0;
 for(let i=0;i<N;i++){if(i>0)acc+=hyp(rx[i]-rx[i-1],ry[i]-ry[i-1]);s[i]=acc}
 const len=closed?acc+hyp(rx[0]-rx[N-1],ry[0]-ry[N-1]):acc;
 for(let i=0;i<N;i++){const a=at(i-2),b=at(i+2),ax=rx[a],ay=ry[a],bx=rx[i],by=ry[i],qx=rx[b],qy=ry[b];
  const d1x=bx-ax,d1y=by-ay,d2x=qx-bx,d2y=qy-by,cr=d1x*d2y-d1y*d2x,l1=hyp(d1x,d1y),l2=hyp(d2x,d2y),l3=hyp(qx-ax,qy-ay);k[i]=l1*l2*l3>1e-6?2*cr/(l1*l2*l3):0;
  const tl=hyp(qx-ax,qy-ay)||1;tx[i]=(qx-ax)/tl;ty[i]=(qy-ay)/tl}
 // glatt krumning litt (støy fra diskretisering)
 const k2=new Float32Array(N);for(let i=0;i<N;i++){let sum=0;for(let j=-2;j<=2;j++)sum+=k[at(i+j)];k2[i]=sum/5}
 return{N,closed,cx,cy,nx,ny,hw,lo,hi,w:W2,o,rx,ry,s,len,k:k2,tx,ty,prof:{},src}}
W.prepRaceLine=prepLine;RC.profFor=(L,S)=>profFor(L,S);
function lineFor(pts){if(!pts)return null;let L=RC.lineCache.get(pts);if(L===undefined){try{L=prepLine(pts)}catch(e){console.error(e);L=null}RC.lineCache.set(pts,L)}return L}
function curLine(){return W.track&&W.track.line?lineFor(W.track.line):null}
// fartsprofil for en bil (maks fart i hvert punkt, med bremsing bakover)
function profFor(L,S){const key=(S.mu).toFixed(3)+'_'+(S.df||0).toFixed(2)+'_'+S.mass.toFixed(0);let p=L.prof[key];if(p)return p;const N=L.N;p=new Float32Array(N);
 const mu=S.mu*(W.aiGrip||1),dfm=(S.df||0)/S.mass,ab=mu*GR*(W.aiBrakeK||.72);
 for(let i=0;i<N;i++){const kk=abs(L.k[i]),den=Math.max(1e-4,kk-mu*dfm*.5);p[i]=Math.min(S.vmax*1.05,Math.sqrt(mu*GR/den))}
 // FIKS3: luft etter ramper – i lufta kan bilen verken bremse eller svinge, så nedbremsingen må skje før rampa (AI-en landet rett i dekkveggen)
 const air=new Uint8Array(N);const T=W.track;
 const passes=L.closed?2:1,hasR=!!(T&&T.ramps&&T.ramps.length),p0=p.slice();
 for(let it=0;it<(hasR?4:1);it++){const caps=[];
  if(it>0){air.fill(0);for(const r of T.ramps){if(r.aiJump===false)continue;const ex=r.x+cos(r.a)*r.len/2,ey=r.y+sin(r.a)*r.len/2,i0=nearestIdx(L,ex,ey,null);if(i0<0||hyp(L.cx[i0]-ex,L.cy[i0]-ey)>L.w[i0]/2+3)continue;
    const v0=Math.min(p[i0],S.vmax),fl=2*v0*v0*(r.h/r.len)*1.08/GR*1.15+6;let km=0;for(let q=0;q<fl/DS;q++){const j=wrap(L,i0+q);air[j]=1;km=Math.max(km,abs(L.k[j]))}
    // rampe i en kurve: flyturen går rett fram, så farten må være så lav at bilen lander innenfor veien (avvik ≈ k·s²/2)
    if(km>.0015){const sMax=Math.sqrt(2*(L.hw[i0]+1)/km),vA=Math.sqrt(sMax*GR/(2*(r.h/r.len)*1.08*1.15));caps.push([i0,vA,Math.ceil(r.len/DS)+1])}}
   p.set(p0);for(const [i0,vA,n] of caps)for(let q=-n;q<=0;q++){const j=wrap(L,i0+q);if(p[j]>vA)p[j]=vA}}
  for(let r=0;r<passes;r++)for(let j=N-2+(L.closed?1:0);j>=0;j--){const i=j%N,nx2=(i+1)%N;if(!L.closed&&i===N-1)continue;const lim=air[i]?p[nx2]:Math.sqrt(p[nx2]*p[nx2]+2*ab*DS);if(lim<p[i])p[i]=lim}}
 L.prof[key]=p;return p}
function nearestIdx(L,x,y,hint){const N=L.N;let best=-1,bd=1e18;
 if(hint!=null&&hint>=0){for(let d=-14;d<=30;d++){let i=hint+d;if(L.closed)i=(i%N+N)%N;else if(i<0||i>=N)continue;const dx=L.cx[i]-x,dy=L.cy[i]-y,dd=dx*dx+dy*dy;if(dd<bd){bd=dd;best=i}}
  if(bd<15*15)return best}
 for(let i=0;i<N;i++){const dx=L.cx[i]-x,dy=L.cy[i]-y,dd=dx*dx+dy*dy;if(dd<bd){bd=dd;best=i}}return best}
const wrap=(L,i)=>L.closed?(i%L.N+L.N)%L.N:clamp(i,0,L.N-1);
W.lineProgress=function(v){return v&&v.racer?v.racer.prog:0};

/* ---------------- racere ---------------- */
const STYLES={aggressiv:{spd:1.0,gap:.55,block:1,push:1,nitro:1.3,pass:1.3},forsiktig:{spd:.975,gap:1.35,block:0,push:0,nitro:.7,pass:.7},driftkonge:{spd:.985,gap:1,block:.4,push:.3,nitro:1,pass:1,drift:1},balansert:{spd:.99,gap:1,block:.5,push:.2,nitro:1,pass:1}};
W.RACER_NAMES=[['Viktor «Vrak» Hagen','aggressiv'],['Siri Lynvik','balansert'],['Kenji Sørli','driftkonge'],['Mona Berg','forsiktig'],['Tore «Turbo» Nilsen','aggressiv'],['Ida Fjell','balansert'],['Rune Stål','driftkonge'],['Aisha Dahl','forsiktig']];
W.spawnRacer=function(carId,x,y,a,o){o=o||{};if(!W.spawnVehicle)return null;const C=W.CAR[carId]||W.CARS[0],S=W.carSpec(C.id,o.upgrades||{});
 const v=W.spawnVehicle('racer',x,y,a||0,{spec:S,color:o.color||C.farger[0],ai:!!o.ai,dmgMul:o.dmgMul!=null?o.dmgMul:(W.raceDamageMul!=null?W.raceDamageMul:.55),bullet:true});
 v.car=C;v.engineType=C.motor;v.exhausts=S.exhaust;v.fuel=v.maxFuel=999;v.traffic=false;v.lights=true;v.nitro=o.nitro!=null?o.nitro:1;v.upgrades=Object.assign({},o.upgrades||{});
 const st=STYLES[o.style]?o.style:'balansert';
 v.racer={name:o.name||'Fører',skill:o.skill!=null?clamp(o.skill,0,1):.7,style:st,ST:STYLES[st],num:o.num!=null?o.num:RC.num++,idx:-1,lap:0,prog:0,lapProg:0,offLine:0,oc:0,lat:0,latT:0,
  line:null,stuckT:0,revT:0,revSteer:0,stuckN:0,offT:0,mistT:0,mist:null,mistCool:rnd(4,10),nitroWant:false,nitroCool:rnd(1,4),passT:0,passSide:0,blockT:0,handT:0,driftCool:0,ghostT:0,player:!!o.player,aiOn:!!o.ai};
 v.ai=null;if(o.ai)v.driver='ai';
 if(o.player){v.driver='player';if(W.player){if(W.player.veh&&W.player.veh!==v&&W.player.veh.racer==null&&!W.player.veh._dead){const old=W.player.veh;old.driver=null;W.remove(old)}W.player.veh=v;W.player.mode='car'}}
 v.raceLine=function(pts){this.racer.line=Array.isArray(pts)?lineFor(pts):pts;this.racer.idx=-1;return this.racer.line};
 v.repair=function(){repairVeh(this)};
 v.exhaustWorld=function(){const c=cos(this.a),s=sin(this.a),out=[];for(const e of (this.spec.exhaust||[])){out.push({x:this.x+e.x*c-e.y*s,y:this.y+e.x*s+e.y*c,dx:-c,dy:-s})}return out};
 const pr=v.onRemoved;v.onRemoved=function(){const i=W.racers.indexOf(this);if(i>=0)W.racers.splice(i,1);if(pr)pr.call(this)};
 W.racers.push(v);return v};
function repairVeh(v){const S=v.spec;v.hp=v.maxHp=S.hp;v.engine=1;v.dents=[];v.zone={f:0,b:0,l:0,r:0};v.glass={f:0,b:0,l:0,r:0};v.flat=[false,false,false,false];v.wheelOff=[false,false,false,false];
 v.parts={bf:true,bb:true,hood:true,dl:true,dr:true,trunk:true};v.lightsOk=[true,true,true,true];v.steerBias=0;v.burning=false;v.burnT=0;v.fuse=0;v.wrecked=false;v.wreckFire=0;v.secBoom=false;
 if(v.flame){v.flame.alive=false;v.flame=null}if(W.VK&&W.VK.buildRaceOutline)W.VK.buildRaceOutline(v)}
/* trygt tilbakestillingspunkt (P1-1): aldri i brann, ved vrak/eksplosiver/tanker, i vann, i bygninger eller oppå andre biler */
function dangerAt(x,y,v){const K=W.VK;let d=0;
 if(K){for(const f of K.fires){const r=hyp(f.x-x,f.y-y);if(r<f.size+7)d+=10}
  for(const p of K.props){if(p.state==='gone')continue;const r=hyp(p.x-x,p.y-y);if(r>16)continue;if(p.boomT>0&&r<15)d+=12;if(p.burning&&r<7)d+=8;if(p.explosive&&r<9)d+=6}}
 for(const o of W.vehicles){if(o===v||o._dead)continue;const r=hyp(o.x-x,o.y-y);if(r>12)continue;if((o.burning||o.wrecked)&&r<10)d+=10;else if(r<6.5)d+=5+(6.5-r)}
 if(W.buildingsNear)for(const b of W.buildingsNear(x,y,14)){const r=hyp(Math.max(b.x0-x,0,x-b.x1),Math.max(b.y0-y,0,y-b.y1));if(r<1.8)d+=20;if(b.burning>0&&r<8)d+=8;if(b.type==='tank'&&!b.blown&&r<10)d+=6}
 if(W.groundAt){try{if(W.groundAt(x,y)==='water')d+=20}catch(e){}}
 for(const e of W.events||[]){if(e.type==='explosion'&&hyp(e.x-x,e.y-y)<15&&W.t-(e.t!=null?e.t:W.t)<2.5)d+=6}
 return d}
function safeSpot(v,x,y,a){const L=(v.racer&&v.racer.line)||curLine();if(!L)return{x,y,a,d:dangerAt(x,y,v)};const i0=nearestIdx(L,x,y,null);if(i0<0)return{x,y,a,d:dangerAt(x,y,v)};
 let best=null;const offs=[0,-2.4,2.4];
 for(let k=0;k<=38;k++){let i=i0-k*2;if(!L.closed&&i<0)break;i=wrap(L,i);const hw=Math.max(0,L.hw[i]+.6);
  for(const o0 of offs){const o=clamp(o0,-hw,hw),px=L.cx[i]+L.nx[i]*o,py=L.cy[i]+L.ny[i]*o,dd=dangerAt(px,py,v)+k*.02;if(!best||dd<best.d)best={x:px,y:py,a:Math.atan2(L.ty[i],L.tx[i]),d:dd,k};if(dd<.5)return best}}
 return best}
W.raceSafeSpot=(v,x,y,a)=>safeSpot(v,x,y,a);
W.resetRacer=function(v,x,y,a,full){if(!v||!v.body)return;
 if(W.raceSafeReset!==false){try{const sp=safeSpot(v,x,y,a);if(sp){x=sp.x;y=sp.y;a=sp.a;RC.lastSafe=sp}}catch(e){console.error(e)}}
 if(v.inWater||v.sunk){v.inWater=false;v.sunk=false;v.sinkT=0;v.wrecked=false;v.hp=Math.max(v.hp,v.maxHp*.5);try{v.body.setLinearDamping(0);v.body.setAngularDamping(.05)}catch(e){}full=full||v.hp<=0}if(full||v.wrecked||v.burning||v.hp<=0)repairVeh(v);v.body.setPosition(PL.Vec2(x,y));v.body.setAngle(a);v.body.setLinearVelocity(PL.Vec2(0,0));v.body.setAngularVelocity(0);v.body.setAwake(true);
 v.x=x;v.y=y;v.a=a;v.z=0;v.vz=0;v.air=false;v.onRamp=false;v.gear=1;v.delta=0;v.pvx=0;v.pvy=0;v.ax=0;v.ay=0;v.surfDrag=0;if(v.driver==null)v.driver=v.racer&&v.racer.player?'player':'ai';
 if(v.racer){const R=v.racer;R.stuckT=0;R.revT=0;R.stuckN=0;R.offT=0;R.lat=0;R.latT=0;R.relocate=true;R.deadT=0;R.wreckT=0;setGhost(v,3)}
 v.invulnT=3;v.engine=Math.max(v.engine,.6);v.steerBias*=.3;for(let i=0;i<4;i++){v.flat[i]=false;v.wheelOff[i]=false}
 W.event('respawn',x,y,10,{veh:v,x,y})};
function setGhost(v,t){if(!v.body)return;v.ghostT=t;const f=v.body.getFixtureList();if(f)f.setFilterData({categoryBits:W.CAT.CAR,maskBits:0xffff&~W.CAT.CAR&~(W.CAT.DEBRIS||0),groupIndex:0})}
function ghostUpdate(v,dt){if(!(v.ghostT>0))return;v.ghostT-=dt;if(v.ghostT>0)return;
 for(const o of W.racers){if(o===v)continue;if(hyp(o.x-v.x,o.y-v.y)<4.2){v.ghostT=.2;return}}
 v.ghostT=0;const f=v.body&&v.body.getFixtureList();if(f)f.setFilterData({categoryBits:W.CAT.CAR,maskBits:0xffff,groupIndex:0})}

/* sporing langs linja (alle racere) */
function track(v,L){const R=v.racer;if(R.trackL!==L){R.trackL=L;R.idx=-1;R.first=true}const pi=R.idx;let i=nearestIdx(L,v.x,v.y,pi>=0&&!R.relocate?pi:null);R.relocate=false;if(i<0)return;
 if(L.closed&&pi>=0){if(pi>L.N*.75&&i<L.N*.25)R.lap++;else if(pi<L.N*.25&&i>L.N*.75)R.lap--}
 else if(R.first&&L.closed&&i>L.N*.5)R.lap=-1;R.first=false;
 R.idx=i;const dx=v.x-L.cx[i],dy=v.y-L.cy[i];R.oc=dx*L.nx[i]+dy*L.ny[i];R.offLine=R.oc-L.o[i];if(pi<0){R.lat=R.latT=R.offLine;R.startLat=R.offLine;R.startT=W.t}
 // finere s: projiser på tangent
 const ex=v.x-L.rx[i],ey=v.y-L.ry[i],ds=ex*L.tx[i]+ey*L.ty[i];R.s=L.s[i]+ds;R.prog=R.lap*L.len+R.s;R.lapProg=clamp(R.s/L.len,0,1)}

/* ---------------- AI-fører ---------------- */
function aiDrive(v,L,dt){const R=v.racer,S=v.spec,ct=v.ctrl,ST=R.ST,N=L.N;
 const a=v.body.getAngle(),fx=cos(a),fy=sin(a),lv=v.body.getLinearVelocity(),sp=hyp(lv.x,lv.y),vf=lv.x*fx+lv.y*fy;
 for(const k of['revT','passT','blockT','mistT','handT','driftCool','nitroCool','mistCool'])if(R[k]>0)R[k]-=dt;
 ct.hand=false;
 if(v.hold){ct.throttle=W.t%1.6<.9?.75:.35;ct.brake=0;ct.steer=0;R.nitroWant=false;return}
 // rygging ut av fastkjøring
 if(R.revT>0){ct.throttle=0;ct.brake=1;ct.steer=R.revSteer;R.nitroWant=false;return}
 const i=R.idx,prof=profFor(L,S);
 // feil etter ferdighet
 if(R.mistCool<=0&&!R.mist){R.mistCool=rnd(6,14)*(.5+R.skill);if(Math.random()<(1-R.skill)*.55){R.mist=W.pick(['sen','bred','slipp']);R.mistT=rnd(1.2,2.4)}}
 if(R.mist&&R.mistT<=0)R.mist=null;
 // fartsmål fra profilen
 const look=Math.round(clamp(sp*.22,1,8));let vt=prof[wrap(L,i+look)];for(let j=1;j<=look;j++)vt=Math.min(vt,prof[wrap(L,i+j)]);
 let sk=((W.aiBase!=null?W.aiBase:.965)+.1*R.skill)*ST.spd;
 // gummistrikk mot spilleren (lett, usynlig)
 const P=W.player&&W.player.veh&&W.player.veh.racer?W.player.veh:null;let rb=0,pm=1;
 if(R.goT==null){R.goT=W.t;R.goProg=R.prog}const goT=W.t-R.goT,startPh=goT<11&&R.prog-R.goProg<380;
 // gummistrikk: virker mest på motorkraften (usynlig), lite på svingfarten. Utjevning mot spillerens bil.
 // FIKS2: utjevning (fart, grep, motor) mot spillerens bil – uavhengig av gummistrikken. W.aiEqTarget={car,up} overstyrer (test).
 {const eq=R.eq||equalize(v,W.aiEqTarget?{car:{id:W.aiEqTarget.car},upgrades:W.aiEqTarget.up}:P);if(P||W.aiEqTarget)R.eq=eq;sk*=eq.s;pm=eq.p;v.gripMul=eq.g}
 if(P&&W.rubberBand!==false){const d=P.racer.prog-R.prog,ramp=clamp(goT/8,0,1);
  // FIKS3: lederne bremses igjen litt mer når spilleren ligger langt bak (maks −3 % fart / −10 % kraft ved ≥ 90 m), men lite på kort avstand (ingen «gratis» innhenting i nærkamp)
  const rs=W.rbSlow!=null?W.rbSlow:.045;rb=(d<0?-rs*clamp((-d-15)/75,0,1):clamp(d/600,0,.035))*ramp;sk*=1+rb;pm*=1+(d<0?-rs*3.3*clamp((-d-15)/75,0,1):clamp(d/260,0,.2))*ramp} // FIKS2: lederne bremses mindre (var −3,5 % fart og −14 % kraft)
 v.powerMul=pm;
 if(R.mist==='sen')sk*=1.13;if(R.mist==='slipp')sk*=.86;
 vt*=sk;
 vt*=clamp(1-.05*Math.max(0,abs(R.offLine)-1)*clamp(abs(L.k[wrap(L,i+look+2)])*25,0,1),.7,1);
 // andre biler foran og bak (forbikjøring, blokkering, følge)
 // FIKS2: bremsesone foran? (fartsprofilen faller under 85 % av farten innen bremselengden + 30 m) – da ingen nye forbikjøringer og lengre følgeavstand
 let brakeZone=false;{const nb=Math.round((sp*sp/(2*S.mu*GR*.7)+30)/DS);for(let q=2;q<nb;q+=3){if(prof[wrap(L,i+q)]*sk<sp*.85){brakeZone=true;break}}}
 let latT=0,block=false,side=0,sideBy=false,sbGap=-99,sbOs=0;if(R.goT!=null&&startPh&&R.startLat!=null)latT=R.startLat*clamp(1-goT/3.5,0,1);const kAhead=L.k[wrap(L,i+Math.round(clamp(sp*1.2,8,30)/DS))];
 for(const o of W.racers){if(o===v||!o.body||!o.racer||o.racer.idx<0)continue;const gap=o.racer.prog-R.prog,dl=o.racer.offLine-R.offLine;
  if(L.closed&&abs(gap)>L.len/2)continue;
  if(gap>0&&gap<28){const os=o.speed();const closing=vf-os;
   if(abs(dl)<2.4&&closing>-.5){// noen foran i linja
    if(R.passT<=0&&!brakeZone&&(vt>os+.8||closing>2)&&Math.random()<dt*(W.aiPassRate||4)*ST.pass*(startPh?.2:1)&&abs(kAhead)<.03){let side=kAhead>.004?1:kAhead<-.004?-1:(dl>0?-1:1);const cand=o.racer.oc+side*2.7;if(abs(cand)>L.hw[i]+.8)side=-side;
     // FIKS3: ikke trekk ut hvis det står en bil i den filen (bak eller ved siden) – nesten alle AI-utspinn var treff
     let clear=true;for(const q of W.racers){if(q===v||q===o||!q.racer||q.racer.idx<0)continue;const g2=q.racer.prog-R.prog,d2=q.racer.offLine-R.offLine;if(g2>-9&&g2<7&&d2*side>.8&&abs(d2)<4.5){clear=false;break}}
     if(clear){R.passSide=side;R.passT=rnd(3,5)}else R.passT=-.6}
    const need=(5+sp*(brakeZone?.34:.2))*ST.gap*(startPh?1.5:1);if(gap<need&&(R.passT<=0||abs(dl)<1.6)){const al=os+(gap-need*.6)*.9;if(al<vt)vt=Math.max(al,ST.push&&!startPh?os*.95:0)}
    // tid-til-kollisjon: brems i tide når bilen foran bremser
    if(closing>.5){const ttc=(gap-(v.len+o.len)/2-1)/closing;if(ttc<(brakeZone?2:1.4)){const al2=os+Math.max(0,ttc)*2;if(al2<vt)vt=al2}}}
   if(R.passT>0){const want=o.racer.offLine+R.passSide*2.8;if(gap<16)latT=want}}
  if(abs(gap)<5.5){const dl2=o.racer.offLine-R.offLine;if(abs(dl2)<2.5){side=1;latT=clamp(o.racer.offLine-sgn(dl2||(v.id<o.id?1:-1))*2.6,-L.hw[i]-L.o[i],L.hw[i]-L.o[i]);sideBy=true;if(gap>sbGap){sbGap=gap;sbOs=o.speed()}}}
  if(gap<0&&gap>-14&&ST.block&&R.passT<=0&&!startPh){const os=o.speed();if(os-vf>.8&&abs(L.k[i])<.01&&Math.random()<dt*2*ST.block){R.blockT=rnd(.8,1.6);R.blockLat=clamp(o.racer.offLine,-1.8,1.8)}}}
 if(R.blockT>0&&R.passT<=0&&!sideBy)latT=R.blockLat||0;
 if(R.mist==='bred')latT=-sgn(L.k[wrap(L,i+8)])*2.2;
 // gjennom krappe svinger kjører de på rekke (mindre sideforskyvning)
 {let km=0;for(let q=0;q<Math.round(clamp(sp*1.5,10,40)/DS);q+=2)km=Math.max(km,abs(L.k[wrap(L,i+q)]));let cs=clamp(1-(km-.02)*22,.2,1);
  // FIKS3: side om side inn mot en krapp sving/bremsesone: den som ligger bak, gir seg (slipper litt fart) og beholder sin side – før klemte begge seg inn mot apex og kolliderte (Elvekaia-hårnålen)
  if(sideBy&&(brakeZone||km>.025)){cs=Math.max(cs,.9);if(sbGap>-.5){const al=sbOs*.96-.6;if(al<vt)vt=al}}
  latT*=cs}
 R.latT=latT;R.lat+=(R.latT-R.lat)*Math.min(1,dt*(R.passT>0||sideBy?1.5:.7));
 // styring: Stanley-regulator (kursfeil + sidefeil) med foroverkobling fra krumningen – godt dempet, ingen pendling
 const jj=wrap(L,i+Math.round((1.5+sp*.12)/DS)),Ld=clamp(5+sp*.36,6,24),j=wrap(L,i+Math.round(Ld/DS));
 let latD=clamp(L.o[jj]+R.lat,-L.hw[jj]-.4,L.hw[jj]+.4);
 const th=Math.atan2(L.ty[jj],L.tx[jj]),he=E.angDiff(a,th),e=latD-((v.x-L.cx[jj])*L.nx[jj]+(v.y-L.cy[jj])*L.ny[jj]);
 const kf=L.k[wrap(L,i+Math.round((2+sp*.3)/DS))];
 const wz=v.body.getAngularVelocity(),wref=Math.max(vf,0)*kf;
 let del=he+Math.atan(1.6*e/(Math.max(vf,0)+4))+Math.atan(S.wb*kf)*.9-.09*(wz-wref)*clamp(sp/15,0,1.5);
 if(RC.debugDraw)v.dbgT={x:L.cx[j]+L.nx[j]*latD,y:L.cy[j]+L.ny[j]*latD};
 const beta=v.drift||0,al=he;
 if(vf<-.5)del=-del;
 {const sm=W.VK&&W.VK.steerMax?Math.min(S.steer,Math.max(.04,W.VK.steerMax(v,S,sp))*(W.aiSteerK||1.25)):S.steer;ct.steer=clamp(del/sm,-1,1)} // FIKS3: mot det faktiske styretaket
 // gass og brems
 // FIKS2: i sladd er farten forover (vf) mindre enn farten – bruk farten, ellers slutter AI-en å bremse når bilen glir inn i svingen for fort
 const vRef=abs(v.drift||0)>.12?Math.max(vf,sp*.97):vf;
 const err=vt-vRef;let thr=0,brk=0;
 if(err>0){thr=clamp(.55+err*.22,0,1)}else if(err>-.8){thr=clamp(.4+err*.45,0,1)}else{brk=clamp(-err*.7,.3,1)}
 if(abs(al)>1.2&&vf>4){thr=Math.min(thr,.3)}
 // gassregulering i svingen (friksjonssirkelen): mindre gass når dekkene allerede jobber sideveis
 {const lu=clamp(abs(v.ay)/(S.mu*GR),0,1),rw=S.drive[1];thr=Math.min(thr,Math.max(.22,1-lu*lu*(.4+.7*rw)*(ST.drift?.7:1)))}
 if(abs(beta)>.3&&!ST.drift)thr*=.55;else if(abs(beta)>.5)thr*=.7;
 // driftkongen kaster bilen inn med håndbrekket
 if(ST.drift&&S.driftC>=.3&&S.mass<1500&&R.driftCool<=0&&sp>13){const kk=abs(L.k[wrap(L,i+Math.round(sp*.5/DS))]);if(kk>1/22&&abs(L.k[i])<kk*.6){R.handT=.22;R.driftCool=3}}
 if(R.handT>0){ct.hand=true;thr=.6;brk=0}
 ct.throttle=thr;ct.brake=brk;
 if(RC.watch===v.car.id)(RC.wlog=RC.wlog||[]).push([+W.t.toFixed(2),Math.round(v.x),Math.round(v.y),+sp.toFixed(1),+vt.toFixed(1),+R.oc.toFixed(1),+R.lat.toFixed(1),+latT.toFixed(1),R.passT>0?1:0,sideBy?1:0,+ct.steer.toFixed(2),+beta.toFixed(2),+thr.toFixed(2),+brk.toFixed(2),R.mist||'',v.hitT>W.t-.2?'HIT':''].join(' '));
 // nitro på langsider
 if(R.nitroCool<=0&&v.nitro>.2&&!R.nitroWant&&sp>11&&vf>0){let ok=true;const ahead=Math.round((sp*2.4+25)/DS);for(let q=2;q<ahead;q+=3){if(prof[wrap(L,i+q)]<sp*1.18){ok=false;break}}if(ok&&Math.random()<dt*2.5*ST.nitro)R.nitroWant=true}
 if(R.nitroWant){const br=Math.round((sp*sp/(2*S.mu*GR*.75)+sp*.6)/DS);let stop=v.nitro<=.02||err<-1.5;for(let q=1;q<br&&!stop;q+=2){if(prof[wrap(L,i+q)]<sp*.98)stop=true}if(stop){R.nitroWant=false;R.nitroCool=rnd(1.5,4)/ST.nitro}}
 // fastkjørt / utenfor banen
 if(vt>4&&abs(vf)<1.1&&!v.air){R.stuckT+=dt;if(R.stuckT>1.0){R.stuckT=0;R.stuckN++;R.revT=rnd(1,1.4)+R.stuckN*.4;R.revSteer=-sgn(ct.steer||1)}}else{R.stuckT=Math.max(0,R.stuckT-dt*.6);if(sp>8)R.stuckN=0}
 if(abs(R.oc)>L.hw[i]+7)R.offT+=dt;else R.offT=Math.max(0,R.offT-dt);
 if(R.stuckN>=3||R.offT>3.5){respawnOnLine(v,L)}}
// utjevning: AI-biler i samme løp får motorkraft som gjør dem omtrent like raske som spillerens bil (W.aiEqualize 0..1)
/* FIKS2: utjevningen bygger på MÅLT rundetid per bil (tools/t_fiks2bil_pace.py: samme AI-fører alene på Sentrum, Villa, Stål og Elvekaia,
   flygende runde, relativt Spire GTi uten oppgraderinger). [nivå 0, nivå 3 på alt]. Lavere = raskere.
   Før virket utjevningen bare på motorkraften, og den ble kuttet av momenttaket – derfor vant Bolt selv med 72 % kraft. */
/* FIKS3: målt på nytt (t_fiks3bil_pace.py, 6 baner, AI alene, ingen utjevning) etter ny fysikk og AI */
/* RESPONS: nivå 0 målt på nytt etter ny gass/styring (t_fiks3bil_pace.py, 6 baner); nivå 3 skalert med samme forhold som før (ikke målt) */
W.PACE=Object.assign({spire:[1,0.911],bolt:[0.999,0.899],kaze:[1.021,0.923],hammer:[1,0.918],sabel:[0.992,0.924],nordlys:[0.958,0.881],falk:[0.881,0.792],trofast:[1.203,1.074]},W.PACE||{});
W.carPace=function(id,up){const p=W.PACE[id]||[1,.95];let L=0;for(const k of UPK)L+=lvl(up,k);return p[0]*Math.pow(p[1]/p[0],L/UPK.length/3)};
// FIKS3: standard AV (0). race.js sprer nå feltet med vilje etter W.carPace (0,965–1,045 × spillerens tempo); full utjevning visket ut spredningen, og den bilen som var sterkest i AI-hender etter utjevningen vant (Bolt, så Kaze/Trofast).
function equalize(v,P){const k=W.aiEqualize!=null?W.aiEqualize:0,one={s:1,p:1,g:1,r:1};if(!P||!P.car||!v.car||k<=0||v===P)return one;
 const T=W.aiEqTarget||{car:P.car.id,up:P.upgrades};
 const r=W.carPace(v.car.id,v.upgrades)/W.carPace(T.car,T.up),f=clamp(Math.pow(r,k),.85,1.2); // r>1: AI-bilen er tregere enn spillerens
 // fartsmål ×f, grep ×f² (svingfart ∝ √grep), motor ×f^2,5 – alle tre trengs, ellers vinner bilen med mest grep likevel
 return{s:f,p:clamp(Math.pow(f,2.5),.6,1.7),g:clamp(f*f,.75,1.4),r}}
W.aiEqualizeFor=(v,P)=>equalize(v,P||W.player.veh);
function respawnOnLine(v,L){const R=v.racer,i=wrap(L,R.idx-4);R.respawnN=(R.respawnN||0)+1;if(W.RC.dbg)W.RC.dbg.push({car:v.car.id,t:+W.t.toFixed(1),x:+v.x.toFixed(1),y:+v.y.toFixed(1),idx:R.idx,oc:+R.oc.toFixed(1),hw:+L.hw[R.idx].toFixed(1),offT:+R.offT.toFixed(1),stuckN:R.stuckN,a:+v.a.toFixed(2)});
 W.resetRacer(v,L.cx[i],L.cy[i],Math.atan2(L.ty[i],L.tx[i]),false)}

/* bremsehjelp for spilleren (mobil): demper farten foran svinger etter fartsprofilen når spilleren ikke bremser selv */
function brakeAssist(v,L){const As=W.assist||{},on=As.bremsehjelp===true||(As.bremsehjelp==null&&As.stabilitet!==false);if(!on||v.hold||v.air)return;const R=v.racer,ct=v.ctrl;if(!ct||ct.brake>.05||v.gear<0)return;
 if(abs(R.oc)>L.hw[R.idx]+4)return;const S=v.spec,prof=profFor(L,S),sp=v.speed(),look=Math.round(clamp(sp*.12,1,4));let vt=1e9;for(let j=1;j<=look;j++)vt=Math.min(vt,prof[wrap(L,R.idx+j)]);vt*=W.assistSpeed||1.1;
 const over=sp-vt;if(over>.5){ct.throttle=Math.min(ct.throttle,over>2?0:.3);if(over>1.5)ct.brake=clamp((over-1.5)*.25,0,.85);R.assistOn=true}else R.assistOn=false}
/* ---------------- start: ruse motoren i nedtellingen, «perfekt start» ---------------- */
// Turtallet følger gassen mens bilen holdes (vehicles.js). Når holdet slippes måles turtallet: i sonen → kraftløft + nitro.
function launchUpdate(v,dt){const R=v.racer;if(v.launchT>0)v.launchT-=dt;
 if(v.hold){R.wasHold=true;R.holdRpm=v.rpm;v.startZone=W.startZone||[.62,.82];if(!R.player&&!R.aiLaunch)R.aiLaunch=Math.random()<.25+.5*R.skill?'ok':'meh';return}
 if(!R.wasHold)return;R.wasHold=false;if(!W.track)return;const z=v.startZone||[.62,.82],r=R.holdRpm!=null?R.holdRpm:v.rpm;
 const good=R.player?(r>=z[0]&&r<=z[1]):R.aiLaunch==='ok';R.aiLaunch=null;
 if(good){v.launchT=1.3;v.launchK=1.35;v.nitro=Math.min(1,(v.nitro||0)+.15);W.event('perfect_start',v.x,v.y,20,{veh:v,rpm:r,player:R.player});if(R.player&&E.vib)E.vib(40)}
 else if(R.player&&r>.94){v.launchT=.45;v.launchK=.8;W.event('bad_start',v.x,v.y,20,{veh:v,rpm:r});if(W.event)W.event('burnout',v.x,v.y,20,{veh:v})}}
/* ---------------- nitro, slipstrøm, hendelser ---------------- */
/* Hysterese (FIKS2): når tanken går tom, låses nitroen (R.nitroLock) til tanken er fylt til W.nitroRearm (0,25) OG knappen er sluppet og trykket på nytt.
   nitro_on sendes bare ved ekte start (fra av → på), aldri ved flimring. */
W.nitroRearm=W.nitroRearm!=null?W.nitroRearm:.25;
function nitroUpdate(v,dt){const R=v.racer,S=v.spec,K=W.keys||{};
 const want=R.player?!!(W.input.nitro||K.ShiftLeft||K.ShiftRight||K.KeyN):R.nitroWant;
 const press=want&&!R.nitroPrev;R.nitroPrev=want;R.nitroHeld=want?(R.nitroHeld||0)+dt:0;
 // FIKS3 (QA-3 P3): «hamring» – under 40 % tank må knappen holdes 0,3 s før nitroen tenner (ga 22–31 korte tenninger på 20 s)
 const armed=!R.player||v.nitroOn||v.nitro>=.4||R.nitroHeld>=.3;
 if(R.nitroLock){if(v.nitro>=W.nitroRearm&&(press||(!R.player&&!want)))R.nitroLock=false}
 const can=!R.nitroLock&&v.nitro>.02&&!v.wrecked&&!v.hold&&v.driver&&v.gear>0;
 if(want&&can&&armed&&(v.nitroOn||press||R.nitroHeld>=.3||!R.player||v.nitro>=W.nitroRearm)){if(!v.nitroOn){v.nitroOn=true;v.boostKick=1;v.pitchV=(v.pitchV||0)-.9;W.event('nitro_on',v.x,v.y,30,{veh:v});if(R.player&&E.vib)E.vib(25)}v.nitro=Math.max(0,v.nitro-dt*S.nitroDrain);if(v.nitro<=.02)R.nitroLock=true}
 else if(v.nitroOn){v.nitroOn=false;W.event('nitro_off',v.x,v.y,20,{veh:v});if(v.nitro<W.nitroRearm)R.nitroLock=true}
 if(!v.nitroOn){let rg=.012;if(abs(v.drift)>.3&&v.speed()>8)rg+=.06*Math.min(1,abs(v.drift));rg+=(v.draft||0)*.04;rg*=W.SPEEDK.regen||1;if(!R.player&&W.player.veh&&W.player.veh.racer&&W.player.veh.racer.prog>R.prog+60)rg+=.02;v.nitro=Math.min(1,v.nitro+rg*dt*(W.nitroRegen!=null?W.nitroRegen:1))}}
function draftUpdate(v,dt){const fx=cos(v.a),fy=sin(v.a),sp=v.speed();let best=0;
 if(sp>12){for(const o of W.racers){if(o===v||!o.body)continue;const dx=o.x-v.x,dy=o.y-v.y,lx=dx*fx+dy*fy;if(lx<3||lx>32)continue;const ly=abs(-dx*fy+dy*fx);if(ly>1.7)continue;
  const ofx=cos(o.a),ofy=sin(o.a);if(ofx*fx+ofy*fy<.8)continue;const k=(1-lx/32)*(1-ly/1.7*.5)*clamp((o.speed()-8)/20,0,1);if(k>best)best=k}}
 if(W.draftForce!=null)best=W.draftForce; // testkrok
 v.draft+=(best-v.draft)*Math.min(1,dt*(best>v.draft?2:(v.racer&&v.racer.passT>0?.6:3)))} // FIKS3: slipstrømmen henger igjen mens AI-en trekker ut for å kjøre forbi (ellers var fordelen borte i det den skiftet fil)
function nearMiss(v){const P=v;if(!P.body)return;const fx=cos(P.a),fy=sin(P.a),lv=P.body.getLinearVelocity();
 for(const o of W.near(P.x,P.y,8,['car'])){if(o===P||!o.body||o.wrecked)continue;const key=P.id+'_'+o.id;if(RC.nmT[key]&&W.t-RC.nmT[key]<2.5)continue;
  const dx=o.x-P.x,dy=o.y-P.y,lx=dx*fx+dy*fy,ly=-dx*fy+dy*fx;if(abs(lx)>P.len/2+o.len/2+.3)continue;
  const oc=cos(o.a-P.a),os=sin(o.a-P.a),ext=abs(os)*o.len/2+abs(oc)*o.wid/2,gap=abs(ly)-P.wid/2-ext;if(gap<0||gap>1.15)continue;
  const ov=o.body.getLinearVelocity(),rel=hyp(lv.x-ov.x,lv.y-ov.y);if(rel<8)continue;if(W.t-(P.hitT||-9)<.6||W.t-(o.hitT||-9)<.6)continue;
  RC.nmT[key]=W.t;W.event('near_miss',(P.x+o.x)/2,(P.y+o.y)/2,20,{veh:P,other:o,gap,rel});P.nitro=Math.min(1,P.nitro+.06)}}
function overtakes(){if(W.racerEvents&&W.racerEvents.overtake===false)return;const L=W.racers.filter(v=>v.racer&&v.racer.idx>=0&&!v._dead);
 const ord=L.slice().sort((a,b)=>b.racer.prog-a.racer.prog);const prev=RC.order;
 if(prev.length){const pr=new Map();prev.forEach((v,i)=>pr.set(v,i));
  for(let i=0;i<ord.length;i++){const A=ord[i],pa=pr.get(A);if(pa==null)continue;for(let j=i+1;j<ord.length;j++){const B=ord[j],pb=pr.get(B);if(pb==null||pb>pa)continue;// A var bak B, er nå foran
    if(A.racer.prog-B.racer.prog<25&&!A.ghostT&&!B.ghostT)W.event('overtake',A.x,A.y,25,{veh:A,other:B,player:A.racer.player||B.racer.player})}}}
 RC.order=ord}

/* ---------------- baneelementer ---------------- */
const BAR={betong:{th:.62,h:.85,soft:.8,mat:'concrete',fr:.25,rest:.05},dekk:{th:.85,h:.9,soft:.28,mat:'rubber',fr:.6,rest:.45},gjerde:{th:.22,h:1.1,soft:.55,mat:'metal',fr:.3,rest:.15}};
function clearTrackProps(){if(W.shadowCaster){for(const b of RC.blocks||[])try{W.shadowCaster(b,false)}catch(e){}for(const p of RC.props||[])try{W.shadowCaster(p,false)}catch(e){}}for(const p of RC.props){if(p.body){try{W.pl.destroyBody(p.body)}catch(e){}p.body=null}}RC.props=[];for(const b of RC.bodies||[]){try{W.pl.destroyBody(b)}catch(e){}}RC.bodies=[];RC.blocks=[]}
/* FIKS3: faste gaterekvisitter (signaler, lyktestolper, skilt, trær …) som står INNE i kjørebanen (banen kutter over fortauskanten i svingene) fjernes under løpet og settes tilbake etterpå */
function clearInTrack(T){RC.hidden=RC.hidden||[];const PR=W.VK&&W.VK.props;if(!PR||!T||!T.line)return;const Ln=T.line,G=new Map(),cs=10;
 for(let i=0;i<Ln.length;i++){const p=Ln[i],k=Math.floor(p.x/cs)*65536+Math.floor(p.y/cs);let b=G.get(k);if(!b)G.set(k,b=[]);b.push(p)}
 for(const r of PR){if(r.state!=='ok'||!r.D||!r.D.st)continue;let hit=false;const gx=Math.floor(r.x/cs),gy=Math.floor(r.y/cs);
  for(let ax=gx-1;ax<=gx+1&&!hit;ax++)for(let ay=gy-1;ay<=gy+1&&!hit;ay++){const b=G.get(ax*65536+ay);if(!b)continue;for(const p of b){if(hyp(p.x-r.x,p.y-r.y)<(p.w||10)/2+.35){hit=true;break}}}
  if(hit){if(r.body){try{W.pl.destroyBody(r.body)}catch(e){}r.body=null;const i=W.props.indexOf(r);if(i>=0)W.props.splice(i,1)}r.state='gone';RC.hidden.push(r)}}}
function restoreHidden(){for(const r of RC.hidden||[])if(r.state==='gone')r.state='ok';RC.hidden=[]}
function buildTrackProps(T){clearTrackProps();restoreHidden();if(!T||!W.pl)return;try{clearInTrack(T);RC.lineCache=new Map()}catch(e){console.error(e)}
 for(const br of (T.barriers||[])){const D=BAR[br.kind]||BAR.betong,dx=br.x1-br.x0,dy=br.y1-br.y0,l=hyp(dx,dy);if(l<.2)continue;const a=Math.atan2(dy,dx),ud={kind:'barrier',mat:D.mat,soft:D.soft,bk:br.kind||'betong',id:'b'+RC.blocks.length};
  const body=W.pl.createBody({type:'static',position:PL.Vec2((br.x0+br.x1)/2,(br.y0+br.y1)/2),angle:a});body.createFixture(PL.Box(l/2,D.th/2),{friction:D.fr,restitution:D.rest,filterCategoryBits:W.CAT.STATIC});body.setUserData(ud);RC.bodies.push(body);
  const step=br.kind==='dekk'?.82:br.kind==='gjerde'?2.5:2,n=Math.max(1,Math.round(l/step)),ux=dx/l,uy=dy/l;
  for(let k=0;k<n;k++){const t=(k+.5)/n,b={x:br.x0+dx*t,y:br.y0+dy*t,a,len:l/n,th:D.th,h:D.h,kind:br.kind||'betong',k,ux,uy};b.shadow={l:b.len,w:D.th,h:D.h};RC.blocks.push(b);if(W.shadowCaster&&br.kind!=='gjerde'){try{W.shadowCaster(b)}catch(e){}}}}
 for(const p of (T.props||[])){addProp(p.type,p.x,p.y,p.a||0)}
 RC.trackRef=T}
const PROP={kjegle:{r:.24,mass:3,ld:1.6,ad:2.5,mat:'plastic'},dekk:{r:.42,mass:45,ld:2.6,ad:3,mat:'rubber'},betong:{bx:[2,.62],mass:1400,ld:5,ad:6,mat:'concrete'},tonne:{r:.3,mass:28,ld:1.4,ad:2,mat:'metal'},hoy:{bx:[1.3,.85],mass:160,ld:3.5,ad:4,mat:'wood'}};
function addProp(type,x,y,a){const D=PROP[type]||PROP.kjegle;const body=W.pl.createBody({type:'dynamic',position:PL.Vec2(x,y),angle:a,linearDamping:D.ld,angularDamping:D.ad});
 const shape=D.r?PL.Circle(D.r):PL.Box(D.bx[0]/2,D.bx[1]/2),area=D.r?Math.PI*D.r*D.r:D.bx[0]*D.bx[1];
 body.createFixture(shape,{density:D.mass/area,friction:.5,restitution:type==='dekk'?.5:.2,filterCategoryBits:W.CAT.PROP});
 const p={kind:'raceprop',type,x,y,a,z:0,vz:0,spin:0,body,mat:D.mat,soft:type==='hoy'||type==='dekk'?.3:type==='kjegle'?.05:1,seed:Math.random(),hitT:-9,id:'rp'+RC.props.length};body.setUserData(p);RC.props.push(p);
 p.shadow=D.r?{l:D.r*2,w:D.r*2,h:type==='kjegle'?.7:.9}:{l:D.bx[0],w:D.bx[1],h:.9};if(W.shadowCaster){try{W.shadowCaster(p)}catch(e){}}return p}
W.addRaceProp=addProp;
function propsUpdate(dt){for(const p of RC.props){if(!p.body)continue;const q=p.body.getPosition();p.x=q.x;p.y=q.y;p.a=p.body.getAngle();if(p.z>0||p.vz>0){p.vz-=GR*dt;p.z+=p.vz*dt;p.spin+=dt*9;if(p.z<=0){p.z=0;if(p.vz<-2.5){p.vz*=-.3}else p.vz=0}}}}
function propContact(info){const A=info.a,B=info.b;for(const [p,o] of[[A,B],[B,A]]){if(!p||p.kind!=='raceprop')continue;const imp=info.imp;
  if(p.type==='kjegle'&&imp>4){if(W.t-p.hitT>.25){p.hitT=W.t;p.vz=Math.min(9,2+imp/7);if(W.sfx.play)W.sfx.play('kjegle',p.x,p.y);if(W.fx.debris&&imp>25)W.fx.debris(p.x,p.y,'#ff7a1a',2,.12);if(o&&o.kind==='car'&&o===W.player.veh)W.event('cone',p.x,p.y,10,{veh:o,prop:p})}}
  else if(imp>300&&W.t-p.hitT>.2){p.hitT=W.t;if(p.type==='dekk'){p.vz=Math.min(3,imp/400);if(W.sfx.crash)W.sfx.crash(imp*1.6,p.x,p.y,'dekk');else if(W.sfx.play)W.sfx.play('dekk',p.x,p.y)}else if(p.type==='hoy'){if(W.fx.debris)W.fx.debris(p.x,p.y,'#d8b85a',8,.18)}}}
 const bar=A&&A.kind==='barrier'?A:B&&B.kind==='barrier'?B:null,car=A&&A.kind==='car'?A:B&&B.kind==='car'?B:null;
 if(bar&&car&&info.imp>car.mass*1.5&&bar.bk==='dekk'&&W.fx.debris&&Math.random()<.5)W.fx.debris(info.x,info.y,'#1a1a1a',3,.2)}

/* ---------------- tegning ---------------- */
function persp(x,y,h){return W.persp?W.persp(x,y,h):{x,y}}
function drawRamps(c){if(W.rampsDrawn)return;const T=W.track;if(!T||!T.ramps)return;
 for(const r of T.ramps){if(!W.inView(r.x,r.y,r.len+r.w))continue;const cc=cos(r.a),ss=sin(r.a),hl=r.len/2,hw=r.w/2,P=(u,q,h)=>persp(r.x+u*cc-q*ss,r.y+u*ss+q*cc,h);
  const a0=P(-hl,-hw,0),a1=P(-hl,hw,0),b0=P(hl,-hw,r.h),b1=P(hl,hw,r.h),g0=P(hl,-hw,0),g1=P(hl,hw,0);
  // skygge og sider
  c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.moveTo(g0.x,g0.y);c.lineTo(g1.x,g1.y);c.lineTo(g1.x+(ss*0+cc)*r.h*1.4,g1.y+ss*r.h*1.4);c.lineTo(g0.x+cc*r.h*1.4,g0.y+ss*r.h*1.4);c.closePath();c.fill();
  c.fillStyle='#4b4f55';c.beginPath();c.moveTo(a0.x,a0.y);c.lineTo(g0.x,g0.y);c.lineTo(b0.x,b0.y);c.closePath();c.fill();c.beginPath();c.moveTo(a1.x,a1.y);c.lineTo(g1.x,g1.y);c.lineTo(b1.x,b1.y);c.closePath();c.fill();
  c.fillStyle='#2e3136';c.beginPath();c.moveTo(g0.x,g0.y);c.lineTo(g1.x,g1.y);c.lineTo(b1.x,b1.y);c.lineTo(b0.x,b0.y);c.closePath();c.fill();
  // flate
  const gr=c.createLinearGradient(r.x-cc*hl,r.y-ss*hl,r.x+cc*hl,r.y+ss*hl);gr.addColorStop(0,'#6b6e73');gr.addColorStop(1,'#a8abb0');c.fillStyle=gr;c.beginPath();c.moveTo(a0.x,a0.y);c.lineTo(b0.x,b0.y);c.lineTo(b1.x,b1.y);c.lineTo(a1.x,a1.y);c.closePath();c.fill();
  // striper og piler
  c.save();c.beginPath();c.moveTo(a0.x,a0.y);c.lineTo(b0.x,b0.y);c.lineTo(b1.x,b1.y);c.lineTo(a1.x,a1.y);c.closePath();c.clip();
  for(let k=0;k<4;k++){const u0=-hl+r.len*(.15+k*.22),p0=P(u0,-hw*.45,r.h*(u0+hl)/r.len),p1=P(u0+r.len*.12,0,r.h*(u0+hl+r.len*.12)/r.len),p2=P(u0,hw*.45,r.h*(u0+hl)/r.len);c.strokeStyle='rgba(255,210,40,.85)';c.lineWidth=.32;c.beginPath();c.moveTo(p0.x,p0.y);c.lineTo(p1.x,p1.y);c.lineTo(p2.x,p2.y);c.stroke()}
  for(const sd of[-1,1]){for(let k=0;k<6;k++){const u=-hl+r.len*(k/6),u2=u+r.len/12,q=sd*(hw-.25);const p0=P(u,q,r.h*(u+hl)/r.len),p1=P(u2,q,r.h*(u2+hl)/r.len);c.strokeStyle=k%2?'#111':'#ffd23a';c.lineWidth=.45;c.beginPath();c.moveTo(p0.x,p0.y);c.lineTo(p1.x,p1.y);c.stroke()}}
  c.restore();c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=.12;c.beginPath();c.moveTo(b0.x,b0.y);c.lineTo(b1.x,b1.y);c.stroke()}}
function drawBarriers(c){const B=RC.blocks;if(!B.length)return;const v=W.cam.view;
 for(const b of B){if(b.x<v.x0-3||b.x>v.x1+3||b.y<v.y0-3||b.y>v.y1+3)continue;const cc=b.ux,ss=b.uy,hl=b.len/2,ht=b.th/2;
  if(b.kind==='dekk'){const t=persp(b.x,b.y,b.h);c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.arc(b.x+.18,b.y+.25,.42,0,TAU);c.fill();c.strokeStyle='#0c0c0c';c.lineWidth=.84;c.beginPath();c.moveTo(b.x,b.y);c.lineTo(t.x,t.y);c.stroke();
   c.fillStyle='#161616';c.beginPath();c.arc(t.x,t.y,.42,0,TAU);c.fill();c.fillStyle=b.k%2?'#d8262a':'#f2f2f2';c.beginPath();c.arc(t.x,t.y,.31,0,TAU);c.fill();c.fillStyle='#232323';c.beginPath();c.arc(t.x,t.y,.2,0,TAU);c.fill();continue}
  const cs=[[-hl,-ht],[hl,-ht],[hl,ht],[-hl,ht]].map(([u,q])=>({x:b.x+u*cc-q*ss,y:b.y+u*ss+q*cc}));const tp=cs.map(p=>persp(p.x,p.y,b.h));
  if(b.kind==='gjerde'){c.strokeStyle='rgba(200,205,210,.55)';c.lineWidth=.05;c.beginPath();c.moveTo(tp[0].x,tp[0].y);c.lineTo(tp[1].x,tp[1].y);c.moveTo((tp[0].x+cs[0].x)/2,(tp[0].y+cs[0].y)/2);c.lineTo((tp[1].x+cs[1].x)/2,(tp[1].y+cs[1].y)/2);c.stroke();c.strokeStyle='#5a5f66';c.lineWidth=.1;c.beginPath();c.moveTo(cs[0].x,cs[0].y);c.lineTo(tp[0].x,tp[0].y);c.stroke();
   if(b.k%2===0){c.fillStyle='rgba(30,60,140,.75)';c.beginPath();c.moveTo(cs[0].x,cs[0].y);c.lineTo(cs[1].x,cs[1].y);c.lineTo(tp[1].x,tp[1].y);c.lineTo(tp[0].x,tp[0].y);c.closePath();c.fill();}continue}
  if(!W.shadowCaster){c.fillStyle='rgba(0,0,0,.28)';c.beginPath();cs.forEach((p,i)=>i?c.lineTo(p.x+.3,p.y+.4):c.moveTo(p.x+.3,p.y+.4));c.closePath();c.fill()}
  c.fillStyle='#8a877f';for(const [i,j] of[[0,1],[1,2],[2,3],[3,0]]){c.beginPath();c.moveTo(cs[i].x,cs[i].y);c.lineTo(cs[j].x,cs[j].y);c.lineTo(tp[j].x,tp[j].y);c.lineTo(tp[i].x,tp[i].y);c.closePath();c.fill()}
  c.fillStyle='#c9c5bb';c.beginPath();tp.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.closePath();c.fill();
  const m0={x:(tp[0].x+tp[3].x)/2,y:(tp[0].y+tp[3].y)/2},m1={x:(tp[1].x+tp[2].x)/2,y:(tp[1].y+tp[2].y)/2};c.strokeStyle=b.k%2?'#d8262a':'#f4f4f4';c.lineWidth=.2;c.beginPath();c.moveTo(E.lerp(m0.x,m1.x,.08),E.lerp(m0.y,m1.y,.08));c.lineTo(E.lerp(m0.x,m1.x,.92),E.lerp(m0.y,m1.y,.92));c.stroke();
  c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=.05;c.beginPath();c.moveTo(tp[0].x,tp[0].y);c.lineTo(tp[3].x,tp[3].y);c.stroke()}}
function drawProps(c){for(const p of RC.props){if(!p.body||!W.inView(p.x,p.y,3))continue;const z=p.z||0;
  if(p.type==='kjegle'){c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.arc(p.x+.12+z*.4,p.y+.16+z*.5,.24,0,TAU);c.fill();const t=persp(p.x,p.y,z*1.6+.55),k=1+z*.12;c.save();c.translate(t.x,t.y);c.rotate(p.a+p.spin);c.scale(k,k);
   c.fillStyle='#e8601a';c.fillRect(-.24,-.24,.48,.48);c.fillStyle='#ff8a2a';c.beginPath();c.arc(0,0,.19,0,TAU);c.fill();c.fillStyle='#f4f4f4';c.beginPath();c.arc(0,0,.12,0,TAU);c.fill();c.fillStyle='#ff7a1a';c.beginPath();c.arc(0,0,.07,0,TAU);c.fill();c.restore();continue}
  if(p.type==='dekk'){const t=persp(p.x,p.y,.6+z);c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.arc(p.x+.2,p.y+.26,.42,0,TAU);c.fill();c.fillStyle='#141414';c.beginPath();c.arc(t.x,t.y,.42,0,TAU);c.fill();c.fillStyle='#2c2c2c';c.beginPath();c.arc(t.x,t.y,.2,0,TAU);c.fill();c.strokeStyle='rgba(255,255,255,.12)';c.lineWidth=.04;c.beginPath();c.arc(t.x,t.y,.33,0,TAU);c.stroke();continue}
  if(p.type==='tonne'){const t=persp(p.x,p.y,.9);c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.arc(p.x+.2,p.y+.28,.3,0,TAU);c.fill();c.fillStyle='#2f5f9a';c.beginPath();c.arc(t.x,t.y,.3,0,TAU);c.fill();c.strokeStyle='rgba(0,0,0,.4)';c.lineWidth=.05;c.beginPath();c.arc(t.x,t.y,.22,0,TAU);c.stroke();continue}
  const D=PROP[p.type],w=D.bx[0],h=D.bx[1];c.save();c.translate(p.x,p.y);c.rotate(p.a);c.fillStyle='rgba(0,0,0,.3)';c.fillRect(-w/2+.2,-h/2+.3,w,h);
  c.fillStyle=p.type==='hoy'?'#d9bd62':'#c9c5bb';c.fillRect(-w/2,-h/2,w,h);c.fillStyle=p.type==='hoy'?'rgba(120,90,30,.4)':'#8a877f';for(let k=-w/2+.15;k<w/2;k+=.22)c.fillRect(k,-h/2,.06,h);c.restore()}}

function drawDebug(c){const L=curLine();if(!L)return;c.lineWidth=.25;c.strokeStyle='rgba(0,255,255,.6)';c.beginPath();for(let i=0;i<L.N;i++){i?c.lineTo(L.rx[i],L.ry[i]):c.moveTo(L.rx[i],L.ry[i])}c.closePath();c.stroke();
 c.strokeStyle='rgba(255,255,255,.25)';c.beginPath();for(let i=0;i<L.N;i++){const x=L.cx[i]+L.nx[i]*(L.hw[i]+1.45),y=L.cy[i]+L.ny[i]*(L.hw[i]+1.45);i?c.lineTo(x,y):c.moveTo(x,y)}c.closePath();c.stroke();c.beginPath();for(let i=0;i<L.N;i++){const x=L.cx[i]-L.nx[i]*(L.hw[i]+1.45),y=L.cy[i]-L.ny[i]*(L.hw[i]+1.45);i?c.lineTo(x,y):c.moveTo(x,y)}c.closePath();c.stroke();
 for(const v of W.racers){if(v.dbgT){c.fillStyle='#ff0';c.beginPath();c.arc(v.dbgT.x,v.dbgT.y,.6,0,TAU);c.fill();c.strokeStyle='rgba(255,255,0,.6)';c.beginPath();c.moveTo(v.x,v.y);c.lineTo(v.dbgT.x,v.dbgT.y);c.stroke()}}}
/* ---------------- testbane (reserve / BILs tester) ---------------- */
W.testTrack=function(){const B=W.B,n=(i,j)=>({x:i*B,y:j*B});const route=[[1,3],[5,3],[5,5],[3,5],[3,7],[1,7]];
 const line=[];for(let r=0;r<route.length;r++){const a=n(...route[r]),b=n(...route[(r+1)%route.length]);const l=hyp(b.x-a.x,b.y-a.y),m=Math.max(1,Math.round(l/12));for(let k=0;k<m;k++)line.push({x:a.x+(b.x-a.x)*k/m,y:a.y+(b.y-a.y)*k/m,w:10})}
 line.push({x:line[0].x,y:line[0].y,w:10});line.closed=true;
 // sperringer: steng sideveier ved kryss langs ruta
 const barriers=[],props=[],used=new Set();for(let r=0;r<route.length;r++){const a=route[r],b=route[(r+1)%route.length];const di=sgn(b[0]-a[0]),dj=sgn(b[1]-a[1]);let i=a[0],j=a[1];while(true){used.add(i+','+j+'|'+(i+di)+','+(j+dj));used.add((i+di)+','+(j+dj)+'|'+i+','+j);if(i===b[0]&&j===b[1])break;i+=di;j+=dj;if(i===b[0]&&j===b[1])break}}
 const onRoute=new Set();for(let r=0;r<route.length;r++){const a=route[r],b=route[(r+1)%route.length];const di=sgn(b[0]-a[0]),dj=sgn(b[1]-a[1]);let i=a[0],j=a[1];while(true){onRoute.add(i+','+j);if(i===b[0]&&j===b[1])break;i+=di;j+=dj}}
 for(const key of onRoute){const [i,j]=key.split(',').map(Number),c=n(i,j);for(const [di,dj] of[[1,0],[-1,0],[0,1],[0,-1]]){const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>W.N||nj>W.N)continue;if(used.has(i+','+j+'|'+ni+','+nj))continue;
   const h=W.RW/2+W.SW+.2,ox=c.x+di*(W.RW/2+1.2),oy=c.y+dj*(W.RW/2+1.2);barriers.push({x0:ox-dj*h,y0:oy-di*h,x1:ox+dj*h,y1:oy+di*h,kind:(i+j)%2?'betong':'dekk'})}}
 // kjegler i hjørnene og noen dekkstabler
 for(let r=0;r<route.length;r++){const c=n(...route[r]);for(let k=0;k<5;k++){const a=k/4*Math.PI/2;props.push({type:'kjegle',x:c.x+(Math.random()<.5?-1:1)*rnd(3.4,4.4),y:c.y+(Math.random()<.5?-1:1)*rnd(3.4,4.4)})}props.push({type:'dekk',x:c.x+rnd(-3.5,3.5),y:c.y+rnd(-3.5,3.5)})}
 const ramps=[{x:3*B,y:3*B+1.5,a:0,len:6,w:5,h:1.1}];
 const grid=[];const st=line[2];for(let k=0;k<8;k++){grid.push({x:1*B+62-k*6.5,y:3*B+(k%2?2.2:-2.2),a:0})}
 W.track={id:'test',name:'Testbane',type:'bane',laps:3,time:'dag',line,checkpoints:[],grid,barriers,props,ramps,crowd:[]};return W.track};

/* ---------------- modul ---------------- */
let lastT=0;
W.mods.push({name:'racers',order:22,
 init(){clearTrackProps();RC.trackRef=null;RC.order=[];RC.nmT={};RC.lineCache=new Map();W.racers=[];RC.num=1;if(W.assist==null)W.assist={abs:true,antispinn:false,stabilitet:true}},
 update(dt){if(!(dt>0))return;
  if(W.track!==RC.trackRef){RC.trackRef=W.track;try{buildTrackProps(W.track)}catch(e){console.error(e)}}
  propsUpdate(dt);
  const TL=curLine();
  for(let k=W.racers.length-1;k>=0;k--){const v=W.racers[k];if(v._dead||!v.body){W.racers.splice(k,1);continue}const R=v.racer;
   R.player=v===W.player.veh&&v.driver==='player';
   const L=R.line||TL;
   if(L){track(v,L)}
   ghostUpdate(v,dt);if(v.invulnT>0)v.invulnT-=dt;
   launchUpdate(v,dt);
   if(v.inWater&&L&&(v.sinkT||0)>.85&&W.raceAutoReset!==false){if(v.driver==null)v.driver=R.player?'player':'ai';respawnOnLine(v,L);continue}
   if(v.hp<=0&&!v.wrecked&&!R.player&&L){R.deadT=(R.deadT||0)+dt;if(R.deadT>9){R.deadT=0;repairVeh(v);v.driver='ai';respawnOnLine(v,L)}}else R.deadT=0;
   if(v.wrecked){v.nitroOn=false;if(!R.player&&W.raceRespawnWrecked!==false){R.wreckT=(R.wreckT||0)+dt;if(R.wreckT>4&&L){R.wreckT=0;v.driver='ai';respawnOnLine(v,L);repairVeh(v)}}continue}
   if(!R.player&&v.driver==='ai'&&L&&(R.aiOn||v.driver==='ai'))aiDrive(v,L,dt);
   if(R.player&&L)brakeAssist(v,L);
   nitroUpdate(v,dt);draftUpdate(v,dt)}
  const P=W.player.veh;if(P&&P.racer&&!P.wrecked)nearMiss(P);
  RC.evT-=dt;if(RC.evT<=0){RC.evT=.2;overtakes();for(const k in RC.nmT)if(W.t-RC.nmT[k]>5)delete RC.nmT[k]}},
 contact(info){if(info.sensor)return;try{propContact(info)}catch(e){console.error(e)}},
 drawGround(c){drawRamps(c);if(RC.debugDraw)drawDebug(c)},
 drawLow(c){drawBarriers(c);drawProps(c)}});
})();
