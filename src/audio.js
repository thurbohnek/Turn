/* =====================================================================
   LYD (agent LYD) – Sving: gatekamp
   Alt syntetisert i WebAudio. Lastes etter fx.js og utvider/overstyrer W.sfx.
   - Bussmiks: motor · effekter · miljø · musikk · UI → glue-kompressor → limiter → ut
   - Romklang som skifter mellom «åpent» og «mellom bygg»
   - Motorstemmer per motortype (v8, i4turbo, boxer, v12, diesel, rotary, i4)
   - Dekk, vind, grus, krasj per materiale, publikum, nedtelling, fyrverkeri, UI
   - Prosedyrisk musikk med intensitet (meny, garasje, løp, pall)
   Alle vedvarende lyder er faste grafer der bare parametre endres hvert bilde.
   ===================================================================== */
(function(){
if(typeof W==='undefined')return;
const FXS=W.sfx||{};
const cl=(v,a,b)=>v<a?a:v>b?b:v,R=Math.random,isN=v=>typeof v==='number'&&isFinite(v);
const mtof=m=>440*Math.pow(2,(m-69)/12);
function seed(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const LG=(k,d)=>{try{return E.get?E.get(k,d):d}catch(e){return d}},LSET=(k,v)=>{try{E.set&&E.set(k,v)}catch(e){}};

/* ---------------------------------------------------------------------
   Motorprofiler
   div: grunnfrekvens = turtall/div (120 = én 4-taktssyklus, 60 = wankel-akselen)
   fire: harmonisk nr. for tenningsfrekvensen (sylindre per syklus)
   half/odd: ujevn puls (halv orden og underharmoniske) · dec: hvor fort overtonene faller
   res: eksosresonanser [Hz, dB, Q] · lp: filter (tomgang → full last) · dr: forvrengning
   --------------------------------------------------------------------- */
const EP={
 v8:     {nm:'V8 muskelbil',div:120,fire:8, idle:780, red:7000,half:.95,odd:.5, decOn:.62,decOff:1.35,floor:.16,res:[[105,7,1.1],[330,5,1.4]],lp0:280,lp1:2600,dr0:1.8,dr1:3.4,jit:.3, exN:.55,intake:.16,turbo:0,  spool:0,  crackle:1.1, whine:0,  wT:0,  lim:14,vol:.95,clatter:0,flutter:0},
 i4turbo:{nm:'Firesylindret turbo',div:120,fire:4, idle:950, red:7900,half:.2, odd:.12,decOn:.8, decOff:1.5, floor:.1, res:[[230,5,1.4],[980,6,2.2]],lp0:480,lp1:4600,dr0:1.4,dr1:2.8,jit:.08,exN:.6, intake:.32,turbo:1,  spool:3,  crackle:.85,whine:.12,wT:9,  lim:19,vol:.82,clatter:0,flutter:1},
 boxer:  {nm:'Boxer rallybil',div:120,fire:4, idle:850, red:7600,half:1.05,odd:.3,decOn:.7, decOff:1.4, floor:.14,res:[[160,7,1.2],[600,5,1.6]],lp0:360,lp1:3600,dr0:1.7,dr1:3.0,jit:.17,exN:.6, intake:.22,turbo:.8, spool:2.4,crackle:1,   whine:.35,wT:7.5,lim:16,vol:.9, clatter:0,flutter:0},
 v12:    {nm:'V12 superbil',div:120,fire:12,idle:950, red:8800,half:.18,odd:.05,decOn:.42,decOff:1.0, floor:.05,res:[[420,5,1.3],[1550,6,1.8]],lp0:700,lp1:7200,dr0:1.15,dr1:1.9,jit:.03,exN:.32,intake:.34,turbo:0,  spool:0,  crackle:.55,whine:.2, wT:6,  lim:21,vol:.85,clatter:0,flutter:0},
 diesel: {nm:'Diesel lastebil',div:120,fire:6, idle:620, red:3300,half:.45,odd:.32,decOn:.85,decOff:1.6, floor:.24,res:[[80,8,1.1],[250,6,1.4]],lp0:200,lp1:1500,dr0:2.2,dr1:3.0,jit:.13,exN:.85,intake:.22,turbo:1.2,spool:1.1,crackle:0,   whine:0,  wT:0,  lim:9, vol:1,  clatter:1,flutter:0},
 rotary: {nm:'Wankel',div:60, fire:2, idle:1050,red:9200,half:.7, odd:0,  decOn:.35,decOff:.95, floor:.22,res:[[290,6,1.3],[1150,7,2]],lp0:560,lp1:5600,dr0:1.9,dr1:3.6,jit:.32,exN:.65,intake:.2, turbo:0,  spool:0,  crackle:1.35,whine:0,  wT:0,  lim:23,vol:.85,clatter:0,flutter:0},
 i4:     {nm:'Personbil',div:120,fire:4, idle:800, red:6200,half:.15,odd:.1, decOn:1.0,decOff:1.6, floor:.12,res:[[200,4,1.3],[700,4,2]],lp0:380,lp1:2200,dr0:1.2,dr1:1.8,jit:.06,exN:.35,intake:.15,turbo:0,  spool:0,  crackle:.1, whine:0,  wT:0,  lim:16,vol:.7, clatter:0,flutter:0}
};
const TYPEMAP={personbil:'i4',sportsbil:'v8',varebil:'i4',lastebil:'diesel',tankbil:'diesel',buss:'diesel',ambulanse:'i4',brannbil:'diesel',politibil:'v8',traktor:'diesel'};
function engType(v){if(!v)return'i4';const t=v.engineType||(v.car&&(v.car.motor||v.car.engine))||(v.spec&&(v.spec.engine||v.spec.motor))||TYPEMAP[v.type];return EP[t]?t:'i4'}

/* ---------------------------------------------------------------------
   Byggeklosser
   --------------------------------------------------------------------- */
function G(ac,v){const g=ac.createGain();g.gain.value=v==null?1:v;return g}
function BQ(ac,type,f,q,gain){const b=ac.createBiquadFilter();b.type=type;b.frequency.value=f;if(q!=null)b.Q.value=q;if(gain!=null)b.gain.value=gain;return b}
function PAN(ac){return ac.createStereoPanner?ac.createStereoPanner():null}
function loopSrc(S,buf,rate){const s=S.ac.createBufferSource();s.buffer=buf;s.loop=true;s.playbackRate.value=rate||1;s.start(0,R()*1.5);return s}
function osc(ac,type,f){const o=ac.createOscillator();if(type)o.type=type;if(f)o.frequency.value=f;o.start();return o}
function mkCurve(b){const n=2048,c=new Float32Array(n);let mx=0;for(let i=0;i<n;i++){const x=i/(n-1)*2-1;c[i]=Math.tanh(2.2*(x+b))-Math.tanh(2.2*b);mx=Math.max(mx,Math.abs(c[i]))}for(let i=0;i<n;i++)c[i]/=mx;return c}
function mkSoft(){const n=4096,c=new Float32Array(n);for(let i=0;i<n;i++){const x=i/(n-1)*2-1,a=Math.abs(x);c[i]=Math.sign(x)*(a<.8?a:.8+.2*Math.tanh((a-.8)/.2))}return c}
function mkRect(){const n=1024,c=new Float32Array(n);for(let i=0;i<n;i++){const x=i/(n-1)*2-1;c[i]=x>0?x*x*x*1.6:0}return c}
function mkIR(ac,len,dec,early,bright){const sr=ac.sampleRate,n=Math.floor(sr*len),b=ac.createBuffer(2,n,sr);
 for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let y=0;for(let i=0;i<n;i++){const t=i/n,a=bright*(1-t)+.08;y+=a*((R()*2-1)-y);d[i]=y*Math.pow(1-t,dec)*(t<.004?t/.004:1)}
  for(const [ms,amp] of early){const k=Math.floor((ms+(ch?3.1:0)+R()*2)*sr/1000);if(k<n)for(let j=0;j<40&&k+j<n;j++)d[k+j]+=amp*(1-j/40)*(R()*2-1)*1.4}}
 return b}
function mkWave(ac,P,on){const N=64,re=new Float32Array(N+1),im=new Float32Array(N+1),r=seed((P.fire*131+P.idle)|0),dec=on?P.decOn:P.decOff,hf=P.fire/2;
 for(let n=1;n<=N;n++){let a=0;const k=n/P.fire;
  if(n%P.fire===0)a+=Math.pow(k,-dec);
  else if(hf>=1&&Number.isInteger(hf)&&n%hf===0)a+=P.half*Math.pow(k+.5,-dec*1.15);
  else a+=P.odd*(.35+.65*r())*(n<P.fire?.7:.45*Math.pow(k,-dec*1.3));
  a+=P.floor*(.3+.7*r())*Math.pow(n,-.5)*(on?1:.45);
  if(on)a*=1+.5*Math.exp(-((k-2.5)*(k-2.5))/1.2);
  const ph=(n%P.fire===0)?0:r()*6.283;re[n]=a*Math.cos(ph);im[n]=a*Math.sin(ph)}
 return ac.createPeriodicWave(re,im)}
function waves(S,type){if(!S.waves[type]){const P=EP[type];S.waves[type]={on:mkWave(S.ac,P,true),off:mkWave(S.ac,P,false)}}return S.waves[type]}
/* --- korn: mange korte lyder i ÉN kjede (kilde → filter → gain) i stedet for tre noder per korn.
   o={t,n,span,f0,f1,q,ft,d0,d1,v0,v1,fade,skew,brown} · OG: samme med oscillator (type) for klirr og glass --- */
function grains(S,D,o,src){const ac=S.ac,t=o.t,n=o.n|0,span=o.span||.3;if(n<1)return;const f=ac.createBiquadFilter();f.type=o.ft||'bandpass';f.Q.value=o.q||2;const g=ac.createGain();g.gain.value=0;
 const ts=[];for(let i=0;i<n;i++)ts.push(t+Math.pow(R(),o.skew||1)*span);ts.sort((a,b)=>a-b);let prev=t,d0=o.d0||.015,d1=o.d1||.04,v0=o.v0==null?.2:o.v0,v1=o.v1==null?v0:o.v1;
 for(let i=0;i<n;i++){const tt=Math.max(ts[i],prev+.003),nx=i<n-1?Math.max(ts[i+1],tt+.006):tt+d1,d=Math.max(.004,Math.min(d0+R()*(d1-d0),nx-tt-.002)),u=(tt-t)/span,fd=o.fade?Math.pow(Math.max(0,1-u*.92),o.fade):1;
  const fr=o.f0+R()*((o.f1||o.f0)-o.f0);if(src.frequency)src.frequency.setValueAtTime(fr,tt);else f.frequency.setValueAtTime(fr,tt);if(src.frequency)f.frequency.setValueAtTime(Math.min(18000,fr*1.5),tt);
  g.gain.setValueAtTime(0,tt);g.gain.linearRampToValueAtTime((v0+R()*(v1-v0))*fd,tt+.0012);g.gain.setTargetAtTime(0,tt+.0012,d/4);prev=tt+d}
 if(src.frequency)f.type='lowpass';src.connect(f);f.connect(g);g.connect(D);if(src.start){src.start(t,src.buffer?R()*1.5:undefined);src.stop(prev+.06)}}
function NG(S,D,o){const s=S.ac.createBufferSource();s.buffer=o.brown?S.bb:S.nb;s.loop=true;grains(S,D,o,s)}
function OG(S,D,o){const s=S.ac.createOscillator();s.type=o.type||'triangle';grains(S,D,Object.assign({ft:'lowpass'},o),s)}
/* --- porter: kobler kanter ut av en stille delgraf fra destinasjonen. Web Audio trekker bare noder som når utgangen,
   så en frakoblet motor, et stille musikklag eller en tom verden koster ingen CPU. pairs=[[fra,til],...] --- */
function mkGate(pairs){return{pairs,on:true,off:0}}
function gTick(g,want,dt,hold){if(!g)return;if(want){g.off=0;if(!g.on){for(const p of g.pairs)try{p[0].connect(p[1])}catch(e){}g.on=true}}
 else if(g.on){g.off+=dt;if(g.off>(hold||.6)){for(const p of g.pairs)try{p[0].disconnect(p[1])}catch(e){}g.on=false}}}

/* ---------------------------------------------------------------------
   Miksegraf (én per AudioContext; også brukt av OfflineAudioContext i test)
   --------------------------------------------------------------------- */
const VOLDEF={master:.9,motor:.9,effekter:1,miljo:.8,musikk:.45,ui:.8};
// FIKS2-FX: miksebalanse oppå brukerens volum. FIKS3-FX: motoren skal ligge foran musikken (QA-3 P2-E): musikk ×1,0 (−2,5 dB mot før), motor ×1,0 (+1 dB);
// i tillegg stiger motoren med farten i updPE (≈ +4 dB fra 80 til 200 km/t), så motoren ligger ~3–5 dB over musikken i fart
const MIXK={musikk:1.0,motor:1.0};
const BUSALIAS={master:'master',engine:'motor',motor:'motor',eng:'motor',sfx:'effekter',effekter:'effekter',fx:'effekter',amb:'miljo',miljo:'miljo','miljø':'miljo',ambience:'miljo',music:'musikk',musikk:'musikk',mus:'musikk',ui:'ui'};
const VOL=Object.assign({},VOLDEF);
function loadVol(){for(const k in VOLDEF){const v=LG('vol_'+k,VOLDEF[k]);VOL[k]=isN(v)?v:VOLDEF[k]}const m=LG('mul',null);if(m&&m.length===2){sfxMul=isN(m[0])?m[0]:1;musMul=isN(m[1])?m[1]:1}}
function mkS(ac,dest,offline){const S={ac,offline:!!offline,waves:{},shots:[],sr:ac.sampleRate,scene:'race',q:1};const sr=ac.sampleRate,n=Math.floor(sr*2);
 S.nb=ac.createBuffer(1,n,sr);S.bb=ac.createBuffer(1,n,sr);const d=S.nb.getChannelData(0),b=S.bb.getChannelData(0);let l=0;
 for(let i=0;i<n;i++){d[i]=R()*2-1;l=(l+.02*(R()*2-1))/1.02;b[i]=l*3.5}
 for(let i=0;i<512;i++){const k=i/512;d[n-512+i]=d[n-512+i]*(1-k)+d[i]*k;b[n-512+i]=b[n-512+i]*(1-k)+b[i]*k}
 S.curve=mkCurve(.12);S.rect=mkRect();
 // master: ÉN kompressor (lim + begrensning) → myk klipper (før: glue + limiter)
 S.out=G(ac,1);S.mute=G(ac,1);S.out.connect(S.mute);S.mute.connect(dest||ac.destination);
 // FIKS3-FX: litt mildere (−14 dB/4:1 → −13 dB/3,5:1), så nitro og turtall slipper mer gjennom (målt: ut +0,1…0,9 dB ved nitro med −14/4)
 S.lim=ac.createDynamicsCompressor();S.lim.threshold.value=-13;S.lim.knee.value=8;S.lim.ratio.value=3.5;S.lim.attack.value=.004;S.lim.release.value=.2;
 S.pre=G(ac,VOL.master);S.make=G(ac,1.28);S.clip=ac.createWaveShaper();S.clip.curve=mkSoft();S.pre.connect(S.lim);S.lim.connect(S.make);S.make.connect(S.clip);S.clip.connect(S.out);
 S.an=null;
 // verden: busser → wIn → wGate (scene: løp/pause/meny) → wLP (sakte film, pause) → master
 S.wIn=G(ac,1);S.wGate=G(ac,1);S.wLP=BQ(ac,'lowpass',20000,.6);S.wIn.connect(S.wGate);S.wGate.connect(S.wLP);S.wLP.connect(S.pre);
 S.bus={eng:G(ac,VOL.motor*MIXK.motor),sfx:G(ac,VOL.effekter),amb:G(ac,VOL.miljo),mus:G(ac,VOL.musikk*MIXK.musikk),ui:G(ac,VOL.ui)};
 S.engDuck=G(ac,1);S.engGate=G(ac,1);S.bus.eng.connect(S.engDuck);S.engDuck.connect(S.engGate);S.engGate.connect(S.wIn);S.bus.sfx.connect(S.wIn);S.bus.amb.connect(S.wIn);
 // musikk: duck → pause-lavpass → nivå → master
 S.musDuck=G(ac,1);S.musLP=BQ(ac,'lowpass',20000,.7);S.musG=G(ac,1);S.bus.mus.connect(S.musDuck);S.musDuck.connect(S.musLP);S.musLP.connect(S.musG);S.musG.connect(S.pre);S.bus.ui.connect(S.pre);
 // ÉN delt romklang (mono inn, 1,25 s). Verdenssendinger går via rvGate, musikk direkte (mrvSend).
 S.rvIn=G(ac,1);S.rvIn.channelCount=1;S.rvIn.channelCountMode='explicit';S.cv=ac.createConvolver();S.cv.buffer=mkIR(ac,1.25,2.5,[[14,.42],[31,.34],[52,.24],[78,.16],[110,.1]],.66);
 S.rvRet=G(ac,.5);S.rvIn.connect(S.cv);S.cv.connect(S.rvRet);S.rvRet.connect(S.pre);
 S.rvW=G(ac,1);S.rvGate=G(ac,1);S.rvW.connect(S.rvGate);S.rvGate.connect(S.rvIn);
 // gatekløft: kort slapback-ekko i stedet for egen konvolver
 S.slapD=ac.createDelay(.2);S.slapD.delayTime.value=.052;S.slapG=G(ac,0);S.slapLP=BQ(ac,'lowpass',3500,.6);S.rvW.connect(S.slapD);S.slapD.connect(S.slapLP);S.slapLP.connect(S.slapG);S.slapG.connect(S.wIn);
 S.sfxSend=G(ac,.18);S.bus.sfx.connect(S.sfxSend);S.sfxSend.connect(S.rvW);
 S.mrvIn=G(ac,1);S.mrvLP=BQ(ac,'lowpass',20000,.7);S.mrvSend=G(ac,.5);S.mrvIn.connect(S.mrvLP);S.mrvLP.connect(S.mrvSend);S.mrvSend.connect(S.rvIn);
 S.dly=ac.createDelay(2);S.dly.delayTime.value=.33;S.dlyFb=G(ac,.34);S.dlyLP=BQ(ac,'lowpass',3200,.5);S.dlyIn=G(ac,1);S.dlyRet=G(ac,.4);
 S.dlyIn.connect(S.dly);S.dly.connect(S.dlyLP);S.dlyLP.connect(S.dlyFb);S.dlyFb.connect(S.dly);S.dlyLP.connect(S.dlyRet);S.dlyRet.connect(S.bus.mus);
 // porter for CPU
 S.gWorld=mkGate([[S.wIn,S.wGate],[S.rvW,S.rvGate]]);S.gMrv=mkGate([[S.mrvSend,S.rvIn]]);S.gRv=mkGate([[S.rvIn,S.cv]]);S.gDly=mkGate([[S.dlyRet,S.bus.mus]]);
 S.duckT=0;S.duck=1;
 return S}
function applyVol(S){if(!S)return;const t=S.ac.currentTime,a=sfxMul,b=musMul;S.pre.gain.setTargetAtTime(VOL.master,t,.05);S.bus.eng.gain.setTargetAtTime(VOL.motor*a*MIXK.motor,t,.05);S.bus.sfx.gain.setTargetAtTime(VOL.effekter*a,t,.05);S.bus.amb.gain.setTargetAtTime(VOL.miljo*a,t,.05);S.bus.mus.gain.setTargetAtTime(VOL.musikk*b*MIXK.musikk,t,.05);S.bus.ui.gain.setTargetAtTime(VOL.ui*a,t,.05)}

/* --- posisjon: volum, lavpass og panorering etter avstand til kameraet --- */
function sp(x,y,range){const cam=W.cam;if(x==null||!isN(x)||!isN(y)||!cam)return{g:1,pan:0,lp:20000,far:0,d:0};const rg=range||1,dx=x-cam.x,dy=y-cam.y,d=Math.sqrt(dx*dx+dy*dy+36)/rg;
 return{g:1.2/(1+Math.pow(d/15,1.65)),pan:cl((cam.cr!=null?cam.cr*dx-cam.sr*dy:dx)/(32*rg),-1,1)*.8,lp:300+19500*Math.exp(-d/40),far:cl(d/90,0,1),d:d*rg}}
function velOf(e){try{if(e&&e.body){return e.body.getLinearVelocity()}}catch(_){}return{x:e&&e.vx||0,y:e&&e.vy||0}}
function doppler(e,s){if(!e||!s||s.d<3)return 1;const v=velOf(e),cam=W.cam,dx=e.x-cam.x,dy=e.y-cam.y,d=Math.hypot(dx,dy)||1,lv=W.player||{};
 const vr=((v.x-(lv.vx||0))*dx+(v.y-(lv.vy||0))*dy)/d;return cl(343/(343+vr),.8,1.25)}

/* --- engangslyder --- */
function budget(S,v,dur){const now=S.ac.currentTime,L=S.shots;for(let i=L.length-1;i>=0;i--)if(L[i]<now)L.splice(i,1);if(L.length>34&&v<.25)return false;if(L.length>48)return false;L.push(now+dur);return true}
function cleanup(S,nodes,dur){if(S.offline)return;setTimeout(()=>{for(const n of nodes){try{n.disconnect()}catch(e){}}},(dur+.6)*1000)}
function shot(S,x,y,vol,dur,rev,range,busKey){if(!S)return null;if(busKey!=='ui'&&!(SCN[S.scene]&&SCN[S.scene].w>0))return null;const ac=S.ac,s=sp(x,y,range),v=vol*s.g;if(v<.003)return null;if(!budget(S,v,dur))return null;
 const g=G(ac,v),f=BQ(ac,'lowpass',s.lp,.7);g.connect(f);let last=f;const p=PAN(ac);if(p){p.pan.value=s.pan;f.connect(p);last=p}last.connect(S.bus[busKey||'sfx']);
 let r=null;const rv=(rev||0)+s.far*.35;if(rv>.01){r=G(ac,rv);last.connect(r);r.connect(busKey==='ui'?S.rvIn:S.rvW)}cleanup(S,[g,f,p,r].filter(Boolean),dur);return{n:g,t:ac.currentTime+.005,s}}
function env(g,t,v,at,hold,d){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+at);if(hold)g.gain.setValueAtTime(v,t+at+hold);g.gain.exponentialRampToValueAtTime(.0001,t+d)}
function O(S,D,o){const ac=S.ac,t=o.t,d=o.d||.2,os=ac.createOscillator(),g=ac.createGain();os.type=o.type||'sine';os.frequency.setValueAtTime(Math.max(1,o.f),t);if(o.f2)os.frequency.exponentialRampToValueAtTime(Math.max(1,o.f2),t+(o.sd||d));if(o.det)os.detune.value=o.det;
 env(g,t,o.v==null?.3:o.v,o.at||.003,o.hold,d);let n=os;if(o.lp||o.bp){const f=ac.createBiquadFilter();f.type=o.bp?'bandpass':'lowpass';f.frequency.setValueAtTime(o.bp||o.lp,t);if(o.lp2)f.frequency.exponentialRampToValueAtTime(o.lp2,t+d);f.Q.value=o.q||1;os.connect(f);n=f}
 if(o.vib){const l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=o.vib;lg.gain.value=o.vd||10;l.connect(lg);lg.connect(os.frequency);l.start(t);l.stop(t+d+.05)}
 n.connect(g);g.connect(D);os.start(t);os.stop(t+d+.05)}
function N(S,D,o){const ac=S.ac,t=o.t,d=o.d||.2,s=ac.createBufferSource();s.buffer=o.brown?S.bb:S.nb;s.loop=true;s.playbackRate.value=o.rate||1;const f=ac.createBiquadFilter();f.type=o.ft||'bandpass';f.frequency.setValueAtTime(o.f||1000,t);
 if(o.f2)f.frequency.exponentialRampToValueAtTime(Math.max(20,o.f2),t+(o.sd||d));f.Q.value=o.q||1;const g=ac.createGain();env(g,t,o.v==null?.3:o.v,o.at||.002,o.hold,d);s.connect(f);f.connect(g);g.connect(D);s.start(t,R()*1.5);s.stop(t+d+.05)}

/* =====================================================================
   SPILLERENS MOTOR (full kvalitet)
   ===================================================================== */
function mkPE(S){const ac=S.ac,o={S,P:null};
 o.on=osc(ac);o.off=osc(ac);o.gOn=G(ac,0);o.gOff=G(ac,1);o.sum=G(ac,1);
 o.on.connect(o.gOn);o.off.connect(o.gOff);o.gOn.connect(o.sum);o.gOff.connect(o.sum);
 o.nz=loopSrc(S,S.nb);o.bz=loopSrc(S,S.bb,.7);
 o.pul=osc(ac,'sine',50);o.pulSh=ac.createWaveShaper();o.pulSh.curve=S.rect;o.pul.connect(o.pulSh);
 // eksospulser: støy som slippes ut i takt med tenningen
 o.nbp=BQ(ac,'bandpass',600,.8);o.nam=G(ac,0);o.nlv=G(ac,0);o.nz.connect(o.nbp);o.nbp.connect(o.nam);o.pulSh.connect(o.nam.gain);o.nam.connect(o.nlv);o.nlv.connect(o.sum);
 // nitro: dypt, rått underlag
 o.sub=osc(ac,'square',40);o.subLp=BQ(ac,'lowpass',260,1.2);o.subG=G(ac,0);o.sub.connect(o.subLp);o.subLp.connect(o.subG);o.subG.connect(o.sum);
 // eksosrør: forvrengning + resonanser
 o.pre=G(ac,1.5);o.sh=ac.createWaveShaper();o.sh.curve=S.curve;o.sh.oversample='2x';o.post=G(ac,.5);
 o.r1=BQ(ac,'peaking',100,1.2,6);o.r2=BQ(ac,'peaking',300,1.4,5);o.lp=BQ(ac,'lowpass',1200,.9);o.hp=BQ(ac,'highpass',30,.7);
 o.jit=G(ac,1);o.gate=G(ac,1);o.shift=G(ac,1);o.out=G(ac,0);
 o.sum.connect(o.pre);o.pre.connect(o.sh);o.sh.connect(o.post);o.post.connect(o.r1);o.r1.connect(o.r2);o.r2.connect(o.lp);o.lp.connect(o.hp);o.hp.connect(o.jit);o.jit.connect(o.gate);o.gate.connect(o.shift);o.shift.connect(o.out);o.out.connect(S.bus.eng);
 // ujevn forbrenning (kam-tomgang, wankel-«brap»)
 o.jlp=BQ(ac,'lowpass',28,.7);o.jd=G(ac,0);o.bz.connect(o.jlp);o.jlp.connect(o.jd);o.jd.connect(o.jit.gain);
 // turtallsbegrenser
 o.lfo=osc(ac,'square',15);o.gd=G(ac,0);o.lfo.connect(o.gd);o.gd.connect(o.gate.gain);
 // innsug
 o.ibp=BQ(ac,'bandpass',1500,.7);o.ig=G(ac,0);o.nz.connect(o.ibp);o.ibp.connect(o.ig);o.ig.connect(o.shift);
 // turbo: plystring og sus
 o.tw=osc(ac,'sine',2000);o.twg=G(ac,0);o.tw.connect(o.twg);o.twg.connect(o.shift);
 o.thp=BQ(ac,'bandpass',4000,1.2);o.tng=G(ac,0);o.nz.connect(o.thp);o.thp.connect(o.tng);o.tng.connect(o.shift);
 // nitro-sus
 o.nhp=BQ(ac,'highpass',2200,.7);o.nhg=G(ac,0);o.nz.connect(o.nhp);o.nhp.connect(o.nhg);o.nhg.connect(o.out);
 // rettfortannet girkasse
 o.wh=osc(ac,'triangle',800);o.whg=G(ac,0);o.wh.connect(o.whg);o.whg.connect(o.out);
 // dieselknatter
 o.chp=BQ(ac,'bandpass',3200,1.4);o.cam=G(ac,0);o.cg=G(ac,0);o.nz.connect(o.chp);o.chp.connect(o.cam);o.pulSh.connect(o.cam.gain);o.cam.connect(o.cg);o.cg.connect(o.shift);
 // FIKS3-FX: lastavhengig knurr – brun støy slippes i takt med tenningen, ETTER forvrengeren (forsvinner ikke i metningen)
 o.grLp=BQ(ac,'lowpass',260,1.4);o.grAm=G(ac,0);o.grG=G(ac,0);o.bz.connect(o.grLp);o.grLp.connect(o.grAm);o.pulSh.connect(o.grAm.gain);o.grAm.connect(o.grG);o.grG.connect(o.shift);
 // FIKS3-FX: eksosbrøl – sagtann på tenningsfrekvensen/2 gjennom egen metning og lavpass, parallelt med hovedkjeden (stiger med last og fart)
 o.ex=osc(ac,'sawtooth',100);o.exSh=ac.createWaveShaper();o.exSh.curve=S.curve;o.exPre=G(ac,2.2);o.exLp=BQ(ac,'lowpass',700,1.1);o.exG=G(ac,0);o.ex.connect(o.exPre);o.exPre.connect(o.exSh);o.exSh.connect(o.exLp);o.exLp.connect(o.exG);o.exG.connect(o.shift);
 // FIKS3-FX: nitro-brøl – ren sub (sinus + firkant ½ oktav under tenningen) og dyp, pulserende brun støy UTENFOR forvrengeren, så bassen faktisk stiger ≥ 8 dB
 o.nsub=osc(ac,'sine',45);o.nsq=osc(ac,'square',45);o.nsqLp=BQ(ac,'lowpass',170,.9);o.nsG=G(ac,0);o.nsub.connect(o.nsG);o.nsq.connect(o.nsqLp);o.nsqLp.connect(o.nsG);
 o.nrLp=BQ(ac,'lowpass',140,.9);o.nrAm=G(ac,0);o.nrG=G(ac,0);o.bz.connect(o.nrLp);o.nrLp.connect(o.nrAm);o.pulSh.connect(o.nrAm.gain);o.nrAm.connect(o.nrG);
 o.nOut=G(ac,1);o.nsG.connect(o.nOut);o.nrG.connect(o.nOut);o.nOut.connect(o.out);
 o.send=G(ac,.08);o.out.connect(o.send);o.send.connect(S.rvW);
 o.st={ld:0,boost:0,nit:0,gear:null,thrHiT:0,liftT:9,popT:0,prevThr:0,type:null,RPM:0,twoT:0};o.tgt=0;
 o.g=mkGate([[o.out,S.bus.eng],[o.out,o.send]]);
 return o}
function applyP(S,o,type){const P=EP[type];o.P=P;o.st.type=type;const w=waves(S,type);o.on.setPeriodicWave(w.on);o.off.setPeriodicWave(w.off);
 const t=S.ac.currentTime;o.r1.frequency.setValueAtTime(P.res[0][0],t);o.r1.gain.setValueAtTime(P.res[0][1],t);o.r1.Q.setValueAtTime(P.res[0][2],t);
 o.r2.frequency.setValueAtTime(P.res[1][0],t);o.r2.gain.setValueAtTime(P.res[1][1],t);o.r2.Q.setValueAtTime(P.res[1][2],t);o.lfo.frequency.setValueAtTime(P.lim,t)}
// v = {type,rpm 0..1,thr 0..1,gear,boost?,nitro bool,speed m/s,vol?,air}
function updPE(S,o,v,dt){if(o.st.type!==v.type)applyP(S,o,v.type);const ac=S.ac,t=ac.currentTime,P=o.P,st=o.st,T=(p,x,tc)=>p.setTargetAtTime(x,t,tc||.03);
 const rpm=cl(+v.rpm||0,0,1.1),thr=cl(+v.thr||0,0,1),spd=+v.speed||0;
 st.ld+=(thr-st.ld)*(1-Math.exp(-dt*(thr>st.ld?14:6)));const ld=st.ld;
 let bt=0;if(P.turbo)bt=thr*cl((rpm-.22)/.45,0,1);
 if(isN(v.boost))st.boost=cl(v.boost,0,1);else st.boost+=(bt-st.boost)*(1-Math.exp(-dt*(bt>st.boost?P.spool:5)));
 const nt=v.nitro?1:0;st.nit+=(nt-st.nit)*(1-Math.exp(-dt*(nt?16:3)));const nit=st.nit,b=st.boost;
 const RPM=P.idle+(P.red-P.idle)*cl((rpm-.1)/.9,0,1.12);st.RPM=RPM;const f0=RPM/P.div,ff=f0*P.fire;
 T(o.on.frequency,f0,.012);T(o.off.frequency,f0,.012);T(o.pul.frequency,ff,.012);T(o.sub.frequency,ff*.5,.012);
 T(o.gOn.gain,.2+.8*ld);T(o.gOff.gain,.95-.6*ld);
 // FIKS3-FX: sk = fart (0 ved ~45 km/t, 1 ved ~205 km/t) gir mer drive, lysere klang og høyere nivå; nitro metter mer, men etterforsterkningen
 // regnes uten nitro-andelen (før: .7/(.6+.18·drv) åt opp ~2,4 dB av nitroløftet – en av grunnene til at nitro i løp bare ga +2…+5,6 dB bass)
 const sk=cl((spd-12.5)/44.5,0,1);st.sk=sk;
 const drv0=P.dr0+P.dr1*ld*(.45+.55*rpm)+b*.6+.7*sk*ld,drv=drv0+nit*2.4;T(o.pre.gain,drv);T(o.post.gain,.7/(.6+.18*drv0));
 T(o.lp.frequency,Math.min(15000,(P.lp0+(P.lp1-P.lp0)*(.2+.45*ld+.35*rpm))*(1+nit*.5+b*.25+.45*sk)),.04);
 T(o.nbp.frequency,cl(ff*2.6,180,6000));T(o.nlv.gain,P.exN*(.12+.88*ld)*(.35+.65*rpm)*(1+nit));
 T(o.jd.gain,P.jit*(1-.75*cl(rpm,0,1))*(.6+.4*(1-ld)),.1);
 // begrenser – og «launch control» (to-trinns) når spilleren gasser under nedtellingen: stotter og smell i eksosen
 const two=!!v.hold&&thr>.7&&rpm>.78,lim=rpm>.975&&thr>.5&&!v.air,dd=two?.62:lim?.5:0;T(o.lfo.frequency,two?10.5+R()*2:P.lim,.02);T(o.gd.gain,dd,.008);T(o.gate.gain,1-dd,.008);
 if(two){st.twoT+=dt;st.popT-=dt;if(st.popT<=0){st.popT=.045+R()*.11;pop(S,o,R()<.22?1:.45+R()*.45,0)}}else st.twoT=0;
 T(o.ibp.frequency,900+2600*rpm);T(o.ig.gain,P.intake*thr*(.15+.85*rpm)*(1.05+.5*sk)); // FIKS3-FX: innsug ~ +5 dB
 // FIKS3-FX: knurr og eksosbrøl etter last, turtall og fart
 T(o.grLp.frequency,cl(ff*1.4,90,700),.03);T(o.grG.gain,P.exN*1.1*ld*(.35+.65*cl(rpm,0,1))*(.7+.6*sk),.05);
 T(o.ex.frequency,ff*.5,.012);T(o.exLp.frequency,Math.min(2400,ff*1.6+200*ld),.04);T(o.exG.gain,.16*(P.exN+.25)*(.15+.85*ld)*(.4+.6*cl(rpm,0,1))*(.6+.6*sk+.5*nit),.05);
 T(o.tw.frequency,1600+7200*b,.05);T(o.twg.gain,P.turbo*b*b*(.25+.75*thr)*.05,.05);T(o.thp.frequency,2500+4000*b,.05);T(o.tng.gain,P.turbo*b*(.3+.7*thr)*.09,.05);
 T(o.nhg.gain,nit*.13,.05);T(o.subG.gain,nit*.45,.03);T(o.sub.frequency,34+22*cl(rpm,0,1),.05);T(o.subLp.frequency,220+160*nit,.05);T(o.r1.gain,6+6*nit,.05); // FIKS2-FX: nitro gir mer bass og brøl
 // FIKS3-FX: nitro-brølet (rent, etter forvrengeren): sub ½·tenning (oktavert ned under 70 Hz-grensa) + pulserende dyp støy
 {let fs=ff*.5;while(fs>75)fs*=.5;T(o.nsub.frequency,fs,.02);T(o.nsq.frequency,fs,.02);T(o.nsG.gain,nit*.24,.04);T(o.nrG.gain,nit*.22*(.5+.5*ld),.04)}
 T(o.wh.frequency,RPM/60*(P.wT||8),.02);T(o.whg.gain,P.whine*.035*(.3+.7*ld)*cl(spd/10,0,1),.05);
 T(o.cg.gain,P.clatter*(.25+.5*(1-cl(rpm,0,1)))*.5,.05);T(o.chp.frequency,2600+1200*rpm);
 // FIKS3-FX: nivået stiger med fart (×0,6 ved ≤45 km/t → ×1,26 ved 205 km/t; 80→200 km/t ≈ +4,5 dB) og nitro gir +4 dB (×1,6)
 const vol=.42*P.vol*(.45+.33*ld+.22*cl(rpm,0,1))*(.6+.66*sk)*(1+nit*.6)*(1+(v.hold?.18*thr:0))*(v.vol==null?1:v.vol);T(o.out.gain,vol,.04);o.tgt=vol;
 // giring: kort kutt + smell
 const g=v.gear|0;if(st.gear!=null&&g!==st.gear){if(g>st.gear&&st.gear>0){shiftCut(S,o,t);if(thr>.4)bvaap(S,o,ff,1,.55+.45*ld)}else if(g<st.gear&&g>0){bvaap(S,o,ff,-1,.6);if(thr<.4&&rpm>.35&&P.crackle)popBurst(S,o,2+(R()*3|0),.5)}}st.gear=g;
 // gass-slipp: blow-off og smell i eksosen
 if(thr>.6){st.thrHiT+=dt;st.liftT=0}else st.liftT+=dt;
 // FIKS3-FX: tydeligere smell og knitring ved gass-slipp: flere smell, først et stort «bang», og etterknitring i ~2,5 s også i høyt gir (rpm > 0,35)
 if(st.prevThr>.55&&thr<.2&&st.thrHiT>.25){if(P.turbo&&b>.3)blowOff(S,o,b,false);if(rpm>.4&&P.crackle){pop(S,o,1,.02);popBurst(S,o,Math.round((3+R()*5)*P.crackle*Math.max(.6,rpm)),1.1)}st.liftT=0;st.thrHiT=0}
 if(thr<.12&&rpm>.35&&st.liftT<2.6&&P.crackle){st.popT-=dt;if(st.popT<=0){st.popT=(.05+R()*.22)/(P.crackle*Math.max(.5,rpm));if(R()<.62)pop(S,o,R()<.14?1:.35+R()*.45,0)}}
 st.prevThr=thr}
function shiftCut(S,o,t){const g=o.shift.gain;try{g.cancelScheduledValues(t)}catch(e){}g.setValueAtTime(1,t);g.linearRampToValueAtTime(.15,t+.014);g.setValueAtTime(.15,t+.065);g.linearRampToValueAtTime(1,t+.12);
 if(o.P.turbo&&o.st.boost>.3)blowOff(S,o,o.st.boost*.6,true);if(o.P.crackle&&R()<.65)pop(S,o,.55,.03)}
function pop(S,o,k,dt){const ac=S.ac;if(!budget(S,.5,.5))return;const t=ac.currentTime+.005+(dt||0),D=G(ac,(o&&o.P?o.P.vol:1)*.62),rs=G(ac,.2+k*.35);D.connect(S.bus.eng);D.connect(rs);rs.connect(S.rvW);
 N(S,D,{t,ft:'bandpass',f:450+R()*900,q:.8,d:.03+.05*k,v:.55+.5*k});O(S,D,{t,f:105+R()*50,f2:38,d:.06+.1*k,v:.45+.6*k});N(S,D,{t,ft:'highpass',f:2600,d:.012,v:.3*k});
 if(k>.8)N(S,D,{t,ft:'lowpass',f:900,f2:120,d:.28,v:.9,brown:true});cleanup(S,[D,rs],.6+(dt||0))}
/* FIKS3-FX: «bvaap» ved girskift – kort, rå sagtann på tenningsfrekvensen som faller (opp) eller stiger (ned, mellomgass), med filtersveip og dunk */
function bvaap(S,o,ff,dir,k){const ac=S.ac;if(!budget(S,.5,.3))return;const t=ac.currentTime+.004,D=G(ac,(o&&o.P?o.P.vol:1)*.5*k);D.connect(S.bus.eng);
 const f0=Math.max(40,ff*(dir>0?1.02:.78)),f1=Math.max(30,ff*(dir>0?.7:1.12));
 O(S,D,{t,type:'sawtooth',f:f0,f2:f1,sd:.11,d:.14,v:.55,at:.006,lp:2600,lp2:480,q:2.2});O(S,D,{t,type:'square',f:f0*.5,f2:f1*.5,sd:.11,d:.12,v:.22,lp:500});
 N(S,D,{t,ft:'lowpass',f:420,d:.1,v:.4,brown:true});cleanup(S,[D],.4)}
function popAt(S,x,y,k,dt){const ch=shot(S,x,y,.5,.6,.25);if(!ch)return;const D=ch.n,t=ch.t+(dt||0);N(S,D,{t,ft:'bandpass',f:500+R()*800,q:.8,d:.03+.05*k,v:.6+.4*k});O(S,D,{t,f:100+R()*40,f2:38,d:.06+.1*k,v:.5+.5*k})}
function popBurst(S,o,n,spread){for(let i=0;i<n;i++)pop(S,o,R()<.15?1:.3+R()*.5,R()*spread)}
function blowOff(S,o,b,short){const ac=S.ac;if(!budget(S,.5,.8))return;const P=o.P,t=ac.currentTime+.01,D=G(ac,.36*b*(P.turbo||1));D.connect(S.bus.eng);const d=short?.16:.45+.2*b;
 N(S,D,{t,ft:'bandpass',f:5400,f2:1300,sd:d,q:1.6,d,v:.6,at:.005});N(S,D,{t,ft:'highpass',f:6000,d:d*.6,v:.25});
 if(P.flutter&&!short)for(let i=0;i<5;i++)N(S,D,{t:t+.05+i*.045,ft:'bandpass',f:1500-i*120,q:3,d:.035,v:.4*(1-i*.15)});
 if(P.clatter&&!short)N(S,D,{t,ft:'highpass',f:3000,d:.7,v:.4,at:.01,hold:.15});cleanup(S,[D],1)}

/* =====================================================================
   AI-MOTORER (billig: én oscillator, forvrengning, filter, panorering, doppler)
   ===================================================================== */
function mkAV(S){const ac=S.ac,o={S,h:null,type:null,veh:null,tgt:0};o.osc=osc(ac,null,40);o.lp=BQ(ac,'lowpass',800,.8);o.g=G(ac,0);
 o.osc.connect(o.lp);o.lp.connect(o.g);let last=o.g;o.pan=PAN(ac);if(o.pan){o.g.connect(o.pan);last=o.pan}last.connect(S.bus.eng);o.gt=mkGate([[last,S.bus.eng]]);o.gt.on=true;return o}
function updAV(S,o,veh,d){const ac=S.ac,t=ac.currentTime,T=(p,x,tc)=>p.setTargetAtTime(x,t,tc||.04);if(o.type!==d.type){o.osc.setPeriodicWave(waves(S,d.type).on);o.type=d.type}const P=EP[d.type];
 const s=sp(veh.x,veh.y),dp=doppler(veh,s),rpm=cl(d.rpm,0,1.1),thr=cl(d.thr,0,1),RPM=P.idle+(P.red-P.idle)*cl((rpm-.1)/.9,0,1.1);
 T(o.osc.frequency,RPM/P.div*dp,.03);T(o.lp.frequency,Math.min(s.lp,(P.lp0+(P.lp1-P.lp0)*(.25+.4*thr+.35*rpm))*(d.nitro?1.6:1)));
 o.tgt=P.vol*.36*(.5+.3*thr+.2*rpm)*(d.nitro?1.25:1)*s.g;T(o.g.gain,o.tgt);if(o.pan)T(o.pan.pan,s.pan,.05)}
function offAV(S,o){o.g.gain.setTargetAtTime(0,S.ac.currentTime,.08);o.veh=null;o.tgt=0}

/* =====================================================================
   DEKK, UNDERLAG, VIND (spillerens bil) + forespørsler fra andre biler
   ===================================================================== */
function mkWorld(S){const ac=S.ac,w={};const out=G(ac,1);out.connect(S.bus.sfx);w.out=out;
 w.nz=loopSrc(S,S.nb);w.bz=loopSrc(S,S.bb,.9);
 // dekkhyl: smalbåndet støy + tonal komponent med vibrato
 w.sqBp=BQ(ac,'bandpass',1300,7);w.sqG=G(ac,0);w.nz.connect(w.sqBp);w.sqBp.connect(w.sqG);w.sqG.connect(out);
 w.sqO=osc(ac,'triangle',950);w.sqL=osc(ac,'sine',6.5);w.sqLg=G(ac,28);w.sqL.connect(w.sqLg);w.sqLg.connect(w.sqO.frequency);w.sqOg=G(ac,0);w.sqO.connect(w.sqOg);
 w.sqO2=osc(ac,'sine',1420);w.sqLg.connect(w.sqO2.frequency);w.sqO2.connect(w.sqOg);w.sqOg.connect(out);
 // hjulspinn-kvitring
 w.wsBp=BQ(ac,'bandpass',2300,3);w.wsG=G(ac,0);w.nz.connect(w.wsBp);w.wsBp.connect(w.wsG);w.wsG.connect(out);
 // skrubb (undersyring)
 w.scBp=BQ(ac,'bandpass',480,1.2);w.scG=G(ac,0);w.nz.connect(w.scBp);w.scBp.connect(w.scG);w.scG.connect(out);
 // grus/gress: knasende støy som moduleres av brun støy
 w.grBp=BQ(ac,'bandpass',1700,.6);w.grAm=G(ac,0);w.grG=G(ac,0);w.nz.connect(w.grBp);w.grBp.connect(w.grAm);w.grAmLp=BQ(ac,'lowpass',35,.5);w.bz.connect(w.grAmLp);w.grAmLp.connect(w.grAm.gain);w.grAm.connect(w.grG);w.grG.connect(out);
 // rumling og veibane
 w.ruLp=BQ(ac,'lowpass',120,.8);w.ruG=G(ac,0);w.bz.connect(w.ruLp);w.ruLp.connect(w.ruG);w.ruG.connect(out);
 w.roLp=BQ(ac,'lowpass',400,.6);w.roG=G(ac,0);w.bz.connect(w.roLp);w.roLp.connect(w.roG);w.roG.connect(out);
 // vind med kast
 w.wiBp=BQ(ac,'bandpass',500,.45);w.wiG=G(ac,0);w.wiL=osc(ac,'sine',.23);w.wiLg=G(ac,0);w.wiL.connect(w.wiLg);w.wiLg.connect(w.wiG.gain);w.nz.connect(w.wiBp);w.wiBp.connect(w.wiG);w.wiG.connect(out);
 w.wiHp=BQ(ac,'highpass',3500,.5);w.wiHg=G(ac,0);w.nz.connect(w.wiHp);w.wiHp.connect(w.wiHg);w.wiHg.connect(out);
 w.st={sq:0};w.gt=mkGate([[out,S.bus.sfx]]);w.on=false;
 // andre biler: 2 dekkstemmer og 2 skrapestemmer
 w.tv=[0,1].map(()=>{const v=pv(S),f=BQ(ac,'bandpass',1500,5);const n=loopSrc(S,S.nb);n.connect(f);f.connect(v.in);const o=osc(ac,'triangle',980);const og=G(ac,.12);o.connect(og);og.connect(v.in);return{v,f,o}});
 w.sv=[0,1].map(()=>{const v=pv(S),n=loopSrc(S,S.nb,.8),f=BQ(ac,'bandpass',2600,1.6);n.connect(f);const g1=G(ac,.9);f.connect(g1);g1.connect(v.in);
  const o=osc(ac,'sawtooth',120),of=BQ(ac,'bandpass',900,3),og=G(ac,.2);o.connect(of);of.connect(og);og.connect(v.in);const n2=loopSrc(S,S.bb,1.3),f2=BQ(ac,'lowpass',500,.7),g2=G(ac,.5);n2.connect(f2);f2.connect(g2);g2.connect(v.in);return{v,o,f}});
 return w}
function pv(S){const ac=S.ac,g=G(ac,0),f=BQ(ac,'lowpass',18000,.7);g.connect(f);let last=f;const p=PAN(ac);if(p){f.connect(p);last=p}last.connect(S.bus.sfx);return{in:g,g,f,p,tgt:0,gt:mkGate([[last,S.bus.sfx]])}}
function pset(S,v,x,y,vol,tc){const s=sp(x,y),t=S.ac.currentTime;v.tgt=Math.max(0,vol*s.g);gTick(v.gt,v.tgt>.002,0);v.g.gain.setTargetAtTime(v.tgt,t,tc||.05);v.f.frequency.setTargetAtTime(s.lp,t,.06);if(v.p)v.p.pan.setTargetAtTime(s.pan,t,.06);return s}
function poff(S,v,tc){if(v.tgt>0)v.g.gain.setTargetAtTime(0,S.ac.currentTime,tc||.08);v.tgt=0}
// d = {slip,drift,speed,thr,surf 0..1,air,wheelspin}
function updWorld(S,w,d,dt){const t=S.ac.currentTime,T=(p,x,tc)=>p.setTargetAtTime(x,t,tc||.04),v=d.speed||0,s=cl(d.slip||0,0,1),air=d.air?1:0,sf=cl(d.surf||0,0,1);
 let sq=cl((s-.16)/.6,0,1);sq=sq*sq*(3-2*sq);if(v<1.5&&d.thr<.5)sq*=v/1.5;sq*=(1-sf*.85)*(1-air);w.st.sq+=(sq-w.st.sq)*(1-Math.exp(-dt*(sq>w.st.sq?25:9)));const q=w.st.sq;
 const dr=cl(Math.abs(d.drift||0)/.6,0,1);
 T(w.sqBp.frequency,1050+700*s+v*4+(R()-.5)*60,.03);T(w.sqG.gain,.32*Math.pow(q,1.2)*(1-.35*dr),.03);
 T(w.sqO.frequency,820+300*s+v*2.5,.05);T(w.sqO2.frequency,(820+300*s+v*2.5)*1.52,.05);T(w.sqOg.gain,.09*q*(.35+.9*dr),.04);
 if(w.st.chirp>0)w.st.chirp-=dt;const ws=cl(Math.max(d.wheelspin||0,w.st.chirp>0?.8:0),0,1)*(1-air);T(w.wsG.gain,.12*ws*(1-sf*.7),.03);T(w.wsBp.frequency,1900+900*ws,.05);
 T(w.scG.gain,.12*cl(s*2.5,0,1)*(1-q)*cl(v/20,0,1)*(1-air),.05);
 T(w.grG.gain,.55*sf*cl(v/22,0,1.3)*(1+s)*(1-air),.06);T(w.grBp.frequency,1300+v*18,.1);
 T(w.ruG.gain,(1-air)*cl(v/30,0,1.2)*(.1+.5*sf),.06);T(w.ruLp.frequency,80+v*3+sf*80,.1);
 T(w.roG.gain,(1-air)*Math.pow(cl(v/55,0,1.4),1.3)*.32,.08);T(w.roLp.frequency,Math.min(2200,250+v*24),.1); // FIKS2-FX: veibrus stiger tydelig med farten
 // raskere biler (FIKS-BIL ×1,42): vinden stiger jevnt helt til ~100 m/s uten å klippe
 // FIKS2-FX: vindsuset kommer tidligere og stiger bratt over ~100 km/t (≈ −14 dB ved 100, −8 dB ved 160, −5 dB ved 210 km/t relativt)
 // Ørjan 23.12: vindsuset fjernet (W.windSfx=true slår det på igjen)
 const wi=W.windSfx?Math.min(1.5,Math.pow(v/60,1.7)+air*.15):0;T(w.wiG.gain,.5*wi,.1);T(w.wiLg.gain,.14*wi,.2);T(w.wiBp.frequency,Math.min(3200,300+v*24),.15);T(w.wiHg.gain,.09*wi*wi,.1)}
const tireReq=[],scrReq=[];let tireN=0,scrN=0;for(let i=0;i<8;i++){tireReq.push({x:0,y:0,v:0,w:0});scrReq.push({x:0,y:0,v:0,w:0})}
function pushReq(L,n,x,y,v){const cam=W.cam||{x:0,y:0},d2=(x-cam.x)*(x-cam.x)+(y-cam.y)*(y-cam.y);if(d2>9000)return n;const w=v/(1+d2/400);
 if(n<8){const r=L[n++];r.x=x;r.y=y;r.v=v;r.w=w}else{let mi=0;for(let i=1;i<8;i++)if(L[i].w<L[mi].w)mi=i;if(L[mi].w<w){const r=L[mi];r.x=x;r.y=y;r.v=v;r.w=w}}return n}
function updReqs(S,w){const t=S.ac.currentTime;const tr=tireReq.slice(0,tireN).sort((a,b)=>b.w-a.w);
 w.tv.forEach((tv,i)=>{const r=tr[i];if(!r){poff(S,tv.v,.06);return}pset(S,tv.v,r.x,r.y,.42*r.v,.03);tv.o.frequency.setTargetAtTime(900+r.v*260,t,.05);tv.f.frequency.setTargetAtTime(1300+r.v*700,t,.05)});tireN=0;
 const sr=scrReq.slice(0,scrN).sort((a,b)=>b.w-a.w);
 w.sv.forEach((sv,i)=>{const r=sr[i];if(!r){poff(S,sv.v,.05);return}pset(S,sv.v,r.x,r.y,.42*r.v,.02);sv.o.frequency.setTargetAtTime(90+R()*80,t,.02);sv.f.frequency.setTargetAtTime(1800+R()*1600,t,.02)});scrN=0}

/* =====================================================================
   PUBLIKUM (brus etter nærhet, klapp, plystring, jubel og «bølge»)
   ===================================================================== */
function mkCrowd(S){const ac=S.ac,c={};c.g=G(ac,0);c.p=PAN(ac);c.lp=BQ(ac,'lowpass',8000,.5);c.g.connect(c.lp);let last=c.lp;if(c.p){c.lp.connect(c.p);last=c.p}last.connect(S.bus.amb);
 const rs=G(ac,.25);c.lp.connect(rs);rs.connect(S.rvW);const n=loopSrc(S,S.nb,.9);
 // formantbånd som «prater» med langsomme svingninger (3 bånd + brun bunn)
 [[420,1.5,.31],[1000,2,.53],[2400,2.4,.97]].forEach(([f,q,r])=>{const b=BQ(ac,'bandpass',f,q),g=G(ac,.6),l=osc(ac,'sine',r),lg=G(ac,.35);l.connect(lg);lg.connect(g.gain);n.connect(b);b.connect(g);g.connect(c.g)});
 const bb=loopSrc(S,S.bb,.6),bl=BQ(ac,'lowpass',600,.5),bg=G(ac,.5);bb.connect(bl);bl.connect(bg);bg.connect(c.g);
 c.gt=mkGate([[last,S.bus.amb],[rs,S.rvW]]);c.level=0;c.base=0;c.nextClap=0;c.x=null;c.y=null;c.boost=0;return c}
function crowdList(){const T=W.track;if(!T)return null;return (T.stands&&T.stands.length)?(T.crowd||[]).concat(T.stands):T.crowd}
function updCrowd(S,c,dt){const t=S.ac.currentTime,cam=W.cam||{x:0,y:0};let prox=0,px=null,py=null;const L=crowdList();
 if(L&&L.length){let best=1e9;for(let i=0;i<L.length;i++){const q=L[i],x=isN(q.x)?q.x:(isN(q.x0)?(q.x0+q.x1)/2:null),y=isN(q.y)?q.y:(isN(q.y0)?(q.y0+q.y1)/2:null);if(x==null)continue;const d=Math.hypot(x-cam.x,y-cam.y);if(d<best){best=d;px=x;py=y}}
  prox=best<1e8?cl(1.1-best/70,0,1):0}
 c.boost=Math.max(0,c.boost-dt*.25);
 const has=L&&L.length,lv=cl((has?c.base*(.3+.7*prox)+prox*.25:c.base*.55)+c.boost,0,1.3);c.level+=(lv-c.level)*(1-Math.exp(-dt*2));
 gTick(c.gt,c.level>.004,dt,1);if(!c.gt.on)return;
 const s=sp(px,py,2);c.g.gain.setTargetAtTime(.22*c.level,t,.2);if(c.p)c.p.pan.setTargetAtTime(px==null?0:s.pan*.6,t,.3);
 // klapp (kornkjede) og plystring når publikum er nær og engasjert
 if(c.level>.35&&t>c.nextClap){c.nextClap=t+.35+R()*.3;const D=shot(S,px==null?null:px+(R()-.5)*20,py==null?null:py+(R()-.5)*20,.3*c.level,.9,.15,2,'amb');
  if(D){NG(S,D.n,{t:D.t,n:Math.round(3+8*c.level),span:.5,f0:1200,f1:2800,q:1.4,d0:.012,d1:.03,v0:.25,v1:.45});if(R()<.18)O(S,D.n,{t:D.t+R()*.3,f:1900+R()*500,f2:2500+R()*500,sd:.25,d:.35,v:.12,vib:6,vd:30})}}}
// jubel: brus + «hei»-kor (sagtann gjennom formant) + klapp + plystring. ~20 noder (før ~150)
function cheer(S,x,y,k,pan0,pan1,len){k=cl(k==null?1:k,.1,1.6);len=len||2.6;const ch=shot(S,x,y,.6*k,len+.8,.3,2.5,'amb');if(!ch)return;const ac=S.ac,t=ch.t;let D=ch.n;
 if(pan0!=null&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.setValueAtTime(pan0,t);p.pan.linearRampToValueAtTime(pan1==null?pan0:pan1,t+len);p.connect(D);D=p;cleanup(S,[p],len+1)}
 N(S,D,{t,f:950,q:.5,d:len,v:.35,at:.35*len/2.6,hold:.35*len});N(S,D,{t,ft:'lowpass',f:700,d:len*.92,v:.3,at:.4,hold:.3*len,brown:true});
 const vb=G(ac,1),bp=BQ(ac,'bandpass',850,1.6),bp2=BQ(ac,'bandpass',1700,2.2);vb.connect(bp);vb.connect(bp2);bp.connect(D);bp2.connect(D);cleanup(S,[vb,bp,bp2],len+1);
 for(let i=0;i<6;i++){const f=210+R()*260,tt=t+R()*.35;O(S,vb,{t:tt,type:'sawtooth',f,f2:f*(1.18+R()*.25),sd:.5,d:len*.55+R()*.6,v:.07,at:.12,hold:len*.15,vib:5+R()*3,vd:10})}
 NG(S,D,{t:t+.1,n:Math.round(26*k),span:len*.85,f0:1300,f1:3800,q:2,d0:.012,d1:.03,v0:.08,v1:.2,fade:.6});
 for(let i=0;i<2+2*k;i++){const tt=t+.2+R()*len*.6;O(S,D,{t:tt,f:1800+R()*600,f2:2600+R()*700,sd:.3,d:.45,v:.08,vib:7,vd:40})}}
// bølge: jubel som ruller over tribunene fra venstre til høyre og stiger
function crowdWave(S,k){for(let i=0;i<4;i++){const p0=-.9+i*.5;setTimeout(()=>{if(ready)cheer(S,null,null,(.7+.25*i)*k,p0,p0+.55,2.2)},i*420)}if(CR)CR.boost=Math.max(CR.boost,.6*k)}

/* =====================================================================
   KRASJ OG ØDELEGGELSE
   ===================================================================== */
const MAT={metal:'metal',metall:'metal',car:'metal',steel:'metal','stål':'metal',bil:'metal',vehicle:'metal',glass:'glass',wood:'wood',tre:'wood','trær':'wood',hoy:'wood','høy':'wood',hay:'wood',
 stone:'stone',concrete:'stone',building:'stone',stein:'stone',betong:'stone',barrier:'stone',sperring:'stone',blokk:'stone',mur:'stone',brick:'stone',
 tire:'tire',tyre:'tire',dekk:'tire',dekkstabel:'tire',tires:'tire',rubber:'tire',gummi:'tire',
 cone:'cone',kjegle:'cone',plast:'cone',plastic:'cone',fence:'fence',gjerde:'fence',chainlink:'fence',netting:'fence',
 soft:'soft',person:'soft',animal:'soft',bush:'soft',myk:'soft',flesh:'soft'};
/* Hvert materiale har egen signatur (målt i tools/t_fikslyd_mat.py):
   betong  – dyp dunk + grus-knas (mange korte, brede støykorn), nesten ingen tone
   dekk    – gummi-thump: lav, vaklende tone og sprett, ingen diskant
   gjerde  – metallklirr: lett stolpedunk, rasling av nettingen (smale høye korn), klinger og vibrerende plate
   kjegle  – plast-pop: hul, lys «pokk» + små sprett, ingen bass
   glass   – knas i diskanten + klirrende skår som faller
   tre     – skarpt knekk, hul «tokk», splinter og knirk
   metall  – tung karosseri-dunk, knusing og ringende plater, rusk */
function crashS(S,imp,x,y,material){const lastCrash=S.lastCrash||(S.lastCrash={});imp=+imp||0;if(imp>1&&imp<60)return;let k=imp<=1?imp:Math.log(imp/60)/Math.log(20000/60);k=cl(k,0,1.2);const m=MAT[material]||MAT[String(material||'').toLowerCase()]||'metal';
 const now=S.ac.currentTime,L=lastCrash[m];if(L&&now-L.t<.07&&k<L.k*1.5+.05)return;lastCrash[m]={t:now,k};
 const ch=shot(S,x,y,.38+.75*Math.min(1,k),1.8,.12+.28*k);if(!ch)return;const D=ch.n,t=ch.t;
 // (FIKS2-FX: krasjlyden alene dukker ikke lenger musikken – se hendelsen 'crash' for spillerens egne store krasj)
 if(m==='metal'){O(S,D,{t,f:118+R()*25,f2:40,d:.22+.32*k,v:.85});N(S,D,{t,ft:'lowpass',f:1400+2400*k,f2:160,d:.18+.35*k,v:.95});N(S,D,{t,f:1700+R()*900,q:1.2,d:.09+.24*k,v:.7});
  const b=280+R()*320;for(const [m2,vv] of[[1,.16],[2.76,.12],[5.4,.07]])O(S,D,{t,type:'triangle',f:b*m2*(1+(R()-.5)*.02),d:.3+.9*k,v:vv*(.7+k)});
  if(k>.35)NG(S,D,{t:t+.02,n:Math.round(4+k*10),span:.45*k+.05,f0:1200,f1:5400,q:3,d0:.02,d1:.06,v0:.12,v1:.28,fade:1});
  if(k>.6){N(S,D,{t,ft:'lowpass',f:220,d:.7,v:.7,brown:true});O(S,D,{t,f:58,f2:28,d:.7,v:.7})}
  if(k>.75)OG(S,D,{t:t+.05,n:8,span:.5,f0:2600,f1:7600,type:'sine',d0:.04,d1:.12,v0:.05,v1:.11})}
 else if(m==='stone'){// dunk og knas
  O(S,D,{t,f:72,f2:30,d:.34+.32*k,v:.9,at:.004});N(S,D,{t,ft:'lowpass',f:650,f2:105,d:.3+.36*k,v:.85,brown:true});N(S,D,{t,ft:'highpass',f:2200,d:.05,v:.5});
  NG(S,D,{t:t+.004,n:Math.round(16+24*k),span:.16+.3*k,f0:900,f1:4200,q:1.2,d0:.006,d1:.026,v0:.45,v1:.95,fade:1.4,skew:1.6});
  if(k>.45)NG(S,D,{t:t+.06,n:Math.round(6+10*k),span:.35+.3*k,f0:380,f1:1300,q:1.1,d0:.015,d1:.05,v0:.15,v1:.3,fade:1,brown:true});
  if(k>.7)O(S,D,{t,f:46,f2:24,d:.9,v:.6})}
 else if(m==='tire'){// gummi-thump
  O(S,D,{t,f:150+R()*25,f2:58,d:.24+.12*k,v:.95,vib:8,vd:14});O(S,D,{t,type:'triangle',f:96,f2:72,d:.46,v:.24,vib:6.5,vd:9,lp:420});
  N(S,D,{t,ft:'lowpass',f:300,d:.2,v:.6,brown:true});N(S,D,{t,f:620,q:1.1,d:.035,v:.22});
  O(S,D,{t:t+.13,f:122,f2:56,d:.16,v:.45*Math.max(.4,k)});O(S,D,{t:t+.23,f:105,f2:60,d:.11,v:.22*Math.max(.4,k)})}
 else if(m==='cone'){// plast-pop
  O(S,D,{t,f:760+R()*120,f2:300,d:.055,v:.6});N(S,D,{t,f:2100,q:3,d:.045,v:.6});O(S,D,{t,type:'triangle',f:440+R()*60,d:.12,v:.16});N(S,D,{t,ft:'bandpass',f:900,q:6,d:.09,v:.18});
  const bt=[.13,.23,.3];for(let i=0;i<3;i++){const tt=t+bt[i]+R()*.02;O(S,D,{t:tt,f:560+R()*150,f2:300,d:.035,v:.24*(1-i*.25)});N(S,D,{t:tt,f:2000,q:3,d:.025,v:.16*(1-i*.25)})}}
 else if(m==='fence'){// metallklirr
  O(S,D,{t,f:165,f2:82,d:.12,v:.5});N(S,D,{t,ft:'highpass',f:1800,d:.03,v:.35});
  NG(S,D,{t,n:Math.round(18+16*k),span:.42+.22*k,f0:2600,f1:7800,q:5,d0:.01,d1:.034,v0:.2,v1:.42,fade:1.1});
  OG(S,D,{t:t+.01,n:Math.round(8+6*k),span:.5+.2*k,f0:1400,f1:4300,type:'triangle',d0:.03,d1:.09,v0:.07,v1:.14});
  const b=640+R()*260;O(S,D,{t,type:'triangle',f:b,d:.55+.2*k,v:.12,vib:12,vd:40});O(S,D,{t,type:'triangle',f:b*2.37,d:.36,v:.06,vib:12,vd:70})}
 else if(m==='glass')glassSnd(S,D,t,.4+.6*k);
 else if(m==='wood'){// knekk, tokk, splinter og knirk
  N(S,D,{t,ft:'highpass',f:2600,d:.022,v:.9});O(S,D,{t,f:190+R()*40,f2:80,d:.14+.1*k,v:.75});N(S,D,{t,f:620,q:3,d:.1+.12*k,v:.8});
  NG(S,D,{t:t+.015,n:Math.round(7+10*k),span:.28+.15*k,f0:1100,f1:3400,q:3,d0:.012,d1:.035,v0:.25,v1:.5,fade:1});
  if(k>.5)O(S,D,{t:t+.05,type:'sawtooth',f:150,f2:95,d:.32,v:.07,bp:650,q:4})}
 else{N(S,D,{t,ft:'lowpass',f:380,f2:120,d:.14+.05*k,v:.75});O(S,D,{t,f:95,f2:55,d:.12,v:.5})}}
function glassSnd(S,D,t,k){N(S,D,{t,ft:'highpass',f:3800,d:.14,v:.75*k});N(S,D,{t,f:6200,q:.8,d:.45*k+.1,v:.3*k});
 OG(S,D,{t,n:Math.round(8+10*k),span:.55*k+.05,f0:2400,f1:7600,type:'sine',d0:.04,d1:.14,v0:.07,v1:.16});OG(S,D,{t:t+.02,n:Math.round(4+6*k),span:.6*k+.05,f0:3000,f1:9000,type:'triangle',d0:.03,d1:.1,v0:.05,v1:.12});
 NG(S,D,{t:t+.25,n:Math.round(3+6*k),span:.5,f0:4000,f1:8000,q:6,d0:.01,d1:.025,v0:.05,v1:.12})}
function explosionS(S,x,y,power){power=cl(+power||1,.15,6);const k=cl(power/2.5,.25,1.4),s0=sp(x,y,1+power*.5),delay=Math.min(.45,s0.d/343);
 const ch=shot(S,x,y,.8+.45*k,5,.6+.2*k,1+power*.5);if(!ch)return;const D=ch.n,t=ch.t+delay;if(s0.d<25&&k>.6)duckMus(S,.45*k,.7);
 N(S,D,{t,ft:'highpass',f:1200,d:.09,v:.9});N(S,D,{t,f:2600,q:.7,d:.25,v:.5});
 O(S,D,{t,f:80,f2:28,sd:.7,d:1.6+.6*k,v:1});O(S,D,{t,f:44,f2:20,d:2.4+.5*k,v:.85,at:.01});
 N(S,D,{t,ft:'lowpass',f:2400,f2:110,sd:1.6,d:2.8+1.2*k,v:1,brown:true,at:.004,hold:.08});N(S,D,{t,ft:'lowpass',f:600,f2:60,d:3.6+k,v:.7,brown:true,rate:.7});
 for(let i=0;i<8+8*k;i++)N(S,D,{t:t+.15+R()*1.6,f:700+R()*2600,q:3,d:.03+R()*.08,v:.08+R()*.14});
 if(k>.6)for(let i=0;i<6;i++)O(S,D,{t:t+.3+R()*1.2,type:'triangle',f:600+R()*1800,d:.15+R()*.3,v:.04})}

/* =====================================================================
   LØPSLYDER: nedtelling, whoosh, nitro, landing, fyrverkeri, jingler
   ===================================================================== */
function countdownS(S,n){const ac=S.ac,t=ac.currentTime+.01,D=G(ac,1),rs=G(ac,.35);D.connect(S.bus.ui);D.connect(rs);rs.connect(S.rvIn);
 if(n>0){O(S,D,{t,f:880,d:.42,v:.32,at:.004,hold:.16});O(S,D,{t,type:'square',f:880,d:.3,v:.07,lp:2600,hold:.12});O(S,D,{t,f:440,d:.3,v:.12,hold:.1});N(S,D,{t,ft:'highpass',f:3000,d:.02,v:.12})}
 else{for(const [f,v] of[[1760,.22],[1318.5,.16],[880,.26],[440,.2]]){O(S,D,{t,f,d:1.5,v,at:.006,hold:.35});O(S,D,{t,type:'sawtooth',f:f*1.003,d:1.1,v:v*.18,lp:4200,lp2:900,hold:.2})}
  O(S,D,{t,f:150,f2:40,d:.45,v:.8});N(S,D,{t,ft:'highpass',f:2400,d:.6,v:.3,at:.004});N(S,D,{t,ft:'lowpass',f:500,f2:80,d:.9,v:.5,brown:true})}
 cleanup(S,[D,rs],2)}
/* FIKS2-FX: musikk-ducking – kort og grunn, høyst én gang per 2 s, aldri forlenget av andre lyder */
function duckMus(S,dur,depth){const now=S.ac.currentTime;if(S.duckT>0||now-(S.duckAt||-9)<2)return;S.duckAt=now;S.duckT=cl(dur,.1,.5);S.duckK=cl(depth,.3,1);S.duckN=(S.duckN||0)+1}
/* FIKS2-FX: Doppler-sus når en bil passerer tett (spilleren forbi AI eller AI forbi spilleren): båndpasset støy som glir fra høy til lav tone
   og panoreres fra den ene siden til den andre, sterkere med relativ fart */
function passS(S,x,y,rel,side,vx,vy){const k=cl((rel-6)/22,.15,1.2);const ch=shot(S,x,y,.5+.5*k,1,.06);if(!ch)return;const D=ch.n,t=ch.t,f0=1500+2200*k,f1=f0*cl(343/(343+rel*2.2),.45,.85);
 N(S,D,{t,f:f0,f2:f1,q:1.6,d:.5+.15*k,v:.75*k+.2,at:.07,hold:.03});N(S,D,{t,ft:'lowpass',f:700,f2:220,d:.45,v:.45*k,at:.05,brown:true});
 O(S,D,{t,type:'sawtooth',f:150+90*k,f2:(150+90*k)*cl(343/(343+rel*2.5),.5,.9),d:.38,v:.08*k,lp:900,at:.05})}
function whooshS(S,x,y,k,pan){k=cl(k==null?1:k,.2,1.5);const ch=shot(S,x,y,.55*k,.9,.1);if(!ch)return;const D=ch.n,t=ch.t;
 N(S,D,{t,f:2600,f2:500,sd:.45,q:1.1,d:.55,v:.7,at:.12});N(S,D,{t,ft:'lowpass',f:900,f2:200,d:.5,v:.5,at:.1,brown:true});O(S,D,{t,f:220,f2:110,d:.4,v:.12,at:.1})}
function nitroS(S,x,y){const ch=shot(S,x,y,.95,1.8,.25);if(!ch)return;const D=ch.n,t=ch.t;
 O(S,D,{t,f:90,f2:38,d:.45,v:.9});O(S,D,{t,f:58,f2:30,d:1.1,v:.85,at:.01,hold:.25});N(S,D,{t:t+.03,ft:'lowpass',f:260,f2:120,d:1.3,v:.7,brown:true,at:.05,hold:.3});N(S,D,{t,ft:'lowpass',f:1800,f2:300,d:.5,v:.85,brown:true,at:.005});N(S,D,{t,ft:'highpass',f:2500,d:1,v:.35,at:.02,hold:.25});N(S,D,{t,f:600,f2:2400,sd:.3,q:.8,d:.5,v:.4,at:.05})}
function landS(S,x,y,k){k=cl(k==null?.6:k,.1,1.5);const ch=shot(S,x,y,.5+.5*k,.8,.1);if(!ch)return;const D=ch.n,t=ch.t;
 O(S,D,{t,f:85,f2:34,d:.28+.2*k,v:1});N(S,D,{t,ft:'lowpass',f:500,d:.22,v:.7,brown:true});O(S,D,{t:t+.04,type:'triangle',f:180,f2:120,d:.25,v:.2*k,vib:14,vd:10});N(S,D,{t,f:1800,q:2,d:.05,v:.2*k});
 if(k>.7)for(let i=0;i<3;i++)N(S,D,{t:t+.02+R()*.15,f:2200+R()*2000,q:4,d:.03,v:.15})}
function fireworkS(S,x,y,dt,boomOnly){const ch=shot(S,x,y,.7,4,.45,3);if(!ch)return;const D=ch.n,t=ch.t+(dt||0),fl=boomOnly?0:.8+R()*.5;
 if(!boomOnly){O(S,D,{t,f:700+R()*200,f2:2600+R()*800,sd:fl,d:fl,v:.09,vib:9,vd:40});N(S,D,{t,ft:'highpass',f:3000,d:fl,v:.12,at:.05})}
 const b=t+fl;N(S,D,{t:b,ft:'highpass',f:1500,d:.08,v:.9});O(S,D,{t:b,f:110,f2:30,d:.9,v:.9});N(S,D,{t:b,ft:'lowpass',f:1400,f2:100,d:1.4,v:.7,brown:true});
 for(let i=0;i<26;i++)N(S,D,{t:b+.15+R()*1.4,ft:'highpass',f:2500+R()*3000,d:.01+R()*.02,v:.25+R()*.3});if(R()<.5)for(let i=0;i<6;i++)O(S,D,{t:b+.1+R()*.8,f:3000+R()*3000,f2:1500,d:.15,v:.04})}
function stingS(S,kind){const ac=S.ac,st=S.stT||(S.stT={});if(st[kind]!=null&&ac.currentTime-st[kind]<.8)return;st[kind]=ac.currentTime;const t=ac.currentTime+.01,D=G(ac,1),rs=G(ac,.4);D.connect(S.bus.ui);D.connect(rs);rs.connect(S.rvIn);
 const arp=(notes,step,len,type,v)=>notes.forEach((m,i)=>{O(S,D,{t:t+i*step,f:mtof(m),d:len,v,type:type||'triangle',hold:len*.3});O(S,D,{t:t+i*step,f:mtof(m+12),d:len*.8,v:v*.3})});
 if(kind==='lap')arp([76,83],.09,.6,'triangle',.18);
 else if(kind==='lastlap'){arp([69,72,76,81],.08,.9,'sawtooth',.06);arp([69,72,76,81],.08,.9,'triangle',.14);N(S,D,{t,f:800,f2:5000,sd:.6,q:.8,d:.7,v:.15,at:.3})}
 else if(kind==='overtake')arp([79,84],.06,.35,'triangle',.12);
 else if(kind==='win'){arp([72,76,79,84,88],.11,1.6,'sawtooth',.05);arp([72,76,79,84,88],.11,1.8,'triangle',.16);O(S,D,{t,f:130,f2:45,d:.5,v:.6})}
 else if(kind==='finish'){arp([67,72,76,79],.1,1.2,'triangle',.15)}
 else if(kind==='lose'){arp([64,63,59],.18,.8,'triangle',.14)}
 cleanup(S,[D,rs],3)}
// stinger-kjede: UI-buss (ikke påvirket av sakte film/pause-lavpass) + romklang
function stg(S,v,rv,dur){const ac=S.ac,D=G(ac,v==null?1:v),rs=G(ac,rv==null?.35:rv);D.connect(S.bus.ui);D.connect(rs);rs.connect(S.rvIn);S.uiT=ac.currentTime+dur;cleanup(S,[D,rs],dur);return D}
// «perfekt start»: turbo-sus som slår ut i en lys klokkeklang og et dypt dytt
function perfectS(S){const ac=S.ac,t=ac.currentTime+.02,D=stg(S,1,.4,2);
 N(S,D,{t,f:700,f2:5200,sd:.28,q:1.1,d:.34,v:.32,at:.02});N(S,D,{t,ft:'highpass',f:5000,d:.45,v:.16,at:.01});O(S,D,{t,f:110,f2:42,d:.4,v:.6});
 for(const [m,dt,v] of[[88,.0,.16],[95,.07,.14],[100,.14,.12]]){O(S,D,{t:t+dt,type:'triangle',f:mtof(m),d:.9,v,hold:.05});O(S,D,{t:t+dt,f:mtof(m)*2.01,d:.5,v:v*.3})}}
// målgang for spilleren: treff → crescendo (1,3 s, samme tid som sakte film) → stor akkord, cymbal og jubelbølge
function finishS(S,pos){const ac=S.ac,t=ac.currentTime+.01,win=pos===1,pod=pos<=3,D=stg(S,1,.45,5.5),L=1.3;
 O(S,D,{t,f:62,f2:30,d:1.1,v:.85});N(S,D,{t,ft:'highpass',f:4500,d:1.2,v:.18});N(S,D,{t,ft:'lowpass',f:900,f2:90,d:.8,v:.5,brown:true});
 if(!pod){for(const [m,dt] of[[57,0],[60,.25],[55,.5]])O(S,D,{t:t+.15+dt,type:'triangle',f:mtof(m),d:1,v:.12});return}
 // crescendo: stigende støy, glidende sagtenner og trommevirvel mot toppen
 N(S,D,{t,f:400,f2:7000,sd:L,q:1.1,d:L+.05,v:.22,at:L*.9});
 for(const m of[50,57,62]){O(S,D,{t,type:'sawtooth',f:mtof(m-12),f2:mtof(m),sd:L,d:L+.02,v:.045,at:L*.8,lp:300,lp2:5000})}
 for(let i=0;i<14;i++){const u=i/14,tt=t+L*(1-Math.pow(1-u,1.6));N(S,D,{t:tt,f:1900,q:.8,d:.06,v:.08+.25*u})}
 // toppen
 const b=t+L,ch=win?[38,45,50,54,57,62,66]:[38,45,50,53,57,62];
 O(S,D,{t:b,f:70,f2:32,d:1.4,v:1});N(S,D,{t:b,ft:'highpass',f:4200,d:2.6,v:.3,at:.004});N(S,D,{t:b,ft:'lowpass',f:1600,f2:120,d:1.6,v:.5,brown:true});
 for(const m of ch){O(S,D,{t:b,type:'sawtooth',f:mtof(m),d:2.8,v:.045,at:.02,hold:.5,lp:3600,lp2:500,det:(R()-.5)*12});O(S,D,{t:b,type:'triangle',f:mtof(m+12),d:2.2,v:.03,hold:.4})}
 if(win)for(const [m,dt] of[[74,.0],[78,.12],[81,.24],[86,.38]])O(S,D,{t:b+dt,type:'triangle',f:mtof(m),d:1.4,v:.1,hold:.2})}
// pall-fanfare: messing (sagtenner med filterstøt), pauker og cymbal. Ca. 2,4 s; pall-temaet starter etterpå.
function brass(S,D,t,m,len,v){const ac=S.ac,f=mtof(m),g=G(ac,0),lp=BQ(ac,'lowpass',350,1.2);lp.connect(g);g.connect(D);
 for(const dt of[-7,7]){const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=dt;o.connect(lp);o.start(t);o.stop(t+len+.3)}
 lp.frequency.setValueAtTime(350,t);lp.frequency.linearRampToValueAtTime(3400,t+.05);lp.frequency.setTargetAtTime(1500,t+.06,.12);lp.frequency.setTargetAtTime(400,t+len,.08);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.025);g.gain.setTargetAtTime(v*.7,t+.04,.1);g.gain.setTargetAtTime(0,t+len,.07);cleanup(S,[g,lp],len+.8)}
