/* ===== SVING – BY: KJØRETØY (Agent KJØRETØY) =====
   Kjøretøyfysikk med dekkmodell per hjul, skade/slitasje/deformasjon, AI-kjøring og trafikk,
   parkerte biler, rekvisitter med LOD og ødeleggelse, brann, eksplosjoner og bygningsskade.
   Alt i meter/sekunder/radianer. Lokalt kjøretøyrom: +x = forover, +y = høyre (skjerm, y ned). */
(function(){
'use strict';
const TAU=Math.PI*2,GR=9.81,DT=1/60,cos=Math.cos,sin=Math.sin,abs=Math.abs,hyp=Math.hypot,clamp=(v,a,b)=>v<a?a:v>b?b:v,sgn=v=>v<0?-1:v>0?1:0;
const VK={sigMast:{},hasFx:false,debris:[],fires:[],flames:[],boomQ:[],breakQ:[],parkSpots:[],props:[],grid:null,eng:null,engVeh:null,lodT:0,trafT:0,fireT:0,uid:1,fb:{parts:[],skids:[],scorch:[]},sndT:{}};
W.VK=VK; // for feilsøking/tester

/* ---------------- spesifikasjoner ---------------- */
// len/wid (m), mass (kg), P (W ved hjul), vmax (m/s), mu (dekkgrep), wbF/wbR (akselavstand fra senter), wF (vektandel foran),
// h (tyngdepunktshøyde), steer (maks styrevinkel), brake (bremsekraft rel. grep), drive [andel foran, bak], gears, hp, tough (skademotstand)
const SPEC={
 personbil:{n:'Personbil',len:4.4,wid:1.84,mass:1350,P:125e3,vmax:52,mu:1.0,wbF:1.36,wbR:1.34,wF:.57,h:.55,steer:.6,brake:1,drive:[.4,.6],gears:5,hp:100,tough:1,cap:4,fuel:50,style:'sedan',boom:1.3,shift:.16,tcs:true,cols:['#c0392b','#2e86de','#e1b12c','#e8e8e8','#2c3e50','#7f8c8d','#16a085','#8e44ad','#d35400','#1e1e1e','#a5b1c2','#6ab04c','#b33939','#34495e']},
 sportsbil:{n:'Sportsbil',len:4.5,wid:1.96,mass:1320,P:310e3,vmax:72,mu:1.18,wbF:1.3,wbR:1.38,wF:.46,h:.42,steer:.58,brake:1.15,drive:[0,1],gears:6,hp:90,tough:.9,cap:2,fuel:60,style:'sport',boom:1.4,shift:.09,tcs:false,cols:['#f5c518','#e84118','#00a8ff','#ffffff','#111111','#4cd137','#ff6b81']},
 varebil:{n:'Varebil',len:5.2,wid:2.0,mass:2100,P:115e3,vmax:42,mu:.96,wbF:1.62,wbR:1.6,wF:.56,h:.85,steer:.58,brake:.95,drive:[1,0],gears:5,hp:120,tough:1.1,cap:15,fuel:70,style:'van',boom:1.4,shift:.2,tcs:true,cols:['#f0f0f0','#dfe4ea','#2f3542','#1e90ff','#eccc68','#747d8c']},
 lastebil:{n:'Lastebil',len:9.6,wid:2.5,mass:8500,P:310e3,vmax:30,mu:.92,wbF:3.35,wbR:2.7,wF:.42,h:1.3,steer:.56,brake:.62,drive:[0,1],gears:8,hp:220,tough:1.7,cap:40,fuel:300,style:'truck',boom:2,shift:.32,tcs:true,cols:['#d63031','#0984e3','#f0f0f0','#e67e22','#27ae60','#636e72'],mapCol:'#d9d9d9'},
 tankbil:{n:'Tankbil',len:10.2,wid:2.5,mass:10000,P:330e3,vmax:28,mu:.92,wbF:3.6,wbR:2.9,wF:.4,h:1.45,steer:.55,brake:.62,drive:[0,1],gears:8,hp:200,tough:1.6,cap:40,fuel:300,style:'tanker',boom:3.4,shift:.32,tcs:true,explosive:true,cols:['#f0f0f0','#c0392b','#2c3e50'],mapCol:'#ffb84d'},
 buss:{n:'Buss',len:12,wid:2.55,mass:11500,P:270e3,vmax:27,mu:.9,wbF:4.1,wbR:2.9,wF:.38,h:1.2,steer:.6,brake:.62,drive:[0,1],gears:6,hp:260,tough:1.8,cap:60,fuel:250,style:'bus',boom:2,shift:.3,tcs:true,cols:['#c0392b','#2d6cdf','#27ae60']},
 ambulanse:{n:'Ambulanse',len:5.9,wid:2.1,mass:3300,P:170e3,vmax:46,mu:1,wbF:1.85,wbR:1.75,wF:.55,h:.95,steer:.58,brake:1,drive:[0,1],gears:6,hp:140,tough:1.2,cap:2,fuel:80,style:'ambulance',boom:1.5,shift:.18,tcs:true,siren:true,cols:['#f4f4f4'],mapCol:'#ff6b6b'},
 brannbil:{n:'Brannbil',len:8.6,wid:2.5,mass:13000,P:360e3,vmax:33,mu:.92,wbF:2.9,wbR:2.5,wF:.45,h:1.35,steer:.58,brake:.62,drive:[0,1],gears:6,hp:280,tough:1.9,cap:4,fuel:300,style:'firetruck',boom:2,shift:.3,tcs:true,siren:true,cols:['#d42a1e'],mapCol:'#ff9a3d'},
 politibil:{n:'Politibil',len:4.9,wid:1.9,mass:1700,P:240e3,vmax:63,mu:1.1,wbF:1.45,wbR:1.45,wF:.54,h:.52,steer:.6,brake:1.1,drive:[.3,.7],gears:6,hp:130,tough:1.25,cap:3,fuel:70,style:'police',boom:1.4,shift:.12,tcs:true,siren:true,cols:['#f4f4f4'],mapCol:'#5aa8ff'},
 traktor:{n:'Traktor',len:4.0,wid:2.2,mass:4800,P:95e3,vmax:12,mu:.88,wbF:1.35,wbR:.95,wF:.35,h:1.1,steer:.62,brake:.9,drive:[.3,.7],gears:4,hp:160,tough:1.5,cap:10,fuel:120,style:'tractor',boom:1.3,shift:.3,tcs:true,cols:['#2e8b3a','#c0392b','#1f6fbf']}
};
for(const k in SPEC){const S=SPEC[k];S.type=k;S.wb=S.wbF+S.wbR;S.wF=S.wbR/S.wb;S.rg=S.rg||(k==='sportsbil'?1.03:1.08);S.track=S.wid*.86;S.kDrag=S.P*.88/Math.pow(S.vmax,3);S.vlo=Math.max(2.2,S.vmax*.085);S.rr=.013;
 S.inertia=S.mass*(S.len*S.len+S.wid*S.wid)/12*1.05}
W.VSPEC=SPEC;
const CARGO_KG={stål:220,malm:180,korn:60,mat:40,varer:45,drivstoff:85,strøm:0};
const CARGO_COL={stål:'#9aa4ad',malm:'#7a5a40',korn:'#e2c25a',mat:'#c98b4a',varer:'#b98d5a',drivstoff:'#555'};

/* ---------------- små hjelpere ---------------- */
const tmpF={x:0,y:0},tmpP={x:0,y:0};
const NOC={throttle:0,brake:0,steer:0,hand:false};
const rnd=(a,b)=>a+Math.random()*(b-a);
// racere i løp: ingen brann/kjedeeksplosjoner (P1-1)
const raceSafe=v=>!!(v&&v.spec&&v.spec.race&&(W.raceNoExplode||W.track));VK.raceSafe=raceSafe;
function distToRect(x,y,b){const dx=Math.max(b.x0-x,0,x-b.x1),dy=Math.max(b.y0-y,0,y-b.y1);return hyp(dx,dy)}
function camDist(x,y){return hyp(x-W.cam.x,y-W.cam.y)}
function playerPos(){return W.player}
function isPlayerEnt(e){const P=W.player;return !!e&&((P.veh&&e===P.veh)||(P.ped&&e===P.ped))}
function shade(hex,k){return W.shade?W.shade(hex,k):hex}
function nearPlayer(x,y,r){return hyp(x-W.player.x,y-W.player.y)<r}
const hexA=(hex,a)=>{const n=parseInt(hex.slice(1),16);return`rgba(${n>>16&255},${n>>8&255},${n&255},${a})`};

/* ---------------- reserve-FX/lyd når fx.js mangler ---------------- */
function installFallbacks(){const F=VK.fb;F.parts.length=0;F.skids.length=0;F.scorch.length=0;
 const em=(o)=>{if(!W.inView(o.x,o.y,20))return;E.emit(o)};
 W.fx={
  explosion(x,y,p){em({x,y,n:24,s:14*p,size:1.2*p,life:.6,c:'#ffb347',drag:4});em({x,y,n:14,s:6*p,size:2.2*p,life:1.6,c:'#444',glow:false,shape:'smoke',drag:2,grow:2});F.scorch.push({x,y,r:2+p*1.5});if(F.scorch.length>60)F.scorch.shift()},
  fire(x,y,size){const o={x,y,size:size||1,alive:true,fb:true};VK.flames.push(o);return o},
  smoke(x,y,amount,col){if(Math.random()<.5)em({x,y,n:1,s:1.2,size:.6+amount*.8,life:1.8,c:col||'#888',glow:false,shape:'smoke',drag:.8,grow:1.2,a:-1.2,spread:1})},
  sparks(x,y,dx,dy,n){em({x,y,n:n||6,s:9,size:.18,life:.35,c:'#ffd27a',a:Math.atan2(dy||0,dx||1),spread:1.2,shape:'line',drag:3})},
  debris(x,y,col,n,size){em({x,y,n:n||6,s:6,size:size||.25,life:.9,c:col||'#777',glow:false,shape:'shard',drag:3})},
  glass(x,y,n){em({x,y,n:n||8,s:5,size:.12,life:.7,c:'#cfe8ff',glow:false,shape:'shard',drag:3})},
  water(x,y,dx,dy,amt){em({x,y,n:2,s:5,size:.25,life:.6,c:'#9fd3ff',a:Math.atan2(dy||-1,dx||0),spread:.6,glow:false,drag:1})},
  dust(x,y,n){em({x,y,n:n||5,s:2,size:.8,life:1.2,c:'#b9ae9a',glow:false,shape:'smoke',drag:2,grow:1})},
  skid(x1,y1,x2,y2,w,a,col){F.skids.push(x1,y1,x2,y2,w,a);if(F.skids.length>6*700)F.skids.splice(0,6*50)},
  scorch(x,y,r){F.scorch.push({x,y,r});if(F.scorch.length>60)F.scorch.shift()},
  oil(){},exhaust(x,y,dx,dy,dark){if(dark)em({x,y,n:1,s:1,size:.35,life:.8,c:'#333',glow:false,shape:'smoke',drag:1,grow:.8})}};
 const A=E.A,vol=(x,y)=>clamp(1-camDist(x,y)/120,0,1);
 W.sfx={
  crash(imp,x,y){const v=vol(x,y)*clamp(imp/15000,.1,1);if(v>.02){E.noise({f:500,ft:'lowpass',d:.25+v*.3,v:v*.5,rate:.6});E.tone({f:90,f2:40,d:.25,v:v*.4,type:'triangle'})}},
  explosion(x,y,p){const v=vol(x,y);if(v>.02){E.noise({f:900,f2:80,ft:'lowpass',d:1.6,v:v*.8,rate:.4,rev:.4});E.tone({f:60,f2:25,d:1,v:v*.6})}},
  glass(x,y){const v=vol(x,y);if(v>.02)E.noise({f:4500,ft:'highpass',d:.25,v:v*.25,rate:1.4})},
  horn(veh){const v=vol(veh.x,veh.y);if(v>.02){E.tone({f:415,d:.35,v:v*.12,type:'square',lp:1500});E.tone({f:520,d:.35,v:v*.1,type:'square',lp:1500})}},
  scrape(x,y,i){const v=vol(x,y)*clamp(i,0,1);if(v>.03)E.noise({f:2600,q:3,d:.12,v:v*.2})},
  siren(){},play(){},tire(){},engine(){return{set(){},stop(){}}}};
}

/* ---------------- kjøretøy ---------------- */
function chamferPoly(hx,hy,ch){return PL.Polygon([PL.Vec2(hx,-hy+ch),PL.Vec2(hx,hy-ch),PL.Vec2(hx-ch,hy),PL.Vec2(-hx+ch,hy),PL.Vec2(-hx,hy-ch*.6),PL.Vec2(-hx,-hy+ch*.6),PL.Vec2(-hx+ch,-hy),PL.Vec2(hx-ch,-hy)])}
function buildOutline(v){ // 28 punkter rundt karosseriet (lokalt), deformeres av bulker
 const hx=v.len/2,hy=v.wid/2,r=Math.min(.45,v.wid*.24)*(v.spec.style==='bus'||v.spec.style==='truck'||v.spec.style==='tanker'||v.spec.style==='firetruck'?.45:1),pts=[];
 const corner=(cx,cy,a0)=>{for(let k=0;k<=3;k++){const a=a0+k/3*Math.PI/2;pts.push(cx+cos(a)*r,cy+sin(a)*r)}};
 const side=(x0,y0,x1,y1,n)=>{for(let k=1;k<=n;k++){const t=k/(n+1);pts.push(E.lerp(x0,x1,t),E.lerp(y0,y1,t))}};
 corner(hx-r,hy-r,0);side(hx-r,hy,-hx+r,hy,4);corner(-hx+r,hy-r,Math.PI/2);side(-hx,hy-r,-hx,-hy+r,1);corner(-hx+r,-hy+r,Math.PI);side(-hx+r,-hy,hx-r,-hy,4);corner(hx-r,-hy+r,Math.PI*1.5);side(hx,-hy+r,hx,hy-r,1);
 v.base=new Float32Array(pts);v.outline=new Float32Array(pts);}
function deformOutline(v){const b=v.base,o=v.outline,n=b.length/2;for(let i=0;i<n;i++){let x=b[i*2],y=b[i*2+1],dx=0,dy=0;
  for(const d of v.dents){const dd=hyp(x-d.x,y-d.y);if(dd<d.r){const f=(1-dd/d.r);const k=d.depth*f*f;dx+=d.nx*k;dy+=d.ny*k}}
  const m=hyp(dx,dy),lim=Math.min(v.wid*.48,v.len*.32);if(m>lim){dx*=lim/m;dy*=lim/m}o[i*2]=x+dx;o[i*2+1]=y+dy}}

W.spawnVehicle=function(type,x,y,a,opts){opts=opts||{};const S=opts.spec||SPEC[type]||SPEC.personbil;type=S.type;
 const body=W.pl.createBody({type:'dynamic',position:PL.Vec2(x,y),angle:a||0,linearDamping:0,angularDamping:.05,bullet:!!opts.bullet});
 body.createFixture(chamferPoly(S.len/2,S.wid/2,Math.min(.4,S.wid*.2)),{density:S.mass/(S.len*S.wid),friction:S.race?.22:.3,restitution:S.race?.18:.12,filterCategoryBits:W.CAT.CAR});
 body.setMassData({mass:S.mass,center:PL.Vec2(0,0),I:S.inertia});
 const v={kind:'car',type,spec:S,body,x,y,a:a||0,len:S.len,wid:S.wid,color:opts.color||W.pick(S.cols),hp:S.hp,maxHp:S.hp,driver:opts.ai?'ai':null,
  ctrl:{throttle:0,brake:0,steer:0,hand:!opts.ai},cargo:opts.cargo||null,cap:S.cap,fuel:opts.fuel!=null?opts.fuel:S.fuel*rnd(.55,1),maxFuel:S.fuel,wrecked:false,burning:false,siren:false,lights:false,
  mapCol:S.mapCol||null,id:VK.uid++,mass:S.mass,
  // tilstand
  delta:0,gear:1,rpm:.12,load:0,slipMax:0,handT:1,shiftT:0,revT:0,ax:0,ay:0,pvx:0,pvy:0,engine:1,steerBias:0,flat:[false,false,false,false],
  zone:{f:0,b:0,l:0,r:0},glass:{f:0,b:0,l:0,r:0},wheelOff:[false,false,false,false],dents:[],parts:{bf:true,bb:true,hood:true,dl:true,dr:true,trunk:true},lightsOk:[true,true,true,true],
  burnT:0,fuse:0,smokeT:0,wreckT:0,brakeOn:false,revOn:false,wslip:[0,0,0,0],slip:0,wheelspin:0,throttle:0,brake:0,boost:0,rpmAbs:800,gears:S.gears,nitro:0,nitroOn:false,draft:0,z:0,vz:0,air:false,onRamp:false,drift:0,kmh:0,dmgMul:opts.dmgMul!=null?opts.dmgMul:1,hold:false,wp:[null,null,null,null],sndT:0,scrT:0,hitT:-9,ai:null,
  surfMu:1,surfRR:1,surfDrag:0,surfT:Math.random()*.3,lastV:{x:0,y:0},parked:!!opts.parked,traffic:!!opts.traffic,born:W.t,sirenOn:false,sirenPh:Math.random()*6,
  speed(){const l=this.body?this.body.getLinearVelocity():null;return l?hyp(l.x,l.y):0},
  goTo(tx,ty,o,cb){return aiGoTo(this,tx,ty,o||{},cb)},
  stop(){if(this.ai){this.ai.route=null;this.ai.stopped=true}this.ctrl={throttle:0,brake:0,steer:0,hand:true}},
  ejectDriver(){return ejectDriver(this)},
  hurt(amount,info){hurtVeh(this,amount,info||{})},
  seatPoint(){const a=this.a;return{x:this.x+cos(a)*.3+sin(a)*(this.wid/2+.7),y:this.y+sin(a)*.3-cos(a)*(this.wid/2+.7)}},
  spray(tx,ty){return sprayWater(this,tx,ty)}};
 if(type==='politibil'||type==='ambulanse'||type==='brannbil')v.siren=!!opts.siren;
 if(opts.ai)v.ai=null;
 v.onRemoved=function(){if(this.eng){try{this.eng.stop()}catch(e){}this.eng=null}if(this.sirenOn){try{W.sfx.siren(this,false)}catch(e){}this.sirenOn=false}if(this.flame){killFlame(this.flame);this.flame=null}if(this.parkSpot){this.parkSpot.veh=null}};
 if(S.style==='race')buildRaceOutline(v);else buildOutline(v);body.setUserData(v);W.vehicles.push(v);updateCargoMass(v);
 if(opts.ai)v.driver='ai';
 return v};

function updateCargoMass(v){if(!v.body)return;const c=v.cargo,q=c&&c.qty?c.qty:0,kg=c?(CARGO_KG[c.item]!=null?CARGO_KG[c.item]:50):0,m=v.spec.mass+q*kg;
 v._cq=q;v._ci=c?c.item:null;if(abs(m-v.mass)<1)return;v.mass=m;v.body.setMassData({mass:m,center:PL.Vec2(0,0),I:v.spec.inertia*m/v.spec.mass})}

function ejectDriver(v){const d=v.driver;v.driver=null;v.ai=null;v.ctrl={throttle:0,brake:0,steer:0,hand:true};
 if(v.siren){v.siren=false}
 const sp=v.seatPoint();let p=null;
 if(d&&typeof d==='object'){if(d.leaveVehicle){p=d.leaveVehicle(v,sp.x,sp.y)}else p=d}
 else if((d==='ai')&&W.spawnPerson){try{p=W.spawnPerson(sp.x,sp.y,{fromCar:v,flee:true})}catch(e){p=null}}
 if(W.sfx.play)W.sfx.play('door',v.x,v.y);return p}

/* ---------------- dekkmodell og drivlinje (kjøres hvert fysikk-delsteg) ---------------- */
function rampAt(v){const T=W.track;if(!T||!T.ramps||!T.ramps.length)return null;
 for(const r of T.ramps){const c=cos(r.a),s=sin(r.a),dx=v.x-r.x,dy=v.y-r.y;if(dx*dx+dy*dy>(r.len+r.w)*(r.len+r.w))continue;const u=dx*c+dy*s,q=-dx*s+dy*c;
  if(abs(q)<r.w/2+.2&&u>-r.len/2&&u<r.len/2)return{r,t:(u+r.len/2)/r.len,c,s}}return null}
/* hopp: kjøring opp rampa gir z og vz; luftbåren uten grep; landing gir støt */
function physZ(v,lv){const ra=v.air?null:rampAt(v);
 if(ra){const r=ra.r,along=lv.x*ra.c+lv.y*ra.s;v.onRamp=true;v.z=Math.max(v.z*.5,r.h*ra.t);v.vz=along*r.h/r.len;return}
 if(v.onRamp){v.onRamp=false;if(v.z>.12&&v.vz>.6){v.air=true;v.airT=0;v.vz*=1.08;v.jumpV=hyp(lv.x,lv.y);W.event('jump',v.x,v.y,30,{veh:v})}else{v.z=0;v.vz=0}}
 if(v.air){v.airT+=DT;v.vz-=GR*DT;v.z+=v.vz*DT;
  if(v.z<=0){const imp=-v.vz;v.z=0;v.vz=0;v.air=false;v.landT=W.t;v.landImp=imp;
   W.event('land',v.x,v.y,25,{veh:v,imp});
   if(imp>7){hurtVeh(v,(imp-7)*3*v.dmgMul/v.spec.tough,{zone:'b',type:'crash'});W.fx.sparks(v.x,v.y,lv.x,lv.y,Math.round(6+imp))}
   if(isPlayerEnt(v)){E.shake(clamp(imp/16,.08,.5));E.vib(Math.round(clamp(imp*6,20,90)))}
   if(W.fx.dust)W.fx.dust(v.x,v.y,Math.round(3+imp*.6));
   if(W.sfx.land)W.sfx.land(v,imp);else W.sfx.crash(v.mass*imp*.6,v.x,v.y,'dekk')}}
 else if(v.z>0)v.z=Math.max(0,v.z-DT*3)}
function steerLim(S,sp){return Math.min(S.steer,S.mu*GR*S.wb/Math.max(1,sp*sp)*(S.race?1.15:1.1)+(S.race?.24:.15))}
function gearTop(S,g){return S.vmax*Math.pow(g/S.gears,S.gexp||.78)*1.04}
VK.gearTop=gearTop;
// FIKS3: største styreutslag bilen faktisk får (samme regel som i physVeh) – AI-en regner styringen mot denne, ellers fikk den bare ~45 % av utslaget den ba om i fart og bar ut i svingene
function steerMax(v,S,sp){let sm=v.ai||v.rawSteer?S.steer:steerLim(S,sp);if(!v.ai&&abs(v.drift)>.08)sm=Math.max(sm,Math.min(S.steer,abs(v.drift)+.14));return sm}
VK.steerMax=steerMax;
// RESPONS: styretak for analogt ratt – nær utslaget som gir fullt sidegrep i farten (W.steerAK, W.steerA0), så hele rattets vandring er nyttig og bilen ikke blir nervøs i høy fart
function steerLimA(v,S,sp){let sm=Math.min(S.steer,S.mu*GR*S.wb/Math.max(1,sp*sp)*(W.steerAK!=null?W.steerAK:1.25)+(W.steerA0!=null?W.steerA0:.06));if(abs(v.drift)>.08)sm=Math.max(sm,Math.min(S.steer,abs(v.drift)+.14));return sm}
VK.steerLimA=steerLimA;
function physVeh(v){const B=v.body;if(!B)return;if(v.inWater){v.slipMax=0;v.slip=0;return}const S=v.spec,ct=v.ctrl||NOC;
 let thr=ct.throttle||0,brk=ct.brake||0,hand=!!ct.hand;
 if(!v.driver||v.wrecked){thr=0;brk=0;hand=true}
 if(v.waterAhead){thr=0;if(v.gear>0)brk=1;else{brk=0;hand=true}}
 const hold=!!v.hold&&!v.wrecked;
 if(!B.isAwake()){if(thr>.05||brk>.05||hold||v.air)B.setAwake(true);else return}
 const m=v.mass,a=B.getAngle(),c=cos(a),s=sin(a),lv=B.getLinearVelocity(),w=B.getAngularVelocity();
 const vx=lv.x*c+lv.y*s,vy=-lv.x*s+lv.y*c,sp=hyp(vx,vy);
 v.lastV.x=lv.x;v.lastV.y=lv.y;v.kmh=sp*3.6;v.drift=sp>2.5?Math.atan2(vy,Math.max(abs(vx),.5)):0;
 if(S.race||(W.track&&W.track.ramps))physZ(v,lv);
 const air=v.air;
 // akselerasjon i lokalt rom (for vektoverføring)
 const axr=(vx-v.pvx)/DT-w*vy,ayr=(vy-v.pvy)/DT+w*vx;v.pvx=vx;v.pvy=vy;
 v.ax+=(clamp(axr,-14,14)-v.ax)*.2;v.ay+=(clamp(ayr,-14,14)-v.ay)*.2;
 v.throttle=thr;v.brake=brk;
 // RESPONS: gass inn fra (nesten) sluppet i lav/middels fart → kort spark (fysikk over) + nesa løftes litt (v.pitch)
 if(S.race){const pt=v._thrK0||0;if(thr>.6&&pt<.3&&!hold&&v.gear>0&&abs(vx)<30&&!v.wrecked){v.thrKick=1;v.pitchV=(v.pitchV||0)-.35}v._thrK0=thr;if(v.thrKick>0)v.thrKick=Math.max(0,v.thrKick-DT*2.6)}
 // girkasse / revers
 let driveIn=0,brakeIn=0;
 if(hold){brakeIn=1;hand=true}
 else if(v.gear>0){driveIn=thr;brakeIn=brk;if(brk>.1&&vx<.6&&thr<.1){v.revT+=DT;if(v.revT>.22){v.gear=-1;v.revT=0}}else v.revT=0}
 else{driveIn=-brk;brakeIn=thr;if(thr>.1&&vx>-.6){v.gear=1;v.revT=0}}
 const alive=!v.wrecked&&v.engine>0&&v.fuel>0&&v.hp>0;
 const nit=!!v.nitroOn&&v.nitro>0&&alive&&v.gear>0&&!hold;
 // turbo: trykket bygger seg opp med turtall og gass (turbohull), faller raskt ved gass-slipp
 // RESPONS: racerbilene har nesten ikke turbohull (trykket bygger seg opp fra lavt turtall på ~0,2 s, og grunneffekten er høyere) – samme effekt på fullt trykk som før
 if(S.turbo){const R0=S.race?.14:.28,R1=S.race?.3:.38,tb=alive&&thr>.4?thr*clamp((v.rpm-R0)/R1,0,1):0;v.boost+=(tb-v.boost)*(tb>v.boost?(S.race?(W.turboRise!=null?W.turboRise:.1):.035):.16)}else v.boost=0;
 const pw=alive?(v.powerMul||1)*(v.launchT>0?v.launchK||1:1)*S.P*(.28+.72*v.engine)*(S.turbo?(S.race?.92+.16*v.boost:.78+.3*v.boost):1)*(1+(nit?(S.nitroP||.5):0)):0;
 let Fd=0,rpm01=.12;
 if(hold){rpm01=alive?.13+.87*thr*(.92+.08*Math.sin(W.t*31)):0;if(rpm01>.97)rpm01=.9}
 else if(v.gear>0){let g=v.gear;const avx=abs(vx);
  if(!air){if(g<S.gears&&avx>gearTop(S,g)*.97&&driveIn>.05){g++;v.shiftT=S.shift;if(S.race)W.event('shift',v.x,v.y,20,{veh:v,up:true,gear:g})}
   else if(g>1&&avx<gearTop(S,g-1)*.62){g--;v.shiftT=S.shift*.5;if(S.race)W.event('shift',v.x,v.y,20,{veh:v,up:false,gear:g})}}
  v.gear=g;
  const top=gearTop(S,g);rpm01=clamp(avx/top,0,1.06);
  if(v.wheelspin>.05||air)rpm01+=(1-rpm01)*Math.max(v.wheelspin*.85,air?driveIn*.7:0);
  if(g===1)rpm01=Math.max(rpm01,.14+.5*driveIn*(1-rpm01));
  const vcap=S.vmax*(nit?(S.nitroV||1.16):1.02)*(1+.08*clamp(v.draft||0,0,1));
  if(vx<vcap){const Fp=pw/Math.max(avx,S.vlo)*(.82+.3*Math.sin(Math.PI*clamp(rpm01,0,1))),Fcap=m*GR*(S.tq||3)*gearTop(S,1)/top*(S.race?pw/S.P:1);Fd=driveIn*Math.min(Fp,Fcap,S.lg?m*GR*S.lg*(pw/S.P):1e9) // FIKS3: S.lg = trekkraft-tak i g (Bolt: firehjulstrekken vant ellers hver start)
   // FIKS2: momenttaket skaleres med det samme som effekten (nitro, turbotrykk, gummistrikk, skade) – før ga nitro nesten ingenting fordi momenttaket alltid bandt
   // slipstrøm og nitro gir et direkte, tydelig dytt (arkade) i tillegg – dekkgrepet begrenser ikke det
   if(S.race&&!air&&vx>0){let Fx=0;if(v.draft>.05&&driveIn>.3&&avx>12)Fx+=m*(W.draftPush!=null?W.draftPush:1.8)*v.draft*driveIn;
    if(nit&&driveIn>.3)Fx+=m*((W.nitroPush!=null?W.nitroPush:2.6)+(W.nitroKick!=null?W.nitroKick:4.5)*(v.boostKick||0))*driveIn*clamp(avx/8,0,1); // FIKS3: nitrostart = kort ekstra spark (v.boostKick 1→0 på ~0,6 s)
    // RESPONS: gass-«spark» – direkte dytt i lav fart (W.kickPush m/s², fader ut mot W.kickV m/s) og et kort ekstra spark når gassen trykkes inn (v.thrKick 1→0 på ~0,4 s)
    {const KV=W.kickV!=null?W.kickV:26;if(driveIn>.05&&avx<KV)Fx+=m*(W.kickPush!=null?W.kickPush:2.4)*driveIn*(1-avx/KV)*(v.launchT>0&&v.launchK<1?.4:1)*(1-(v.driftK||0));
     if(v.thrKick>0)Fx+=m*(W.thrKickA!=null?W.thrKickA:1.8)*v.thrKick*driveIn*(1-(v.driftK||0))} // i sladd (drift-modus) står sparket av – det dyttet bilen rett ut av driften
    if(Fx>0){tmpF.x=c*Fx;tmpF.y=s*Fx;B.applyForceToCenter(tmpF,false)}}}
  else if(S.race)rpm01=Math.min(rpm01,1)+Math.sin(W.t*70)*.02;
  if(v.shiftT>0){v.shiftT-=DT;Fd*=S.race?.5:.2}}
 else{rpm01=clamp(abs(vx)/9,0,1)*.8+.12;Fd=driveIn*Math.min(pw/S.vlo,m*GR*.5)*Math.max(0,1-abs(vx)/9)}
 if(!alive)rpm01=0;
 v.rpm+=(Math.max(rpm01,alive?.12:0)+(alive&&abs(driveIn)>.05&&abs(vx)<1&&v.gear<0?.1:0)-v.rpm)*(S.race?.22:.15);
 v.rpmAbs=(S.idle||850)+((S.redline||6500)-(S.idle||850))*v.rpm;
 v.load=hold?thr*.6:abs(driveIn);v.brakeOn=brakeIn>.05&&(abs(vx)>.3||hold);v.revOn=v.gear<0;
 // gass-slipp fra høyt turtall: smell i eksosen
 if(S.race&&alive){if((v._pthr||0)>.6&&thr<.15&&v.rpm>.5&&Math.random()<.7)W.event('backfire',v.x,v.y,20,{veh:v});v._pthr=thr}
 // styring
 // RESPONS: analogt ratt/vipping (W.input.steerMode 'ratt'|'vipp', W.input.steerA −1..1; vipping glattes litt mer, W.tiltTau 60 ms) mappes rett til styreutslag (fartsavhengig tak steerLimA) med bare en liten glatting (W.steerTau ≈ 35 ms).
 // Knapper/tastatur/pek: raskere styreservo for racere (W.steerRate 8 rad/s, retur ×1,6; var 4,2 og ×1,5).
 const In=W.input,K=W.keys||{};
 const ana=S.race&&v.driver==='player'&&!!In&&(In.steerMode==='ratt'||In.steerMode==='vipp')&&typeof In.steerA==='number'&&isFinite(In.steerA)&&!hold&&!!W.player&&W.player.veh===v&&!(K.ArrowLeft||K.ArrowRight||K.KeyA||K.KeyD);
 if(ana){const tgt=clamp(In.steerA,-1,1)*steerLimA(v,S,sp)+v.steerBias,tau=In.steerMode==='vipp'?(W.tiltTau!=null?W.tiltTau:.06):(W.steerTau!=null?W.steerTau:.035),kk=1-Math.exp(-DT/Math.max(.002,tau)),mx=(W.steerRateA||14)*DT;
  v.delta+=clamp((tgt-v.delta)*kk,-mx,mx);v.steerIn=In.steerA}
 else{const sMax=steerMax(v,S,sp);
  const tgt=clamp(ct.steer||0,-1,1)*sMax+v.steerBias*(v.driver?1:0);
  const rate=(v.ai?2.4:S.race?(W.steerRate!=null?W.steerRate:8):3.6)*(abs(tgt)<abs(v.delta)?(S.race?1.6:1.5):1);v.delta+=clamp(tgt-v.delta,-rate*DT,rate*DT);v.steerIn=ct.steer||0}
 // aerodynamikk (slipstrøm senker luftmotstanden)
 // RESPONS: racerne har mindre luftmotstand i lav og middels fart (full fra 60 % av toppfarten, så toppfarten er uendret) – bilen «bremser» ikke når man slipper gassen
 if(sp>.1){const k=S.kDrag*(1+(v.zone.f>.5?.3:0))*(1-.45*clamp(v.draft||0,0,1))*(S.race?.72+.28*Math.pow(clamp(sp/(.6*S.vmax),0,1),2):1)*sp+(air?0:v.surfDrag*m*.9);tmpF.x=-lv.x*k;tmpF.y=-lv.y*k;B.applyForceToCenter(tmpF,false)}
 if(air){v.slipMax=0;v.slip=0;v.wheelspin=Math.max(0,v.wheelspin-DT*2);for(let i=0;i<4;i++)v.wslip[i]=0;B.setAngularVelocity(w*.995);return}
 // hjul
 const mS=m/4,tr2=S.track/2,rain=W.weather?Math.max(W.weather.rain||0,(W.weather.wet||0)*.7):0,muBase=S.mu*v.surfMu*(1-.22*rain)*(v.gripMul||1);
 const dTot=abs(Fd)>0?Fd:0,dF=dTot*S.drive[0]/2,dR=dTot*S.drive[1]/2;
 const brakeMax=brakeIn*m*GR*S.mu*S.brake*1.1;
 // FIKS3: under gass flyttes bare 60 % av vekta bakover (W.accelWT) – forhjulstrekkeren taper ikke starten og bakhjulsbilene får ikke gratis grep; nedbremsing har full vektoverføring
 const longT=m*v.ax*S.h/S.wb/2*(S.race&&v.ax>0?(W.accelWT!=null?W.accelWT:.6):1),latT=m*v.ay*S.h/S.track/2,dfz=(S.df||0)*sp*sp/4;
 const isPl=v.driver==='player',As=W.assist||{},tcs=S.tcs||(isPl&&As.antispinn===true)||(v.driver==='ai'&&S.race&&v.aiTcs!==false);
 const Cr=1.3+(S.driftC||0),Bk=S.Bk||14;
 // drift-modus (P1-4): spilleren i drift-løp får redusert bakgrep i sladd, vinkelhold og fartshold i stedet for stabilitetshjelp
 const dm=isPl&&S.race&&!v.wrecked&&(W.driftAssist===true||(!!W.track&&W.track.type==='drift'&&W.driftAssist!==false)),DTn=W.driftTune||{};let rgK=1,dU=0,dTgt=0;
 if(dm){const b=v.drift,ab=abs(b),st=clamp(ct.steer||0,-1,1),inD=v.driftK>.35&&ab>.1;dU=ab>.03?-st*sgn(b):abs(st);
  dTgt=clamp((DTn.hold!=null?DTn.hold:.34)+.42*dU+.12*thr,0,DTn.maxAng||.85);
  const want=sp>7.5&&(hand||(!inD&&abs(st)>.5&&sp>10)||(inD&&dTgt>.16)||(ab>.16&&dU>-.2));
  v.driftK=(v.driftK||0)+((want?1:0)-(v.driftK||0))*(want?.14:.05);rgK=(1-(DTn.grip!=null?DTn.grip:.4)*v.driftK-(hand?.12:0));v.driftOn=v.driftK>.35&&ab>.1}
 else{v.driftK=0;v.driftOn=false}
 // FIKS3: lett hekkskrens på gassen ut av svingene (spilleren, ikke drift-modus): bakgrepet slipper litt med mye gass og sidekraft – stabilitetshjelpen fanger den. W.exitSlide (0,1) = styrke, 0 = av
 let exK=0;if(isPl&&S.race&&!dm&&!hand&&v.gear>0&&sp>9&&sp<S.vmax*.85){const lu=clamp(abs(v.ay)/(S.mu*GR),0,1);exK=(W.exitSlide!=null?W.exitSlide:.05)*(.2+.8*S.drive[1])*clamp((thr-.75)/.25,0,1)*clamp((lu-.4)/.4,0,1)*clamp(1-abs(v.drift)/.2,0,1);rgK*=1-exK}
 v.exitK=exK;
 // FIKS3: med stabilitetshjelp (ikke drift-modus) får spilleren et mildere bakdekk-fall etter grensen (Sabel/Hammer snurret ellers rundt for en middels sjåfør)
 const CrU=isPl&&S.race&&!dm&&As.stabilitet!==false?Math.min(Cr,1.3+(W.stabCrCap!=null?W.stabCrCap:.24)):Cr;
 const px=B.getPosition().x,py=B.getPosition().y;let slipMax=0,spin=0,Mz=0;
 for(let i=0;i<4;i++){const front=i<2,lx=front?S.wbF:-S.wbR,side=(i&1)?1:-1,ly=side*tr2;
  const d=front?v.delta:0,cd=cos(d),sd=sin(d);
  const wvx=vx-w*ly,wvy=vy+w*lx,u=wvx*cd+wvy*sd,q=-wvx*sd+wvy*cd;
  let Fz=m*GR*(front?S.wF:1-S.wF)/2+(front?-longT:longT)-side*latT+dfz;Fz=Math.max(Fz,m*GR*.04);
  const off=v.wheelOff[i],flat=v.flat[i],mu=muBase*(off?.5:flat?.55:1)*(front?1:S.rg*rgK),Fmax=mu*Fz;
  let Fx=0,Fy=0,slip=0;
  const locked=(hand&&!front&&!dm)||v.wrecked||off;
  if(locked){const vs=hyp(u,q);
   if(vs>.3){const f=Fmax*(v.wrecked&&!off?.42:(S.hbMu||.78))/vs;Fx=-u*f;Fy=-q*f;slip=Math.min(1,vs/5)}
   else{Fx=clamp(-u*mS/DT*.5,-Fmax,Fmax);Fy=clamp(-q*mS/DT*.5,-Fmax,Fmax)}}
  else{let Fl=front?dF:dR;
   const ua=Math.max(abs(u),1.2),al=Math.atan2(q,ua);
   let Fy0=-sgn(al)*Fmax*Math.sin((front?1.3:CrU)*Math.atan(Bk*abs(al)));
   const kill=abs(q)*mS/DT*.55;if(abs(Fy0)>kill)Fy0=sgn(Fy0)*kill;
   // antispinn (FIKS2): holder igjen drivkraften så dekket beholder sidegrepet det trenger (friksjonssirkelen) – med mer moment spant bakhjulsbilene ellers ut av svingene
   const FmL=front&&Fl>0&&S.fwdT?Fmax*S.fwdT:Fmax; // FIKS3: forhjulstrekk får mer trekkgrep (S.fwdT) – ellers tapte hot hatchen 1–2 s på starten
   if(tcs){const cap=Math.max(FmL*.3,Math.sqrt(Math.max(0,FmL*FmL-Fy0*Fy0*.92))*.94);if(abs(Fl)>cap)Fl=sgn(Fl)*cap}
   if(brakeMax>0){let fb=brakeMax*(front?.62:.38)/2;fb=Math.min(fb,Fmax*.97);Fl+=-sgn(u)*Math.min(fb,abs(u)*mS/DT)}
   const rr=S.rr*Fz*v.surfRR*(flat?5:1);Fl+=-sgn(u)*Math.min(rr,abs(u)*mS/DT);
   if(abs(Fl)>FmL){const ex=clamp(abs(Fl)/FmL-1,0,1.5)/1.5;Fl=sgn(Fl)*FmL*(.9-.12*ex);Fy0*=S.race?(.66-.3*ex):.45;slip=Math.min(1,.45+ex*.5+abs(u)*.01);if(!front)spin=Math.max(spin,.35+ex*.65)}
   else{const rem=Math.sqrt(Math.max(0,Fmax*Fmax-Math.min(Fl*Fl,Fmax*Fmax*.9)));if(abs(Fy0)>rem)Fy0=sgn(Fy0)*rem}
   Fx=Fl;Fy=Fy0;const aa=abs(al);if(aa>.16)slip=Math.max(slip,Math.min(1,(aa-.16)*2.2)*Math.min(1,abs(u)/7))}
  v.wslip[i]=slip;if(slip>slipMax)slipMax=slip;
  const bx=Fx*cd-Fy*sd,by=Fx*sd+Fy*cd;Mz+=lx*by-ly*bx;
  tmpF.x=bx*c-by*s;tmpF.y=bx*s+by*c;tmpP.x=px+lx*c-ly*s;tmpP.y=py+lx*s+ly*c;B.applyForce(tmpF,tmpP,false)}
 v.slipMax=slipMax;v.slip=slipMax;
 // RESPONS: lavere effektiv giretreghet for dekkreftene (W.yawAgile 0,78 opp til 72 km/t, glir mot W.yawAgileHi 0,9 ved 144 km/t – roligere i høy fart) – bilen svinger kvikkere inn og retter seg raskere opp. Kollisjoner bruker fortsatt full treghet. Ikke i drift-modus (drift-assisten styrer giringen selv; ellers ble sladden vanskelig å holde).
 if(S.race&&!dm){const k0=W.yawAgile!=null?W.yawAgile:.78,kA=k0+(Math.max(k0,W.yawAgileHi!=null?W.yawAgileHi:.9)-k0)*clamp((sp-20)/20,0,1);if(kA<1&&kA>.3)B.applyTorque(Mz*(1/kA-1)*clamp((sp-2.5)/5,0,1)*clamp((.25-abs(v.drift))/.15,0,1),false)} // bare når bilen går rett vei (ikke i store sladder, f.eks. etter treff)
 // FIKS3: fartsfølelse – data til FX/render/lyd (se notes/race-api.md): vektoverføring, fjærende karosseri, glattet sladd, nitrorykk
 if(S.race){v.loadF=clamp(-v.ax/(GR*1.2),-1,1);v.loadL=clamp(v.ay/(GR*1.3),-1,1);
  const pT=clamp(-v.ax*.0042,-.055,.055),rT=clamp(v.ay*.0036,-.05,.05);v.pitchV=(v.pitchV||0)+((pT-(v.pitch||0))*90-(v.pitchV||0)*9)*DT;v.pitch=(v.pitch||0)+v.pitchV*DT;
  v.rollV=(v.rollV||0)+((rT-(v.roll||0))*110-(v.rollV||0)*11)*DT;v.roll=(v.roll||0)+v.rollV*DT;
  const sf=clamp(Math.max(slipMax*clamp(sp/8,0,1),v.wheelspin,(abs(v.drift)-.06)*3*clamp(sp/10,0,1)),0,1);v.slipFx=(v.slipFx||0)+(sf-(v.slipFx||0))*(sf>(v.slipFx||0)?.35:.08);
  if(v.boostKick>0)v.boostKick=Math.max(0,v.boostKick-DT*1.7)}
 const pws=v.wheelspin;v.wheelspin+=(spin-v.wheelspin)*(spin>v.wheelspin?.3:.08);
 if(S.race&&pws<.35&&v.wheelspin>=.35&&sp<14)W.event('burnout',v.x,v.y,20,{veh:v});
 // humpete underlag (krater, ruinhaug)
 if(v.surfBump>0&&sp>1.5&&Math.random()<.22){const J=m*v.surfBump*clamp(sp/15,.25,1)*.22;tmpF.x=rnd(-1,1)*J;tmpF.y=rnd(-1,1)*J;B.applyLinearImpulse(tmpF,B.getWorldPoint(PL.Vec2(rnd(-1,1),rnd(-.5,.5))),true);if(v.driver==='player'&&Math.random()<.35)E.shake(.035*v.surfBump)}
 // stabilitetshjelp (spiller): demper overdreven giring når håndbrekket ikke brukes. Racerbiler med drift-anlegg tillater mer sladd under gass.
 if(dm){const b=v.drift,ab=abs(b),va=Math.atan2(lv.y,lv.x),wv=v._pva!=null?E.angDiff(v._pva,va)/DT:0;v._pva=va;
  v.driftAng=(v.driftAng||0)+(ab-(v.driftAng||0))*.2;
  if(v.driftK>.2&&sp>5&&ab>.04){const sg=sgn(b),wdes=wv-(DTn.kb||3.2)*(dTgt*sg-b),tq=clamp((wdes-w)*(DTn.kw||7),-9,9)*B.getInertia()*v.driftK;B.applyTorque(tq,false);
   // carving: fartsvektoren følger bilens rotasjon litt (sladden går rundt svingen i stedet for rett ut)
   {const kc=(DTn.carve!=null?DTn.carve:.55)*v.driftK,lat=clamp(kc*(w-wv),-GR*.7/sp,GR*.7/sp)*m;tmpF.x=-lv.y*lat;tmpF.y=lv.x*lat;B.applyForceToCenter(tmpF,false)}
   // fartshold: drivkraft langs fartsretningen så sladden ikke dør (arkade)
   const push=(DTn.push!=null?DTn.push:4.2)*(1-.6*S.drive[1])*m*thr*v.driftK*clamp(ab/.25,0,1)*clamp(1-sp/(S.vmax*.7),0,1);if(push>0){tmpF.x=lv.x/sp*push;tmpF.y=lv.y/sp*push;B.applyForceToCenter(tmpF,false)}}}
 else{v._pva=null;v.driftAng=(v.driftAng||0)*.8}
 // FIKS2: AI-racere får samme stabilitetshjelp (bakhjulsbilene spant ellers ut i de store motorveisvingene); driftkongen får litt mer slark
 const aiSt=v.driver==='ai'&&S.race&&v.aiStab!==false;
 if((isPl&&As.stabilitet!==false||aiSt)&&!v.wrecked&&!dm){if(hand)v.handT=0;else v.handT=(v.handT||0)+DT;
  // FIKS3: AI-en «krabbet» ut av svingene med 4–8° sladd og full gass (antispinnen kuttet drivkraften så lenge bakdekkene gled) – lett vinkelretting når sladden er mer enn den trenger
  if(aiSt&&v.handT>.5&&sp>8&&v.gear>0&&!(v.racer&&v.racer.ST&&v.racer.ST.drift&&abs(v.drift)<.25)){const b=v.drift,ex=abs(b)-(W.aiSlipDb!=null?W.aiSlipDb:.045);if(ex>0)B.applyTorque(sgn(b)*Math.min(ex,.25)*B.getInertia()*(W.aiSlipK!=null?W.aiSlipK:9)/*RESPONS: 7→9*/*clamp(thr*1.5,.4,1),false)}
  // FIKS3: stabilitetshjelpen tillot opptil 0,6 rad/s ekstra giring på gass for bakhjulsbilene (Hammer/Sabel) – nå høyst W.stabDriftCap (0,22)·0,9
  if(v.handT>.8&&sp>4&&v.gear>0){let wt=vx*Math.tan(v.delta)/S.wb;const wl=S.mu*GR/sp*1.05;wt=clamp(wt,-wl,wl);const ex=w-wt,th=aiSt?.16+(v.racer&&v.racer.ST&&v.racer.ST.drift?(S.drift||0)*.5*thr:0):.22+(S.race?Math.min(S.drift||0,W.stabDriftCap!=null?W.stabDriftCap:.22)*.9*thr:0);if(abs(ex)>th){B.applyTorque(-sgn(ex)*Math.min(abs(ex)-th,1.5)*B.getInertia()*(S.race?5.5:7),false)}}}
}

/* ---------------- skade ---------------- */
function zoneOf(v,lx,ly){const fx=lx/(v.len/2),fy=ly/(v.wid/2);if(abs(fx)>abs(fy)*.75)return fx>0?'f':'b';return fy>0?'r':'l'}
function addDent(v,lx,ly,dv,nx,ny){ // nx,ny = lokal retning bulken presses (innover)
 const hx=v.len/2,hy=v.wid/2;lx=clamp(lx,-hx,hx);ly=clamp(ly,-hy,hy);
 const depth=Math.min(.7,.03*dv*dv/(4+dv)*2.2/v.spec.tough),r=.5+Math.min(1.3,dv*.07)*(v.len>7?1.4:1);if(depth<.025)return;
 for(const d of v.dents){if(hyp(d.x-lx,d.y-ly)<.5){d.depth=Math.min(.95,d.depth+depth*.7);d.r=Math.max(d.r,r);deformOutline(v);return}}
 if(v.dents.length>=16)v.dents.shift();v.dents.push({x:lx,y:ly,r,depth,nx,ny,seed:Math.random()});deformOutline(v)}
function tearWheel(v,i){if(v.wheelOff[i])return;v.wheelOff[i]=true;v.flat[i]=true;const wx=i<2?v.spec.wbF:-v.spec.wbR,wy=(i&1?1:-1)*(v.wid/2+.15),p=lw(v,wx,wy),sd=i&1?1:-1;
 spawnDebris(p.x,p.y,v.a,.68,.68,'#141414',{vx:v.lastV.x*.7-sin(v.a)*sd*rnd(2,5),vy:v.lastV.y*.7+cos(v.a)*sd*rnd(2,5),w:rnd(-12,12),mat:'metal',part:'wheel',flat:true,ld:.9});
 W.fx.sparks(p.x,p.y,0,0,12);if(W.sfx.play){W.sfx.play('clank',p.x,p.y);W.sfx.play('pop',p.x,p.y)}if(i<2)v.steerBias=clamp(v.steerBias+(i&1?-1:1)*.08,-.18,.18)}
VK.tearWheel=(v,i)=>tearWheel(v,i);
function hurtVeh(v,amount,info){if(v.wrecked||amount<=0)return;if(v.invulnT>0)return;const rs=raceSafe(v);
 if(rs&&(info.type==='explosion'||info.type==='fire'))amount=Math.min(amount,Math.max(0,v.hp-v.maxHp*.25));if(amount<=0)return;v.hp-=amount;
 const z=info.zone;if(z){v.zone[z]=Math.min(1,v.zone[z]+amount/v.maxHp*1.6)}
 v.engine=clamp(v.engine-amount/v.maxHp*(z==='f'?1.25:info.type==='explosion'||info.type==='fire'?.9:.35),0,1);if(v.spec.race&&v.hp>0)v.engine=Math.max(v.engine,.35);
 if(info.type==='explosion'&&amount>12){if(!rs)for(let i=0;i<4;i++)if(Math.random()<.4)v.flat[i]=true;breakLights(v,-1)}
 if(v.hp<=0){v.hp=0;v.engine=0;if(!v.burning)igniteVeh(v,rs?rnd(1.2,1.8):info.type==='explosion'?rnd(.6,1.6):rnd(4,7),true)}
 else if(v.engine<.08&&!v.burning&&!v.spec.race&&Math.random()<.5)igniteVeh(v,rnd(7,11))}
function breakLights(v,which){ // which: 0 FL,1 FR,2 BL,3 BR, -1 alle, 'f'/'b'
 const list=which===-1?[0,1,2,3]:which==='f'?[0,1]:which==='b'?[2,3]:[which];let any=false;
 for(const i of list)if(v.lightsOk[i]){v.lightsOk[i]=false;any=true;const lx=(i<2?1:-1)*v.len/2,ly=(i&1?1:-1)*v.wid*.35,p=lw(v,lx,ly);W.fx.glass(p.x,p.y,6)}
 if(any)W.sfx.glass(v.x,v.y)}
function lw(v,lx,ly){const c=cos(v.a),s=sin(v.a);return{x:v.x+lx*c-ly*s,y:v.y+lx*s+ly*c}}
function wl(v,x,y){const c=cos(v.a),s=sin(v.a),dx=x-v.x,dy=y-v.y;return{x:dx*c+dy*s,y:-dx*s+dy*c}}
function looseParts(v,z,dv){const P=v.parts,zd=v.zone[z];const drop=(key,lx,ly,w,h,col)=>{if(!P[key])return;P[key]=false;const p=lw(v,lx,ly);
  spawnDebris(p.x,p.y,v.a,w,h,col,{vx:v.lastV.x*.6+rnd(-3,3),vy:v.lastV.y*.6+rnd(-3,3),w:rnd(-6,6),mat:'metal',part:key,flat:true});if(W.sfx.play)W.sfx.play('clank',p.x,p.y)};
 const hx=v.len/2,hy=v.wid/2;
 if(z==='f'){if(zd>.32||dv>11)drop('bf',hx-.1,0,.35,v.wid*.95,'#2a2a2a');if(zd>.62||dv>17)drop('hood',hx-v.len*.18,0,v.len*.26,v.wid*.85,v.color)}
 if(z==='b'){if(zd>.35||dv>11)drop('bb',-hx+.1,0,.35,v.wid*.95,'#2a2a2a');if(zd>.7||dv>18)drop('trunk',-hx+v.len*.12,0,v.len*.18,v.wid*.85,v.color)}
 if(z==='l'&&(zd>.5||dv>14))drop('dl',0,-hy,v.len*.22,.14,v.color);
 if(z==='r'&&(zd>.5||dv>14))drop('dr',0,hy,v.len*.22,.14,v.color)}

/* Sentral krasjbehandling for ett kjøretøy i én kontakt */
function vehImpact(v,other,info,dir){ // dir: +1 hvis v er a
 const imp=info.imp;if(!v.body)return;const dv=imp/v.mass;
 const isPl=v===W.player.veh;
 // gnister / skraping
 const rv=hyp(info.rvx,info.rvy);
 if(info.timp>40&&rv>2.2&&other&&other.kind!=='person'&&other.kind!=='animal'){
  if(W.t-v.scrT>.05){v.scrT=W.t;const k=clamp(info.timp/(v.mass*.6),0,1)+clamp(rv/25,0,.6);W.fx.sparks(info.x,info.y,-info.rvx*dir,-info.rvy*dir,Math.round(2+k*6));
   if(W.t-(v._scrS||0)>.09){v._scrS=W.t;W.sfx.scrape(info.x,info.y,clamp(k,0,1))}
   if(rv>4)v.zone[info.timp>v.mass*.2?'l':'r']+=0;}}
 if(dv<1.1)return;
 const loc=wl(v,info.x,info.y),z=zoneOf(v,loc.x,loc.y);
 // normal inn mot bilen (lokal)
 let nx=-loc.x,ny=-loc.y;const nl=hyp(nx,ny)||1;nx/=nl;ny/=nl;
 const dmg=Math.pow(Math.max(0,dv-1.3),1.5)*.95/v.spec.tough*(other&&other.kind==='person'?.05:1)*(v.dmgMul||1)*(other&&other.soft!=null?other.soft:1);
 if(dmg>.3){hurtVeh(v,dmg,{zone:z,type:'crash',other});addDent(v,loc.x,loc.y,dv,nx,ny);v.hitT=W.t;
  if(z==='f'&&(dv>6||v.zone.f>.25))breakLights(v,loc.y<0?0:1);if(z==='b'&&(dv>6||v.zone.b>.25))breakLights(v,loc.y<0?2:3);
  if(dv>9&&(z==='f'||z==='b'))breakLights(v,z);
  looseParts(v,z,dv);
  // vinduer: sprekker og knust glass
  const gz=v.glass;if(gz){if(dv>7&&gz[z]<1)gz[z]=1;if((dv>13||v.zone[z]>.6)&&gz[z]<2){gz[z]=2;W.fx.glass(info.x,info.y,16);W.sfx.glass(info.x,info.y)}if(dv>20&&z!=='f'&&gz.f<1)gz.f=1}
  // skjev styring og punktering ved treff nær forhjul – hardt treff kan rive av hjulet
  for(let i=0;i<4;i++){const wx=i<2?v.spec.wbF:-v.spec.wbR,wy=(i&1?1:-1)*v.wid/2;if(hyp(loc.x-wx,loc.y-wy)<1.25){if(i<2&&dv>4)v.steerBias=clamp(v.steerBias+(i&1?-1:1)*Math.min(.06,dv*.004)*rnd(.5,1),-.12,.12);if(dv>8&&Math.random()<.45+dv*.02&&!v.flat[i]){v.flat[i]=true;if(W.sfx.play)W.sfx.play('pop',v.x,v.y)}
    if(dv>12&&!v.wheelOff[i]&&v.len<7&&v.type!=='traktor'&&Math.random()<(v.flat[i]?.35:.15)+dv*.012)tearWheel(v,i)}}
  if(dv>5)W.fx.debris(info.x,info.y,v.color,Math.round(clamp(dv/2,2,10)),.22);
  if(dv>7&&Math.random()<.5)W.fx.glass(info.x,info.y,Math.round(dv/2));
  if(v.spec.explosive&&dv>19&&!v.burning)igniteVeh(v,rnd(.3,.9));
  if(v.ai){v.ai.shockT=Math.max(v.ai.shockT||0,dv>4?rnd(1.6,3.2):.8);v.ai.hornWant=true}}
}
// krasjmateriale til lyden (P2): navn som LYD kjenner (bil, betong, dekk, gjerde, kjegle, glass, tre, metal, mur, soft)
const MATNO={concrete:'betong',stone:'betong',rubber:'dekk',plastic:'plast',wood:'tre',glass:'glass',metal:'metal',steel:'metal',flesh:'soft'};
function matOf(e){if(!e)return 'betong';const k=e.kind;
 if(k==='car')return 'bil';
 if(k==='barrier')return e.bk||(e.type==='kjegle'?'kjegle':e.type==='dekk'?'dekk':MATNO[e.mat]||'betong');
 if(k==='raceprop')return e.type==='kjegle'?'kjegle':e.type==='dekk'?'dekk':e.type==='betong'?'betong':e.type==='hoy'?'soft':'metal';
 if(k==='building')return e.T&&e.T.weak?'tre':e.round||e.type==='tank'?'metal':'betong';
 if(k==='prop')return e.type==='gjerde'?'gjerde':e.type==='soppel'?'plast':MATNO[e.mat]||'metal';
 if(k==='wall'||k==='wallblk')return 'mur';
 if(k==='rail'||k==='railblk')return 'gjerde';
 if(k==='rubble')return 'betong';
 if(k==='person'||k==='animal')return 'soft';
 return MATNO[e.mat]||'betong'}
VK.matOf=matOf;

function onContact(info){if(info.sensor)return;const A=info.a,B=info.b;const va=A&&A.kind==='car'?A:null,vb=B&&B.kind==='car'?B:null;
 if(!va&&!vb){propContact(info);return}
 if(va)vehImpact(va,B,info,1);if(vb)vehImpact(vb,A,info,-1);
 const imp=info.imp,mv=Math.min(va?va.mass:1e9,vb?vb.mass:1e9),dv=imp/mv;
 // lyd + rist + hendelse (én gang per kontakt)
 if(dv>1.4){const key=(va?va.id:0)+'_'+(vb?vb.id:0)+'_'+(A&&A.id!=null?A.id:'')+(B&&B.id!=null?B.id:'');const last=VK.sndT[key]||0;
  if(W.t-last>.14){VK.sndT[key]=W.t;const other=va?B:A;W.sfx.crash(imp,info.x,info.y,va&&vb?'bil':matOf(other));
   const plInv=isPlayerEnt(va)||isPlayerEnt(vb)||isPlayerEnt(A)||isPlayerEnt(B);
   if(plInv){E.shake(clamp(dv/22,.08,.65));if(dv>9){E.stop(Math.min(.09,dv*.004));E.vib(Math.min(120,dv*6))}}
   else{const d=hyp(info.x-W.player.x,info.y-W.player.y);if(d<30&&dv>6)E.shake(clamp(dv/60*(1-d/30),0,.25))}
   if(dv>3)W.event('crash',info.x,info.y,clamp(8+dv*2,10,50),{imp,ent:va||vb,other:va?B:A})}
  VK.sndCount=(VK.sndCount||0)+1;if(VK.sndCount>400){VK.sndT={};VK.sndCount=0}}
 // bygninger
 const bl=A&&A.kind==='building'?A:B&&B.kind==='building'?B:null,car=va||vb;
 if(bl&&car&&dv>3.5&&!W.DS){const ke=.5*car.mass*dv*dv;W.damageBuilding(bl,ke/4500,info.x,info.y)}
 // rekvisitter
 const pr=A&&A.kind==='prop'?A:B&&B.kind==='prop'?B:null;if(pr)propHit(pr,info,car||null)}

function propContact(info){const A=info.a,B=info.b;if(A&&A.kind==='prop')propHit(A,info,null);if(B&&B.kind==='prop')propHit(B,info,null)}

/* ---------------- brann i kjøretøy, eksplosjon, vrak ---------------- */
function igniteVeh(v,fuse,own){if(raceSafe(v)&&!own)return;if(v.wrecked){if(!v.burning){v.burning=true;v.burnT=0;v.fuse=1e9;v.wreckFire=rnd(12,25)}return}
 if(v.burning){v.fuse=Math.min(v.fuse,v.burnT+fuse);return}
 v.burning=true;v.burnT=0;v.fuse=fuse*(v.spec.explosive?.7:1);
 W.event('fire',v.x,v.y,25,{ent:v});
 if(v===W.player.veh&&!v.spec.race)W.toast('Bilen brenner – kom deg ut! (INN/UT)','#ff8a5a')}
function explodeVeh(v){if(v.wrecked)return;v.wrecked=true;v.burning=true;v.burnT=0;v.fuse=1e9;v.wreckFire=rnd(14,26);v.hp=0;v.engine=0;v.siren=false;
 for(let i=0;i<4;i++)v.flat[i]=Math.random()<.7;breakLights(v,-1);
 const P=v.parts;for(const k of['hood','dl','dr','trunk','bf','bb'])if(P[k]&&Math.random()<.65){const z=k==='hood'||k==='bf'?'f':k==='dl'?'l':k==='dr'?'r':'b';v.zone[z]=1;looseParts(v,z,30)}
 for(let i=0;i<5;i++){const a=Math.random()*TAU,r=rnd(0,v.len*.4);addDent(v,cos(a)*r,sin(a)*r*.4,14,-cos(a),-sin(a))}
 if(v.glass)for(const k in v.glass)v.glass[k]=2;if(v.len<7&&v.type!=='traktor'){for(let i=0;i<4;i++)if(Math.random()<.3)tearWheel(v,i)}
 if(v.ai)v.ai=null;const wasPl=v===W.player.veh&&W.player.mode==='car';
 if(v.driver&&v.driver!=='player'&&typeof v.driver==='object'&&v.driver.hurt){try{v.driver.hurt(60,{type:'explosion'})}catch(e){}}
 if(v.driver!=='player')v.driver=null;
 if(v.body)v.body.applyLinearImpulse(PL.Vec2(rnd(-1,1)*v.mass*1.5,rnd(-1,1)*v.mass*1.5),v.body.getWorldPoint(PL.Vec2(rnd(-1,1),rnd(-.5,.5))),true);
 W.explode(v.x,v.y,raceSafe(v)?.6:v.spec.boom*(v.cargo&&v.cargo.item==='drivstoff'?1.3:1),v);
 if(v.spec.explosive||(v.cargo&&v.cargo.item==='drivstoff')){for(let i=0;i<3;i++)W.ignite({x:v.x+rnd(-6,6),y:v.y+rnd(-6,6)},1.4)}
 W.event('wrecked',v.x,v.y,40,{veh:v});
 if(wasPl&&!v.spec.race){W.playerDown&&W.playerDown('eksplosjon')}}

/* ---------------- ruter ---------------- */
function laneSeg(pts,ax,ay,bx,by,stopNode,skipStart){const dx=bx-ax,dy=by-ay,l=hyp(dx,dy)||1,ux=dx/l,uy=dy/l,rx=-uy,ry=ux,off=W.LANE,ins=W.RW/2+1.2;
 if(!skipStart)pts.push({x:ax+ux*ins+rx*off,y:ay+uy*ins+ry*off});pts.push({x:bx-ux*ins+rx*off,y:by-uy*ins+ry*off,stop:stopNode})}
function astarNoU(start,ban,goal){const N=W.nodes,open=[start],came=new Map(),g=new Map(),f=new Map(),h=a=>abs(N[a].x-N[goal].x)+abs(N[a].y-N[goal].y);g.set(start,0);f.set(start,h(start));
 while(open.length){let bi=0;for(let i=1;i<open.length;i++)if(f.get(open[i])<f.get(open[bi]))bi=i;const cur=open.splice(bi,1)[0];if(cur===goal){const p=[cur];let c=cur;while(came.has(c)){c=came.get(c);p.unshift(c)}return p}
  for(const nb of N[cur].nb){if(cur===start&&nb===ban)continue;if(W.blockedEdges&&W.blockedEdges.has(cur+'-'+nb))continue;const tg=g.get(cur)+W.B+Math.random()*8;if(!g.has(nb)||tg<g.get(nb)){came.set(nb,cur);g.set(nb,tg);f.set(nb,tg+h(nb));if(!open.includes(nb))open.push(nb)}}}
 return W.astar(start,goal)}
function startNodes(x0,y0,a0){const fx=cos(a0),fy=sin(a0),B=W.B,N=W.N;let st,ot;
 if(abs(fx)>=abs(fy)){const j=clamp(Math.round(y0/B),0,N);let i=fx>0?Math.floor(x0/B+.1)+1:Math.ceil(x0/B-.1)-1;if(i<0||i>N)return null;const io=i+(fx>0?-1:1);if(io<0||io>N)return null;st=W.nodes[j*(N+1)+i];ot=W.nodes[j*(N+1)+io]}
 else{const i=clamp(Math.round(x0/B),0,N);let j=fy>0?Math.floor(y0/B+.1)+1:Math.ceil(y0/B-.1)-1;if(j<0||j>N)return null;const jo=j+(fy>0?-1:1);if(jo<0||jo>N)return null;st=W.nodes[j*(N+1)+i];ot=W.nodes[jo*(N+1)+i]}
 return[st,ot]}
function buildRoute(x0,y0,a0,x1,y1){
 try{const sn=startNodes(x0,y0,a0);if(!sn)return W.roadRoute(x0,y0,x1,y1);const st=sn[0],other=sn[1],e=W.nearestRoad(x1,y1),fx=cos(a0),fy=sin(a0),B=W.B;
  const pts=[{x:x0,y:y0}];
  // målet ligger på samme veistykke, foran oss
  const sameSeg=(e.a===st&&e.b===other)||(e.a===other&&e.b===st);
  if(sameSeg&&((x1-x0)*fx+(y1-y0)*fy)>4){
   const dx=st.x-other.x,dy=st.y-other.y,l=hyp(dx,dy)||1,ux=dx/l,uy=dy/l,t=(x1-other.x)*ux+(y1-other.y)*uy;
   if(t<l-W.RW/2-1){pts.push({x:other.x+ux*(t-3)-uy*W.LANE,y:other.y+uy*(t-3)+ux*W.LANE});pts.push({x:x1,y:y1,end:true});return{nodes:[],pts}}}
  let best=null;for(const en of[e.a,e.b]){const p=astarNoU(st.id,other.id,en.id),L=p.length*B+hyp(en.x-x1,en.y-y1)*1.5;if(!best||L<best.L)best={p,L}}
  const nodes=best.p;
  laneSeg(pts,other.x,other.y,st.x,st.y,st.signal?st.id:null,true);
  for(let i=0;i<nodes.length-1;i++){const a=W.nodes[nodes[i]],b=W.nodes[nodes[i+1]];laneSeg(pts,a.x,a.y,b.x,b.y,b.signal?b.id:null)}
  const last=W.nodes[nodes[nodes.length-1]],dx=x1-last.x,dy=y1-last.y,l=hyp(dx,dy)||1;
  if(l>W.RW){const ux=dx/l,uy=dy/l;pts.push({x:last.x+ux*(W.RW/2+1.2)-uy*W.LANE,y:last.y+uy*(W.RW/2+1.2)+ux*W.LANE})}
  pts.push({x:x1,y:y1,end:true});
  // fjern punkt nr. 1 hvis det ligger bak oss (vi er allerede i krysset)
  if(pts.length>2){const p=pts[1];if((p.x-x0)*fx+(p.y-y0)*fy<-1)pts.splice(1,1)}
  return{nodes,pts}}catch(err){return W.roadRoute(x0,y0,x1,y1)}}

function aiGoTo(v,tx,ty,o,cb){if(!v.body||v.wrecked||v.driver==='player')return null;if(!v.driver)v.driver='ai';
 const r=buildRoute(v.x,v.y,v.body.getAngle(),tx,ty);
 v.ai={route:r,i:1,tx,ty,opts:o,cb:cb||null,cruise:o.speed||cruiseFor(v),shockT:0,stuckT:0,revT:0,revSteer:0,hornT:rnd(0,2),blockT:0,passT:0,yieldT:0,cautionT:0,lat:clamp(2.75-v.wid/2-W.LANE,-1.1,-.35),reason:'',plan:Math.random()*.1,arrived:false,waitT:0};
 if(o.siren&&(v.type==='politibil'||v.type==='ambulanse'||v.type==='brannbil'))v.siren=true;
 return v.ai}
function cruiseFor(v){const k=W.blockAt(v.x,v.y),d=k?k.d:'res';let c=d==='farm'||d==='forest'?17:d==='industry'?14:13.5;if(v.type==='traktor')c=10;if(v.spec.vmax<30)c=Math.min(c,12.5);return c*rnd(.92,1.1)}

/* hvor langt frem langs ruten fra bilens projeksjon */
function routeTarget(P,i,x,y,L,out){let ax=P[i-1].x,ay=P[i-1].y,bx=P[i].x,by=P[i].y;let dx=bx-ax,dy=by-ay,l=hyp(dx,dy)||1;
 let t=clamp(((x-ax)*dx+(y-ay)*dy)/(l*l),0,1),cx=ax+dx*t,cy=ay+dy*t,rem=L,k=i,ux=dx/l,uy=dy/l;
 let seg=hyp(bx-cx,by-cy);
 while(rem>seg&&k<P.length-1){rem-=seg;cx=P[k].x;cy=P[k].y;k++;bx=P[k].x;by=P[k].y;dx=bx-cx;dy=by-cy;seg=hyp(dx,dy)||1;ux=dx/seg;uy=dy/seg}
 if(rem>seg)rem=seg;out.x=cx+ux*rem;out.y=cy+uy*rem;out.ux=ux;out.uy=uy;out.k=k;return out}
const RT={x:0,y:0,ux:1,uy:0,k:0};
const OBK=['car','person','animal'];
function halfExt(e,fx,fy){ // halv utstrekning til e langs (fx,fy) og på tvers
 if(e.kind!=='car')return[.45,.45];const c=cos(e.a),s=sin(e.a),dl=abs(c*fx+s*fy),dt=abs(-s*fx+c*fy);return[e.len/2*dl+e.wid/2*dt,e.len/2*dt+e.wid/2*dl]}

function aiUpdate(v,dt){const ai=v.ai;if(!ai)return;
 if(v.wrecked||!v.body||v.driver==='player'||!v.driver){v.ai=null;return}
 for(const k of['shockT','passT','yieldT','cautionT','revT','hornT'])if(ai[k]>0)ai[k]-=dt;
 const ct=v.ctrl,a=v.body.getAngle(),fx=cos(a),fy=sin(a),lv=v.body.getLinearVelocity(),spd=hyp(lv.x,lv.y),vf=lv.x*fx+lv.y*fy;
 if(!ai.route){ct.throttle=0;ct.brake=0;ct.steer=0;ct.hand=true;return}
 const P=ai.route.pts;
 // rygging når den har satt seg fast
 if(ai.revT>0){ct.throttle=0;ct.brake=1;ct.hand=false;ct.steer=ai.revSteer;if(ai.revT<=dt){ai.stuckT=0;const r=buildRoute(v.x,v.y,a,ai.tx,ai.ty);ai.route=r;ai.i=1}return}
 while(ai.i<P.length-1){const p=P[ai.i],q=P[ai.i-1],dx=p.x-q.x,dy=p.y-q.y,l=hyp(dx,dy)||1,pr=((v.x-p.x)*dx+(v.y-p.y)*dy)/l;
  let need=-2.2;if(p.stop!=null){const ax=abs(dx)>abs(dy)?'ew':'ns',sg=W.signal(p.stop,ax);need=(sg==='r'&&!v.siren)?1.6:-.3}
  if(pr>need||(p.stop==null&&hyp(v.x-p.x,v.y-p.y)<2.6))ai.i++;else break}
 const last=P[P.length-1],dEnd=hyp(v.x-last.x,v.y-last.y);
 if(ai.i>=P.length-1&&dEnd<(ai.opts.tol||3.2)&&spd<2.2){ai.route=null;ai.arrived=true;ct.throttle=0;ct.brake=0;ct.hand=true;if(!ai.opts.keepSiren)v.siren=false;const cb=ai.cb;ai.cb=null;if(cb)try{cb(v)}catch(e){console.error(e)}return}
 // planlegging ~30 Hz (forskjøvet)
 ai.plan-=dt;
 if(ai.plan<=0){ai.plan=.033+(camDist(v.x,v.y)>110?.08:0);aiPlan(v,ai,P,a,fx,fy,spd,vf,dEnd)}
 // styring: «pure pursuit» mot et punkt foran på ruten
 const Ld=clamp(3.2+spd*.5,4,15);routeTarget(P,Math.max(1,ai.i),v.x,v.y,Ld,RT);
 const lat=ai.passT>0?-3.9:ai.yieldT>0?1.25:ai.lat;ai.curLat=E.lerp(ai.curLat||lat,lat,.06);
 const tx=RT.x-RT.uy*ai.curLat,ty=RT.y+RT.ux*ai.curLat;
 const dx=tx-v.x,dy=ty-v.y,lx=dx*fx+dy*fy,ly=-dx*fy+dy*fx,al=Math.atan2(ly,lx);
 const del=Math.atan(2*v.spec.wb*Math.sin(al)/Math.max(Ld,hyp(lx,ly)));
 ct.steer=clamp(del/v.spec.steer,-1,1);
 // fart
 const vt=ai.vt||0;
 if(vt<.35&&spd<.9){ct.throttle=0;ct.brake=0;ct.hand=true}
 else{ct.hand=false;const err=vt-vf;if(err>0){ct.throttle=clamp(err*.45+.12,0,1);ct.brake=0}else if(err<-.6){ct.throttle=0;ct.brake=clamp(-err*.28,0,1);if(vf<.7)ct.brake=0}else{ct.throttle=.04;ct.brake=0}}
 // sitter fast?
 if(vt>2&&spd<.45&&ai.reason!=='light'&&ai.reason!=='obstacle'&&ai.shockT<=0){ai.stuckT+=dt;if(ai.stuckT>1.8){ai.revT=1.5;ai.revSteer=-sgn(al)||1;ai.stuckT=0}}else ai.stuckT=Math.max(0,ai.stuckT-dt*.5);
 if(ai.reason==='obstacle'&&spd<1){ai.blockT+=dt}else ai.blockT=Math.max(0,ai.blockT-dt*2);
 if(ai.blockT>2.6&&ai.hornT<=0&&ai.obst&&(ai.obst.kind==='car'||ai.obst.kind==='person')){honk(v);ai.hornT=rnd(4,8)}
 if(ai.hornWant&&ai.shockT<1&&ai.hornT<=0){ai.hornWant=false;honk(v);ai.hornT=rnd(3,6)}
 if(ai.passT<=0&&ai.blockT>(v.siren?1.2:ai.obst&&ai.obst.kind==='car'&&!ai.obst.ai&&ai.obst!==W.player.veh?2.5:9)&&ai.obst&&ai.obst.kind==='car'&&ai.obst.speed()<.6&&(v.siren||oncomingClear(v,45))){ai.passT=v.siren?3.5:4.5;ai.blockT=0}
 if(ai.blockT>14&&ai.obst&&ai.obst.kind==='car'){ai.revT=1.6;ai.revSteer=1;ai.blockT=0}
}
function leftConflict(v,n,a1){if(!n)return false;const fx=cos(a1),fy=sin(a1);
 for(const e of W.near(n.x,n.y,34,['car'])){if(e===v||!e.body)continue;const ev=e.body.getLinearVelocity(),es=hyp(ev.x,ev.y);if(es<1.5)continue;
  if((ev.x*fx+ev.y*fy)/es>-.75)continue; // ikke møtende
  const dx=e.x-n.x,dy=e.y-n.y,along=dx*fx+dy*fy;if(along<-3)continue; // har allerede passert krysset
  const tt=Math.max(0,along)/es;if(tt<4.5)return true}return false}
function oncomingClear(v,range){const a=v.a,fx=cos(a),fy=sin(a);
 for(const e of W.near(v.x+fx*range/2,v.y+fy*range/2,range/2+6,['car','person'])){if(e===v)continue;const dx=e.x-v.x,dy=e.y-v.y,lx=dx*fx+dy*fy,ly=-dx*fy+dy*fx;if(lx<-2||lx>range||ly>-.8||ly<-7.5)continue;
  if(e.kind==='person')return false;const ev=e.body?e.body.getLinearVelocity():{x:0,y:0},along=ev.x*fx+ev.y*fy;if(along<1&&lx<range*.7)return false;if(along< -1)return false}return true}
function honk(v){W.sfx.horn(v);W.event('horn',v.x,v.y,25,{ent:v})}

function aiPlan(v,ai,P,a,fx,fy,spd,vf,dEnd){let vt=ai.cruise*(v.siren?1.5:1);ai.reason='';ai.obst=null;
 const siren=v.siren,dec=v.mass>5000?2.4:3.3;
 // svinger, lys og slutt
 let d=hyp(P[ai.i].x-v.x,P[ai.i].y-v.y);
 for(let k=ai.i;k<P.length&&d<70;k++){const p=P[k];
  if(k>0&&k<P.length-1){const q=P[k-1],n=P[k+1],a1=Math.atan2(p.y-q.y,p.x-q.x),a2=Math.atan2(n.y-p.y,n.x-p.x),th=abs(E.angDiff(a1,a2));
   if(th>.3){const vc=th>2.3?3:th>1?(E.angDiff(a1,a2)<0?7:6):10;const al=Math.sqrt(vc*vc+2*dec*Math.max(0,d-1));if(al<vt)vt=al}}
  if(p.stop!=null&&k>0){const q=P[k-1],ax=abs(p.x-q.x)>abs(p.y-q.y)?'ew':'ns',sg=W.signal(p.stop,ax);
   if(sg==='r'||(sg==='y'&&d>spd*spd/(2*4.2)+2.5)){if(siren){const al=Math.sqrt(81+2*dec*Math.max(0,d-3));if(al<vt)vt=al}else{const dd=d-(v.len>7?2:1.4),al=dd<.4?0:Math.sqrt(2*dec*dd);if(al<vt){vt=al;ai.reason='light'}}}
   else if(!siren&&d<26&&k+2<P.length){const q2=P[k+1],q3=P[k+2],a1=Math.atan2(p.y-q.y,p.x-q.x),a2=Math.atan2(q3.y-q2.y,q3.x-q2.x),turn=E.angDiff(a1,a2);
    if(turn<-.6&&turn>-2.4&&leftConflict(v,W.nodes[p.stop],a1)){const dd=d-1.2,al=dd<.4?0:Math.sqrt(2*dec*dd);if(al<vt){vt=al;ai.reason='yield'}}}
   if(ai.reason==='light'||ai.reason==='yield')ai.lightT=W.t}
  if(k===P.length-1){const al=Math.sqrt(2*2.4*Math.max(0,dEnd-.6))+.3;if(al<vt)vt=al}
  if(k+1<P.length)d+=hyp(P[k+1].x-p.x,P[k+1].y-p.y)}
 // hindringer foran
 const look=7+spd*1.7,lc=Math.min(look,40);
 // se i retning av ruta (litt mot pursuit-retning ved sving)
 routeTarget(P,Math.max(1,ai.i),v.x,v.y,6,RT);let hx=RT.x-v.x,hy=RT.y-v.y,hl=hyp(hx,hy);
 let gx=fx,gy=fy;if(hl>1&&vf>-.5){hx/=hl;hy/=hl;gx=fx*.5+hx*.5;gy=fy*.5+hy*.5;const gl=hyp(gx,gy);gx/=gl;gy/=gl}
 let win=0;if(ai.passT>0||ai.yieldT>0){gx=RT.ux;gy=RT.uy;const off=(v.x-RT.x)*(-RT.uy)+(v.y-RT.y)*RT.ux;win=(ai.passT>0?-3.9:1.25)-off;win=clamp(win,-4.2,1.5)}
 const C=W.near(v.x+gx*lc/2,v.y+gy*lc/2,lc/2+5,OBK);
 for(const e of C){if(e===v||e._dead)continue;const dx=e.x-v.x,dy=e.y-v.y,lx=dx*gx+dy*gy;if(lx<=0||lx>lc+4)continue;const ly=-dx*gy+dy*gx;
  const ext=halfExt(e,gx,gy),lim=v.wid/2+ext[1]+(e.kind==='car'?(e.parked&&!e.driver?-.05:.1):.35);if(abs(ly-win)>lim)continue;
  if(e.kind==='car'&&e.ai&&e.ai.obst===v&&v.id>e.id&&e.speed()<1.2){ai.prio=true;continue}
  if(e.kind==='person'&&e.injured===false&&e.state==='walk'&&abs(ly)>lim*.8)continue;
  const gap=lx-v.len/2-ext[0];let ov=0;if(e.kind==='car'&&e.body){const ev=e.body.getLinearVelocity();ov=Math.max(0,ev.x*gx+ev.y*gy)}
  const safe=e.kind==='car'?2.2+spd*.25:3.5;const dd=gap-safe;const al=dd<=0?0:Math.sqrt(ov*ov+2*4.5*dd);
  if(al<vt){vt=al;ai.reason='obstacle';ai.obst=e}}
 // vann foran (kollapset bro, elvebredd): stopp i tide
 if(W.river&&v.y>W.river.y0-70&&v.y<W.river.y1+70&&W.groundAt(v.x,v.y)!=='water'){for(const dd of[4,9,16,26]){if(dd>look+6)break;const wx=v.x+fx*(dd+v.len/2),wy=v.y+fy*(dd+v.len/2);if(W.groundAt(wx,wy)==='water'){const al=Math.sqrt(2*dec*Math.max(0,dd-1.5));if(al<vt){vt=al;ai.reason='obstacle';ai.obst=null;ai.waterT=W.t}break}}}
 if(ai.reason!=='light'&&ai.lightT&&W.t-ai.lightT<.1+(ai.goDelay||(ai.goDelay=rnd(.5,1.2)))&&spd<1){vt=0;ai.reason='light'}else if(ai.reason!=='light')ai.goDelay=0;
 if(ai.passT>0&&!v.siren&&!oncomingClear(v,22)){ai.passT=0;if(vt>2)vt=2}
 if(ai.prio&&vt>3)vt=3;ai.prio=false;if(ai.shockT>0)vt=0;if(ai.cautionT>0&&vt>4)vt=4;if(ai.yieldT>0&&vt>3.5)vt=3.5;if(ai.passT>0&&vt>9)vt=9;
 if(vt>ai.cruise*(siren?1.5:1))vt=ai.cruise*(siren?1.5:1);
 ai.vt=Math.min(vt,v.spec.vmax*.8);
 // vike for utrykning og reagere på krasj (sjeldnere)
 ai.slow=(ai.slow||0)-.033;if(ai.slow<=0){ai.slow=.5;
  if(!siren){for(const e of W.near(v.x,v.y,38,['car'])){if(e===v||!e.siren)continue;const dx=e.x-v.x,dy=e.y-v.y,lx=dx*fx+dy*fy;if(lx<-2&&abs(-dx*fy+dy*fx)<7){ai.yieldT=2.5;break}}}
  for(const ev of W.events){if(ev.type!=='crash'&&ev.type!=='explosion')continue;if(W.t-ev.t>.6||ev.ent===v)continue;const dx=ev.x-v.x,dy=ev.y-v.y,dd=hyp(dx,dy);if(dd<(ev.type==='explosion'?45:22)&&dx*fx+dy*fy>-3){ai.cautionT=rnd(2,4);if(ev.type==='explosion'&&dd<25)ai.shockT=rnd(1,2.5);if(Math.random()<.3)ai.hornWant=true}}}}

/* ---------------- trafikk ---------------- */
const TRAF_TYPES={res:[['personbil',70],['varebil',12],['sportsbil',6],['buss',5],['lastebil',4],['politibil',2],['tankbil',1]],
 downtown:[['personbil',60],['varebil',10],['sportsbil',10],['buss',10],['politibil',4],['lastebil',4],['ambulanse',1],['tankbil',1]],
 industry:[['personbil',35],['varebil',20],['lastebil',30],['tankbil',10],['buss',3]],
 farm:[['personbil',45],['traktor',30],['varebil',10],['lastebil',10]],forest:[['personbil',60],['traktor',10],['lastebil',15],['varebil',15]],park:[['personbil',75],['buss',10],['sportsbil',10],['varebil',5]]};
function pickW(list){let s=0;for(const x of list)s+=x[1];let r=Math.random()*s;for(const x of list){r-=x[1];if(r<=0)return x[0]}return list[0][0]}
function randomRoadPoint(cx,cy,rmin,rmax){for(let tries=0;tries<12;tries++){const ang=Math.random()*TAU,r=rnd(rmin,rmax),x=clamp(cx+cos(ang)*r,0,W.SIZE),y=clamp(cy+sin(ang)*r,0,W.SIZE);
  const nr=W.nearestRoad(x,y);if(!nr||nr.a===nr.b)continue;if(W.blockedEdges&&W.blockedEdges.has(nr.a.id+'-'+nr.b.id))continue;const A=nr.a,B=nr.b,t=rnd(.22,.78),dir=Math.random()<.5;const sx=dir?A:B,ex=dir?B:A;const dx=ex.x-sx.x,dy=ex.y-sx.y,l=hyp(dx,dy)||1,ux=dx/l,uy=dy/l;
  return{x:sx.x+dx*t-uy*W.LANE,y:sx.y+dy*t+ux*W.LANE,a:Math.atan2(uy,ux)}}return null}
VK.spawnedNow=[];
function spawnTraffic(initial){const P=W.player;const p=randomRoadPoint(P.x,P.y,initial?28:90,initial?165:175);if(!p)return null;
 const dp=hyp(p.x-P.x,p.y-P.y);if(dp<(initial?25:80))return null;if(!initial&&W.inView(p.x,p.y,10))return null;
 if(W.near(p.x,p.y,13,['car']).length)return null;for(const q of VK.spawnedNow)if(hyp(q.x-p.x,q.y-p.y)<14)return null;
 const k=W.blockAt(p.x,p.y)||W.blocks[0],type=pickW(TRAF_TYPES[k.d]||TRAF_TYPES.res);
 const v=W.spawnVehicle(type,p.x,p.y,p.a,{ai:true,traffic:true});v.traffic=true;
 if(type==='lastebil'&&Math.random()<.7)v.cargo={item:W.pick(['stål','malm','korn','varer','mat']),qty:Math.round(rnd(10,v.cap))};
 if(type==='tankbil')v.cargo={item:'drivstoff',qty:Math.round(rnd(15,v.cap))};updateCargoMass(v);
 const sp=v.spec.vmax*.3;v.body.setLinearVelocity(PL.Vec2(cos(p.a)*Math.min(sp,initial?8:11),sin(p.a)*Math.min(sp,initial?8:11)));
 trafficNewDest(v);VK.spawnedNow.push(p);return v}
function trafficNewDest(v){const d=randomRoadPoint(v.x,v.y,140,420)||randomRoadPoint(W.SIZE/2,W.SIZE/2,0,300);if(!d){v.ai=null;return}
 aiGoTo(v,d.x,d.y,{},trafficNewDest)}
function trafficUpdate(dt){VK.trafT-=dt;if(VK.trafT>0)return;VK.trafT=.45;VK.spawnedNow.length=0;const P=W.player;
 if(W.trafficOff){for(const v of W.vehicles)if(v.traffic&&!v.racer&&v.driver!=='player')W.remove(v);return}
 const day=W.daylight(),h=W.clock%24,rush=(h>7&&h<9.5)||(h>15&&h<17.5)?1.2:1,target=Math.round((VK.trafficTarget!=null?VK.trafficTarget:(13+12*day)*rush));
 let n=0;for(const v of W.vehicles){if(!v.traffic)continue;
  const d=hyp(v.x-P.x,v.y-P.y);
  if(d>215&&!W.inView(v.x,v.y,15)&&v.driver!=='player'){W.remove(v);continue}
  if(v.driver==='ai'&&!v.wrecked){n++;if(!v.ai)trafficNewDest(v)}}
 for(let i=0;i<3&&n<target;i++){if(spawnTraffic(VK.initial))n++}}

/* ---------------- parkerte biler ---------------- */
function genParking(){const R=E.seed(4711),spots=[];const P0={x:W.player.x,y:W.player.y};
 for(const k of W.blocks){if(k.special==='sykehus'||k.special==='brann'||k.special==='politi'||k.d==='forest'||k.d==='farm'||k.d==='park')continue;const pr=k.d==='downtown'?.32:k.d==='industry'?.12:.22;
  const o=.95,sides=[[k.x0,k.y0-o,k.x1,k.y0-o,0],[k.x1,k.y1+o,k.x0,k.y1+o,Math.PI],[k.x0-o,k.y1,k.x0-o,k.y0,-Math.PI/2],[k.x1+o,k.y0,k.x1+o,k.y1,Math.PI/2]];
  for(const [ax,ay,bx,by,ang] of sides){const L=hyp(bx-ax,by-ay);for(let s=11;s<L-11;s+=6.6){if(R()>pr)continue;const t=s/L,x=E.lerp(ax,bx,t),y=E.lerp(ay,by,t);
    if(hyp(x-P0.x,y-P0.y)<40)continue;let bad=false;for(const b of W.buildings){if(b.dock&&hyp(b.dock.x-x,b.dock.y-y)<9){bad=true;break}}if(bad)continue;
    for(const sp of W.propSpots){if((sp.type==='hydrant')&&hyp(sp.x-x,sp.y-y)<3.5){bad=true;break}}if(bad)continue;
    const r=R(),type=r<.1?'varebil':r<.14&&k.d!=='industry'?'sportsbil':k.d==='industry'&&r<.3?'lastebil':'personbil';
    spots.push({x,y,a:ang,type,col:null,veh:null,gone:false,seed:R()})}}}
 VK.parkSpots=spots}
function parkingUpdate(){const P=W.player;let active=0;
 if(W.trafficOff){for(const s of VK.parkSpots){if(s.veh){if(!s.veh.driver)W.remove(s.veh);s.veh=null}}return}
 for(const s of VK.parkSpots){if(s.veh){const v=s.veh;
   if(v._dead||v.driver||v.wrecked||hyp(v.x-s.x,v.y-s.y)>1.2||v.hp<v.maxHp){if(v._dead){s.veh=null;s.gone=true}else{s.gone=true;s.veh=null;v.parkSpot=null;v.abandoned=true}continue}
   active++;if(hyp(s.x-P.x,s.y-P.y)>150&&!W.inView(s.x,s.y,6)){W.remove(v);s.veh=null}}}
 for(const s of VK.parkSpots){if(s.veh||s.gone||active>=32)continue;const d=hyp(s.x-P.x,s.y-P.y);if(d>110)continue;if(d<20&&W.inView(s.x,s.y,4)&&VK.lodInit)continue;
  if(W.near(s.x,s.y,3.5,['car','person']).length)continue;
  const S=SPEC[s.type];if(!s.col)s.col=S.cols[Math.floor(s.seed*S.cols.length)];
  const v=W.spawnVehicle(s.type,s.x,s.y,s.a,{color:s.col,parked:true});v.parkSpot=s;v.parked=true;v.fuel=v.maxFuel*(.3+s.seed*.6);s.veh=v;active++;v.body.setAwake(false)}}

/* ---------------- opprydding ---------------- */
function cleanupUpdate(){const P=W.player;for(const v of W.vehicles){if(v._dead||v===P.veh||v.driver==='player')continue;const d=hyp(v.x-P.x,v.y-P.y),vis=W.inView(v.x,v.y,12);
  if(v.wrecked){v.wreckT=v.wreckT||W.t;if(W.t-v.wreckT>70&&d>120&&!vis)W.remove(v);continue}
  if((v.abandoned||v.playerUsed)&&!v.driver&&d>230&&!vis)W.remove(v)}
 if(W.vehicles.length>90){const cand=W.vehicles.filter(v=>v!==P.veh&&(v.wrecked||v.abandoned||v.traffic)&&!W.inView(v.x,v.y,10)).sort((a,b)=>hyp(b.x-P.x,b.y-P.y)-hyp(a.x-P.x,a.y-P.y));for(let i=0;i<Math.min(10,cand.length);i++)W.remove(cand[i])}}

/* ---------------- rekvisitter ---------------- */
// brk = bruddterskel (bevegelsesmengde N·s mot statisk rekvisitt), brkImp = impuls som knuser dynamisk rekvisitt
const PD={
 lykt:{r:.17,st:true,brk:7500,loss:.1,mat:'metal',fall:{len:6.5,w:.22,mass:160,dur:.75}},
 tre:{r:.45,st:true,brk:12500,loss:.38,mat:'wood',flam:true,fall:{len:7.5,w:.55,mass:650,dur:1.05}},
 tre_s:{r:.24,st:true,brk:6500,loss:.2,mat:'wood',flam:true,fall:{len:4.6,w:.32,mass:220,dur:.8}},
 skilt:{r:.07,st:true,brk:2400,loss:.03,mat:'metal',fall:{len:2.6,w:.14,mass:25,dur:.5}},
 busskur:{bx:[3.4,.9],st:true,brk:5200,loss:.12,mat:'glass'},
 hydrant:{r:.22,st:true,brk:4200,loss:.05,mat:'metal'},
 signal:{r:.16,st:true,brk:8000,loss:.1,mat:'metal',fall:{len:4.2,w:.2,mass:120,dur:.65}},
 postkasse:{bx:[.5,.42],st:true,brk:2600,loss:.03,mat:'metal'},
 gjerde:{st:true,brk:1700,loss:.04,mat:'wood',flam:true},
 benk:{bx:[1.8,.55],mass:70,ld:4,ad:4,mat:'wood',brkImp:2200,flam:true},
 soppel:{r:.33,mass:28,ld:3,ad:3,mat:'plastic',brkImp:1400,flam:true},
 tonne:{r:.3,mass:45,ld:1.2,ad:1.5,mat:'metal',boomImp:1500},
 pall:{bx:[1.2,1.0],mass:22,ld:4,ad:4,mat:'wood',brkImp:900,flam:true},
 container:{bx:[10,4],mass:3800,ld:5,ad:6,mat:'metal'},
 pumpe:{bx:[.9,.6],st:true,mat:'metal',boomImp:7000,expl:true},
 trafo:{bx:[2.6,1.8],st:true,mat:'metal',boomImp:11000,expl:true}};
function genProps(){VK.sigMast={};const L=[],deco=[];const add=(type,x,y,o)=>{const r=Object.assign({kind:'prop',type,x,y,a:0,body:null,state:'ok',id:'p'+L.length,hp:1,burning:0,burnT:0,shakeT:0,seed:Math.random()},o||{});r.D=PD[type==='tre'&&r.small?'tre_s':type];r.mat=r.D.mat;r.flammable=!!r.D.flam||(type==='tonne'&&r.explosive);L.push(r);return r};
 for(const sp of W.propSpots){const t=sp.type;
  if(t==='lykt'){const nr=W.nearestRoad(sp.x,sp.y);add('lykt',sp.x,sp.y,{arm:Math.atan2(nr.y-sp.y,nr.x-sp.x)})}
  else if(t==='tre')add('tre',sp.x,sp.y,{small:!!sp.small,a:Math.random()*TAU});
  else if(t==='hydrant'||t==='soppel'||t==='postkasse'||t==='pall')add(t,sp.x,sp.y,{a:t==='pall'?Math.random()*.4:0});
  else if(t==='benk'){const nr=W.nearestRoad(sp.x,sp.y);add('benk',sp.x,sp.y,{a:abs(nr.x-sp.x)>abs(nr.y-sp.y)?Math.PI/2:0})}
  else if(t==='tonne')add('tonne',sp.x,sp.y,{explosive:!!sp.explosive});
  else if(t==='pumpe')add('pumpe',sp.x,sp.y,{explosive:true});
  else if(t==='container')add('container',sp.x,sp.y,{w:sp.w||10,h:sp.h||4,col:W.pick(['#b5452f','#2f6db5','#3c8a4a','#c79a2a','#6a6a6a'])});
  else if(t==='trafo')add('trafo',sp.x,sp.y,{explosive:true});
  else if(t==='gjerde'){const w=sp.w||10,n=Math.max(1,Math.round(w/2.4)),sl=w/n;for(let i=0;i<n;i++)add('gjerde',sp.x+sl*(i+.5),sp.y,{len:sl})}
  else if(t==='kalesje'||t==='skrap'||t==='malmhaug'||t==='aker'||t==='dam'||t==='garasje'||t==='ambulanseplass')deco.push(Object.assign({state:'ok',seed:Math.random()},sp))}
 for(const n of W.nodes){if(!n.signal)continue;const h=W.RW/2+.8;for(const [dx,dy] of[[1,-1],[-1,1],[-1,-1],[1,1]]){const s=add('signal',n.x+dx*h+dx*.5,n.y+dy*h+dy*.5,{node:n.id,sdx:dx,sdy:dy});VK.sigMast[n.id+'_'+dx+'_'+dy]=s}}
 // skilt og busskur (runde 2)
 const RS=E.seed(991);for(const k of W.blocks){if(k.d==='river'||k.d==='forest')continue;
  const kinds=['fart','vike','p','stopp','fart'];add('skilt',k.x0+1.1,k.y0+12+RS()*6,{sign:kinds[(RS()*kinds.length)|0]});if(RS()<.6)add('skilt',k.x1-1.1,k.y1-12-RS()*6,{sign:kinds[(RS()*kinds.length)|0]});
  if((k.d==='res'||k.d==='downtown')&&RS()<.7){const side=RS()<.5;add('busskur',(k.x0+k.x1)/2+(RS()-.5)*4,side?k.y1-2.5:k.y0+2.5,{flip:side})}}
 VK.props=L;VK.deco=deco}
function propActivate(r){if(r.body||r.state==='gone')return;const D=r.D;
 if(r.state==='broken'){if(W.props.indexOf(r)<0)W.props.push(r);return}
 const fallen=r.state==='fallen'||r.state==='loose',dyn=fallen||!D.st;
 const body=W.pl.createBody({type:dyn?'dynamic':'static',position:PL.Vec2(r.x,r.y),angle:r.a,linearDamping:fallen?3:(D.ld||2),angularDamping:fallen?4:(D.ad||3)});
 let shape,area;
 if(r.state==='fallen'){shape=PL.Box(D.fall.len/2,D.fall.w/2);area=D.fall.len*D.fall.w}
 else if(r.state==='loose'){shape=PL.Box(.25,.21);area=.1}
 else if(r.type==='gjerde'){shape=PL.Box(r.len/2,.09);area=r.len*.18}
 else if(r.type==='container'){shape=PL.Box(r.w/2,r.h/2);area=r.w*r.h}
 else if(D.r){shape=PL.Circle(D.r);area=Math.PI*D.r*D.r}
 else{shape=PL.Box(D.bx[0]/2,D.bx[1]/2);area=D.bx[0]*D.bx[1]}
 const mass=r.state==='fallen'?D.fall.mass:r.state==='loose'?25:(D.mass||100);
 body.createFixture(shape,{density:mass/area,friction:.5,restitution:r.type==='tonne'?.3:.1,filterCategoryBits:W.CAT.PROP});
 if(r.vel){body.setLinearVelocity(PL.Vec2(r.vel.x,r.vel.y));body.setAngularVelocity(r.vel.w||0);r.vel=null}
 body.setUserData(r);r.body=body;r._dead=false;if(W.props.indexOf(r)<0)W.props.push(r)}
function propDeactivate(r){r.falling=false;r.noCar=false;if(r.body){const p=r.body.getPosition();r.x=p.x;r.y=p.y;r.a=r.body.getAngle();try{W.pl.destroyBody(r.body)}catch(e){}r.body=null}
 const i=W.props.indexOf(r);if(i>=0)W.props.splice(i,1)}
function propLOD(){const P=W.player;for(const r of VK.props){if(r.state==='gone')continue;const d=hyp(r.x-P.x,r.y-P.y),act=r.body||W.props.indexOf(r)>=0;
  if(!act&&d<120)propActivate(r);else if(act&&d>148&&!r.burning&&!r.water)propDeactivate(r)}}

// brudd via pre-solve: kontakten slås av og rekvisitten knekker etter steget
function preSolve(contact){const fa=contact.getFixtureA(),fb=contact.getFixtureB(),A=fa.getBody().getUserData(),B=fb.getBody().getUserData();
 let r=null,o=null,ob=null;if(A&&A.kind==='prop'&&A.D&&A.D.st&&A.D.brk&&A.state==='ok'){r=A;o=B;ob=fb.getBody()}else if(B&&B.kind==='prop'&&B.D&&B.D.st&&B.D.brk&&B.state==='ok'){r=B;o=A;ob=fa.getBody()}
 if(!r)return;if(r.breaking){contact.setEnabled(false);return}if(!o||!ob.isDynamic())return;
 const v=ob.getLinearVelocity(),m=ob.getMass(),wm=contact.getWorldManifold(null);if(!wm)return;const n=wm.normal,vn=abs(v.x*n.x+v.y*n.y),p=m*vn;
 if(p>r.D.brk){contact.setEnabled(false);const pt=wm.points[0]||ob.getPosition();r.breaking={x:pt.x,y:pt.y,vx:v.x,vy:v.y,vn,m,ob,other:o};VK.breakQ.push(r)}}
function processBreaks(){if(!VK.breakQ.length)return;const Q=VK.breakQ;VK.breakQ=[];for(const r of Q){const h=r.breaking;r.breaking=null;if(r.state!=='ok')continue;breakStatic(r,h)}}
function breakStatic(r,h){const D=r.D;h=h||{x:r.x,y:r.y,vx:rnd(-4,4),vy:rnd(-4,4),vn:4,m:500,ob:null,other:null};
 // bremse den som traff
 if(h.ob&&h.ob.isDynamic()){const lv=h.ob.getLinearVelocity(),k=1-D.loss;h.ob.setLinearVelocity(PL.Vec2(lv.x*k,lv.y*k))}
 const car=h.other&&h.other.kind==='car'?h.other:null;
 if(car){const dv=h.vn*D.loss*1.6;vehImpact(car,r,{imp:dv*car.mass,timp:0,x:h.x,y:h.y,rvx:h.vx,rvy:h.vy,nx:0,ny:0},1);
  if(isPlayerEnt(car)){E.shake(clamp(.12+D.loss*.6,0,.4));if(D.loss>.2)E.stop(.04)}}
 W.sfx.crash(h.m*h.vn*.35,h.x,h.y,r.type==='gjerde'?'gjerde':MATNO[D.mat]||'metal');W.event('crash',h.x,h.y,14,{imp:h.m*h.vn,ent:car,other:r});
 const sp=hyp(h.vx,h.vy)||1,ux=h.vx/sp,uy=h.vy/sp;
 if(r.body){try{W.pl.destroyBody(r.body)}catch(e){}r.body=null}
 if(r.type==='lykt'||r.type==='signal'||r.type==='tre'||r.type==='skilt'){
  // falt ned i fartsretningen, med basen der den sto
  const L=D.fall.len,ang=Math.atan2(uy,ux)+rnd(-.3,.3);r.base={x:r.x,y:r.y};r.state='fallen';r.x+=cos(ang)*L/2;r.y+=sin(ang)*L/2;r.a=ang;
  r.vel={x:h.vx*.1,y:h.vy*.1,w:rnd(-.5,.5)};r.falling=true;r.fallT=0;r.fallDur=D.fall.dur||.8;if(W.props.indexOf(r)<0)W.props.push(r);
  if(r.type==='lykt'){r.sparkT=rnd(2,5);W.sfx.play&&W.sfx.play('metal',h.x,h.y)}
  if(r.type==='tre'){if(W.fx.splinters)W.fx.splinters(h.x,h.y,ux,uy,r.small?10:18);W.fx.debris(h.x,h.y,'#3f7a35',10,.3);W.fx.debris(h.x,h.y,'#6b4a2a',6,.22);if(W.sfx.play)W.sfx.play(r.small?'wood':'snap',h.x,h.y)}
  if(r.type==='signal'){W.fx.glass(h.x,h.y,6);r.sparkT=2}
  if(r.type==='skilt'&&W.sfx.play)W.sfx.play('clank',h.x,h.y);
  W.fx.sparks&&r.type!=='tre'&&W.fx.sparks(r.base.x,r.base.y,ux,uy,10)}
 else if(r.type==='busskur'){r.state='broken';W.fx.glass(r.x,r.y,40);if(W.fx.glassRain)W.fx.glassRain(r.x,r.y,2.4,24);W.sfx.glass(r.x,r.y);W.sfx.play&&W.sfx.play('clank',r.x,r.y);if(W.props.indexOf(r)<0)W.props.push(r)}
 else if(r.type==='hydrant'){r.state='broken';r.water=rnd(18,30);W.fx.water(r.x,r.y,0,-1,3);if(W.sfx.play)W.sfx.play('splash',r.x,r.y)}
 else if(r.type==='postkasse'){r.state='loose';r.vel={x:h.vx*.8,y:h.vy*.8,w:rnd(-8,8)};propActivate(r);W.fx.debris(h.x,h.y,'#d9a400',5,.15)}
 else if(r.type==='gjerde'){r.state='gone';W.remove(r);for(let i=0;i<3;i++)spawnDebris(r.x+rnd(-r.len/3,r.len/3),r.y,rnd(-.3,.3)+(Math.random()<.5?0:Math.PI/2),r.len*rnd(.35,.6),.12,'#b89a6a',{vx:h.vx*rnd(.3,.7)+rnd(-2,2),vy:h.vy*rnd(.3,.7)+rnd(-2,2),w:rnd(-8,8),mat:'wood'});W.fx.debris(h.x,h.y,'#a8875a',6,.15);if(W.sfx.play)W.sfx.play('wood',h.x,h.y)}
 else{r.state='broken'}}
// rekvisitten har falt ferdig: lag kroppen, treff det den lander på
function landProp(r){const D=r.D,L=D.fall.len,c=cos(r.a),s=sin(r.a),ax=r.x-c*L/2,ay=r.y-s*L/2,bx=r.x+c*L/2,by=r.y+s*L/2;
 let hitCar=null;
 for(const e of W.near(r.x,r.y,L/2+4,['car','person','animal'])){const d=E.segDist(e.x,e.y,ax,ay,bx,by);
  if(e.kind==='car'){if(d<e.wid/2+D.fall.w/2+.2){hitCar=e;const big=r.type==='tre'&&!r.small,dmg=r.type==='tre'?(r.small?5:16):r.type==='lykt'||r.type==='signal'?7:2;
    if(!e.wrecked){hurtVeh(e,dmg,{zone:'f',type:'crash'});const lo=wl(e,E.lerp(ax,bx,.6),E.lerp(ay,by,.6));addDent(e,clamp(lo.x,-e.len*.3,e.len*.3),0,big?13:8,0,0);if(big&&e.glass)e.glass.f=Math.max(e.glass.f,2)}
    W.fx.glass(e.x,e.y,big?10:4);W.sfx.crash(big?9000:3000,e.x,e.y,'metal');if(isPlayerEnt(e)){E.shake(big?.4:.18);E.vib(60)}}}
  else if(d<.9&&e.hurt){try{e.hurt(r.type==='tre'?30:15,{type:'crush',x:e.x,y:e.y})}catch(er){}}}
 propActivate(r);
 if(hitCar&&r.body){r.noCar=true;const f=r.body.getFixtureList();if(f)f.setFilterData({categoryBits:W.CAT.PROP,maskBits:0xffff&~W.CAT.CAR,groupIndex:0})}
 if(r.type==='tre'){for(let k=0;k<4;k++){const t=.25+k*.25;W.fx.dust(E.lerp(ax,bx,t),E.lerp(ay,by,t),3)}W.fx.debris(bx,by,'#3f7a35',16,.32);W.fx.debris(bx,by,'#4f9443',10,.25);if(W.sfx.play)W.sfx.play('thud',r.x,r.y);if(!r.small&&nearPlayer(r.x,r.y,25))E.shake(.12)}
 else if(r.type==='lykt'){W.fx.glass(bx,by,12);W.sfx.glass(bx,by);W.fx.sparks(bx,by,0,0,8);if(W.sfx.play)W.sfx.play('clank',r.x,r.y)}
 else if(r.type==='signal'){W.fx.glass(bx,by,8);if(W.sfx.play)W.sfx.play('clank',r.x,r.y)}
 else if(W.sfx.play)W.sfx.play('clank',r.x,r.y)}
function propHit(r,info,car){if(r.state==='gone'||r._dead)return;const D=r.D,imp=info.imp;
 if(r.type==='container'&&imp>2500){if(!r.dents)r.dents=[];const c=cos(r.a),s=sin(r.a),dx=info.x-r.x,dy=info.y-r.y;if(r.dents.length<10)r.dents.push({x:clamp(dx*c+dy*s,-r.w/2,r.w/2),y:clamp(-dx*s+dy*c,-r.h/2,r.h/2),r:Math.min(1.6,.4+imp/9000)});if(imp>9000&&W.sfx.play)W.sfx.play('metal',info.x,info.y)}
 if(r.type==='tre'&&imp>150){r.shakeT=Math.min(1,.4+imp/8000);if(imp>1500&&Math.random()<.6)W.fx.debris(r.x,r.y,'#4a8a3c',3,.3)}
 if(D.boomImp&&imp>D.boomImp&&r.explosive&&!r.boomT){r.boomT=r.type==='pumpe'?rnd(.8,1.8):r.type==='trafo'?rnd(.3,.8):rnd(.15,.5);r.burning=Math.max(r.burning,.6);if(r.type==='pumpe'){W.fx.oil(r.x,r.y,1.8);W.ignite({x:r.x+rnd(-1,1),y:r.y+rnd(-1,1)},.8)}if(r.type==='trafo')r.sparkT=2}
 if(D.brkImp&&imp>D.brkImp&&r.state==='ok')shatterProp(r,info)}
function shatterProp(r,info){const vx=info?info.rvx:0,vy=info?info.rvy:0;
 if(r.type==='benk'||r.type==='pall'){for(let i=0;i<4;i++)spawnDebris(r.x+rnd(-.6,.6),r.y+rnd(-.4,.4),r.a+rnd(-.4,.4),r.type==='benk'?rnd(.8,1.6):rnd(.6,1.1),.14,r.type==='benk'?'#8a5a32':'#c9a66b',{vx:-vx*.3+rnd(-3,3),vy:-vy*.3+rnd(-3,3),w:rnd(-9,9),mat:'wood'});W.fx.debris(r.x,r.y,'#9a7040',8,.15);if(W.sfx.play)W.sfx.play('wood',r.x,r.y);r.state='gone';W.remove(r)}
 else if(r.type==='soppel'){r.state='spilled';W.fx.debris(r.x,r.y,'#d8d8c8',12,.18);W.fx.debris(r.x,r.y,'#5a7a4a',6,.18);r.spill=true}}
function propExplode(r){if(r.state==='gone')return;const x=r.body?r.body.getPosition().x:r.x,y=r.body?r.body.getPosition().y:r.y;r.state='gone';r.burning=0;W.remove(r);
 const p=r.type==='pumpe'?1.8:r.type==='trafo'?1:1.15;W.explode(x,y,p,r);if(r.type==='trafo'){W.fx.sparks(x,y,0,-1,30);W.event('power_out',x,y,40,{ent:r})}
 if(r.type==='pumpe')for(let i=0;i<2;i++)W.ignite({x:x+rnd(-3,3),y:y+rnd(-3,3)},1.2)}

/* ---------------- rusk (løse deler, planker) ---------------- */
// o.flat: flate deler (panser, dører, støtfangere, hjul, planker) kolliderer ikke med biler – de kjøres over og dumper litt.
// o.solid: tunge biter (stein, betong) – kolliderer med alt. o.kind: 'debris' (standard) eller 'rubble'.
function spawnDebris(x,y,a,w,h,col,o){o=o||{};if(W.pl.isLocked()){VK.boomQ.push({deb:[x,y,a,w,h,col,o],t:0});return null}
 w=Math.max(.12,w);h=Math.max(.08,h);const flat=o.flat!=null?!!o.flat:(o.mat==='wood'||!!o.part);const body=W.pl.createBody({type:'dynamic',position:PL.Vec2(x,y),angle:a,linearDamping:o.ld||2.2,angularDamping:2.5,bullet:false});
 const mass=o.mass||Math.max(4,w*h*(o.mat==='wood'?22:o.mat==='stone'?160:45));
 body.createFixture(o.part==='wheel'?PL.Circle(w/2):PL.Box(w/2,h/2),{density:mass/(w*h),friction:.5,restitution:.2,filterCategoryBits:W.CAT.DEBRIS,filterMaskBits:flat?(W.CAT.STATIC|W.CAT.DEBRIS):(W.CAT.STATIC|W.CAT.CAR|W.CAT.DEBRIS|W.CAT.PROP|W.CAT.PERSON)});
 body.setLinearVelocity(PL.Vec2(o.vx||0,o.vy||0));body.setAngularVelocity(o.w||0);
 const d={kind:o.kind||'debris',body,x,y,a,w,h,col,mat:o.mat||'metal',part:o.part||null,t:W.t,flat,bumpT:0,shape:o.shape||null,seed:Math.random()};body.setUserData(d);VK.debris.push(d);
 if(VK.debris.length>VK.maxDebris){let k=0;for(let i=0;i<VK.debris.length-1;i++){if(!W.inView(VK.debris[i].x,VK.debris[i].y,4)){k=i;break}}const old=VK.debris.splice(k,1)[0];if(old.body){try{W.pl.destroyBody(old.body)}catch(e){}old.body=null}}
 return d}
VK.maxDebris=72;VK.spawnDebris=spawnDebris;
function debrisUpdate(){const P=W.player;for(let i=VK.debris.length-1;i>=0;i--){const d=VK.debris[i];if(!d.body){VK.debris.splice(i,1);continue}const p=d.body.getPosition();d.x=p.x;d.y=p.y;d.a=d.body.getAngle();
 if((W.t-d.t>90&&!W.inView(d.x,d.y,3))||hyp(d.x-P.x,d.y-P.y)>170){try{W.pl.destroyBody(d.body)}catch(e){}d.body=null;VK.debris.splice(i,1);continue}
 // flate deler: bilen kjører over dem og får en liten dump
 if(d.flat&&W.t-d.bumpT>.3&&hyp(d.x-P.x,d.y-P.y)<90){const rr=Math.max(d.w,d.h)/2;for(const v of W.near(d.x,d.y,7,['car'])){if(!v.body||v.inWater)continue;const lo=wl(v,d.x,d.y);if(abs(lo.x)>v.len/2+rr*.5||abs(lo.y)>v.wid/2+rr*.5)continue;
   const lv=v.body.getLinearVelocity(),sp=hyp(lv.x,lv.y);if(sp<1.2)continue;d.bumpT=W.t;const k=clamp(sp/18,.2,1)*clamp(d.w*d.h*2,.3,1.2);
   v.body.setLinearVelocity(PL.Vec2(lv.x*(1-.012*k),lv.y*(1-.012*k)));v.body.applyAngularImpulse(rnd(-1,1)*v.spec.inertia*.04*k,true);
   d.body.setLinearVelocity(PL.Vec2(lv.x*.5+rnd(-2,2),lv.y*.5+rnd(-2,2)));d.body.setAngularVelocity(rnd(-7,7));
   if(W.sfx.play)W.sfx.play(d.mat==='wood'?'wood':'clank',d.x,d.y);if(d.mat==='metal'&&sp>6)W.fx.sparks(d.x,d.y,lv.x,lv.y,3);
   if(v===W.player.veh){E.shake(.05+.06*k);v.bumpVis=W.t}break}}}}

/* ---------------- brann ---------------- */
function mkFlame(x,y,size){let f=null;try{f=W.fx.fire(x,y,size)}catch(e){f=null}if(!f){f={x,y,size,alive:true,fb:true};VK.flames.push(f)}return f}
function killFlame(f){if(f)f.alive=false}
W.ignite=function(t,size){size=size||1;if(!t)return null;
 if(t.kind==='car'){if(raceSafe(t))return null;igniteVeh(t,rnd(5,9));return t}
 if(t.kind==='prop'){if(!t.flammable&&!t.explosive)return null;if(t.state==='gone')return null;if(!t.burning){t.burning=Math.max(.3,size*.6);t.burnT=0;W.event('fire',t.x,t.y,15,{ent:t})}if(t.explosive&&!t.boomT)t.boomT=rnd(1.4,3.2);return t}
 if(t.kind==='building'){if(t.ruined&&t.hp<=0&&!t.burning)return null;const was=t.burning;t.burning=Math.max(t.burning||0,Math.min(1,.12*size));if(!was){t.fireT=0;if(VK.bfire.indexOf(t)<0)VK.bfire.push(t);W.event('fire',t.x,t.y,40,{ent:t})}return t}
 if(t.kind==='person'||t.kind==='animal'){if(t.hurt)try{t.hurt(8*size,{type:'fire',x:t.x,y:t.y})}catch(e){}return t}
 const f={kind:'ground',x:t.x,y:t.y,size:Math.min(2.5,size),life:6+size*7,flame:null};VK.fires.push(f);if(VK.fires.length>40)killFlame(VK.fires.shift().flame);W.event('fire',f.x,f.y,15,{ent:null});return f};
W.extinguish=function(x,y,r,amount){amount=amount==null?.12:amount;r=r||4;let n=0;
 for(const f of VK.fires){if(hyp(f.x-x,f.y-y)<r+f.size){f.life-=amount*60;n++}}
 for(const p of W.props){if(p.burning&&hyp(p.x-x,p.y-y)<r+1){p.burning=Math.max(0,p.burning-amount*4);if(p.burning<=0&&p.boomT&&p.type!=='pumpe')p.boomT=0;n++}}
 for(const v of W.vehicles){if(v.burning&&hyp(v.x-x,v.y-y)<r+v.len/2){n++;if(v.wrecked){v.wreckFire-=amount*40}else{v.burnT-=amount*25;v.fuse+=amount*10;if(v.burnT<=0){v.burning=false;v.burnT=0}}}}
 for(const b of VK.bfire){if(distToRect(x,y,b)<r+2){b.burning=Math.max(0,b.burning-amount*.5);n++}}
 if(n)W.fx.smoke(x,y,1.2,'#e8eef2');return n};
VK.bfire=[];
function fireUpdate(dt){
 // bakkebranner
 for(let i=VK.fires.length-1;i>=0;i--){const f=VK.fires[i];f.life-=dt;if(f.life<=0){killFlame(f.flame);VK.fires.splice(i,1);continue}
  const sz=Math.min(f.size,f.life/4)*(.8+.2*Math.sin(W.t*7+i));if(!f.flame||f.flame.alive===false)f.flame=mkFlame(f.x,f.y,sz);f.flame.size=sz;f.flame.x=f.x;f.flame.y=f.y;if(Math.random()<dt*3)W.fx.smoke(f.x,f.y,sz*.6,'#3a3a3a')}
 // rekvisitter
 for(const p of W.props){if(!p.burning)continue;p.burnT+=dt;if(p.body){const q=p.body.getPosition();p.x=q.x;p.y=q.y}
  if(!p.flame||p.flame.alive===false)p.flame=mkFlame(p.x,p.y,p.burning);p.flame.x=p.x;p.flame.y=p.y;p.flame.size=p.burning*(p.type==='tre'?2:1.2);
  if(Math.random()<dt*2)W.fx.smoke(p.x,p.y,p.burning,'#2e2e2e');
  if(p.burnT>(p.type==='tre'?40:22)){p.burning=0;p.state=p.state==='ok'?'burnt':p.state;p.charred=true;killFlame(p.flame);p.flame=null}}
 for(const p of W.props){if(!p.burning&&p.flame){killFlame(p.flame);p.flame=null}}
 for(const p of VK.props){if(p.boomT>0){p.boomT-=dt;if(p.boomT<=0)propExplode(p)}}
 // bygninger
 for(let i=VK.bfire.length-1;i>=0;i--){const b=VK.bfire[i];if(!b.burning||b.burning<=0){b.burning=0;if(b.flames)for(const f of b.flames)killFlame(f);b.flames=null;VK.bfire.splice(i,1);continue}
  b.fireT=(b.fireT||0)+dt;if(b.hp>0)b.burning=Math.min(1,b.burning+dt*.025);else b.burning=Math.max(0,b.burning-dt*.01);
  W.damageBuilding(b,b.hpMax*.0055*b.burning*dt*(b.T.weak?6:1));
  if(b.fireT>8){b.fireT=0;W.event('fire',b.x,b.y,40,{ent:b})}
  const n=Math.min(4,1+Math.floor(b.burning*3.2*Math.min(1,(b.w*b.h)/300+.4)));if(!b.flames)b.flames=[];
  while(b.flames.length<n)b.flames.push(mkFlame(b.x,b.y,1));
  const h=b.ruined?1.5:b.hgt;for(let k=0;k<b.flames.length;k++){const f=b.flames[k];if(k>=n){killFlame(f);b.flames.splice(k,1);k--;continue}
   if(f.alive===false){b.flames[k]=mkFlame(b.x,b.y,1);continue}const u=.2+((b.id*.37+k*.29)%1)*.6,vv=.2+((b.id*.61+k*.43)%1)*.6,gx=b.x0+u*b.w,gy=b.y0+vv*b.h;
   f.x=gx;f.y=gy;f.size=(1.4+Math.min(b.w,b.h)*.08)*b.burning*(.85+.15*Math.sin(W.t*5+k));f.h=h;
   if(!VK.hasFx&&Math.random()<dt*2.5){const p=W.persp(gx,gy,h);W.fx.smoke(p.x,p.y,b.burning*1.5,'#2a2a2a')}}}
 // spredning
 VK.fireT-=dt;if(VK.fireT<=0){VK.fireT=.5;const src=[];
  for(const f of VK.fires)src.push([f.x,f.y,f.size,null]);for(const p of W.props)if(p.burning)src.push([p.x,p.y,p.burning*1.2,p]);for(const v of W.vehicles)if(v.burning)src.push([v.x,v.y,v.wrecked?1:1.5,v]);
  for(const b of VK.bfire)if(b.burning>.35){for(const o of W.buildingsNear(b.x,b.y,Math.max(b.w,b.h)/2+7)){if(o===b||o.burning||(o.ruined&&o.hp<=0))continue;const gap=Math.max(0,Math.max(o.x0-b.x1,b.x0-o.x1),Math.max(o.y0-b.y1,b.y0-o.y1));if(gap<6&&Math.random()<.012*b.burning*(o.T.weak?3:1))W.ignite(o,1)}}
  for(const [x,y,s,me] of src){const R=1.8+s;
   for(const e of W.near(x,y,R+3,['car','prop','person','animal'])){if(e===me)continue;const d=hyp(e.x-x,e.y-y);
    if(e.kind==='car'){if(!e.burning&&!raceSafe(e)&&d<R+e.len*.3&&Math.random()<.05*s)igniteVeh(e,rnd(7,12))}
    else if(e.kind==='prop'){if(!e.burning&&(e.flammable||e.explosive)&&d<R&&Math.random()<.18*s)W.ignite(e,.8)}
    else if(d<1.3&&e.hurt&&!e.injured&&Math.random()<.5){try{e.hurt(4,{type:'fire',x,y})}catch(er){}}}
   for(const b of W.buildingsNear(x,y,R+2)){if(b.burning)continue;if(distToRect(x,y,b)<1.2+s*.6&&Math.random()<.04*s*(b.T.weak?3:1))W.ignite(b,1)}}}}

/* ---------------- eksplosjoner ---------------- */
W.explode=function(x,y,power,src){power=power||1;if(W.pl.isLocked()){VK.boomQ.push({x,y,p:power,t:0,src});return}
 const R=5+power*5.5;W.event('explosion',x,y,R*1.8,{power,ent:src||null});
 try{W.fx.explosion(x,y,power)}catch(e){}try{W.sfx.explosion(x,y,power)}catch(e){}W.fx.scorch(x,y,1.4+power*1.1);W.fx.debris(x,y,'#3a3330',Math.round(8+power*6),.3);
 if(!VK.hasFx)W.light(x,y,R*2.2,'#ffb060',1);
 // kropper
 const seen=new Set(),bodies=[];W.pl.queryAABB({lowerBound:PL.Vec2(x-R,y-R),upperBound:PL.Vec2(x+R,y+R)},f=>{const b=f.getBody();if(!seen.has(b)){seen.add(b);bodies.push(b)}return true});
 for(const b of bodies){const e=b.getUserData();if(!e||e.kind==='building')continue;const p=b.getPosition();let dx=p.x-x,dy=p.y-y,d=hyp(dx,dy);if(d>R)continue;if(d<.3){const a=Math.random()*TAU;dx=cos(a);dy=sin(a);d=.3}
  let f=Math.pow(1-d/R,1.3);let blocked=false;W.pl.rayCast(PL.Vec2(x,y),p,(fx,pt,nm,fr)=>{const u=fx.getBody().getUserData();if(u&&u.kind==='building'){blocked=true;return 0}return -1});if(blocked)f*=.28;
  const rsE=e.kind==='car'&&raceSafe(e);if(rsE&&e.invulnT>0)continue;
  if(b.isDynamic()){const m=b.getMass(),J=power*f*6500*Math.pow(m/1350,.55)*(rsE?.45:1);const off=e.kind==='car'?rnd(-.8,.8):0;
   b.applyLinearImpulse(PL.Vec2(dx/d*J,dy/d*J),b.getWorldPoint(PL.Vec2(off,rnd(-.3,.3))),true);b.applyAngularImpulse(rnd(-1,1)*J*.15*(e.kind==='car'?e.len*.3:.2),true)}
  if(e.kind==='car'&&e!==src){const loc=wl(e,x,y);e.hurt(power*f*95,{type:'explosion',zone:zoneOf(e,loc.x,loc.y)});addDent(e,loc.x*.6,loc.y*.6,power*f*18,-loc.x,-loc.y);
   if(e.glass&&f>.25){const g=e.glass;for(const k in g)if(f>.45||Math.random()<f)g[k]=2;W.fx.glass(e.x,e.y,10)}if(!rsE&&f>.55&&power>=1.2&&e.len<7&&Math.random()<.5*f)tearWheel(e,(Math.random()*4)|0);
   if(!rsE&&f>.25&&power>=1&&Math.random()<.4*f*power)igniteVeh(e,rnd(2,6));if(f>.2)breakLights(e,zoneOf(e,loc.x,loc.y)==='b'?'b':'f')}
  else if(e.kind==='person'||e.kind==='animal'){if(e.hurt)try{e.hurt(power*f*110,{type:'explosion',x,y})}catch(er){}}
  else if(e.kind==='prop'&&e!==src){if(e.explosive&&f>.15&&!e.boomT&&e.state!=='gone')e.boomT=rnd(.12,.45);else if(e.D.brkImp&&f>.35)shatterProp(e,{rvx:-dx,rvy:-dy});if(e.flammable&&f>.4&&Math.random()<.5)W.ignite(e,.8)}}
 // statiske rekvisitter
 for(const r of VK.props){if(r===src||r.state!=='ok'||abs(r.x-x)>R||abs(r.y-y)>R||(r.body&&!r.D.st))continue;const d=hyp(r.x-x,r.y-y);if(d>R)continue;const f=1-d/R;
  if(r.explosive&&f>.15&&!r.boomT){r.boomT=rnd(.15,.6);continue}
  if(r.D.brk&&r.D.brk<power*f*60000){const ux=(r.x-x)/(d||1),uy=(r.y-y)/(d||1);breakStatic(r,{x:r.x,y:r.y,vx:ux*12*f,vy:uy*12*f,vn:0,m:0,ob:null,other:null})}
  else if(r.flammable&&f>.4&&Math.random()<.5)W.ignite(r,.8)}
 for(const d of VK.deco)if(d.type==='kalesje'&&hyp(d.x-x,d.y-y)<R+8){d.state='broken';d.hp=(d.hp==null?1:d.hp)-power*.4}
 // bygninger
 for(const b of W.buildingsNear(x,y,R)){const d=distToRect(x,y,b);if(d>R)continue;const f=1-d/R;if(W.DS)W.damageBuilding(b,power*120,x,y,2.5+power*3.2);else W.damageBuilding(b,(power*f*(b.hpMax*.06+60)),E.clamp(x,b.x0,b.x1),E.clamp(y,b.y0,b.y1));if(power>=1&&d<4.5&&Math.random()<.6*f)W.ignite(b,power*.8)}
 if(W.explodeHooks)for(const h of W.explodeHooks){try{h(x,y,power,R,src)}catch(er){console.error(er)}}
 // juice
 const dc=Math.min(camDist(x,y),hyp(x-W.player.x,y-W.player.y)),k=clamp(1-dc/(R*4.5),0,1);
 if(k>0&&!VK.hasFx){E.shake(Math.min(.9,k*power*.4));E.flash('#ffe6c0',Math.min(.5,k*power*.22));if(k>.55)E.stop(Math.min(.12,.04*power));E.vib(Math.round(40*k*power))}
 if(power>=.9&&!W.raceNoExplode)W.ignite({x,y},Math.min(2,power*.7))};
function boomQUpdate(dt){if(!VK.boomQ.length)return;const Q=VK.boomQ;VK.boomQ=[];for(const b of Q){if(b.deb){spawnDebris.apply(null,b.deb);continue}
 if(b.bld){if(b.bld.body){try{W.pl.destroyBody(b.bld.body)}catch(e){}b.bld.body=null}continue}
 b.t-=dt;if(b.t>0){VK.boomQ.push(b);continue}W.explode(b.x,b.y,b.p,b.src)}}

/* ---------------- bygningsskade ---------------- */
W.damageBuilding=function(b,amount,x,y){if(!b||!(amount>0))return;const was=b.hp;b.hp=Math.max(0,b.hp-amount);
 if(x!=null&&amount>1.5){const n=Math.round(clamp(amount/6,2,14));W.fx.debris(x,y,b.T.col,n,.28);W.fx.dust(x,y,Math.round(n/2)+1);if(amount>10&&!b.T.weak&&Math.random()<.6){W.fx.glass(x,y,6);W.sfx.glass(x,y)}}
 if(b.hp<=0&&was>0&&!b.ruined){b.ruined=true;const cx=b.x,cy=b.y;W.fx.dust(cx,cy,30);W.fx.debris(cx,cy,b.T.col,24,.5);W.sfx.crash(40000,cx,cy,b.T.weak?'wood':'concrete');W.event('crash',cx,cy,40,{imp:40000,ent:b});
  if(nearPlayer(cx,cy,60))E.shake(.35);
  if(b.T.weak&&b.body){if(W.pl.isLocked())VK.boomQ.push({bld:b,t:0});else{try{W.pl.destroyBody(b.body)}catch(e){}b.body=null}}}
 if(b.type==='tank'&&!b.blown&&b.hp<b.hpMax*.55){b.blown=true;VK.boomQ.push({x:b.x,y:b.y,p:4.2,t:rnd(.3,1),src:b});W.ignite(b,3)}
 if(x!=null&&amount>b.hpMax*.1&&!b.burning&&Math.random()<.35)W.ignite(b,.6)};

/* ---------------- underlag ---------------- */
function surfUpdate(v){let mu=1,rr=1,drag=0;const x=v.x,y=v.y,k=W.blockAt(x,y);
 if(k&&x>k.ix0&&x<k.ix1&&y>k.iy0&&y<k.iy1){const paved=k.special||k.d==='downtown'||k.d==='industry';if(!paved){mu=.72;rr=4.5}
  for(const d of VK.deco){if(d.type==='aker'){if(x>d.x&&x<d.x+d.w&&y>d.y&&y<d.y+d.h){mu=.58;rr=8}}
   else if(d.type==='dam'){if(hyp(x-d.x,y-d.y)<d.r){mu=.35;rr=6;drag=1.6;if(v.speed()>3&&Math.random()<.5)W.fx.water(x,y,0,-1,2)}}
   else if(d.type==='malmhaug'||d.type==='skrap'){if(abs(x-d.x)<d.w/2&&abs(y-d.y)<d.h/2){mu=.8;rr=d.type==='malmhaug'?9:6}}}}
 // FIKS2: gress utenfor byen og utenfor Ringveien/banen (W.offRoad fra core.js) – ingen fullt grep når man kutter motorveisvingene
 else if(W.offRoad){if(!((v._orN=(v._orN||0)+1)%3)||v._or==null){try{v._or=!!W.offRoad(x,y)}catch(e){v._or=false}}if(v._or){mu=.72;rr=4.5}}
 let bump=0;if(W.groundHooks&&W.groundHooks.length){for(const h of W.groundHooks){const g=h(x,y);if(g==='krater'){mu*=.8;rr=Math.max(rr,5);bump=.8;break}if(g==='ruin'){mu=Math.min(mu,.6);rr=Math.max(rr,13);drag=Math.max(drag,.4);bump=1.3;break}}}
 v.surfMu=mu;v.surfRR=rr;v.surfDrag=drag;v.surfBump=bump;v.surfaceGrip=mu;v.surface=drag>1?'vann':bump>0||rr>=6?'grus':mu<.75?'gress':'asfalt'}

/* ---------------- tegning: kjøretøy ---------------- */
function pathOutline(c,o){c.beginPath();c.moveTo(o[0],o[1]);for(let i=2;i<o.length;i+=2)c.lineTo(o[i],o[i+1]);c.closePath()}
function wheelRects(c,v){const S=v.spec,hy=v.wid/2,st=S.style;c.fillStyle='#141414';
 const ww=st==='tractor'?.0:(v.len>7?1.0:.72),wh=v.len>7?.34:.26;
 const draw=(x,y,ang,w,h,flat)=>{c.save();c.translate(x,y);if(ang)c.rotate(ang);c.fillStyle=flat?'#2a2a2a':'#141414';c.fillRect(-w/2,-h/2-(flat?.04:0),w,h+(flat?.08:0));if(flat){c.fillStyle='#777';c.fillRect(-w*.3,-.05,w*.6,.1)}c.restore()};
 if(st==='tractor'){draw(-S.wbR,-hy-.05,0,1.45,.55,v.flat[2]);draw(-S.wbR,hy+.05,0,1.45,.55,v.flat[3]);draw(S.wbF,-hy*.72,v.delta,.75,.32,v.flat[0]);draw(S.wbF,hy*.72,v.delta,.75,.32,v.flat[1]);return}
 const off=hy-wh/2+.06,WO=v.wheelOff;for(let i=0;i<4;i++){const x=i<2?S.wbF:-S.wbR,y=(i&1?1:-1)*off;if(WO[i]){c.fillStyle='#55585c';c.beginPath();c.arc(x,y*.92,.17,0,TAU);c.fill();c.fillStyle='#2a2a2a';c.fillRect(x-.05,y*.92-.05,.1,.1);c.fillStyle='#141414'}else draw(x,y,i<2?v.delta:0,ww,wh,v.flat[i])}
 if(v.len>8){draw(-S.wbR-1.3,-off,0,ww,wh,v.flat[2]);draw(-S.wbR-1.3,off,0,ww,wh,v.flat[3])}}
function glassCol(v){return v.wrecked?'#0d0d0d':'#22303f'}
function glassFx(c,st,x0,y0,x1,y1,sd){if(!st)return;const w=x1-x0,h=y1-y0;
 if(st>=2){c.fillStyle='rgba(8,10,13,.88)';c.fillRect(x0,y0,w,h);c.fillStyle='rgba(215,235,250,.7)';for(let i=0;i<7;i++){const u=((sd*31+i*.37)%1),e=i&1;c.fillRect(x0+u*w,e?y0:y1-.06,.07,.06);c.fillRect(e?x0:x1-.06,y0+((sd*17+i*.53)%1)*h,.06,.07)}}
 else{c.strokeStyle='rgba(235,245,255,.75)';c.lineWidth=.028;const cx=x0+w*(.3+((sd*7)%1)*.4),cy=y0+h*(.3+((sd*13)%1)*.4);c.beginPath();for(let i=0;i<6;i++){const a=sd*5+i*1.05;c.moveTo(cx,cy);c.lineTo(cx+cos(a)*w*.6,cy+sin(a)*h*.6)}c.stroke();c.beginPath();c.arc(cx,cy,Math.min(abs(w),abs(h))*.18,0,TAU);c.stroke()}}
function lightBar(c,v,x,w){const on=v.siren&&!v.wrecked,ph=Math.floor((W.t+v.sirenPh)*6)%2;
 c.fillStyle='#1b1b1b';c.fillRect(x-.18,-w/2,.36,w);c.fillStyle=on&&ph?'#5fa8ff':'#2a4a8a';c.fillRect(x-.14,-w/2+.04,.28,w/2-.06);c.fillStyle=on&&!ph?(v.type==='ambulanse'||v.type==='brannbil'?'#5fa8ff':'#ff4a4a'):'#2a4a8a';c.fillRect(x-.14,.02,.28,w/2-.06);
 if(on){c.save();c.globalCompositeOperation='lighter';E.drawGlow(c,x,ph?-w/4:w/4,2.4,'#3d7bff',.75);c.restore()}}
function drawCargo(c,v,x0,x1,hy){const cg=v.cargo;const L=x1-x0;
 c.fillStyle='#4a4a4a';c.fillRect(x0,-hy+.08,L,hy*2-.16);c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=.05;for(let x=x0+.5;x<x1;x+=.6){c.beginPath();c.moveTo(x,-hy+.1);c.lineTo(x,hy-.1);c.stroke()}
 c.fillStyle=shade(v.color,.8);c.fillRect(x0,-hy,L,.12);c.fillRect(x0,hy-.12,L,.12);c.fillRect(x0,-hy,.12,hy*2);
 if(!cg||!cg.qty)return;const f=clamp(cg.qty/(v.cap||40),.08,1),it=cg.item,col=CARGO_COL[it]||'#b98d5a',len=L*f;
 if(it==='stål'){for(let i=0;i<6;i++){const y=-hy+.3+i*(hy*2-.6)/5;c.fillStyle=i%2?'#aab4bd':'#8a949d';c.fillRect(x1-len-.05,y-.12,len-.1,.24);c.fillStyle='rgba(255,255,255,.25)';c.fillRect(x1-len,y-.12,len-.2,.05)}}
 else if(it==='malm'||it==='korn'){c.fillStyle=col;c.beginPath();c.ellipse(x1-len/2-.1,0,len/2,hy-.18,0,0,TAU);c.fill();c.fillStyle=shade(col,it==='korn'?1.2:1.3);for(let i=0;i<10;i++){const u=((v.id*13+i*37)%100)/100,w2=((v.id*7+i*53)%100)/100;c.beginPath();c.arc(x1-len*u-.1,(w2-.5)*(hy*1.4),.18,0,TAU);c.fill()}}
 else if(it==='drivstoff'){for(let i=0;i<Math.ceil(len/.7);i++)for(let j=0;j<3;j++){const x=x1-.4-i*.7,y=(j-1)*.7;c.fillStyle='#b8352a';c.beginPath();c.arc(x,y,.3,0,TAU);c.fill();c.strokeStyle='#6a1a12';c.lineWidth=.05;c.stroke()}}
 else{const n=Math.max(1,Math.round(len/1.1));for(let i=0;i<n;i++)for(let j=0;j<2;j++){const x=x1-.55-i*1.1,y=(j-.5)*1.05;c.fillStyle=(i+j)%2?col:shade(col,.85);c.fillRect(x-.48,y-.46,.96,.92);c.strokeStyle='rgba(0,0,0,.3)';c.lineWidth=.04;c.strokeRect(x-.48,y-.46,.96,.92);c.fillStyle='rgba(255,240,200,.5)';c.fillRect(x-.48,y-.05,.96,.1)}}}
function lamps(c,v,hx,hy,night){const lo=v.lightsOk,on=v.lights||night;
 // frontlys
 for(let i=0;i<2;i++){const y=(i?1:-1)*hy*.68;c.fillStyle=lo[i]?(on?'#fffbe0':'#d8d6c4'):'#3a3a3a';c.fillRect(hx-.16,y-.17,.14,.34)}
 // baklys
 for(let i=2;i<4;i++){const y=(i&1?1:-1)*hy*.7;const br=v.brakeOn;c.fillStyle=lo[i]?(br?'#ff3a2a':on?'#c4221a':'#8a1d16'):'#2a2a2a';c.fillRect(-hx+.02,y-.18,.13,.36);if(v.revOn&&lo[i]){c.fillStyle='#f4f4f4';c.fillRect(-hx+.02,y-(i&1?.18:-.06),.13,.12)}}}
/* ---------------- racerbiler: form og tegning i høy kvalitet ---------------- */
// L = lokale proporsjoner per form (andel av halv lengde, hx): ws = frontrute nede, wr = takets front, rr = takets bak, rw = bakrute nede, cw = kabinbredde
const RFORM={
 hatch:{n:5,prof:x=>x>.55?1-.07*((x-.55)/.45)**2:1,ws:.32,wr:.02,rr:-.62,rw:-.86,cw:.8,nose:.92},
 muscle:{n:5.5,prof:x=>.965+.035*Math.abs(x)**.7-(x>.8?.06*((x-.8)/.2)**2:0),ws:.18,wr:-.14,rr:-.5,rw:-.66,cw:.78,nose:.96},
 rally:{n:5,prof:x=>x>.6?1-.08*((x-.6)/.4)**2:1-.02*Math.max(0,-x-.8)*5,ws:.3,wr:.0,rr:-.56,rw:-.76,cw:.8,nose:.93},
 super:{n:3.4,prof:x=>x>0?1-.17*x**1.6:1-.02*(-x),ws:.34,wr:.12,rr:-.3,rw:-.48,cw:.72,nose:.84},
 drift:{n:5,prof:x=>(x>.7?1-.1*((x-.7)/.3)**2:1)*(Math.abs(x+.5)<.25||Math.abs(x-.55)<.22?1:.975),ws:.22,wr:-.06,rr:-.48,rw:-.66,cw:.76,nose:.92},
 gt:{n:4.6,prof:x=>(x>.6?1-.12*((x-.6)/.4)**1.6:1)*(x<-.2&&x>-.8?1:.975),ws:.16,wr:-.08,rr:-.46,rw:-.64,cw:.74,nose:.9},
 rotary:{n:4,prof:x=>x>.3?1-.13*((x-.3)/.7)**1.5:1-.03*Math.max(0,-x-.6)*2.5,ws:.26,wr:.02,rr:-.44,rw:-.62,cw:.74,nose:.88},
 pickup:{n:7,prof:x=>1-(x>.85?.05:0),ws:.42,wr:.2,rr:-.12,rw:-.16,cw:.86,nose:.98}};
VK.RFORM=RFORM;
function buildRaceOutline(v){const F=RFORM[v.spec.form]||RFORM.hatch,hx=v.len/2,hy=v.wid/2,N=40,pts=[],e=2/F.n;
 for(let i=0;i<N;i++){const th=i/N*TAU,cc=cos(th),ss=sin(th),x=hx*sgn(cc)*Math.pow(abs(cc),e),xn=x/hx;let y=hy*sgn(ss)*Math.pow(abs(ss),e)*F.prof(xn);pts.push(x,y)}
 v.base=new Float32Array(pts);v.outline=new Float32Array(pts)}
function roundRectPath(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath()}
function raceWheels(c,v){const S=v.spec,hy=v.wid/2,tw=S.tireW||.3,tl=S.tireL||.72,WO=v.wheelOff,st=S.stance||0;
 for(let i=0;i<4;i++){const x=i<2?S.wbF:-S.wbR,y=(i&1?1:-1)*(hy-tw/2+.07+st);
  if(WO[i]){c.fillStyle='#55585c';c.beginPath();c.arc(x,y*.9,.17,0,TAU);c.fill();continue}
  c.save();c.translate(x,y);if(i<2)c.rotate(v.delta);const fl=v.flat[i];c.fillStyle=fl?'#2a2a2a':'#111';roundRectPath(c,-tl/2,-tw/2-(fl?.03:0),tl,tw+(fl?.06:0),.07);c.fill();
  c.fillStyle='rgba(255,255,255,.08)';c.fillRect(-tl/2+.06,-tw/2+.04,tl-.12,.05);if(i<2&&abs(v.delta)>.05){c.fillStyle=S.rim||'#9aa0a6';c.fillRect(-tl*.28,(i&1?-1:1)*tw*.28-.025,tl*.56,.05)}c.restore()}}
function drawRaceBody(c,v,night){const S=v.spec,F=RFORM[S.form]||RFORM.hatch,L=S.look||{},hx=v.len/2,hy=v.wid/2,col=v.wrecked?'#2a2522':v.color,o=v.outline,P=v.parts;
 raceWheels(c,v);
 // karosseri
 pathOutline(c,o);c.fillStyle=col;c.fill();
 if(!v._grad||v._gradHy!==hy){const g=c.createLinearGradient(0,-hy,0,hy);g.addColorStop(0,'rgba(0,0,0,.42)');g.addColorStop(.16,'rgba(0,0,0,.08)');g.addColorStop(.36,'rgba(255,255,255,.13)');g.addColorStop(.5,'rgba(255,255,255,.2)');g.addColorStop(.64,'rgba(255,255,255,.1)');g.addColorStop(.85,'rgba(0,0,0,.12)');g.addColorStop(1,'rgba(0,0,0,.48)');v._grad=g;v._gradHy=hy;
  const g2=c.createLinearGradient(-hx,0,hx,0);g2.addColorStop(0,'rgba(0,0,0,.25)');g2.addColorStop(.1,'rgba(0,0,0,0)');g2.addColorStop(.9,'rgba(0,0,0,0)');g2.addColorStop(1,'rgba(0,0,0,.22)');v._grad2=g2}
 c.save();pathOutline(c,o);c.clip();
 // striper og dekor (klippes til karosseriet)
 const sc=L.col2||'#ffffff';
 if(L.stripe==='dobbel'){c.fillStyle=sc;c.fillRect(-hx,-.36,v.len,.22);c.fillRect(-hx,.14,v.len,.22)}
 else if(L.stripe==='bred'){c.fillStyle=sc;c.fillRect(-hx,-.3,v.len,.6);c.fillStyle=col;c.fillRect(-hx,-.05,v.len,.1)}
 else if(L.stripe==='side'){c.fillStyle=sc;c.beginPath();c.moveTo(hx*.7,-hy);c.lineTo(-hx*.8,-hy);c.lineTo(-hx*.8,-hy+.2);c.lineTo(hx*.5,-hy+.2);c.closePath();c.fill();c.beginPath();c.moveTo(hx*.7,hy);c.lineTo(-hx*.8,hy);c.lineTo(-hx*.8,hy-.2);c.lineTo(hx*.5,hy-.2);c.closePath();c.fill()}
 else if(L.stripe==='rally'){c.fillStyle=sc;c.beginPath();c.moveTo(hx,-hy);c.lineTo(hx*.2,-hy);c.lineTo(-hx*.3,hy);c.lineTo(hx*.5,hy);c.closePath();c.fill();c.fillStyle=L.col3||'#1b1b1b';c.beginPath();c.moveTo(hx*.15,-hy);c.lineTo(-.05,-hy);c.lineTo(-hx*.55,hy);c.lineTo(-hx*.35,hy);c.closePath();c.fill()}
 else if(L.stripe==='flamme'){c.fillStyle=sc;c.beginPath();c.moveTo(hx,-hy*.7);for(let k=0;k<5;k++){const xx=hx-.3-k*.42;c.quadraticCurveTo(xx+.1,-hy*.15,xx-.35,-hy*(.65-k*.04));}c.lineTo(hx-2.4,hy*.65);for(let k=4;k>=0;k--){const xx=hx-.3-k*.42;c.quadraticCurveTo(xx+.1,hy*.15,xx+.1,hy*(.68-k*.04))}c.closePath();c.fill()}
 else if(L.stripe==='splitt'){c.fillStyle=sc;c.fillRect(-hx,-hy,v.len*.5,hy*2);c.fillStyle='rgba(0,0,0,.2)';c.fillRect(-.02,-hy,.04,hy*2)}
 c.fillStyle=v._grad;c.fillRect(-hx,-hy,v.len,v.wid);c.fillStyle=v._grad2;c.fillRect(-hx,-hy,v.len,v.wid);
 c.restore();
 c.strokeStyle='rgba(0,0,0,.55)';c.lineWidth=.05;pathOutline(c,o);c.stroke();
 const ws=F.ws*hx,wr=F.wr*hx,rr=F.rr*hx,rw=F.rw*hx,cw=hy*F.cw,gl=glassCol(v),G=v.glass,sd=v.id*.137;
 // panser
 if(P.hood){c.strokeStyle='rgba(255,255,255,.16)';c.lineWidth=.035;c.beginPath();c.moveTo(ws+.15,-hy*.42);c.quadraticCurveTo(hx*.75,-hy*.36,hx*.95,-hy*.3);c.moveTo(ws+.15,hy*.42);c.quadraticCurveTo(hx*.75,hy*.36,hx*.95,hy*.3);c.stroke();
  if(L.scoop){c.fillStyle='#151515';roundRectPath(c,ws+.25,-.24,.62,.48,.1);c.fill();c.fillStyle=shade(col,1.15);c.fillRect(ws+.3,-.24,.1,.48)}
  if(L.vents){c.fillStyle='rgba(10,10,10,.75)';for(let k=0;k<4;k++){c.fillRect(ws+.3+k*.13,-hy*.55,.07,hy*.32);c.fillRect(ws+.3+k*.13,hy*.23,.07,hy*.32)}}}
 else{c.fillStyle='#2e2e2e';c.fillRect(ws+.05,-hy*.72,hx-ws-.2,hy*1.44);c.fillStyle='#5a5a5a';c.fillRect(ws+.3,-hy*.38,.7,hy*.76);c.fillStyle='#1a1a1a';c.fillRect(hx-.6,-hy*.62,.28,hy*1.24)}
 if(!P.trunk){c.fillStyle='#2a2a2a';c.fillRect(-hx+.12,-hy*.66,rw+hx-.2,hy*1.32)}
 // kabin: frontrute, tak, bakrute, sideruter
 const cw2=cw*.94;c.fillStyle=gl;c.beginPath();c.moveTo(ws,-cw);c.quadraticCurveTo(ws+.08,0,ws,cw);c.lineTo(wr,cw2);c.lineTo(rr,cw2);c.lineTo(rw,cw*.86);c.quadraticCurveTo(rw-.05,0,rw,-cw*.86);c.lineTo(rr,-cw2);c.lineTo(wr,-cw2);c.closePath();c.fill();
 if(S.form!=='pickup'){c.fillStyle=shade(col,1.06);roundRectPath(c,rr,-cw2*.9,wr-rr,cw2*1.8,.16);c.fill();c.fillStyle='rgba(255,255,255,.14)';c.fillRect(rr+.12,-cw2*.55,wr-rr-.24,cw2*.3)}
 else{c.fillStyle=shade(col,1.05);roundRectPath(c,rr,-cw2*.92,wr-rr,cw2*1.84,.12);c.fill();
  // lasteplan
  const bx0=-hx+.12,bx1=rw-.12;c.fillStyle='#3a3530';c.fillRect(bx0,-hy*.8,bx1-bx0,hy*1.6);c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=.05;for(let x=bx0+.3;x<bx1;x+=.32){c.beginPath();c.moveTo(x,-hy*.8);c.lineTo(x,hy*.8);c.stroke()}
  c.fillStyle=shade(col,.85);c.fillRect(bx0,-hy*.86,bx1-bx0,.12);c.fillRect(bx0,hy*.74,bx1-bx0,.12);c.fillRect(bx0-.05,-hy*.86,.14,hy*1.72);
  c.fillStyle='#6b5233';c.fillRect(bx0+.4,-.35,.9,.7);c.fillStyle='#8a6a40';c.fillRect(bx0+.45,-.3,.8,.6)}
 glassFx(c,G.f,wr,-cw,ws,cw,sd);glassFx(c,G.b,rw,-cw*.86,rr,cw*.86,sd+.3);
 if(G.f<2){c.fillStyle='rgba(255,255,255,.16)';c.beginPath();c.moveTo(ws-.06,-cw*.7);c.lineTo(ws-.2,-cw*.7);c.lineTo((ws+wr)/2-.15,cw*.2);c.lineTo((ws+wr)/2,cw*.2);c.closePath();c.fill()}
 // speil
 c.fillStyle=shade(col,.8);c.fillRect(ws-.18,-hy-.08,.16,.14);c.fillRect(ws-.18,hy-.06,.16,.14);
 // takluke/luftinntak (rally) og startnummer
 if(L.roofScoop&&S.form!=='pickup'){c.fillStyle='#161616';c.beginPath();c.moveTo(wr-.12,-.16);c.lineTo(wr-.12,.16);c.lineTo(wr-.5,.12);c.lineTo(wr-.5,-.12);c.closePath();c.fill()}
 if(v.racer&&v.racer.num!=null&&L.number!==false){const nx=(rr+wr)/2;c.fillStyle='rgba(255,255,255,.92)';c.beginPath();c.arc(nx,0,.33,0,TAU);c.fill();c.save();c.translate(nx,0);c.rotate(Math.PI/2);c.fillStyle='#111';c.font='900 .42px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(String(v.racer.num),0,.02);c.restore()}
 // lyspanel foran (rally)
 if(L.lightPod){for(let k=0;k<4;k++){const y=(k-1.5)*.34;c.fillStyle='#111';c.beginPath();c.arc(hx-.32,y,.13,0,TAU);c.fill();c.fillStyle=night?'#fffbe0':'#cfd2c0';c.beginPath();c.arc(hx-.32,y,.09,0,TAU);c.fill()}}
 // spoiler
 if(L.spoiler==='hoy'||L.spoiler==='vinge'){const sx=-hx+.28,sw=v.wid*.98,big=L.spoiler==='vinge';c.fillStyle='rgba(0,0,0,.35)';c.fillRect(sx-.16,-sw/2+.12,big?.42:.32,sw);
  c.fillStyle='#1a1a1a';c.fillRect(sx+.02,-sw*.32,.12,.08);c.fillRect(sx+.02,sw*.32-.08,.12,.08);
  c.fillStyle=L.wingCol||shade(col,.92);roundRectPath(c,sx-.06,-sw/2,big?.42:.3,sw,.05);c.fill();c.fillStyle='rgba(255,255,255,.22)';c.fillRect(sx+(big?.26:.16),-sw/2+.04,.06,sw-.08);c.fillStyle='#111';c.fillRect(sx-.08,-sw/2-.02,(big?.46:.34),.08);c.fillRect(sx-.08,sw/2-.06,(big?.46:.34),.08)}
 else if(L.spoiler==='lav'){c.fillStyle=shade(col,.7);c.fillRect(-hx+.04,-hy*.78,.14,hy*1.56)}
 else if(L.spoiler==='and'){c.fillStyle=shade(col,1.12);c.beginPath();c.moveTo(-hx+.05,-hy*.8);c.quadraticCurveTo(-hx-.12,0,-hx+.05,hy*.8);c.lineTo(-hx+.3,hy*.7);c.lineTo(-hx+.3,-hy*.7);c.closePath();c.fill()}
 // støtfangere
 c.fillStyle='#1c1c1c';if(P.bf){c.fillRect(hx*F.nose-.06,-hy*.6,.1,hy*1.2)}if(P.bb&&S.form!=='super'){c.fillRect(-hx+.0,-hy*.6,.08,hy*1.2)}
 // lykter
 const lo=v.lightsOk,on=v.lights||night;
 for(let i=0;i<2;i++){const y=(i?1:-1)*hy*.66;if(!lo[i]){c.fillStyle='#333';c.fillRect(hx*F.nose-.22,y-.14,.16,.28);continue}c.fillStyle=on?'#fffbe6':'#e6e4d6';
  if(L.lamp==='rund'){c.beginPath();c.arc(hx*F.nose-.2,y,.15,0,TAU);c.fill()}
  else if(L.lamp==='smal'){c.save();c.translate(hx*F.nose-.2,y);c.rotate((i?1:-1)*.35);c.fillRect(-.22,-.05,.44,.1);c.restore()}
  else{roundRectPath(c,hx*F.nose-.3,y-.13,.24,.26,.06);c.fill()}}
 for(let i=2;i<4;i++){const y=(i&1?1:-1)*hy*.62;if(!lo[i])continue;const br=v.brakeOn;c.fillStyle=br?'#ff3a2a':on?'#c8231a':'#7e1a14';
  if(L.tail==='bar'){c.fillRect(-hx+.04,i&1?0:-hy*.78,.1,hy*.78)}else{roundRectPath(c,-hx+.03,y-.16,.12,.32,.04);c.fill()}
  if(v.revOn){c.fillStyle='#f4f4f4';c.fillRect(-hx+.04,y-.05,.1,.1)}}
 // eksospotter
 c.fillStyle='#3a3a3a';for(const e of (S.exhaust||[])){c.beginPath();c.arc(e.x+.02,e.y,.07,0,TAU);c.fill()}
}
function damageOverlay(c,v){const hx=v.len/2,hy=v.wid/2;
 if(v.dents.length){for(const d of v.dents){const k=clamp(d.depth*2.2,0,.85);c.fillStyle=`rgba(0,0,0,${k*.3})`;c.beginPath();c.arc(d.x+d.nx*d.depth*.6,d.y+d.ny*d.depth*.6,d.r*.85,0,TAU);c.fill();c.fillStyle=`rgba(0,0,0,${k*.4})`;c.beginPath();c.arc(d.x+d.nx*d.depth*.7,d.y+d.ny*d.depth*.7,d.r*.45,0,TAU);c.fill();if(d.depth>.2){c.strokeStyle=`rgba(255,255,255,${k*.35})`;c.lineWidth=.04;c.beginPath();c.arc(d.x+d.nx*d.depth*.5,d.y+d.ny*d.depth*.5,d.r*.62,d.seed*6,d.seed*6+2.2);c.stroke()}
  c.strokeStyle=`rgba(230,230,230,${k*.55})`;c.lineWidth=.04;c.beginPath();for(let j=0;j<3;j++){const a=d.seed*9+j*2.1,r=d.r*.5;c.moveTo(d.x+cos(a)*r*.2,d.y+sin(a)*r*.2);c.lineTo(d.x+cos(a+.4)*r,d.y+sin(a+.4)*r)}c.stroke()}}
 if(v.parts.hood&&v.zone.f>.38){const k=clamp((v.zone.f-.38)*2,0,1);c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=.06;c.beginPath();for(let j=0;j<2+k*2;j++){const xx=hx-.4-j*.35*(1+k);c.moveTo(xx,-hy*.62);c.lineTo(xx-.18,-hy*.2);c.lineTo(xx+.05,hy*.2);c.lineTo(xx-.15,hy*.62)}c.stroke()}
 if(!v.parts.dl){c.fillStyle='#1a1a1a';c.fillRect(-.5,-hy,1,.14)}if(!v.parts.dr){c.fillStyle='#1a1a1a';c.fillRect(-.5,hy-.14,1,.14)}
 if(v.burning||v.wrecked){const k=v.wrecked?.55:clamp(v.burnT/12,0,.5);c.fillStyle=`rgba(15,10,8,${k})`;pathOutline(c,v.outline);c.fill()}}
// enkel nitroflamme (hvis GRAFIKK ikke har W.fx.nitro)
function drawNitroFlame(c,v){const S=v.spec,ex=S.exhaust&&S.exhaust.length?S.exhaust:[{x:-v.len/2,y:0}],f=.75+.25*Math.sin(W.t*60+v.id),L=(1.1+v.nitro*.6)*f;
 c.save();c.globalCompositeOperation='lighter';for(const e of ex){c.save();c.translate(e.x-.05,e.y);const g=c.createLinearGradient(0,0,-L,0);g.addColorStop(0,'rgba(220,240,255,.95)');g.addColorStop(.25,'rgba(80,150,255,.85)');g.addColorStop(.7,'rgba(140,60,255,.35)');g.addColorStop(1,'rgba(60,0,120,0)');c.fillStyle=g;c.beginPath();c.moveTo(0,-.13);c.quadraticCurveTo(-L*.5,-.22*f,-L,0);c.quadraticCurveTo(-L*.5,.22*f,0,.13);c.closePath();c.fill();c.restore()}
 E.drawGlow(c,-v.len/2-.4,0,1.6,'#5aa0ff',.5);c.restore()}
function drawVehBody(c,v,night){const S=v.spec,st=S.style,hx=v.len/2,hy=v.wid/2,col=v.wrecked?'#2a2522':v.color;
 if(st==='tractor'){drawTractor(c,v,col,night);return}
 if(st==='race'){drawRaceBody(c,v,night);damageOverlay(c,v);return}
 wheelRects(c,v);
 c.fillStyle=col;pathOutline(c,v.outline);c.fill();c.strokeStyle='rgba(0,0,0,.45)';c.lineWidth=.06;c.stroke();
 const hi=shade(col,1.12),lo=shade(col,.78),gl=glassCol(v);
 // støtfangere
 c.fillStyle='#262626';if(v.parts.bf)c.fillRect(hx-.1,-hy*.88,.12,hy*1.76);if(v.parts.bb)c.fillRect(-hx-.02,-hy*.88,.12,hy*1.76);
 if(st==='sedan'||st==='sport'||st==='police'){
  const sp=st==='sport',r0=sp?-hx*.42:-hx*.45,r1=sp?hx*.02:hx*.1,ws=sp?hx*.32:hx*.4;
  // panser og bagasjelokk
  if(v.parts.hood){c.fillStyle=hi;c.fillRect(ws+.05,-hy*.72,hx-ws-.25,hy*1.44);c.fillStyle=col;c.fillRect(ws+.1,-hy*.66,hx-ws-.35,hy*1.32)}else{c.fillStyle='#3b3b3b';c.fillRect(ws+.05,-hy*.75,hx-ws-.2,hy*1.5);c.fillStyle='#555';c.fillRect(ws+.3,-hy*.4,.6,hy*.8);c.fillStyle='#222';c.fillRect(hx-.55,-hy*.6,.25,hy*1.2)}
  if(!v.parts.trunk){c.fillStyle='#333';c.fillRect(-hx+.15,-hy*.7,(r0+hx)*.8,hy*1.4)}
  // frontrute, tak, bakrute
  c.fillStyle=gl;c.beginPath();c.moveTo(ws,-hy*.8);c.lineTo(ws,hy*.8);c.lineTo(r1,hy*.76);c.lineTo(r1,-hy*.76);c.closePath();c.fill();
  c.fillStyle=shade(col,1.05);c.fillRect(r0,-hy*.74,r1-r0,hy*1.48);
  c.fillStyle=gl;c.beginPath();c.moveTo(r0,-hy*.74);c.lineTo(r0,hy*.74);c.lineTo(r0-(sp?.35:.45),hy*.66);c.lineTo(r0-(sp?.35:.45),-hy*.66);c.closePath();c.fill();
  c.fillStyle=gl;c.fillRect(r0,-hy*.86,r1-r0,hy*.1);c.fillRect(r0,hy*.76,r1-r0,hy*.1);
  const G=v.glass,sd=v.id*.137;glassFx(c,G.f,r1,-hy*.76,ws,hy*.78,sd);glassFx(c,G.b,r0-(sp?.35:.45),-hy*.66,r0,hy*.7,sd+.3);glassFx(c,G.l,r0,-hy*.86,r1,-hy*.76,sd+.5);glassFx(c,G.r,r0,hy*.76,r1,hy*.86,sd+.7);
  if(G.f<2){c.fillStyle='rgba(255,255,255,.18)';c.fillRect(ws-.25,-hy*.6,.12,hy*1.2)}
  if(v.parts.hood&&v.zone.f>.38){const k=clamp((v.zone.f-.38)*2,0,1),hx0=ws+.15;c.strokeStyle=shade(col,.55);c.lineWidth=.07;c.beginPath();for(let j=0;j<2+k*2;j++){const xx=hx-.4-j*.35*(1+k);c.moveTo(xx,-hy*.66);c.lineTo(xx-.18,-hy*.2);c.lineTo(xx+.05,hy*.2);c.lineTo(xx-.15,hy*.66)}c.stroke();c.strokeStyle=shade(col,1.35);c.lineWidth=.035;c.stroke()}
  if(sp){c.fillStyle='rgba(255,255,255,.85)';c.fillRect(-hx+.2,-.18,v.len-.4,.1);c.fillRect(-hx+.2,.08,v.len-.4,.1);c.fillStyle='#151515';c.fillRect(-hx+.05,-hy*.9,.22,hy*1.8)}
  if(st==='police'){c.fillStyle='#1e3a8a';c.fillRect(-hx+.25,-hy+.02,v.len-.5,.16);c.fillRect(-hx+.25,hy-.18,v.len-.5,.16);c.fillStyle='#f4d000';for(let x=-hx+.3;x<hx-.4;x+=.32){c.fillRect(x,-hy+.02,.16,.08);c.fillRect(x+.16,-hy+.1,.16,.08);c.fillRect(x,hy-.18,.16,.08);c.fillRect(x+.16,hy-.1,.16,.08)}
   lightBar(c,v,(r0+r1)/2,hy*1.3);c.save();c.rotate(Math.PI/2);c.fillStyle='rgba(20,40,110,.9)';c.font='900 .34px '+'sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('POLITI',0,-hx*.72);c.restore()}
  c.fillStyle=lo;c.fillRect(hx*.32,-hy-.08,.18,.1);c.fillRect(hx*.32,hy-.02,.18,.1)}
 else if(st==='van'||st==='ambulance'){
  const ws=hx*.55;c.fillStyle=hi;c.fillRect(ws+.08,-hy*.78,hx-ws-.25,hy*1.56);c.fillStyle=gl;c.beginPath();c.moveTo(ws+.1,-hy*.84);c.lineTo(ws+.1,hy*.84);c.lineTo(ws-.45,hy*.82);c.lineTo(ws-.45,-hy*.82);c.closePath();c.fill();
  glassFx(c,v.glass.f,ws-.45,-hy*.82,ws+.1,hy*.82,v.id*.137);c.fillStyle=shade(col,1.04);c.fillRect(-hx+.12,-hy*.85,ws-.45+hx-.12,hy*1.7);c.strokeStyle='rgba(0,0,0,.12)';c.lineWidth=.05;for(let x=-hx+.6;x<ws-.6;x+=.55){c.beginPath();c.moveTo(x,-hy*.8);c.lineTo(x,hy*.8);c.stroke()}
  if(st==='ambulance'){for(let x=-hx+.2,i=0;x<hx-.3;x+=.36,i++){c.fillStyle=i%2?'#f2d200':'#1f9a4a';c.fillRect(x,-hy+.03,.36,.18);c.fillRect(x,hy-.21,.36,.18);c.fillStyle=i%2?'#1f9a4a':'#f2d200';c.fillRect(x,-hy+.21,.36,.1);c.fillRect(x,hy-.31,.36,.1)}
   c.fillStyle='#d62828';c.fillRect(-hx*.45-.15,-.55,.3,1.1);c.fillRect(-hx*.45-.55,-.15,1.1,.3);lightBar(c,v,ws-.7,hy*1.5)}
  c.fillStyle=lo;c.fillRect(ws-.2,-hy-.1,.2,.12);c.fillRect(ws-.2,hy-.02,.2,.12)}
 else if(st==='truck'||st==='tanker'||st==='firetruck'){
  const cab=st==='firetruck'?3.2:2.35,cx0=hx-cab;
  c.fillStyle=shade(col,1.06);c.fillRect(cx0,-hy+.06,cab-.2,hy*2-.12);c.fillStyle=gl;c.fillRect(hx-.62,-hy*.84,.42,hy*1.68);glassFx(c,v.glass.f,hx-.62,-hy*.84,hx-.2,hy*.84,v.id*.137);c.fillStyle=hi;c.fillRect(cx0+.15,-hy*.6,cab-1,hy*1.2);
  c.fillStyle='#222';c.fillRect(cx0-.12,-hy+.1,.16,hy*2-.2);
  if(st==='truck')drawCargo(c,v,-hx+.05,cx0-.18,hy);
  else if(st==='tanker'){const tx0=-hx+.15,tx1=cx0-.25;c.fillStyle='#c4cacf';E.rr(c,tx0,-hy+.15,tx1-tx0,hy*2-.3,hy-.15);c.fill();c.fillStyle='rgba(255,255,255,.45)';c.fillRect(tx0+.4,-hy*.35,tx1-tx0-.8,hy*.25);c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=.06;for(let x=tx0+1.6;x<tx1-.5;x+=1.6){c.beginPath();c.moveTo(x,-hy+.2);c.lineTo(x,hy-.2);c.stroke()}
   c.fillStyle='#ff7a00';c.save();c.translate((tx0+tx1)/2,0);c.rotate(Math.PI/4);c.fillRect(-.3,-.3,.6,.6);c.restore();c.fillStyle='#333';c.fillRect(tx0+.3,-.3,.5,.6);
   if(v.wrecked){c.fillStyle='rgba(20,15,10,.7)';E.rr(c,tx0,-hy+.15,tx1-tx0,hy*2-.3,hy-.15);c.fill()}}
  else{const x0=-hx+.1,x1=cx0-.2;c.fillStyle=shade(col,.9);c.fillRect(x0,-hy+.08,x1-x0,hy*2-.16);c.fillStyle='#ddd';c.fillRect(x0,-hy+.08,x1-x0,.12);c.fillRect(x0,hy-.2,x1-x0,.12);
   c.fillStyle='#b9bec4';c.fillRect(x0+.2,-.42,x1-x0+cab*.5,.12);c.fillRect(x0+.2,.3,x1-x0+cab*.5,.12);for(let x=x0+.4;x<x1+cab*.5;x+=.45)c.fillRect(x,-.42,.07,.84);
   lightBar(c,v,hx-.85,hy*1.6);c.fillStyle='#e8e8e8';c.fillRect(-hx+.1,-hy+.3,.2,.5)}}
 else if(st==='bus'){c.fillStyle=shade(col,1.05);c.fillRect(-hx+.15,-hy*.82,v.len-.5,hy*1.64);
  c.fillStyle=gl;c.fillRect(hx-.32,-hy*.86,.24,hy*1.72);for(let x=-hx+.6;x<hx-1;x+=1.25){c.fillStyle=v.glass.l>1&&((x*7|0)&1)?'#07090b':gl;c.fillRect(x,-hy+.03,1.05,.17);c.fillStyle=v.glass.r>1&&((x*5|0)&1)?'#07090b':gl;c.fillRect(x,hy-.2,1.05,.17)}glassFx(c,v.glass.f,hx-.32,-hy*.86,hx-.08,hy*.86,v.id*.137);
  c.fillStyle='rgba(0,0,0,.18)';c.fillRect(-hx*.6,-.6,1.6,1.2);c.fillRect(hx*.1,-.5,1.2,1);c.fillStyle='rgba(255,255,255,.2)';c.fillRect(-hx+.4,-hy*.5,v.len-1.2,.12);
  c.fillStyle='#ffb000';c.fillRect(hx-.5,-.5,.1,1)}
 else if(st==='tractor'){c.fillStyle=hi;c.fillRect(0,-hy*.42,hx-.1,hy*.84);c.fillStyle='rgba(0,0,0,.25)';for(let x=.3;x<hx-.2;x+=.25)c.fillRect(x,-hy*.42,.06,hy*.84);
  c.fillStyle='#222';c.beginPath();c.arc(hx*.55,-hy*.25,.1,0,TAU);c.fill();
  c.fillStyle=gl;c.fillRect(-hx*.7,-hy*.62,hx*.68,hy*1.24);c.fillStyle=shade(col,1.15);c.fillRect(-hx*.62,-hy*.52,hx*.52,hy*1.04);c.fillStyle='#e8a800';c.fillRect(-hx*.4,-.1,.2,.2)}
 lamps(c,v,hx,hy,night);
 // skade
 if(v.dents.length){for(const d of v.dents){const k=clamp(d.depth*2.2,0,.85);c.fillStyle=`rgba(0,0,0,${k*.3})`;c.beginPath();c.arc(d.x+d.nx*d.depth*.6,d.y+d.ny*d.depth*.6,d.r*.85,0,TAU);c.fill();c.fillStyle=`rgba(0,0,0,${k*.4})`;c.beginPath();c.arc(d.x+d.nx*d.depth*.7,d.y+d.ny*d.depth*.7,d.r*.45,0,TAU);c.fill();if(d.depth>.2){c.strokeStyle=`rgba(255,255,255,${k*.35})`;c.lineWidth=.04;c.beginPath();c.arc(d.x+d.nx*d.depth*.5,d.y+d.ny*d.depth*.5,d.r*.62,d.seed*6,d.seed*6+2.2);c.stroke()}
  c.strokeStyle=`rgba(230,230,230,${k*.55})`;c.lineWidth=.04;c.beginPath();for(let j=0;j<3;j++){const a=d.seed*9+j*2.1,r=d.r*.5;c.moveTo(d.x+cos(a)*r*.2,d.y+sin(a)*r*.2);c.lineTo(d.x+cos(a+.4)*r,d.y+sin(a+.4)*r)}c.stroke()}}
 const zf=v.zone.f;if(zf>.35&&!v.wrecked&&v.glass.f<1&&(st==='sedan'||st==='sport'||st==='police')){c.strokeStyle='rgba(235,245,255,.7)';c.lineWidth=.03;c.beginPath();const ws=hx*.35;c.moveTo(ws-.2,0);c.lineTo(ws-.05,-hy*.5);c.moveTo(ws-.2,0);c.lineTo(ws-.4,hy*.6);c.moveTo(ws-.2,0);c.lineTo(ws-.1,hy*.3);c.stroke()}
 if(!v.parts.dl){c.fillStyle='#1a1a1a';c.fillRect(-.5,-hy,1,.14)}if(!v.parts.dr){c.fillStyle='#1a1a1a';c.fillRect(-.5,hy-.14,1,.14)}
 if(v.burning||v.wrecked){const k=v.wrecked?.55:clamp(v.burnT/12,0,.5);c.fillStyle=`rgba(15,10,8,${k})`;pathOutline(c,v.outline);c.fill()}}
function drawTractor(c,v,col,night){const S=v.spec,hx=v.len/2,hy=v.wid/2,rx=-S.wbR,gl=glassCol(v);
 // forhjul (styrer)
 for(const sd of[-1,1]){c.save();c.translate(S.wbF,sd*hy*.62);c.rotate(v.delta);c.fillStyle='#161616';c.fillRect(-.42,-.17,.84,.34);c.restore()}
 // panser og ramme
 c.fillStyle=shade(col,.8);c.fillRect(-hx+.2,-.42,v.len-.3,.84);c.fillStyle=col;E.rr(c,-.1,-hy*.42,hx+.02,hy*.84,.18);c.fill();c.fillStyle='rgba(0,0,0,.25)';for(let x=.25;x<hx-.2;x+=.22)c.fillRect(x,-hy*.42+.06,.06,hy*.84-.12);
 c.fillStyle='#ddd';c.fillRect(hx-.12,-hy*.3,.1,hy*.6);c.fillStyle='#222';c.beginPath();c.arc(hx*.45,-hy*.28,.09,0,TAU);c.fill();
 // førerhus
 c.fillStyle=gl;c.fillRect(-hx+.25,-hy*.6,hx*.95,hy*1.2);c.fillStyle=shade(col,1.12);c.fillRect(-hx+.38,-hy*.5,hx*.7,hy);c.fillStyle='#e8a800';c.fillRect(-hx*.5,-.1,.2,.2);
 // store bakhjul med skjermer
 for(const sd of[-1,1]){const y=sd*(hy-.29),fl=v.flat[sd<0?2:3];c.fillStyle='#121212';c.fillRect(rx-.78,y-.29,1.56,.58);c.fillStyle='#2c2c2c';for(let x=rx-.7;x<rx+.75;x+=.2)c.fillRect(x,y-.29,.08,.58);if(fl){c.fillStyle='#777';c.fillRect(rx-.3,y-.06,.6,.12)}
  c.fillStyle=col;c.fillRect(rx-.82,y-sd*.36-.07,1.64,.14)}
 lamps(c,v,hx,hy*.45,night);
 if(v.dents.length){for(const d of v.dents){c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.arc(d.x*.8,d.y*.6,d.r*.4,0,TAU);c.fill()}}
 if(v.burning||v.wrecked){c.fillStyle=`rgba(15,10,8,${v.wrecked?.55:.3})`;c.fillRect(-hx,-hy,v.len,v.wid)}}
function drawVehicles(c){const night=1-W.daylight(),vis=VK.visV;vis.length=0;
 for(const v of W.vehicles){if(!v.body||v._dead)continue;if(W.inView(v.x,v.y,v.len+(v.z||0)*2))vis.push(v)}
 // skygger (følger sola hvis W.sun finnes; høyde og hopp gir lengre, mykere skygge)
 if(!W.carShadowsDrawn){const su=W.sun,sa=su&&su.a!=null?su.a:.98,el=su&&su.elev!=null?clamp(su.elev,.25,1.5):.95,sl=1/Math.tan(el),sx=cos(sa)*sl,sy=sin(sa)*sl,dk=su&&su.elev!=null&&su.elev<.05?.18:.32;
  c.fillStyle='rgba(0,0,0,'+dk+')';for(const v of vis){if(v.inWater)continue;const z=v.z||0,h=(v.len>7?2.2:1.05)+z;c.save();c.translate(v.x+sx*h*.4+.08,v.y+sy*h*.4+.1);c.rotate(v.a);if(z>.05){const k=1+z*.04;c.scale(k,k);c.globalAlpha=Math.max(.3,1-z*.13)}pathOutline(c,v.outline);c.fill();c.restore()}}
 for(const v of vis){c.save();const z=v.z||0;if(z>.01){const p=W.persp(v.x,v.y,z*2.2);c.translate(p.x,p.y);c.rotate(v.a);const k=1+z*.055;c.scale(k,k)}else{c.translate(v.x,v.y);c.rotate(v.a)}
  if(v.inWater){const sk=clamp((v.sinkT||0)/3.2,0,1);if(v.sunk){c.globalAlpha=.32;c.fillStyle='#0c1c26';pathOutline(c,v.outline);c.fill();c.globalAlpha=1;c.restore();continue}
   const s2=1-sk*.12;c.scale(s2,s2);c.globalAlpha=1-sk*.55;drawVehBody(c,v,night>.4);c.globalAlpha=1;c.fillStyle=`rgba(22,62,88,${.15+sk*.7})`;pathOutline(c,v.outline);c.fill();c.restore();continue}
  if(v.bumpVis&&W.t-v.bumpVis<.12)c.translate(0,-.04);
  if(v.landT&&W.t-v.landT<.25){const k=1-(W.t-v.landT)/.25,sq=clamp((v.landImp||0)/40,0,.06)*k;c.scale(1+sq,1+sq*1.5)}
  if(v.ghostT>0)c.globalAlpha=.45+.25*Math.sin(W.t*20);
  drawVehBody(c,v,night>.4);
  if(v.nitroOn&&!v.wrecked&&!W.fx.nitro)drawNitroFlame(c,v);
  c.globalAlpha=1;c.restore()}}
VK.visV=[];VK.drawVehBody=drawVehBody;VK.buildRaceOutline=buildRaceOutline;VK.SPEC=SPEC;VK.updateCargoMass=updateCargoMass;

/* ---------------- lys fra kjøretøy (registreres i update) ---------------- */
function vehLights(v,night){if(!W.inView(v.x,v.y,25))return;const a=v.a,c=cos(a),s=sin(a),hx=v.len/2,hy=v.wid/2;
 if(v.siren&&!v.wrecked){const ph=Math.floor((W.t+v.sirenPh)*6)%2;W.light(v.x,v.y,9,ph?'#3d7bff':(v.type==='politibil'?'#ff3d3d':'#3d7bff'),.85)}
 if(night<.25||v.wrecked)return;const lit=v.driver||v.lights;
 if(lit&&(v.lightsOk[0]||v.lightsOk[1])){const n=(v.lightsOk[0]?1:0)+(v.lightsOk[1]?1:0),fx=v.x+c*hx,fy=v.y+s*hx,big=v===W.player.veh;
  W.light(fx,fy,big?26:20,'#fff4d6',.9*night*(n/2+.25),{cone:{a:a+v.steerBias*.5,spread:big?.5:.42,len:big?30:22}})}
 if(lit||v.brakeOn){for(let i=2;i<4;i++){if(!v.lightsOk[i])continue;const ly=(i&1?1:-1)*hy*.7;W.light(v.x-hx*c-ly*s,v.y-hx*s+ly*c,v.brakeOn?3.2:1.8,v.revOn?'#ffffff':'#ff2a1a',v.brakeOn?.7:.4)}}}

/* ---------------- tegning: rekvisitter og dekor ---------------- */
function drawDecoGround(c){for(const d of VK.deco){
 if(d.type==='aker'){if(!(d.x+d.w>W.cam.view.x0&&d.x<W.cam.view.x1&&d.y+d.h>W.cam.view.y0&&d.y<W.cam.view.y1))continue;c.fillStyle='#6b5a30';c.fillRect(d.x,d.y,d.w,d.h);c.fillStyle='#8a9a3a';const vert=d.w<d.h;for(let s=.6;s<(vert?d.w:d.h);s+=1.4){if(vert)c.fillRect(d.x+s,d.y+.5,.55,d.h-1);else c.fillRect(d.x+.5,d.y+s,d.w-1,.55)}continue}
 if(!W.inView(d.x,d.y,(d.w||d.r*2||10)))continue;
 if(d.type==='dam'){c.fillStyle='#3b5a3a';c.beginPath();c.arc(d.x,d.y,d.r+.8,0,TAU);c.fill();c.fillStyle='#2b5f86';c.beginPath();c.arc(d.x,d.y,d.r,0,TAU);c.fill();c.fillStyle='rgba(160,210,255,.18)';c.beginPath();c.arc(d.x-d.r*.3+sin(W.t*.7)*.3,d.y-d.r*.3,d.r*.45,0,TAU);c.fill();
  c.strokeStyle='rgba(255,255,255,.15)';c.lineWidth=.08;for(let i=0;i<3;i++){const r=((W.t*.6+i*.33)%1)*d.r*.8;c.beginPath();c.arc(d.x+d.r*.2,d.y+d.r*.15,r,0,TAU);c.stroke()}}
 else if(d.type==='garasje'||d.type==='ambulanseplass'){c.strokeStyle=d.type==='garasje'?'rgba(255,255,255,.55)':'rgba(255,210,0,.75)';c.lineWidth=.18;for(let i=-1;i<=1;i++)c.strokeRect(d.x+i*4-1.6,d.y-3.5,3.2,7);c.save();c.translate(d.x,d.y+5);c.fillStyle=c.strokeStyle;c.font='900 1.1px sans-serif';c.textAlign='center';c.fillText(d.type==='garasje'?'UTRYKNING':'AMBULANSE',0,0);c.restore()}
 else if(d.type==='malmhaug'){c.fillStyle='#5e4632';c.beginPath();c.ellipse(d.x,d.y,d.w/2,d.h/2,0,0,TAU);c.fill();c.fillStyle='#7a5c42';c.beginPath();c.ellipse(d.x-1,d.y-1,d.w*.32,d.h*.3,0,0,TAU);c.fill();c.fillStyle='#8f6e52';c.beginPath();c.ellipse(d.x-2,d.y-2,d.w*.14,d.h*.13,0,0,TAU);c.fill()}
 else if(d.type==='skrap'){c.fillStyle='#4a4644';c.beginPath();c.ellipse(d.x,d.y,d.w/2,d.h/2,0,0,TAU);c.fill();for(let i=0;i<40;i++){const u=((i*37+7)%100)/100-.5,w2=((i*61+3)%100)/100-.5;if(u*u*4+w2*w2*4>1)continue;c.save();c.translate(d.x+u*d.w,d.y+w2*d.h);c.rotate(i*1.7);c.fillStyle=['#7a7470','#8a5a3a','#5a5f66','#9a9590'][i%4];c.fillRect(-.9,-.2,1.8,.4);c.restore()}}}}
function drawDecoHigh(c){for(const d of VK.deco){if(d.type!=='kalesje'||!W.inView(d.x,d.y,d.w))continue;const h=5,p=W.persp(d.x,d.y,h),br=d.state==='broken';
 c.fillStyle='rgba(0,0,0,.18)';c.fillRect(d.x-d.w/2+.6,d.y-d.h/2+.9,d.w,d.h);
 c.save();c.translate(p.x,p.y);if(br)c.rotate(.04);c.globalAlpha=.82;c.fillStyle=br?'#7a6e66':'#e8e8ea';c.fillRect(-d.w/2,-d.h/2,d.w,d.h);c.fillStyle=br?'#5a3a30':'#c8302a';c.fillRect(-d.w/2,-d.h/2,d.w,.8);c.fillRect(-d.w/2,d.h/2-.8,d.w,.8);
 c.globalAlpha=1;c.fillStyle='#fff';c.font='900 1.4px sans-serif';c.textAlign='center';c.textBaseline='middle';if(!br)c.fillText('DRIVSTOFF',0,0);c.restore()}}
function treeCanopy(c,r){const big=!r.small,h=big?7:4.5,R=big?2.6:1.5;let x=r.x,y=r.y;if(r.shakeT>0){x+=sin(W.t*45)*r.shakeT*.35;y+=cos(W.t*39)*r.shakeT*.3}
 const p=W.persp(x,y,h);const ch=r.charred,bt=r.burning;
 const g=ch?['#2b2723','#3a332c','#1f1c19']:bt?['#4a3a1c','#6a4a1c','#3a2a12']:big?['#2f5f2a','#3d7a34','#4f9443']:['#3a6e32','#4b8a3f','#5ea64e'];
 for(let i=0;i<5;i++){const a=r.seed*9+i*1.3,rr=R*(i?.55:.8),ox=i?cos(a)*R*.45:0,oy=i?sin(a)*R*.45:0;c.fillStyle=g[i%3];c.beginPath();c.arc(p.x+ox,p.y+oy,rr,0,TAU);c.fill()}
 c.fillStyle='rgba(255,255,255,.08)';c.beginPath();c.arc(p.x-R*.3,p.y-R*.3,R*.4,0,TAU);c.fill()}
function drawPropsLow(c){const night=1-W.daylight();
 for(const r of W.props){if(!W.inView(r.x,r.y,8))continue;const t=r.type,st=r.state;
  if(st==='fallen'){if(r.falling){c.fillStyle=t==='tre'?'#5a3f26':'#3a3d40';c.beginPath();c.arc(r.base.x,r.base.y,t==='tre'?(r.small?.22:.4):.15,0,TAU);c.fill();continue}c.save();c.translate(r.x,r.y);c.rotate(r.a);const L=r.D.fall.len,w=r.D.fall.w;
   if(t==='tre'){c.fillStyle='#5a3f26';c.fillRect(-L/2,-w/2,L,w);c.fillStyle=r.charred?'#2b2723':'#3f7a35';c.beginPath();c.arc(L/2-.6,0,r.small?1.3:2.2,0,TAU);c.fill();c.fillStyle=r.charred?'#3a332c':'#4f9443';c.beginPath();c.arc(L/2-1.1,.5,r.small?.9:1.5,0,TAU);c.fill()}
   else if(t==='skilt'){c.fillStyle='#8a8e92';c.fillRect(-L/2,-w/4,L,w/2);c.save();c.translate(L/2-.2,0);signPlate(c,r.sign,.9);c.restore()}
   else{c.fillStyle='#55595e';c.fillRect(-L/2,-w/2,L,w);c.fillStyle='#3a3d40';c.fillRect(L/2-.5,-w,.6,w*2);if(t==='signal'){c.fillStyle='#111';c.fillRect(L/2-.6,-.3,.6,.6)}}
   if(t==='tre'||t==='lykt'||t==='signal'){if(r.base){c.restore();c.fillStyle=t==='tre'?(r.charred?'#2a2420':'#6b4a2a'):'#2a2c2e';c.beginPath();c.arc(r.base.x,r.base.y,t==='tre'?(r.small?.24:.42):.16,0,TAU);c.fill();if(t==='tre'){c.fillStyle='#c9a66b';c.beginPath();c.arc(r.base.x,r.base.y,r.small?.14:.28,0,TAU);c.fill()}continue}}
   c.restore();continue}
  if(t==='skilt'){c.fillStyle='#55595e';c.beginPath();c.arc(r.x,r.y,.07,0,TAU);c.fill();continue}
  if(t==='busskur'){if(st==='broken'){c.fillStyle='rgba(205,230,245,.45)';for(let i=0;i<14;i++){const u=((r.seed*97+i*.37)%1)-.5,w2=((r.seed*53+i*.61)%1)-.5;c.fillRect(r.x+u*4.2,r.y+w2*2.2,.16,.12)}c.strokeStyle='#4a4e52';c.lineWidth=.1;c.beginPath();c.moveTo(r.x-1.7,r.y-.45);c.lineTo(r.x-1.5,r.y+.5);c.moveTo(r.x+1.7,r.y-.45);c.lineTo(r.x+1.95,r.y+.3);c.stroke()}
   else{c.fillStyle='rgba(0,0,0,.18)';c.fillRect(r.x-1.5,r.y-.3,3.4,1.1)}continue}
  if(t==='lykt'||t==='signal'){c.fillStyle='#3a3d40';c.beginPath();c.arc(r.x,r.y,t==='lykt'?.2:.16,0,TAU);c.fill();if(st==='broken'){c.fillStyle='#222';c.beginPath();c.arc(r.x,r.y,.12,0,TAU);c.fill()}continue}
  if(t==='tre'){if(st==='ok'||st==='burnt'){const R=r.small?1.5:2.6;c.fillStyle='rgba(0,0,0,.16)';c.beginPath();c.ellipse(r.x+R*.35,r.y+R*.5,R*.95,R*.8,0,0,TAU);c.fill()}c.fillStyle=r.charred?'#2a2420':'#5a3f26';c.beginPath();c.arc(r.x,r.y,r.small?.22:.4,0,TAU);c.fill();continue}
  if(t==='hydrant'){if(r.water>0){c.fillStyle='rgba(90,150,210,.35)';c.beginPath();c.ellipse(r.x,r.y+.3,Math.min(4,1+(30-r.water)*.12),Math.min(3,.8+(30-r.water)*.09),0,0,TAU);c.fill()}
   c.fillStyle='#c81e1e';c.beginPath();c.arc(r.x,r.y,st==='broken'?.14:.22,0,TAU);c.fill();if(st!=='broken'){c.fillStyle='#ffcf3a';c.beginPath();c.arc(r.x,r.y,.1,0,TAU);c.fill();c.fillStyle='#a51616';c.fillRect(r.x-.32,r.y-.06,.64,.12)}continue}
  c.save();c.translate(r.x,r.y);c.rotate(r.a);
  if(t==='postkasse'){c.fillStyle='#c8102e';c.fillRect(-.25,-.21,.5,.42);c.fillStyle='#ffcf00';c.beginPath();c.arc(0,0,.09,0,TAU);c.fill();c.fillStyle='rgba(0,0,0,.3)';c.fillRect(-.25,-.21,.5,.06)}
  else if(t==='gjerde'){c.fillStyle=r.charred?'#2a2420':'#b89a6a';c.fillRect(-r.len/2,-.07,r.len,.14);c.fillStyle='#7a6040';c.fillRect(-r.len/2,-.12,.18,.24);c.fillRect(r.len/2-.18,-.12,.18,.24)}
  else if(t==='benk'){c.fillStyle='#333';c.fillRect(-.8,-.3,.12,.6);c.fillRect(.68,-.3,.12,.6);c.fillStyle=r.charred?'#2a2420':'#8a5a32';for(let i=0;i<4;i++)c.fillRect(-.9,-.27+i*.14,1.8,.1)}
  else if(t==='soppel'){if(r.spill){c.fillStyle='#d8d8c8';for(let i=0;i<7;i++)c.fillRect(cos(i*2.3)*.8,sin(i*1.7)*.7,.18,.14)}c.fillStyle='#2f6e3a';c.beginPath();c.arc(0,0,.33,0,TAU);c.fill();c.fillStyle='#3f8a4a';c.beginPath();c.arc(0,0,.25,0,TAU);c.fill()}
  else if(t==='tonne'){c.fillStyle=r.explosive?'#b8352a':'#2f5f9a';c.beginPath();c.arc(0,0,.3,0,TAU);c.fill();c.strokeStyle='rgba(0,0,0,.4)';c.lineWidth=.05;c.beginPath();c.arc(0,0,.22,0,TAU);c.stroke();if(r.explosive){c.fillStyle='#ffcf00';c.beginPath();c.moveTo(0,-.13);c.lineTo(.12,.08);c.lineTo(-.12,.08);c.closePath();c.fill()}c.fillStyle='#333';c.beginPath();c.arc(.1,-.1,.05,0,TAU);c.fill()}
  else if(t==='pall'){c.fillStyle=r.charred?'#2a2420':'#c9a66b';for(let i=0;i<5;i++)c.fillRect(-.6,-.5+i*.22,1.2,.14);c.fillStyle='rgba(0,0,0,.2)';c.fillRect(-.6,-.5,.14,1);c.fillRect(.46,-.5,.14,1)}
  c.restore()}
 for(const d of VK.debris){if(!d.body||!W.inView(d.x,d.y,2))continue;drawDebris(c,d)}}
function drawDebris(c,d){const w=d.w,h=d.h,p=d.part;c.save();c.translate(d.x,d.y);
 if(!d.flat){c.fillStyle='rgba(0,0,0,.28)';c.save();c.translate(.12,.18);c.rotate(d.a);c.fillRect(-w/2,-h/2,w,h);c.restore()}
 c.rotate(d.a);
 if(p==='wheel'){c.fillStyle='#121212';c.beginPath();c.arc(0,0,w/2,0,TAU);c.fill();c.fillStyle='#8a8e92';c.beginPath();c.arc(0,0,w*.24,0,TAU);c.fill();c.strokeStyle='#2c2c2c';c.lineWidth=.05;c.beginPath();for(let i=0;i<5;i++){const a=i/5*TAU;c.moveTo(0,0);c.lineTo(cos(a)*w*.22,sin(a)*w*.22)}c.stroke()}
 else if(p==='hood'||p==='trunk'){c.fillStyle=d.col;E.rr(c,-w/2,-h/2,w,h,.12);c.fill();c.strokeStyle='rgba(0,0,0,.45)';c.lineWidth=.05;c.stroke();c.strokeStyle='rgba(255,255,255,.22)';c.lineWidth=.04;c.beginPath();c.moveTo(-w*.3,-h*.4);c.lineTo(-w*.1,0);c.lineTo(-w*.32,h*.38);c.moveTo(w*.15,-h*.3);c.lineTo(w*.3,h*.1);c.stroke();c.fillStyle='rgba(0,0,0,.2)';c.fillRect(-w/2,-h*.08,w,h*.16)}
 else if(p==='dl'||p==='dr'){c.fillStyle=d.col;c.fillRect(-w/2,-.35,w,.7);c.fillStyle='#22303f';c.fillRect(-w*.35,-.3,w*.55,.3);c.strokeStyle='rgba(0,0,0,.5)';c.lineWidth=.04;c.strokeRect(-w/2,-.35,w,.7)}
 else if(d.kind==='rubble'||d.mat==='stone'){c.fillStyle=d.col;c.beginPath();for(let i=0;i<6;i++){const a=i/6*TAU+d.seed,rr=.78+((d.seed*(i+3)*7.3)%1)*.3;c.lineTo(cos(a)*w/2*rr,sin(a)*h/2*rr)}c.closePath();c.fill();c.fillStyle='rgba(255,255,255,.16)';c.fillRect(-w*.3,-h*.32,w*.35,h*.25);c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=.04;c.stroke();
  if(d.rebar){c.strokeStyle='#6a4a3a';c.lineWidth=.05;c.beginPath();c.moveTo(-w*.2,0);c.lineTo(w*.7,-h*.4);c.moveTo(0,h*.1);c.lineTo(w*.6,h*.5);c.stroke()}}
 else{c.fillStyle=d.col;c.fillRect(-w/2,-h/2,w,h);c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=.04;c.strokeRect(-w/2,-h/2,w,h)}
 c.restore()}
function drawPropsMid(c){for(const r of W.props){const t=r.type;if(t!=='container'&&t!=='pumpe'&&t!=='trafo')continue;if(!W.inView(r.x,r.y,8))continue;c.save();c.translate(r.x+.25,r.y+.35);c.rotate(r.a);
  const w=t==='container'?r.w:r.D.bx[0],h=t==='container'?r.h:r.D.bx[1];c.fillStyle='rgba(0,0,0,.3)';c.fillRect(-w/2,-h/2,w,h);c.restore();c.save();c.translate(r.x,r.y);c.rotate(r.a);
  if(t==='container'){c.fillStyle=r.charred?'#2a2420':r.col;c.fillRect(-w/2,-h/2,w,h);c.fillStyle='rgba(0,0,0,.18)';for(let x=-w/2+.3;x<w/2;x+=.45)c.fillRect(x,-h/2+.1,.18,h-.2);c.strokeStyle='rgba(0,0,0,.4)';c.lineWidth=.08;c.strokeRect(-w/2,-h/2,w,h);
   if(r.dents)for(const d of r.dents){c.fillStyle='rgba(0,0,0,.32)';c.beginPath();c.ellipse(d.x,d.y,d.r,d.r*.7,0,0,TAU);c.fill();c.strokeStyle='rgba(255,255,255,.18)';c.lineWidth=.05;c.beginPath();c.arc(d.x-.1,d.y-.1,d.r*.7,3.6,5.4);c.stroke()}}
  else if(t==='pumpe'){c.fillStyle='#e8e8e8';c.fillRect(-w/2,-h/2,w,h);c.fillStyle='#c8302a';c.fillRect(-w/2,-h/2,w,.16);c.fillStyle='#1a1a1a';c.fillRect(-.2,-.12,.4,.24);c.strokeStyle='#222';c.lineWidth=.06;c.beginPath();c.moveTo(w/2,0);c.quadraticCurveTo(w/2+.5,.4,w/2+.2,.6);c.stroke()}
  else{c.fillStyle='#7d8288';c.fillRect(-w/2,-h/2,w,h);c.fillStyle='#5d6268';for(let x=-w/2+.2;x<w/2;x+=.3)c.fillRect(x,-h/2,.12,h);c.fillStyle='#ffcf00';c.beginPath();c.moveTo(0,-.35);c.lineTo(.3,.2);c.lineTo(-.3,.2);c.closePath();c.fill();c.fillStyle='#111';c.fillRect(-.03,-.2,.06,.25)}
  c.restore()}}
function signPlate(c,k,sc){sc=sc||1;c.lineWidth=.06*sc;
 if(k==='vike'){c.fillStyle='#fff';c.strokeStyle='#d01c1c';c.beginPath();c.moveTo(-.36*sc,-.26*sc);c.lineTo(.36*sc,-.26*sc);c.lineTo(0,.34*sc);c.closePath();c.fill();c.stroke()}
 else if(k==='p'){c.fillStyle='#1f5fb0';c.fillRect(-.28*sc,-.28*sc,.56*sc,.56*sc);c.fillStyle='#fff';c.font='900 '+(.4*sc)+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('P',0,.02*sc)}
 else if(k==='stopp'){c.fillStyle='#c81818';c.beginPath();for(let i=0;i<8;i++){const a=(i+.5)/8*TAU;c.lineTo(cos(a)*.32*sc,sin(a)*.32*sc)}c.closePath();c.fill();c.fillStyle='#fff';c.fillRect(-.2*sc,-.05*sc,.4*sc,.1*sc)}
 else{c.fillStyle='#fff';c.strokeStyle='#d01c1c';c.lineWidth=.09*sc;c.beginPath();c.arc(0,0,.3*sc,0,TAU);c.fill();c.stroke();c.fillStyle='#111';c.font='800 '+(.26*sc)+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('50',0,.02*sc)}}
function canopyAt(c,r,px,py){const big=!r.small,R=big?2.6:1.5,ch=r.charred,bt=r.burning;const g=ch?['#2b2723','#3a332c','#1f1c19']:bt?['#4a3a1c','#6a4a1c','#3a2a12']:big?['#2f5f2a','#3d7a34','#4f9443']:['#3a6e32','#4b8a3f','#5ea64e'];
 for(let i=0;i<5;i++){const a=r.seed*9+i*1.3,rr=R*(i?.55:.8),ox=i?cos(a)*R*.45:0,oy=i?sin(a)*R*.45:0;c.fillStyle=g[i%3];c.beginPath();c.arc(px+ox,py+oy,rr,0,TAU);c.fill()}
 c.fillStyle='rgba(255,255,255,.08)';c.beginPath();c.arc(px-R*.3,py-R*.3,R*.4,0,TAU);c.fill()}
function drawFalling(c,r){const D=r.D,k=Math.min(1,r.fallT/r.fallDur),th=k*k*Math.PI/2,sn=Math.sin(th),cs=Math.cos(th),ux=cos(r.a),uy=sin(r.a),bx=r.base.x,by=r.base.y,K=W.PERS,cx=W.cam.x,cy=W.cam.y;
 const P=(d,h)=>{const x=bx+ux*d*sn,y=by+uy*d*sn;return[x+(x-cx)*h*K,y+(y-cy)*h*K]};
 if(r.type==='tre'){const big=!r.small,H=big?7:4.5,L=D.fall.len,t=P(L*.9,L*.9*cs),cc=P(H,H*cs);
  c.fillStyle='rgba(0,0,0,.14)';c.beginPath();c.arc(bx+ux*H*sn+(big?.9:.5)*cs,by+uy*H*sn+(big?1.3:.75)*cs,big?2.4:1.4,0,TAU);c.fill();
  c.strokeStyle='#5a3f26';c.lineWidth=big?.55:.32;c.lineCap='round';c.beginPath();c.moveTo(bx,by);c.lineTo(t[0],t[1]);c.stroke();c.lineCap='butt';canopyAt(c,r,cc[0],cc[1])}
 else{const H=r.type==='lykt'?6.5:r.type==='signal'?3.5:2.4,t=P(H,H*cs);c.strokeStyle=r.type==='skilt'?'#8a8e92':'#4a4e52';c.lineWidth=r.type==='lykt'?.16:.12;c.beginPath();c.moveTo(bx,by);c.lineTo(t[0],t[1]);c.stroke();
  if(r.type==='lykt'){c.fillStyle='#2e3236';c.beginPath();c.ellipse(t[0],t[1],.42,.22,r.a,0,TAU);c.fill()}else if(r.type==='skilt'){c.save();c.translate(t[0],t[1]);signPlate(c,r.sign,1);c.restore()}else{c.fillStyle='#111';c.fillRect(t[0]-.3,t[1]-.3,.6,.6)}}}
function drawPropsHigh(c){const night=1-W.daylight();
 for(const r of W.props){if(r.falling){if(W.inView(r.x,r.y,12))drawFalling(c,r);continue}
  if(r.type==='skilt'&&r.state==='ok'){if(!W.inView(r.x,r.y,4))continue;const tp=W.persp(r.x,r.y,2.4);c.strokeStyle='#8a8e92';c.lineWidth=.08;c.beginPath();c.moveTo(r.x,r.y);c.lineTo(tp.x,tp.y);c.stroke();c.save();c.translate(tp.x,tp.y);signPlate(c,r.sign,1);c.restore();continue}
  if(r.type==='busskur'&&r.state==='ok'){if(!W.inView(r.x,r.y,6))continue;const h=2.5,K=W.PERS,cx=W.cam.x,cy=W.cam.y,x0=r.x-1.7,x1=r.x+1.7,y0=r.y-.45,y1=r.y+.45,pp=(x,y)=>[x+(x-cx)*h*K,y+(y-cy)*h*K];
   const a=pp(x0,y0),b=pp(x1,y0),d=pp(x1,y1),e=pp(x0,y1);c.strokeStyle='#3e4246';c.lineWidth=.09;c.beginPath();for(const [x,y,q] of[[x0,y0,a],[x1,y0,b],[x1,y1,d],[x0,y1,e]]){c.moveTo(x,y);c.lineTo(q[0],q[1])}c.stroke();
   const by=r.flip?y0:y1,bq=r.flip?[a,b]:[e,d];c.fillStyle='rgba(170,205,225,.32)';c.beginPath();c.moveTo(x0,by);c.lineTo(x1,by);c.lineTo(bq[1][0],bq[1][1]);c.lineTo(bq[0][0],bq[0][1]);c.closePath();c.fill();
   c.fillStyle='rgba(150,190,215,.45)';c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.lineTo(d[0],d[1]);c.lineTo(e[0],e[1]);c.closePath();c.fill();c.strokeStyle='#3e4246';c.lineWidth=.12;c.stroke();
   c.fillStyle='#ffd23d';c.fillRect((a[0]+b[0])/2-.35,(a[1]+e[1])/2-.15,.7,.3);continue}
  if(r.state!=='ok'&&r.state!=='burnt'&&!(r.type==='hydrant'&&r.water>0))continue;if(!W.inView(r.x,r.y,10))continue;
  if(r.type==='tre')treeCanopy(c,r);
  else if(r.type==='lykt'){const top=W.persp(r.x,r.y,6.5),hx=top.x+cos(r.arm)*1.5,hy=top.y+sin(r.arm)*1.5;c.strokeStyle='#4a4e52';c.lineWidth=.16;c.beginPath();c.moveTo(r.x,r.y);c.lineTo(top.x,top.y);c.lineTo(hx,hy);c.stroke();
   c.fillStyle='#2e3236';c.beginPath();c.ellipse(hx,hy,.42,.22,r.arm,0,TAU);c.fill();c.fillStyle=night>.3?'#fff2c4':'#d9d6c8';c.beginPath();c.ellipse(hx,hy,.28,.13,r.arm,0,TAU);c.fill();
   if(night>.3){c.save();c.globalCompositeOperation='lighter';E.drawGlow(c,hx,hy,1.4,'#ffd59a',.6*night);c.restore()}}
  else if(r.type==='signal'){const top=W.persp(r.x,r.y,3.5);c.strokeStyle='#33363a';c.lineWidth=.12;c.beginPath();c.moveTo(r.x,r.y);c.lineTo(top.x,top.y);c.stroke()}
  else if(r.type==='hydrant'&&r.water>0){const k=Math.min(1,r.water/6),h=7*k;for(let i=0;i<6;i++){const f=((W.t*2.2+i/6)%1),p=W.persp(r.x+sin(i*2.1+W.t*3)*.3*f,r.y+cos(i*1.7)*.3*f,h*(1-(2*f-1)*(2*f-1)));c.fillStyle=`rgba(170,215,255,${.55*(1-f*.6)})`;c.beginPath();c.arc(p.x,p.y,.25+f*.5,0,TAU);c.fill()}
   const tp=W.persp(r.x,r.y,h);c.fillStyle='rgba(220,240,255,.6)';c.beginPath();c.arc(tp.x,tp.y,.5,0,TAU);c.fill()}}
 drawDecoHigh(c);
 // reserve-flammer
 if(VK.flames.length){c.save();c.globalCompositeOperation='lighter';for(let f of VK.flames){if(!f.alive||!f.fb||!W.inView(f.x,f.y,6))continue;const s=Math.max(.3,f.size),fl=.85+.15*Math.sin(W.t*23+f.x);if(f.h){const p=W.persp(f.x,f.y,f.h);f=Object.assign({},f,{x:p.x,y:p.y})}
  E.drawGlow(c,f.x,f.y,s*2.4*fl,'#ff5a14',.55);E.drawGlow(c,f.x+sin(W.t*9+f.y)*.2*s,f.y-.3*s,s*1.4*fl,'#ffa53a',.8);E.drawGlow(c,f.x,f.y-.2*s,s*.7,'#fff1b0',.8)}c.restore()}}
function drawFallbackDecals(c){const F=VK.fb;c.fillStyle='rgba(15,12,10,.32)';for(const s of F.scorch){if(!W.inView(s.x,s.y,s.r))continue;c.beginPath();c.arc(s.x,s.y,s.r,0,TAU);c.fill()}
 const S=F.skids;if(S.length){c.strokeStyle='rgba(15,15,15,.45)';c.lineCap='round';c.lineWidth=.22;c.beginPath();for(let i=0;i<S.length;i+=6){if(!W.inView(S[i],S[i+1],2))continue;c.moveTo(S[i],S[i+1]);c.lineTo(S[i+2],S[i+3])}c.stroke();c.lineCap='butt'}}

/* ---------------- per-bilde oppdatering av kjøretøy ---------------- */
function vehFrame(v,dt,night){if(!v.body||v._dead)return;
 const cg=v.cargo,q=cg&&cg.qty?cg.qty:0;if(q!==v._cq||(cg?cg.item:null)!==v._ci)updateCargoMass(v);
 if(v.driver==='player'&&!v.wrecked&&v.engine>0){v.fuel=Math.max(0,v.fuel-(.003+v.load*v.spec.P/1e5*.045)*dt*Math.max(.2,v.rpm));if(v.fuel<=0&&!v._fuelMsg){W.toast('Tom for drivstoff!','#ffb347');v._fuelMsg=true}if(v.fuel>1)v._fuelMsg=false}
 v.surfT-=dt;if(v.surfT<=0){v.surfT=.25;surfUpdate(v)}
 if(!!v.siren!==v.sirenOn){v.sirenOn=!!v.siren;try{W.sfx.siren(v,v.sirenOn)}catch(e){}}
 if(v.sirenOn){v.sirT=(v.sirT||0)-dt;if(v.sirT<=0){v.sirT=1.5;W.event('siren',v.x,v.y,45,{ent:v})}}
 const vis=W.inView(v.x,v.y,30);
 if(!v.wrecked&&v.engine<.68&&vis){v.smokeT-=dt;if(v.smokeT<=0){const e=v.engine;v.smokeT=.08+e*.3;const p=lw(v,v.len/2-.9,rnd(-.3,.3));W.fx.smoke(p.x,p.y,(1-e)*1.3,e>.42?'#d6d6d6':e>.2?'#8a8a8a':'#262626')}}
 if(v.burning){v.burnT+=dt;const p=lw(v,v.wrecked?0:v.len/2-1,0);const sz=v.wrecked?clamp(v.wreckFire/8,.5,2.2):clamp(.5+v.burnT*.25,.5,2);
  if(!v.flame||v.flame.alive===false)v.flame=mkFlame(p.x,p.y,sz);v.flame.x=p.x;v.flame.y=p.y;v.flame.size=sz;
  if(vis&&Math.random()<dt*5)W.fx.smoke(p.x,p.y,sz,'#202020');
  if(!v.wrecked){v.hp=Math.max(0,v.hp-dt*2.2);v.engine=Math.max(0,v.engine-dt*.03);if(v.burnT>=v.fuse)explodeVeh(v)}
  else{v.wreckFire-=dt;if(!v.secBoom&&!v.inWater&&!raceSafe(v)&&v.wreckFire>3&&Math.random()<dt*.07){v.secBoom=true;W.explode(v.x+rnd(-.5,.5),v.y+rnd(-.5,.5),.8,v);v.wreckFire+=8;W.fx.debris(v.x,v.y,'#2a2522',8,.3)}if(v.wreckFire<=0){v.burning=false}}}
 else if(v.flame){killFlame(v.flame);v.flame=null}
 if(v.wrecked&&!v.burning&&vis&&Math.random()<dt*1.2){W.fx.smoke(v.x,v.y,.6,'#555')}
 // dekkspor og hvin
 if(vis&&v.slipMax>.28){for(let i=0;i<4;i++){const lx=i<2?v.spec.wbF:-v.spec.wbR,ly=(i&1?1:-1)*v.spec.track/2,p=lw(v,lx,ly);
   if(v.wslip[i]>.28){const o=v.wp[i];if(o&&hyp(o.x-p.x,o.y-p.y)<3)W.fx.skid(o.x,o.y,p.x,p.y,v.len>7?.32:.24,Math.min(.55,v.wslip[i]*.7));if(!o)v.wp[i]={x:p.x,y:p.y};else{o.x=p.x;o.y=p.y}
    if(Math.random()<dt*v.wslip[i]*(v.racer?13:6)){if(W.fx.tireSmoke)W.fx.tireSmoke(p.x,p.y,v.wslip[i],null,v);else W.fx.smoke(p.x,p.y,.35*v.wslip[i]*(v.racer?1.7:1),'#d4d4d4')}}else v.wp[i]=null}
  if(v!==W.player.veh&&W.sfx.tire)W.sfx.tire(v.x,v.y,v.slipMax*.6)}
 else{v.wp[0]=v.wp[1]=v.wp[2]=v.wp[3]=null}
 if(vis){const spd=v.speed();for(let i=0;i<4;i++){if(v.wheelOff[i]&&spd>1.5&&!v.inWater){const p=lw(v,i<2?v.spec.wbF:-v.spec.wbR,(i&1?1:-1)*v.wid*.42);if(Math.random()<dt*(10+spd*2))W.fx.sparks(p.x,p.y,-v.lastV.x,-v.lastV.y,Math.round(2+spd*.25));W.sfx.scrape(p.x,p.y,clamp(spd/18,.15,.85));const G=v.gp||(v.gp=[]),o=G[i];if(o&&hyp(o.x-p.x,o.y-p.y)<3)W.fx.skid(o.x,o.y,p.x,p.y,.07,.35,'#a9a6a0');G[i]={x:p.x,y:p.y}}
   else if(v.flat[i]&&spd>7&&Math.random()<dt*spd*.4){const p=lw(v,i<2?v.spec.wbF:-v.spec.wbR,(i&1?1:-1)*v.wid/2);W.fx.sparks(p.x,p.y,-cos(v.a),-sin(v.a),3)}}
  if(v.driver&&!v.wrecked&&v.engine>0&&v.load>.5&&Math.random()<dt*7){const p=lw(v,-v.len/2-.1,v.wid*.3);W.fx.exhaust(p.x,p.y,-cos(v.a),-sin(v.a),v.engine<.3)}}
 vehLights(v,night);
 if(v.nitroOn&&!v.wrecked&&vis&&W.fx.nitro){try{W.fx.nitro(v)}catch(e){}}
 const isPl=v===W.player.veh,wantEng=v.driver&&!v.wrecked&&v.engine>0&&v.fuel>0&&(isPl||((VK.hasFx||v.racer)&&camDist(v.x,v.y)<(v.racer?90:60)));
 if(wantEng){if(!v.eng){try{v.eng=W.sfx.engine(v)}catch(e){v.eng=null}}if(v.eng)v.eng.set(clamp(v.rpm,0,1),v.load||0,v.spec.turbo?v.boost:isPl&&v.load>.9&&v.gear===1?.3:0)}else if(v.eng){try{v.eng.stop()}catch(e){}v.eng=null}
 // AI kjører aldri ut i vann (elvebredd, kollapset bro) – gjelder også utrykning og politijakt
 if(v.driver==='ai'&&!v.inWater&&W.river&&v.y>W.river.y0-45&&v.y<W.river.y1+45){const lv=v.body.getLinearVelocity(),sp=hyp(lv.x,lv.y);if(sp>.4){const ux=lv.x/sp,uy=lv.y/sp,d=v.len/2+1.2+sp*sp/12;v.waterAhead=W.groundAt(v.x+ux*d,v.y+uy*d)==='water'&&W.groundAt(v.x,v.y)!=='water'}else v.waterAhead=false}else v.waterAhead=false;
 if(v.ai)aiUpdate(v,dt);
 else if(v.driver==='ai'&&!v.traffic&&!v.racer){v.ctrl.throttle=0;v.ctrl.brake=0;v.ctrl.hand=true}}

/* ---------------- brannbil: vannkanon ---------------- */
function sprayWater(v,tx,ty){if(!v||v.wrecked)return false;const p=lw(v,v.len*.15,0),dx=tx-p.x,dy=ty-p.y,d=hyp(dx,dy);if(d>26)return false;
 W.fx.water(p.x,p.y,dx/d*Math.min(1,d/8),dy/d*Math.min(1,d/8),2);if(Math.random()<.5)W.fx.water(tx+rnd(-1,1),ty+rnd(-1,1),0,-1,1.5);
 VK.sprays.push({x0:p.x,y0:p.y,x1:tx,y1:ty,t:W.t});W.extinguish(tx,ty,4.5,.03);return true}
VK.sprays=[];
function drawSprays(c){if(!VK.sprays.length)return;VK.sprays=VK.sprays.filter(s=>W.t-s.t<.12);c.save();c.lineCap='round';for(const s of VK.sprays){const mx=(s.x0+s.x1)/2,my=(s.y0+s.y1)/2,h=Math.min(6,hyp(s.x1-s.x0,s.y1-s.y0)*.25),cp=W.persp(mx,my,h);
  c.strokeStyle='rgba(190,225,255,.55)';c.lineWidth=.35;c.beginPath();c.moveTo(s.x0,s.y0);c.quadraticCurveTo(cp.x,cp.y,s.x1,s.y1);c.stroke();c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=.12;c.stroke()}c.restore()}

/* ---------------- modul ---------------- */
function propsFrame(dt,night){for(const r of W.props){if(r.shakeT>0)r.shakeT=Math.max(0,r.shakeT-dt*1.6);
 if(r.falling){r.fallT+=dt;if(r.type==='tre'&&Math.random()<dt*14){const k=Math.sin(Math.min(1,r.fallT/r.fallDur)**2*Math.PI/2),L=r.D.fall.len*.85;W.fx.debris(r.base.x+cos(r.a)*L*k,r.base.y+sin(r.a)*L*k,Math.random()<.5?'#3f7a35':'#5ea64e',2,.25)}
  if(r.fallT>=r.fallDur){r.falling=false;landProp(r)}}
 else if(r.noCar&&r.body&&Math.random()<dt*6){let ov=false;const L=r.D.fall?r.D.fall.len:2,c=cos(r.a),s=sin(r.a);for(const e of W.near(r.x,r.y,L/2+4,['car'])){if(E.segDist(e.x,e.y,r.x-c*L/2,r.y-s*L/2,r.x+c*L/2,r.y+s*L/2)<e.wid/2+.9){ov=true;break}}
  if(!ov){r.noCar=false;const f=r.body.getFixtureList();if(f)f.setFilterData({categoryBits:W.CAT.PROP,maskBits:0xffff,groupIndex:0})}}
 if(r.type==='hydrant'&&r.water>0){r.water-=dt;if(W.inView(r.x,r.y,15)&&Math.random()<.6)W.fx.water(r.x+rnd(-.2,.2),r.y,rnd(-.3,.3),-1,1.2);if(Math.random()<dt*2)W.extinguish(r.x,r.y,5,.05);if(r.water<=0)r.water=0}
 if(r.sparkT>0){r.sparkT-=dt;const b=r.base||r;if(Math.random()<dt*8&&W.inView(b.x,b.y,10)){W.fx.sparks(b.x,b.y,rnd(-1,1),rnd(-1,1),4);if(Math.random()<.3&&W.sfx.play)W.sfx.play('click',b.x,b.y)}}
 if(night>.25&&r.type==='lykt'&&r.state==='ok'&&W.inView(r.x,r.y,18)){W.light(r.x+cos(r.arm)*1.5,r.y+sin(r.arm)*1.5,11,'#ffd59a',.85*night,{bloom:.5})}}}
let hornHeld=0;
W.mods.push({name:'vehicles',order:20,
 init(){VK.hasFx=W.mods.some(m=>m.name==='fx');if(!VK.hasFx)installFallbacks();
  VK.vehImpact=vehImpact;VK.hurtVeh=hurtVeh;VK.addDent=addDent;VK.breakLights=breakLights;VK.igniteVeh=igniteVeh;VK.explodeVeh=explodeVeh;VK.breakStatic=breakStatic;VK.wl=wl;VK.lw=lw;VK.shatterProp=shatterProp;VK.propExplode=propExplode;
  if(!W.explodeHooks)W.explodeHooks=[];
  // trafikklys på knekte master slukkes
  W.drawSignals=function(c){for(const n of W.nodes){if(!n.signal||!W.inView(n.x,n.y,10))continue;const h=W.RW/2+.8;
   for(const [dx,dy,ax] of[[1,-1,'ns'],[-1,1,'ns'],[-1,-1,'ew'],[1,1,'ew']]){const x=n.x+dx*h,y=n.y+dy*h,m=VK.sigMast[n.id+'_'+dx+'_'+dy];c.fillStyle='#1a1a1a';c.fillRect(x-.35,y-.35,.7,.7);if(m&&m.state!=='ok'){c.fillStyle='#2a2a2a';c.beginPath();c.arc(x,y,.26,0,TAU);c.fill();continue}
    const s=W.signal(n.id,ax),col=s==='g'?'#3dff7a':s==='y'?'#ffd23d':'#ff3d3d';c.fillStyle=col;c.beginPath();c.arc(x,y,.26,0,TAU);c.fill();W.light(x,y,2.2,col,.5)}}};
  for(const v of W.vehicles)if(v.eng){try{v.eng.stop()}catch(e){}v.eng=null}VK.engVeh=null;
  VK.debris=[];VK.fires=[];VK.flames=[];VK.boomQ=[];VK.breakQ=[];VK.bfire=[];VK.sndT={};VK.sprays=[];VK.lodT=0;VK.trafT=.3;VK.fireT=0;VK.initial=true;VK.lodInit=false;VK.startT=W.t;
  W.pl.on('pre-solve',preSolve);genProps();genParking();propLOD();},
 update(dt){if(!(dt>0))return;const night=1-W.daylight(),P=W.player;
  boomQUpdate(dt);
  const L=W.vehicles;for(let i=0;i<L.length;i++)vehFrame(L[i],dt,night);
  // spillerens bil: motorlyd, dekkhvin, sirene på langt tut
  const pv=P.mode==='car'?P.veh:null;
  if(pv!==VK.engVeh){if(VK.engVeh&&VK.engVeh!==pv)VK.engVeh.lights=false;VK.engVeh=pv;
   if(pv){pv.playerUsed=true;pv.traffic=false;pv.abandoned=false;pv.ai=null;if(pv.parkSpot){pv.parkSpot.gone=true;pv.parkSpot.veh=null;pv.parkSpot=null}pv.lights=true}}
  if(pv){if(W.sfx.tire)W.sfx.tire(pv.x,pv.y,pv.slipMax||0);
   if(W.input.horn){hornHeld+=dt;if(hornHeld>.55&&!pv._sirTog&&pv.spec.siren){pv._sirTog=true;pv.siren=!pv.siren;W.toast(pv.siren?'Sirene PÅ':'Sirene AV','#9cc9ff')}}else{hornHeld=0;pv._sirTog=false}}
  // reserve: uten menneskemodul får spilleren en ny bil ved sykehuset
  if(P.mode==='car'&&!P.veh&&!W.spawnPerson&&P.downT==null){const h=W.buildings.find(b=>b.type==='sykehus')||W.buildings[0],d=h.dock;const v=W.spawnVehicle('personbil',d.x,d.y,d.a,{color:'#e8402a'});v.driver='player';P.veh=v}
  trafficUpdate(dt);
  VK.lodT-=dt;if(VK.lodT<=0){VK.lodT=.4;propLOD();parkingUpdate();cleanupUpdate();VK.lodInit=true;if(W.t-VK.startT>4)VK.initial=false;
   if(VK.flames.length>60||VK.flames.some(f=>!f.alive))VK.flames=VK.flames.filter(f=>f.alive);for(const k in VK.sndT)if(W.t-VK.sndT[k]>2)delete VK.sndT[k]}
  fireUpdate(dt);debrisUpdate();propsFrame(dt,night)},
 postStep(){const L=W.vehicles;for(let i=0;i<L.length;i++)physVeh(L[i]);processBreaks()},
 contact(info){try{onContact(info)}catch(e){console.error(e)}},
 drawGround(c){drawDecoGround(c)},
 drawDecal(c){if(!VK.hasFx)drawFallbackDecals(c)},
 drawLow(c){drawPropsLow(c)},
 drawMid(c){drawPropsMid(c);drawVehicles(c);drawSprays(c)},
 drawHigh(c){drawPropsHigh(c)}});
})();