function timp(S,D,t,f,v){O(S,D,{t,f:f*1.5,f2:f,sd:.05,d:.9,v});N(S,D,{t,ft:'lowpass',f:500,d:.15,v:v*.5,brown:true})}
function fanfareS(S){const ac=S.ac,t=ac.currentTime+.05,D=stg(S,1,.5,4);
 for(let i=0;i<10;i++)timp(S,D,t+i*.04,73,.12+i*.03);
 const mel=[[67,.42,.11],[67,.55,.11],[67,.68,.11],[72,.82,.5],[67,1.38,.2],[72,1.62,.9]];for(const [m,dt,l] of mel){brass(S,D,t+dt,m,l,.11);brass(S,D,t+dt,m-12,l,.07)}
 for(const m of[48,55,60,64])brass(S,D,t+.82,m,.45,.05);for(const m of[48,55,60,64,67])brass(S,D,t+1.62,m,1,.055);
 timp(S,D,t+.82,82,.6);timp(S,D,t+1.62,65,.8);N(S,D,{t:t+1.62,ft:'highpass',f:4500,d:2.4,v:.25,at:.004});O(S,D,{t:t+1.62,f:55,f2:30,d:1.2,v:.6})}
const UIS={
 click(S,D,t){N(S,D,{t,ft:'highpass',f:3200,d:.014,v:.35});O(S,D,{t,f:1700,f2:1300,d:.04,v:.12})},
 hover(S,D,t){O(S,D,{t,f:2400,d:.025,v:.05})},
 select(S,D,t){O(S,D,{t,type:'triangle',f:880,d:.12,v:.18});O(S,D,{t:t+.05,type:'triangle',f:1318.5,d:.2,v:.16})},
 back(S,D,t){O(S,D,{t,type:'triangle',f:1100,f2:600,d:.12,v:.16})},
 toggle(S,D,t){O(S,D,{t,type:'square',f:1200,d:.03,v:.05,lp:3000});O(S,D,{t:t+.04,type:'square',f:1600,d:.03,v:.05,lp:3000})},
 tab(S,D,t){N(S,D,{t,f:2500,q:2,d:.04,v:.2});O(S,D,{t,f:700,d:.05,v:.08})},
 buy(S,D,t){N(S,D,{t,f:5200,q:1.5,d:.12,v:.22});O(S,D,{t:t+.02,type:'triangle',f:1319,d:.35,v:.22});O(S,D,{t:t+.1,type:'triangle',f:1760,d:.6,v:.22});O(S,D,{t:t+.1,f:3520,d:.35,v:.05});for(let i=0;i<5;i++)O(S,D,{t:t+.03+R()*.15,f:3000+R()*3000,d:.05,v:.05})},
 upgrade(S,D,t){[60,64,67,72,76].forEach((m,i)=>{O(S,D,{t:t+i*.055,type:'sawtooth',f:mtof(m),d:.35,v:.04,lp:3000});O(S,D,{t:t+i*.055,type:'triangle',f:mtof(m+12),d:.4,v:.1})});N(S,D,{t,f:1000,f2:7000,sd:.35,q:.7,d:.45,v:.12,at:.2});O(S,D,{t:t+.28,f:120,f2:50,d:.3,v:.35})},
 error(S,D,t){O(S,D,{t,type:'square',f:180,d:.12,v:.1,lp:900});O(S,D,{t:t+.13,type:'square',f:150,d:.18,v:.1,lp:900})},
 unlock(S,D,t){[67,71,74,79,83].forEach((m,i)=>O(S,D,{t:t+i*.07,type:'triangle',f:mtof(m),d:.7,v:.14}));N(S,D,{t,f:4000,q:.5,d:1,v:.08,at:.3})},
 start(S,D,t){N(S,D,{t,f:500,f2:4000,sd:.4,q:.8,d:.45,v:.25,at:.3});O(S,D,{t:t+.4,f:140,f2:40,d:.5,v:.7});N(S,D,{t:t+.4,ft:'highpass',f:2000,d:.4,v:.25})},
 money(S,D,t){UIS.buy(S,D,t)},
 lap(S,D,t){[76,83].forEach((m,i)=>{O(S,D,{t:t+i*.09,type:'triangle',f:mtof(m),d:.6,v:.18,hold:.15});O(S,D,{t:t+i*.09,f:mtof(m+12),d:.5,v:.05})})},
 best(S,D,t){[72,76,79,84].forEach((m,i)=>{O(S,D,{t:t+i*.07,type:'triangle',f:mtof(m),d:.8,v:.16,hold:.2});O(S,D,{t:t+i*.07,type:'sawtooth',f:mtof(m),d:.5,v:.03,lp:3000})});N(S,D,{t,f:3000,q:.6,d:.9,v:.06,at:.3})},
 finish(S,D,t){N(S,D,{t,ft:'highpass',f:4500,d:1.8,v:.12,at:.5});O(S,D,{t:t+.5,f:65,f2:40,d:1.2,v:.35})},
 lastlap(S,D,t){[69,72,76,81].forEach((m,i)=>{O(S,D,{t:t+i*.08,type:'triangle',f:mtof(m),d:.9,v:.14});O(S,D,{t:t+i*.08,type:'sawtooth',f:mtof(m),d:.9,v:.05,lp:2500})});N(S,D,{t,f:800,f2:5000,sd:.6,q:.8,d:.7,v:.15,at:.3})},
 paint(S,D,t){N(S,D,{t,ft:'highpass',f:2500,d:.5,v:.25,at:.05,hold:.2})}
};
function uiS(S,name){if(name==='lap'||name==='best'||name==='lastlap')uiLapT=S.ac.currentTime;if(name==='finish')uiFinT=S.ac.currentTime;const f=UIS[name]||UIS.click,ac=S.ac,t=ac.currentTime+.005,D=G(ac,1),rs=G(ac,.15);D.connect(S.bus.ui);D.connect(rs);rs.connect(S.rvIn);f(S,D,t);cleanup(S,[D,rs],1.6)}

/* =====================================================================
   PROSEDYRISK MUSIKK
   ===================================================================== */
const THEMES={
 meny:   {bpm:96, root:45,minor:1,prog:[[0,3,7],[-4,0,3],[3,7,10],[-2,2,5]],bars:2,style:'wave'},
 garasje:{bpm:104,root:40,minor:1,prog:[[0,3,7],[5,8,12],[3,7,10],[-2,2,5]],bars:1,style:'wave'},
 'løp':  {bpm:172,root:38,minor:1,prog:[[0,3,7],[-4,0,3],[3,7,10],[-2,2,5]],bars:2,style:'dnb'},
 pall:   {bpm:120,root:36,minor:0,prog:[[0,4,7],[-5,-1,2],[-3,0,4],[-7,-3,0]],bars:1,style:'anthem'},
 natt:   {bpm:164,root:37,minor:1,prog:[[0,3,7],[-4,0,3],[-7,-4,0],[-2,2,5]],bars:2,style:'dnb'},
 drift:  {bpm:140,root:41,minor:1,prog:[[0,3,7],[0,3,8],[-2,3,7],[-4,0,3]],bars:1,style:'drift'}
};
const THALIAS={night:'natt',natt:'natt',drift:'drift',menu:'meny',meny:'meny',garage:'garasje',garasje:'garasje',race:'løp','løp':'løp',lop:'løp',podium:'pall',pall:'pall',finish:'pall'};
const LEAD={dnb:[[0,null,null,7,null,null,10,null,12,null,10,null,7,null,3,null],[5,null,null,3,null,null,2,null,0,null,null,null,-2,null,0,null]],
 anthem:[[12,null,11,12,null,14,null,16,null,null,14,null,12,null,7,null],[9,null,null,11,null,12,null,14,null,12,null,11,null,7,null,null]],
 wave:[[12,null,null,null,10,null,7,null,null,null,10,null,12,null,15,null]],
 drift:[[0,null,3,null,7,null,8,7,null,null,3,null,0,null,null,null]]};
function mkMusic(S){const ac=S.ac,m={S,theme:null,playing:false,step:0,bar:0,nextT:0,I:.2,target:.2,lastI:.2,fade:G(ac,0),stopT:-99,lt:{}};m.fade.connect(S.bus.mus);
 const mix=m.fade;m.sc=G(ac,1);m.sc.connect(mix);
 m.L={drums:G(ac,0),bass:G(ac,0),pad:G(ac,0),arp:G(ac,0),lead:G(ac,0)};m.L.drums.connect(mix);m.L.bass.connect(m.sc);m.L.pad.connect(m.sc);m.L.arp.connect(m.sc);m.L.lead.connect(mix);
 // sendinger tas ETTER laggainen, så et stille lag kan kobles helt fra (porter under)
 const drRv=G(ac,.25);m.L.drums.connect(drRv);drRv.connect(S.mrvIn);m.snRv=G(ac,0);m.snRv.connect(S.mrvIn);
 // trommer
 m.kO=osc(ac,'sine',50);m.kG=G(ac,0);m.kO.connect(m.kG);m.kG.connect(m.L.drums);
 m.kCl=BQ(ac,'highpass',3000,.7);m.kClG=G(ac,0);m.nz=loopSrc(S,S.nb);m.nz.connect(m.kCl);m.kCl.connect(m.kClG);m.kClG.connect(m.L.drums);
 m.snBp=BQ(ac,'bandpass',1900,.7);m.snG=G(ac,0);m.nz.connect(m.snBp);m.snBp.connect(m.snG);m.snG.connect(m.L.drums);m.snG.connect(m.snRv);
 m.snO=osc(ac,'triangle',190);m.snOG=G(ac,0);m.snO.connect(m.snOG);m.snOG.connect(m.L.drums);
 m.hHp=BQ(ac,'highpass',7500,.7);m.hG=G(ac,0);m.nz.connect(m.hHp);m.hHp.connect(m.hG);m.hG.connect(m.L.drums);
 m.crHp=BQ(ac,'highpass',4500,.5);m.crG=G(ac,0);m.nz.connect(m.crHp);m.crHp.connect(m.crG);m.crG.connect(m.L.drums);
 // bass
 m.bO1=osc(ac,'sawtooth',55);m.bO2=osc(ac,'square',27.5);m.bO3=osc(ac,'sawtooth',55);m.bO3.detune.value=14;m.bLP=BQ(ac,'lowpass',300,7);m.bG=G(ac,0);const b2g=G(ac,.6);
 m.bO1.connect(m.bLP);m.bO3.connect(m.bLP);m.bO2.connect(b2g);b2g.connect(m.bLP);m.bLP.connect(m.bG);m.bG.connect(m.L.bass);
 // pad: 3 stemmer × 2 sagtann (den andre kobles fra på 'lav')
 m.padLP=BQ(ac,'lowpass',1200,.8);m.padLP.connect(m.L.pad);const pr=G(ac,.6);m.L.pad.connect(pr);pr.connect(S.mrvIn);
 m.pad=[0,1,2].map(i=>{const a=osc(ac,'sawtooth',220),b=osc(ac,'sawtooth',220);a.detune.value=-9;b.detune.value=9;const g=G(ac,.12),p=PAN(ac);a.connect(g);b.connect(g);if(p){p.pan.value=(i-1)*.5;g.connect(p);p.connect(m.padLP)}else g.connect(m.padLP);return{a,b,g}});
 m.gPadB=mkGate(m.pad.map(p=>[p.b,p.g]));
 // arpeggio
 m.aO=osc(ac,'square',440);m.aLP=BQ(ac,'lowpass',2400,2);m.aG=G(ac,0);m.aO.connect(m.aLP);m.aLP.connect(m.aG);m.aG.connect(m.L.arp);const ad=G(ac,.7);m.L.arp.connect(ad);ad.connect(S.dlyIn);
 // lead
 m.lO1=osc(ac,'sawtooth',440);m.lO2=osc(ac,'sawtooth',440);m.lO2.detune.value=12;m.lV=osc(ac,'sine',5.5);m.lVg=G(ac,6);m.lV.connect(m.lVg);m.lVg.connect(m.lO1.detune);m.lVg.connect(m.lO2.detune);
 m.lLP=BQ(ac,'lowpass',3000,1.5);m.lG=G(ac,0);m.lO1.connect(m.lLP);m.lO2.connect(m.lLP);m.lLP.connect(m.lG);m.lG.connect(m.L.lead);const ld=G(ac,.5);m.L.lead.connect(ld);ld.connect(S.dlyIn);const lr=G(ac,.4);m.L.lead.connect(lr);lr.connect(S.mrvIn);
 // porter per lag + hele musikken
 m.G={drums:mkGate([[m.L.drums,mix],[drRv,S.mrvIn],[m.snRv,S.mrvIn]]),bass:mkGate([[m.L.bass,m.sc]]),pad:mkGate([[m.L.pad,m.sc],[pr,S.mrvIn]]),arp:mkGate([[m.L.arp,m.sc],[ad,S.dlyIn]]),lead:mkGate([[m.L.lead,mix],[ld,S.dlyIn],[lr,S.mrvIn]])};
 m.gAll=mkGate([[m.fade,S.bus.mus]]);
 return m}
// kalles fra bgTick: kobler fra stille lag og hele musikken når den er stoppet
function musGates(S,m,dt){const now=S.ac.currentTime,alive=m.playing||now-m.stopT<2.5;gTick(m.gAll,alive&&!(VOL.musikk<=0||musMul<=0),dt,.3);
 for(const k in m.G)gTick(m.G[k],alive&&(m.lt[k]||0)>.002,dt,1.6);gTick(m.gPadB,S.q>0,dt,.1);
 gTick(S.gDly,alive&&((m.lt.arp||0)>.002||(m.lt.lead||0)>.002),dt,3)}
function hitEnv(g,t,v,at,d){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+at);g.gain.setTargetAtTime(0,t+at,d/3)}
function kick(m,t,v){m.kO.frequency.setValueAtTime(160,t);m.kO.frequency.exponentialRampToValueAtTime(42,t+.11);hitEnv(m.kG,t,.95*v,.002,.38);hitEnv(m.kClG,t,.15*v,.001,.012);
 m.sc.gain.setValueAtTime(.35,t+.004);m.sc.gain.setTargetAtTime(1,t+.02,.09)}
function snare(m,t,v,big){hitEnv(m.snG,t,.5*v,.001,big?.3:.17);m.snO.frequency.setValueAtTime(200,t);m.snO.frequency.exponentialRampToValueAtTime(150,t+.08);hitEnv(m.snOG,t,.3*v,.001,.1);m.snRv.gain.setValueAtTime(big?.9:.25,t)}
function hat(m,t,v,open){hitEnv(m.hG,t,.16*v,.001,open?.22:.045)}
function crash(m,t,v){hitEnv(m.crG,t,.22*v,.002,1.8)}
function bassNote(m,t,midi,len,v,cut){const f=mtof(midi);m.bO1.frequency.setValueAtTime(f,t);m.bO3.frequency.setValueAtTime(f,t);m.bO2.frequency.setValueAtTime(f/2,t);
 m.bLP.frequency.setValueAtTime(cut*2.6,t);m.bLP.frequency.setTargetAtTime(cut,t+.005,len*.35);m.bG.gain.setValueAtTime(0,t);m.bG.gain.linearRampToValueAtTime(.32*v,t+.006);m.bG.gain.setTargetAtTime(0,t+len*.8,.03)}
function arpNote(m,t,midi,len,v){m.aO.frequency.setValueAtTime(mtof(midi),t);hitEnv(m.aG,t,.09*v,.003,len)}
function leadNote(m,t,midi,len,v){const f=mtof(midi);m.lO1.frequency.setTargetAtTime(f,t,.012);m.lO2.frequency.setTargetAtTime(f,t,.012);m.lG.gain.setTargetAtTime(.09*v,t,.01);m.lG.gain.setTargetAtTime(0,t+len*.85,.06)}
function padChord(m,t,root,ch){const ns=ch.map(x=>root+24+x).sort((a,b)=>a-b);m.pad.forEach((p,i)=>{const f=mtof(ns[i%ns.length]);p.a.frequency.setTargetAtTime(f,t,.06);p.b.frequency.setTargetAtTime(f,t,.06)})}
function riser(S,m,t,len){const D=G(S.ac,1);D.connect(S.bus.mus);N(S,D,{t,f:400,f2:6000,sd:len,q:1.2,d:len+.05,v:.16,at:len*.9});cleanup(S,[D],len+1)}
function layerTargets(st,I){if(st==='dnb')return{drums:.25+.75*cl(I/.5,0,1),bass:cl((I-.1)/.3,0,1),pad:.9-.3*I,arp:cl((I-.3)/.25,0,1),lead:cl((I-.78)/.12,0,1)};
 if(st==='anthem')return{drums:1,bass:1,pad:1,arp:.7,lead:1};
 if(st==='drift')return{drums:.4+.6*cl(I/.4,0,1),bass:1,pad:.7,arp:cl((I-.45)/.3,0,1)*.7,lead:cl((I-.8)/.15,0,1)};return{drums:cl(.3+I,0,1),bass:.9,pad:1,arp:.8,lead:cl((I-.6)/.3,0,1)}}
function musStep(S,m,t){const th=THEMES[m.theme],I=m.I,st=th.style,sd=60/th.bpm/4,s=m.step%16,bar=m.bar,ci=Math.floor(bar/th.bars)%th.prog.length,ch=th.prog[ci],root=th.root,hum=v=>v*(.85+R()*.25);
 if(s===0&&bar%th.bars===0)padChord(m,t,root,ch);
 if(s===0&&bar%(th.bars*4)===0&&I>.55)crash(m,t,.8);
 // trommer
 if(st==='dnb'){if(I<.5){if(s===0||(s===10&&I>.25))kick(m,t,1);if(s===8)snare(m,t,1,true);if(s%2===0&&I>.12)hat(m,t,hum(.5),s===14)}
  else{if(s===0||s===10)kick(m,t,1);if(s===4||s===12)snare(m,t,1,false);if(I>.65&&(s===7||s===9||s===15))snare(m,t,.22,false);if(I>.8||s%2===0)hat(m,t,hum(s%2?0.45:.8),s===6&&I>.7)}}
 else if(st==='drift'){if(s===0||s===7||(s===10&&I>.3))kick(m,t,1);if(s===8)snare(m,t,1,true);if(I>.25)hat(m,t,hum(s%4===0?.8:.45),false);if(I>.6&&s>=12&&bar%2)hat(m,t+60/th.bpm/8,.4,false)}
 else if(st==='anthem'){if(s%4===0)kick(m,t,1);if(s===4||s===12)snare(m,t,1,true);if(s%2===1)hat(m,t,hum(.7),s%4===2);else if(s%4===2)hat(m,t,.6,true)}
 else{if(s%8===0||(I>.35&&s%4===0))kick(m,t,.85);if(s===4||s===12)snare(m,t,.9,true);if(s%4===2)hat(m,t,hum(.6),false)}
 // bass
 const bn=root+ch[0]-(ch[0]>5?12:0);
 if(st==='dnb'){if(I<.3){if(s===0||s===8)bassNote(m,t,bn,sd*7,1,180)}else{const pat={0:0,3:0,6:12,8:0,11:7,14:0};if(pat[s]!=null)bassNote(m,t,bn+pat[s],sd*(s===14?2:2.6),1,240+500*I)}}
 else if(st==='drift'){if(s===0||s===7||s===10)bassNote(m,t,bn-12+(s===10?7:0),sd*(s===0?6:3),1.2,140+200*I)}
 else if(st==='anthem'){if(s%2===0)bassNote(m,t,bn+(s%8===6?12:0),sd*1.6,1,600)}
 else{if(s%2===0)bassNote(m,t,bn+(s%8===4?12:0),sd*1.5,.9,380+300*I)}
 // arpeggio
 const tones=[ch[0],ch[1],ch[2],ch[0]+12,ch[2]+12,ch[1]+12];const ap=[0,1,2,3,4,3,2,1];
 if(st==='dnb'){if(s%2===0||I>.85)arpNote(m,t,root+36+tones[ap[(s>>(I>.85?0:1))%8]],sd*.9,hum(1))}
 else if(st==='anthem'){arpNote(m,t,root+36+tones[ap[s%8]],sd*.8,hum(.8))}
 else{arpNote(m,t,root+36+tones[ap[s%8]],sd*.9,hum(.9))}
 // lead
 const LL=LEAD[st];if(LL&&m.L._lead>.02){const ph=LL[bar%LL.length],n=ph[s];if(n!=null)leadNote(m,t,root+36+n+(st==='anthem'?12:0),sd*3,1)}
 m.step++;if(m.step%16===0)m.bar++}
function musTick(S,m,dt){if(!m.theme)return;const ac=S.ac,now=ac.currentTime,th=THEMES[m.theme];
 m.I+=(m.target-m.I)*(1-Math.exp(-(dt||.04)*1.5));
 // stigende effekt når intensiteten krysser terskler
 for(const th2 of[.5,.8])if(m.target>=th2&&m.lastI<th2&&m.playing){const sd=60/th.bpm/4,toBar=(16-m.step%16)*sd;riser(S,m,Math.max(now,m.nextT+toBar-Math.min(toBar,sd*12)),Math.min(toBar,sd*12)+.01)}
 m.lastI=m.target;
 const lt=layerTargets(th.style,m.I);m.lt=lt;for(const k in lt){m.L[k].gain.setTargetAtTime(lt[k]*(k==='pad'?.9:1),now,.3)}m.L._lead=lt.lead;
 m.padLP.frequency.setTargetAtTime(700+2600*m.I,now,.4);m.aLP.frequency.setTargetAtTime(1200+3200*m.I,now,.4);
 if(!m.playing)return;if(m.nextT<now-.2)m.nextT=now+.05;
 const sd=60/th.bpm/4;let guard=0;while(m.nextT<now+.14&&guard++<32){musStep(S,m,m.nextT);m.nextT+=sd}}
function musPlay(S,m,name,delay){const th=THALIAS[name]||(THEMES[name]?name:null);if(!th)return;const now=S.ac.currentTime;delay=Math.max(0,delay||0);
 if(m.theme===th&&m.playing)return;m.theme=th;m.playing=true;m.step=0;m.bar=0;m.nextT=now+.08+delay;
 const g=m.fade.gain;g.cancelScheduledValues(now);if(delay>0){g.setTargetAtTime(0,now,.12);g.setValueAtTime(0,now+delay);g.linearRampToValueAtTime(1,now+delay+.5)}else{g.setValueAtTime(0,now);g.linearRampToValueAtTime(1,now+.8)}
 if(THEMES[th].style!=='dnb')m.I=m.target=Math.max(m.target,.4);
 const lt=layerTargets(THEMES[th].style,m.I);m.lt=lt;for(const k in lt)m.L[k].gain.setValueAtTime(lt[k],now+delay);for(const k in m.G)gTick(m.G[k],lt[k]>.002,0);gTick(m.gAll,true,0)}
function musStop(S,m,fade){const now=S.ac.currentTime;m.fade.gain.cancelScheduledValues(now);m.fade.gain.setTargetAtTime(0,now,(fade==null?.6:fade)/3);m.playing=false;m.stopT=now+(fade==null?.6:fade);
 for(const g of[m.kG,m.snG,m.snOG,m.hG,m.bG,m.aG,m.lG])g.gain.setTargetAtTime(0,now+(fade||.6),.05)}

/* =====================================================================
   LIVE-TILSTAND
   ===================================================================== */
let S=null,PE=null,AV=[],WD=null,CR=null,MU=null,ready=false;
const H=new Map();               // handles fra engine()/engineFor()
const seen=new WeakSet();
let uiLapT=-9,uiFinT=-9,lastCdN=-1,lastCdT=-9,musPlayT=-9,finT=-99,sfxMul=1,musMul=1;
let pendingMusic=null,pendingI=null,musicManual=false,envT=0,envK=0,lastGo=-9,timer=null,autoMenuT=0;
let forcePause=null,lastFrameRT=0,lastScr=null,fanT=-99,pallUntil=-9,psCheck=null,gotPS=false,psT=-99,fwWrapT=-99,thrOnT=0,nAV=5,qT=0,hT=0;
const AVMAX=6;
function live(){if(ready)return true;if(!E.A||!E.A.ok||!E.A.ctx)return false;try{
 const ac=E.A.ctx;loadVol();S=mkS(ac,ac.destination,false);applyVol(S);PE=mkPE(S);applyP(S,PE,'v8');for(let i=0;i<AVMAX;i++)AV.push(mkAV(S));WD=mkWorld(S);CR=mkCrowd(S);MU=mkMusic(S);ready=true;
 S.scene=sceneNow();applySceneNow(S.scene,true);
 if(pendingMusic){musPlay(S,MU,pendingMusic);pendingMusic=null}if(pendingI!=null){MU.target=pendingI;pendingI=null}
 if(!timer)timer=setInterval(bgTick,40)}catch(e){console.warn('lyd',e);ready=false}return ready}

/* --- scener: lyden følger spillets tilstand selv om W.step ikke kjøres (pause, menyer, lasting) ---
   race: alt på · pause: verden tones ned på ~0,15 s, musikken får lavpass og senkes · menu: ingen verdenslyd (motor, dekk, krasj)
   post (resultat mens løpet går bak): verden 65 %, motorer 35 % · podium: publikum og fyrverkeri, ingen motorer */
const SCN={race:{w:1,e:1,lp:20000,mlp:20000,mg:1},pause:{w:0,e:0,lp:20000,mlp:650,mg:.4},menu:{w:0,e:0,lp:20000,mlp:20000,mg:1},post:{w:.65,e:.35,lp:7000,mlp:20000,mg:1},podium:{w:1,e:0,lp:20000,mlp:20000,mg:1}};
function frozen(){return lastFrameRT>0&&performance.now()-lastFrameRT>300}
function inRaceWorld(){return !W.raceUI||!!(W.track&&W.raceMode)}
function sceneNow(){if(S&&S.bench)return'race';if(forcePause)return'pause';if(E.mode!=='play')return'menu';const R_=W.raceUI;
 if(R_){const sc=R_.scr,RS=R_.RS||W.race;if(sc==='pause'||(RS&&RS.paused&&sc!=='results'))return'pause';if(!W.track||!W.raceMode)return'menu';
  if(sc==='race')return frozen()?'pause':'race';if(sc==='results')return'post';if(sc==='podium')return'podium';return'menu'}
 return frozen()?'pause':'race'}
function applySceneNow(sc,hard,X){X=X||S;const now=X.ac.currentTime,P=SCN[sc],O_=SCN[X.prevScene||sc]||P;const T=(p,v,tc)=>{if(hard)p.setValueAtTime(v,now);else p.setTargetAtTime(v,now,tc)};
 gTick(X.gWorld,P.w>0,0);
 T(X.wGate.gain,P.w,P.w<O_.w?.05:.25);T(X.rvGate.gain,P.w,P.w<O_.w?.05:.25);T(X.engGate.gain,P.e,P.e<O_.e?.05:.3);
 T(X.musLP.frequency,P.mlp,sc==='pause'?.08:.35);T(X.mrvLP.frequency,P.mlp,sc==='pause'?.08:.35);T(X.musG.gain,P.mg,sc==='pause'?.1:.45)}
function sceneTick(dt){const sc=sceneNow();if(sc!==S.scene){S.prevScene=S.scene;S.scene=sc;applySceneNow(sc,false);
  if(sc==='menu'&&CR){CR.base=0;CR.boost=0;CR.level=0}
  if(sc==='pause'||sc==='menu'){S.shots.length=0;S.duckT=0}}
 gTick(S.gWorld,SCN[S.scene].w>0,dt,.5)}
function worldOn(){return ready&&SCN[S.scene]&&SCN[S.scene].w>0}
function qualLvl(){const q=W.render&&W.render.quality;return q==='lav'?0:q==='høy'?2:1}
function qualTick(dt){qT-=dt;if(qT>0)return;qT=1;const q=qualLvl();if(q===S.q&&S.qInit)return;S.q=q;S.qInit=true;nAV=[3,5,6][q];
 try{PE.sh.oversample=q>0?'2x':'none'}catch(e){}for(let i=nAV;i<AV.length;i++)if(AV[i].veh)offAV(S,AV[i])}
const SCRTHEME={main:'meny',career:'meny',quick:'meny',settings:'meny',title:'meny',garage:'garasje',podium:'pall'};
function autoTheme(now){if(VOL.musikk<=0||musMul<=0)return;const R_=W.raceUI,scr=R_&&R_.scr;let want=null;
 if(scr&&SCRTHEME[scr])want=SCRTHEME[scr];else if(!R_&&E.mode==='title')want='meny';
 if(want==='pall'&&now<pallUntil)return;
 if(want&&(MU.theme!==want||!MU.playing)&&now-musPlayT>1.5&&now>autoMenuT){musPlay(S,MU,want);autoMenuT=now+1}}
function doFanfare(){const now=S.ac.currentTime;if(now-fanT<4)return;fanT=now;fanfareS(S);pallUntil=now+2.3;if(VOL.musikk>0&&musMul>0){if(MU.theme==='pall')MU.playing=false;musPlay(S,MU,'pall',2.3)}if(CR)CR.boost=Math.max(CR.boost,.5)}
function doFinish(pos){const now=S.ac.currentTime;if(now-finT<1.5)return;finT=now;pos=pos||1;finishS(S,pos);
 const st=S.stT||(S.stT={});st.win=st.finish=st.lose=now;
 if(!musicManual||true)MU.target=Math.max(MU.target,1);
 if(S.offline)return;
 setTimeout(()=>{if(ready)crowdWave(S,pos<=3?1.2:.5)},pos<=3?1100:200);
 if(pos<=3)setTimeout(()=>{if(!ready||fwWrapT>finT)return;const cam=W.cam||{x:0,y:0};for(let i=0;i<(pos===1?6:3);i++)fireworkS(S,cam.x+(R()-.5)*40,cam.y+(R()-.5)*40,i*.45+R()*.3)},1600);
 if(!W.raceUI)setTimeout(()=>{if(ready&&musPlayT<finT&&VOL.musikk>0)musPlay(S,MU,'pall')},4000)}
// alt i verden stilner straks (leaveRace / race_leave): motorer, AI, dekk, publikum, planlagte engangslyder
function stopAllS(){const now=S.ac.currentTime;S.wGate.gain.cancelScheduledValues(now);S.wGate.gain.setTargetAtTime(0,now,.03);S.rvGate.gain.setTargetAtTime(0,now,.03);S.shots.length=0;S.duckT=0;
 if(PE.tgt>0){PE.out.gain.setTargetAtTime(0,now,.03);PE.tgt=0}for(const a of AV)offAV(S,a);WD.on=false;for(const v of WD.tv)poff(S,v.v,.03);for(const v of WD.sv)poff(S,v.v,.03);
 CR.base=0;CR.boost=0;CR.level=0;CR.g.gain.setTargetAtTime(0,now,.05);S.musDuck.gain.setTargetAtTime(1,now,.2);S.prevScene=S.scene;S.scene='menu';S.stopT=performance.now()}
function doPerfect(){const now=S.ac.currentTime;if(now-psT<2)return;psT=now;perfectS(S)}
function bgTick(){if(!ready)return;try{const ac=S.ac;if(ac.state!=='running')return;const now=ac.currentTime,dt=.04;
 S.mute.gain.setTargetAtTime(E.muted?0:1,now,.02);
 sceneTick(dt);qualTick(dt);
 musTick(S,MU,dt);musGates(S,MU,dt);
 const world=worldOn();
 if(!world||!inRaceWorld()||!(SCN[S.scene].e>0)){if(PE.tgt>0){PE.out.gain.setTargetAtTime(0,now,.1);PE.tgt=0}for(const a of AV)if(a.veh)offAV(S,a);WD.on=false}
 gTick(PE.g,PE.tgt>.001,dt,.6);for(const a of AV)gTick(a.gt,a.tgt>.0005,dt,.6);gTick(WD.gt,WD.on,dt,.8);
 for(const v of WD.tv)gTick(v.v.gt,v.v.tgt>.002,dt,.5);for(const v of WD.sv)gTick(v.v.gt,v.v.tgt>.002,dt,.5);
 if(!world){gTick(CR.gt,false,dt,.3);S.musDuck.gain.setTargetAtTime(1,now,.3);S.engDuck.gain.setTargetAtTime(1,now,.3)}
 gTick(S.gMrv,S.q>0,dt,.5);
 gTick(S.gRv,world||(MU.playing&&S.q>0)||now<(S.uiT||0)+1.5,dt,2);
 // pall: fanfare når skjermen skifter dit
 const scr=W.raceUI&&W.raceUI.scr;if(scr==='podium'&&lastScr!=='podium'&&lastScr!=null)doFanfare();lastScr=scr;
 if(psCheck&&now>=psCheck.at){if(!gotPS&&psCheck.ok)doPerfect();psCheck=null}
 autoTheme(now);
 hT-=dt;if(hT<=0){hT=1;for(const [v] of H)if(v._dead)H.delete(v)}
 }catch(e){console.warn('lyd',e)}}

/* --- hendelser --- */
function isPl(v){return v&&W.player&&v===W.player.veh}
function onEvent(e){if(!ready||!e||!e.type)return;const P=W.player,pv=P&&P.veh;
 switch(e.type){
  case'race_countdown':{const n=e.n==null?(e.extra&&e.extra.n):e.n,now=S.ac.currentTime;if(n>0){if(!(lastCdN===n&&now-lastCdT<.6)){lastCdN=n;lastCdT=now;countdownS(S,n)}}else if(S.ac.currentTime-lastGo>1){lastGo=S.ac.currentTime;countdownS(S,0)}
   if(!musicManual&&(MU.theme!=='løp'||!MU.playing)){musPlay(S,MU,'løp');MU.target=.15}break}
  case'race_start':{psT=-99;if(S.ac.currentTime-lastGo>1){lastGo=S.ac.currentTime;countdownS(S,0)}cheer(S,e.x,e.y,.8);if(!musicManual&&MU.theme==='løp')MU.target=Math.max(MU.target,.35);
   // perfekt start (egen regel hvis ingen sender perfect_start): gass inne ved GO, trykket inn ≤ 1,1 s før (på siste lys)
   gotPS=false;if(pv&&!pv.startZone){const thr=Math.max(+pv.throttle||0,W.input&&+W.input.throttle||0);psCheck={at:S.ac.currentTime+.12,ok:thr>.5&&thrOnT>0&&thrOnT<=1.1}}break}
  case'perfect_start':case'launch':if(!e.veh||isPl(e.veh)){if(e.veh)WD.st.chirp=.25;if(e.type==='launch'&&!(e.perfect||(e.extra&&e.extra.perfect)||(+e.quality||0)>=.8))break;gotPS=true;psCheck=null;doPerfect()}break;
  case'overtake':if(isPl(e.veh)){if(!(e.other&&W.t-(e.other._apT||-9)<1.5))whooshS(S,e.other?e.other.x:e.x,e.other?e.other.y:e.y,.9);stingS(S,'overtake');if(CR.level>.2)cheer(S,e.x,e.y,.4)}else if(isPl(e.other))whooshS(S,e.veh?e.veh.x:e.x,e.veh?e.veh.y:e.y,.5);break;
  case'near_miss':if(isPl(e.veh)||isPl(e.other)){const o=isPl(e.veh)?e.other:e.veh;whooshS(S,o?o.x:e.x,o?o.y:e.y,1.1)}break;
  case'nitro_on':{const v=e.veh||pv;if(v&&worldOn())nitroS(S,v.x,v.y);break}
  case'jump':if(isPl(e.veh))whooshS(S,e.veh.x,e.veh.y,.5);break;
  case'land':{const v=e.veh;sawLand=true;landS(S,v?v.x:e.x,v?v.y:e.y,e.imp==null?.6:(e.imp>2?cl(e.imp/12,0,1.5):e.imp));break}
  case'crash':{const imp=+e.imp||0;if(S&&(isPl(e.ent)||isPl(e.other)||isPl(e.veh))&&imp>9000)duckMus(S,cl(.25+imp/40000,.3,.6),.62);break}
  case'lap':if(isPl(e.veh)){const T=W.track,last=T&&T.laps&&e.n===T.laps;if(S.ac.currentTime-uiLapT>.5)stingS(S,last?'lastlap':'lap');if(last){if(!musicManual)MU.target=Math.max(MU.target,.9);if(CR)CR.boost=Math.max(CR.boost,.4)}}break;
  case'finish':if(isPl(e.veh))doFinish(e.pos||(e.extra&&e.extra.pos)||1);break;
  case'podium':doFanfare();break;
  // 'pause'-hendelsen brukes ikke: den behandles først når W.step går igjen. W.sfx.pause() og W.raceUI.scr styrer.
  case'race_leave':stopAllS();break;
  case'bad_start':if(isPl(e.veh)){psCheck=null;gotPS=true;WD.st.chirp=.9;const ch=shot(S,null,null,.5,.6,.1);if(ch){O(S,ch.n,{t:ch.t,f:90,f2:45,d:.3,v:.5});N(S,ch.n,{t:ch.t,ft:'lowpass',f:500,d:.25,v:.4,brown:true})}}break;
  case'backfire':if(e.veh&&!isPl(e.veh)){const ch=sp(e.veh.x,e.veh.y);if(ch.g>.08)for(let i=0;i<3;i++)popAt(S,e.veh.x,e.veh.y,R()<.2?1:.5,R()*.4)}break;
  case'burnout':if(isPl(e.veh))WD.st.chirp=.35;break;
  case'photo_finish':cheer(S,e.x,e.y,1.2);break;
  case'wrecked':if(e.veh){crashS(S,20000,e.veh.x,e.veh.y,'metal');crashS(S,.8,e.veh.x,e.veh.y,'glass')}break;
 }}
let sawLand=false;

/* --- per bilde (spillmodul) --- */
const DT=1/60;
function frame(dt){if(!live())return;const ac=S.ac;if(ac.state!=='running')return;if(!(dt>0))dt=DT;dt=Math.min(dt,.1);const t=ac.currentTime;lastFrameRT=performance.now();
 sceneTick(0);
 // hendelser
 const EV=W.events;if(EV)for(let i=0;i<EV.length;i++){const e=EV[i];if(e&&!seen.has(e)){seen.add(e);try{onEvent(e)}catch(err){console.warn('lyd',err)}}}
 if(!worldOn()){musTick(S,MU,dt);return}   // meny/pause: ingen verdenslyd å regne på
 // sakte film: verden blir dempet og mørkere
 const ts=E.ts==null?1:E.ts;S.wLP.frequency.setTargetAtTime(Math.min(SCN[S.scene].lp,ts>.95?20000:500+19500*Math.pow(cl(ts,0,1),2.2)),t,.08);
 // ducking: krasj og eksplosjoner trykker musikken og litt av motoren ned
 S.duckT=Math.max(0,S.duckT-dt);const crashDuck=S.duckT>0?(S.duckK||.6):1;S.duckS=(S.duckS||0)+(S.duckT>0?dt:0);
 // spilleren (bare i løp; i menyene finnes det biler, men de skal ikke høres)
 const engOn=SCN[S.scene].e>0,P=W.player,pv=engOn&&inRaceWorld()&&P&&P.mode!=='foot'?P.veh:null;let engLoud=0;
 if(pv&&!pv.wrecked&&!pv._dead&&(pv.engine==null||pv.engine>0||pv.engineOn)){const d=vData(pv);gTick(PE.g,true,0);updPE(S,PE,d,dt);engLoud=.4+.6*cl(d.thr,0,1);
  if(d.thr>.5)thrOnT+=dt;else thrOnT=0;
  const spd=d.speed;let surf=0;if(isN(pv.surfaceGrip))surf=cl(1-pv.surfaceGrip,0,1);else if(pv.surface)surf=pv.surface==='asfalt'||pv.surface==='asphalt'?0:pv.surface==='grus'||pv.surface==='gravel'||pv.surface==='sand'?1:.7;else if(pv.offroad)surf=1;
  const z=+pv.z||0,air=pv.air!=null?!!pv.air:z>.25;if(!sawLand){if(PE.st.wasAir&&!air)landS(S,pv.x,pv.y,cl(Math.abs(PE.st.vz||4)/10,.3,1.2));PE.st.wasAir=air;PE.st.vz=pv.vz}
  const ws=isN(pv.wheelspin)?pv.wheelspin:(d.gear>0&&d.thr>.6&&spd<14?cl((d.slip-.25)*2,0,1):0);
  WD.on=true;gTick(WD.gt,true,0);updWorld(S,WD,{slip:d.slip,drift:isN(pv.driftAng)?pv.driftAng:(pv.drift||0),speed:spd,thr:d.thr,surf,air,wheelspin:ws},dt)}
 else{if(PE.tgt>0){PE.out.gain.setTargetAtTime(0,t,.15);PE.tgt=0}if(WD.on){updWorld(S,WD,{slip:0,speed:0,thr:0},dt);WD.on=false}}
 S.musDuck.gain.setTargetAtTime(crashDuck*(1-.1*engLoud)*(1-.4*(PE.st.nit||0)),t,S.duckT>0?.03:.25); // FIKS3-FX: nitro trykker musikken −4,4 dB, så brølet ikke bare presses ned av masterkompressorenS.engDuck.gain.setTargetAtTime(S.duckT>.2?.8:1,t,.05);
 // AI-motorer: de nærmeste racerbilene (antall etter kvalitet). I racingbygget bare W.racers.
 const cand=[];const L=!engOn?[]:W.raceUI?(inRaceWorld()?(W.racers||[]):[]):(W.vehicles||[]),cam=W.cam||{x:0,y:0};
 for(let i=0;i<L.length;i++){const v=L[i];if(!v||v===pv||v.wrecked||v._dead||!isN(v.x))continue;const h=H.get(v);const act=(h&&W.t-h.t<.6)||v.car||v.racer||(v.driver&&v.driver!=='player');if(!act)continue;if(v.engine!=null&&v.engine<=0&&!v.car)continue;
  const dd=Math.hypot(v.x-cam.x,v.y-cam.y);if(dd>120)continue;cand.push(v);v._audD=dd}
 cand.sort((a,b)=>a._audD-b._audD);if(cand.length>nAV)cand.length=nAV;
 for(const a of AV)if(a.veh&&cand.indexOf(a.veh)<0)offAV(S,a);
 for(const v of cand){let a=AV.find(x=>x.veh===v);if(!a){for(let i=0;i<nAV;i++)if(!AV[i].veh){a=AV[i];break}if(!a)continue;a.veh=v}gTick(a.gt,true,0);updAV(S,a,v,vData(v))}
 // FIKS2-FX: Doppler-sus når en bil passerer tett forbi spilleren (eller spilleren forbi den)
 if(pv&&!pv._dead){let pvv=null;try{pvv=pv.body?pv.body.getLinearVelocity():null}catch(_){}if(pvv)for(let i=0;i<L.length;i++){const v=L[i];if(!v||v===pv||v._dead||!isN(v.x))continue;const rx=v.x-pv.x,ry=v.y-pv.y,d=Math.hypot(rx,ry);if(d>22){v._apC=null;continue}
  let vv=null;try{vv=v.body?v.body.getLinearVelocity():null}catch(_){}if(!vv)continue;const ux=vv.x-pvv.x,uy=vv.y-pvv.y,rel=Math.hypot(ux,uy),cl0=(rx*ux+ry*uy)/(d||1);
  if(v._apC!=null&&v._apC<0&&cl0>=0&&d<10&&rel>7&&W.t-(v._apT||-9)>1.2){v._apT=W.t;S.passN=(S.passN||0)+1;passS(S,v.x,v.y,rel)}v._apC=cl0}}
 // dekk og skraping fra andre biler
 updReqs(S,WD);
 // publikum
 updCrowd(S,CR,dt);
 // romklang: åpent eller mellom bygg (oppdateres to ganger i sekundet) – én delt konvolver + slapback i gatekløfta
 envT-=dt;if(envT<=0){envT=.5;let k=0;try{if(W.buildingsNear&&W.buildings){const B=W.buildingsNear(cam.x,cam.y,26);let hs=0;for(const b of B)if(!b.ruined)hs+=Math.min(1,(b.hgt||10)/25);k=cl(hs/3,0,1)}}catch(e){}envK=k;
  S.slapG.gain.setTargetAtTime(.32*k,t,.6);S.slapD.delayTime.setTargetAtTime(.07-.03*k,t,.6);S.rvRet.gain.setTargetAtTime(.36+.3*k,t,.6)}
 musTick(S,MU,dt)}
function vData(v){const h=H.get(v),car=v.car||{};const thr=isN(v.throttle)?v.throttle:isN(v.load)?v.load:(v.ctrl&&isN(v.ctrl.throttle)?v.ctrl.throttle:(h?h.load:0));
 let spd=0;try{spd=v.speed?v.speed():0}catch(e){}
 return{type:engType(v),rpm:isN(v.rpm)?v.rpm:(h?h.rpm:.12),thr:cl(thr,0,1),gear:isN(v.gear)?v.gear:1,boost:isN(v.boost)?v.boost:undefined,
  nitro:!!v.nitroOn,speed:spd,slip:isN(v.slip)?v.slip:(isN(v.slipMax)?v.slipMax:0),air:v.air!=null?!!v.air:(+v.z||0)>.25,hold:!!(v.hold||v.raceHold)}}

/* =====================================================================
   OFFENTLIG API (W.sfx)
   ===================================================================== */
function handle(veh){let h=H.get(veh);if(h){h.dead=false;return h}h={veh,rpm:.12,load:0,boost:0,t:W.t||0,dead:false,
 set(rpm,load,boost){this.rpm=cl(+rpm||0,0,1.2);this.load=cl(+load||0,0,1);this.boost=cl(+boost||0,0,1);this.t=W.t||0},
 stop(){this.dead=true;H.delete(this.veh)}};H.set(veh,h);return h}
const api={
 engine:handle,engineFor:handle,
 crash(imp,x,y,mat){if(live()&&worldOn())crashS(S,imp,x,y,mat)},
 explosion(x,y,p){if(live()&&worldOn())explosionS(S,x,y,p)},
 glass(x,y){if(!live()||!worldOn())return;const ch=shot(S,x,y,.8,.9,.15);if(ch)glassSnd(S,ch.n,ch.t,.8)},
 tire(x,y,slip){if(!isN(x)||!isN(y)||!worldOn())return;const pv=W.player&&W.player.veh;if(pv&&Math.abs(pv.x-x)<2.5&&Math.abs(pv.y-y)<2.5)return;const v=cl(((+slip||0)-.12)*1.4,0,1);if(v>0)tireN=pushReq(tireReq,tireN,x,y,v)},
 scrape(x,y,intensity){if(!isN(x)||!isN(y)||!worldOn())return;const v=cl(+intensity||0,0,1);if(v>.02)scrN=pushReq(scrReq,scrN,x,y,v)},
 play(name,x,y){if(!live())return;if(!worldOn()&&name!=='beep'&&name!=='go')return;switch(name){
  case'whoosh':return whooshS(S,x,y,1);case'pass':case'passering':return passS(S,x,y,26);case'nitro':return nitroS(S,x,y);case'land':return landS(S,x,y,.7);case'firework':case'fireworks':return fireworkS(S,x,y,0);
  case'cheer':return cheer(S,x,y,1);case'beep':return countdownS(S,1);case'go':return countdownS(S,0);
  case'cone':case'kjegle':return crashS(S,.6,x,y,'cone');case'tirestack':case'dekk':return crashS(S,.6,x,y,'tire');case'barrier':case'betong':return crashS(S,.6,x,y,'stone');case'gjerde':case'fence':return crashS(S,.6,x,y,'fence');case'wood':case'tre':return crashS(S,.35,x,y,'wood');case'clank':return crashS(S,.3,x,y,'metal');
  case'pop':case'backfire':return pop(S,PE,.8,0)}
  if(FXS.play)FXS.play(name,x,y)},
 ui(name){if(live())uiS(S,name)},
 countdown(n){if(live()){const now=S.ac.currentTime;n=n|0;if(n>0){if(lastCdN===n&&now-lastCdT<.6)return;lastCdN=n;lastCdT=now}else{if(now-lastGo<.6)return;lastGo=now}countdownS(S,n)}},
 crowd(level){if(live())CR.base=cl(+level||0,0,1.2)},
 cheer(k,x,y){if(!live())return;if(S.ac.currentTime-finT<2)return;cheer(S,x,y,k)},   // ved målgang dekker doFinish jubelen (bølge)
 land(veh,imp){if(!live()||!worldOn())return;sawLand=true;landS(S,veh&&veh.x,veh&&veh.y,imp==null?.6:(imp>2?cl(imp/12,0,1.5):imp))},
 stopAll(){if(ready)stopAllS()},
 wave(k){if(live())crowdWave(S,k==null?1:k)},
 perfectStart(){if(live()){gotPS=true;psCheck=null;doPerfect()}},
 fanfare(){if(live())doFanfare()},
 // pause: LØP kan kalle W.sfx.pause(true/false). Uten kall følger lyden W.raceUI.scr / W.race.paused selv, og fryser W.step i > 0,3 s regnes det også som pause.
 pause(on){forcePause=on?true:null;if(ready)sceneTick(0)},
 fireworks(x,y,n){if(!live())return;n=n||5;for(let i=0;i<n;i++)fireworkS(S,(x==null?W.cam.x:x)+(R()-.5)*30,(y==null?W.cam.y:y)+(R()-.5)*30,i*.45+R()*.3)},
 whoosh(x,y,k){if(live())whooshS(S,x,y,k)},
 pass(x,y,rel){if(live())passS(S,x,y,isN(rel)?rel:26)}, // FIKS2-FX: Doppler-sus når en bil passerer (rel = relativ fart m/s)
 sting(kind){if(!live())return;if(kind==='win'||kind==='finish'||kind==='lose'){doFinish(kind==='win'?1:kind==='finish'?2:5);return}stingS(S,kind)},
 setVolume(bus,v){if(typeof bus==='number'){sfxMul=cl(bus,0,1.5);if(isN(v))musMul=cl(v/.7,0,1.6);LSET('mul',[sfxMul,musMul]);if(ready)applyVol(S);return}const k=BUSALIAS[bus]||bus;if(!(k in VOL))return;VOL[k]=cl(+v||0,0,1.5);LSET('vol_'+k,VOL[k]);if(ready)applyVol(S)},
 getVolume(bus){const k=BUSALIAS[bus]||bus;return VOL[k]},
 onEvent(e){try{onEvent(e)}catch(err){console.warn('lyd',err)}},
 get ctx(){return S?S.ac:null},
 analyser(){if(!S)return null;if(!S.an){S.an=S.ac.createAnalyser();S.an.fftSize=2048;S.an.smoothingTimeConstant=.6;S.out.connect(S.an)}return S.an},
 profiles:EP,
 music:{
  play(name){musicManual=true;if(live()){musPlayT=S.ac.currentTime;const th=THALIAS[name]||name;if(th==='pall'){if(S.ac.currentTime-fanT>4)doFanfare();else if(MU.theme!=='pall'||!MU.playing)musPlay(S,MU,'pall',Math.max(0,pallUntil-S.ac.currentTime))}else musPlay(S,MU,name)}else pendingMusic=name},
  stop(fade){musicManual=true;if(ready)musStop(S,MU,fade);pendingMusic=null},
  setIntensity(x){x=cl(+x||0,0,1);if(ready)MU.target=x;else pendingI=x},
  get intensity(){return MU?MU.I:0},get theme(){return MU&&MU.playing?MU.theme:null},
  setEnabled(on){api.setVolume('musikk',on?(VOLDEF.musikk):0)},get enabled(){return VOL.musikk>0},
  auto(on){musicManual=!on}},
 _frame:frame,_live:live,_S:()=>S,_state(){return{ready,scene:S&&S.scene,q:S&&S.q,nAV,gates:S&&{world:S.gWorld.on,rv:S.gRv.on,mrv:S.gMrv.on,dly:S.gDly.on,pe:PE.g.on,wd:WD.gt.on,crowd:CR.gt.on,ai:AV.filter(a=>a.gt.on).length,mus:MU.gAll.on,lag:Object.keys(MU.G).filter(k=>MU.G[k].on)},engine:PE&&PE.st,ai:AV.map(a=>a.veh?{type:a.type,d:+(a.veh._audD||0).toFixed(1)}:null),crowd:CR&&CR.level,music:MU&&{theme:MU.theme,playing:MU.playing,I:MU.I,target:MU.target},env:envK,shots:S?S.shots.length:0,vol:Object.assign({},VOL)}},
 _bench(on){if(live())S.bench=!!on},
 // testhjelper: renderer et scenario i en OfflineAudioContext og returnerer {buf, ms}
 _offline(o){o=o||{};const sec=o.sec||4,sr=o.sr||44100,ac=new OfflineAudioContext(2,Math.floor(sec*sr),sr);const T=mkS(ac,ac.destination,true);const step=o.step||1/60;
  const pe=mkPE(T),w=mkWorld(T),m=mkMusic(T),avs=[];for(let i=0;i<(o.ai||0);i++)avs.push(mkAV(T));
  let tt=0;const sc=o.scenario||'engine',type=o.type||'v8';
  const gates=dt=>{if(m.theme)musGates(T,m,dt);gTick(T.gRv,true,dt,2);gTick(T.gMrv,T.q>0,dt,.5);gTick(pe.g,pe.tgt>.001,dt,.6);gTick(w.gt,sc==='engine'||sc==='race'||sc==='pause',dt,.6);for(const a of avs)gTick(a.gt,a.tgt>.0005,dt,.6);if(!(sc==='race'||sc==='music'||sc==='pause'))gTick(m.gAll,false,dt,0);gTick(T.gDly,(sc==='race'||sc==='music'||sc==='pause')&&((m.lt.arp||0)>.002||(m.lt.lead||0)>.002),dt,3);for(const v of w.tv)gTick(v.v.gt,v.v.tgt>.002,dt,.5);for(const v of w.sv)gTick(v.v.gt,v.v.tgt>.002,dt,.5)};
  const tick=()=>{const t=tt;
   if(sc==='engine'||sc==='race'||sc==='pause'){let rpm,thr,gear;const cyc=t%4;if(cyc<2.6){thr=1;const g=Math.min(4,1+Math.floor(cyc/.65));gear=g;rpm=.25+.75*((cyc%.65)/.65)}else if(cyc<2.9){thr=1;gear=4;rpm=1}else{thr=0;gear=4;rpm=.9-(cyc-2.9)*.5}
    updPE(T,pe,{type,rpm,thr,gear,nitro:o.nitro&&t>1&&t<2,speed:30+cyc*8},step);updWorld(T,w,{slip:t%3>2?.8:.1,drift:.4,speed:30,thr,surf:o.surf||0},step)}
   if(sc==='race'){for(let i=0;i<avs.length;i++){const v={x:W.cam.x+Math.cos(t*.6+i)*(10+i*8),y:W.cam.y+Math.sin(t*.6+i)*(10+i*8),vx:0,vy:0};updAV(T,avs[i],v,{type:['v8','i4turbo','boxer','v12','rotary','diesel','v8'][i%7],rpm:.5+.4*Math.sin(t*1.3+i),thr:.8,nitro:false})}}
   if(sc==='race'||sc==='music'||sc==='pause'){if(!m.theme){musPlay(T,m,o.theme||'løp')}m.target=o.I==null?.9:o.I;musTick(T,m,step);if(o.gates!==false)musGates(T,m,step)}
   if(sc==='pause'){if(!T._p&&t>=(o.at||1.5)){T._p=1;T.prevScene='race';T.scene='pause';applySceneNow('pause',false,T)}if(T._p===1&&t>=(o.resume||3)){T._p=2;T.prevScene='pause';T.scene='race';applySceneNow('race',false,T)}gTick(T.gWorld,SCN[T.scene].w>0,step,.5)}
   // FIKS3-FX: 'cruise' = jevn fart/turtall (som i løp på langstrekning), nitro mellom o.n0 og o.n1 s; o.raw: kompressoren av (måler motoren alene)
   if(sc==='cruise'){if(o.raw&&!T._raw){T._raw=1;T.lim.threshold.value=0;T.lim.ratio.value=1;T.make.gain.value=1}const nit=!!o.nitro&&t>=(o.n0==null?1:o.n0)&&t<(o.n1==null?2:o.n1);updPE(T,pe,{type,rpm:o.rpm==null?.86:o.rpm,thr:o.thr==null?1:o.thr,gear:o.gear||5,nitro:nit,speed:o.speed==null?50:o.speed},step)}
   if(sc==='launch'){const c=t%2.5,thr=c<1.6?1:0,rpm=c<1.6?Math.min(.9,.13+.87*Math.min(1,c*3)):Math.max(.13,.9-(c-1.6)*2);updPE(T,pe,{type,rpm,thr,gear:1,speed:0,hold:c<2.3},step)}
   if(o.gates!==false)gates(step);
   if(sc==='finish'&&t===0)finishS(T,o.pos||1);if(sc==='fanfare'&&t===0)fanfareS(T);if(sc==='perfect'&&t===0)perfectS(T);
   if(sc==='crash'&&t===0)crashS(T,o.imp||15000,W.cam.x+3,W.cam.y,o.mat||'metal');
   if(sc==='explosion'&&t===0)explosionS(T,W.cam.x+10,W.cam.y,o.power||2);
   if(sc==='countdown'&&t===0){countdownS(T,3);}
   if(sc==='countdown'&&Math.abs(t-1)<step/2)countdownS(T,0);
   if(sc==='cheer'&&t===0)cheer(T,null,null,1);
   if(sc==='fireworks'&&t===0)for(let i=0;i<3;i++)fireworkS(T,W.cam.x,W.cam.y,i*.4);
   if(sc==='ui'&&t===0){let k=0;for(const n of['click','select','buy','upgrade','error','unlock']){const D=G(ac,1);D.connect(T.bus.ui);UIS[n](T,D,k);k+=.5}}};
  const t0=performance.now();let p=Promise.resolve();
  const run=()=>{const sus=[];for(let i=0;i*step<sec-step;i++){const at=Math.round(i*step*sr/128)*128/sr;sus.push(at)}
   // OfflineAudioContext.suspend må planlegges før render; vi kjeder dem
   let k=0;const next=()=>{if(k>=sus.length)return;const at=sus[k++];ac.suspend(at).then(()=>{tt=at;try{tick()}catch(e){console.error(e)}next();ac.resume()})};
   tick();if(o.static&&o.gates!==false)gates(99);k=1;if(!o.static)next();return ac.startRendering()};
  return run().then(buf=>({buf,ms:performance.now()-t0}))}
};
W.sfx=Object.assign({},FXS,api);
Object.defineProperty(W.sfx,'scene',{get(){return S?S.scene:null},enumerable:true});Object.defineProperty(W.sfx,'ctx',{get(){return S?S.ac:null},enumerable:true});
// fyrverkeri fra grafikken får smell automatisk (bare selve smellet, synkront med det visuelle)
let fwLast=-9;function wrapFx(){const F=W.fx;if(!F||!F.fireworks||F.fireworks._snd)return;const orig=F.fireworks;const f=function(x,y){const r=orig.apply(this,arguments);try{if(live()&&(fwWrapT=S.ac.currentTime)&&S.ac.currentTime-fwLast>.12){fwLast=S.ac.currentTime;fireworkS(S,x,y,.05,true)}}catch(e){}return r};f._snd=true;F.fireworks=f}
// iOS/Android: lås opp lyd ved første berøring også utenom spill-lerretet
const unlock=()=>{try{if(E.audioInit)E.audioInit();if(E.A&&E.A.ctx&&E.A.ctx.state==='suspended'&&!document.hidden)E.A.ctx.resume();live()}catch(e){}};
['touchend','pointerdown','keydown','click'].forEach(ev=>addEventListener(ev,unlock,{passive:true}));
document.addEventListener('visibilitychange',()=>{try{if(!E.A||!E.A.ctx)return;if(document.hidden)E.A.ctx.suspend();else E.A.ctx.resume()}catch(e){}});
W.mods.push({name:'audio',order:95,
 init(){wrapFx();H.clear();if(ready){S.duckT=0;CR.base=0;for(const a of AV)offAV(S,a);PE.st.gear=null}},
 update(dt){try{frame(dt)}catch(e){console.warn('lyd',e)}}});
})();
