// RESPONS: «testplate» – bilen alene uten kollisjoner og med fast asfaltgrep, styrt direkte via veh.ctrl (spillerens hjelpere på).
// Måler gass (0–100, 60–200, 0–200, gassrespons), brems/rulling, styring (tid til utslag/retur), sideakselerasjon/giring og 90°-sving.
// Bruk: RP.run(carId, up, {analog:false}) → objekt med tall. Kjør i menyen (W.track = null).
window.RP={
 setup(car,up){const P=W.player;P.mode='meny';if(P.veh&&!P.veh._dead)W.remove(P.veh);P.veh=null;
  this.sv={blockAt:W.blockAt,offRoad:W.offRoad,groundAt:W.groundAt,gh:W.groundHooks};W.blockAt=()=>null;W.offRoad=()=>false;W.groundAt=()=>'road';W.groundHooks=[];
  W.assist={abs:true,antispinn:true,stabilitet:true,bremsehjelp:true};W.driftAssist=false;
  const v=W.spawnRacer(car,-60,-60,Math.PI/4,{upgrades:up||{},ai:false});v.driver='player';v.racer.player=false;
  const f=v.body.getFixtureList();f.setFilterData({categoryBits:W.CAT.CAR,maskBits:0,groupIndex:0});v.invulnT=1e9;this.v=v;P.veh=v;P.mode='meny';return v},
 done(){if(this.v&&!this.v._dead)W.remove(this.v);W.player.veh=null;W.input.steerA=undefined;W.input.steerMode=undefined;this.v=null;const s=this.sv;W.blockAt=s.blockAt;W.offRoad=s.offRoad;W.groundAt=s.groundAt;W.groundHooks=s.gh},
 place(x,y,a,sp){const v=this.v,B=v.body;B.setPosition(PL.Vec2(x,y));B.setAngle(a);B.setLinearVelocity(PL.Vec2(Math.cos(a)*sp,Math.sin(a)*sp));B.setAngularVelocity(0);B.setAwake(true);
  v.x=x;v.y=y;v.a=a;v.delta=0;v.pvx=sp;v.pvy=0;v.ax=0;v.ay=0;v.gear=1;v.boost=0;v.shiftT=0;v.nitroOn=false;v.nitro=0;v.hp=v.maxHp;v.engine=1;v.wheelspin=0;v.handT=5;v.inWater=false;
  // riktig gir for farten
  if(W.VK&&W.VK.gearTop){let g=1;while(g<v.spec.gears&&sp>W.VK.gearTop(v.spec,g)*.9)g++;v.gear=g}},
 step(ct){const v=this.v;v.ctrl=Object.assign({throttle:0,brake:0,steer:0,hand:false,nitro:false},ct);W.input.locked=false;if(ct.steerA!=null){W.input.steerA=ct.steerA;W.input.steerMode='ratt'}else{W.input.steerMode=this.mode||undefined;W.input.steerA=undefined}
  E.rt+=1/60;GAME.update(1/60,1/60);v.ctrl=Object.assign({throttle:0,brake:0,steer:0,hand:false,nitro:false},ct)},
 sp(){return this.v.speed()},
 fwd(){const v=this.v,l=v.body.getLinearVelocity(),a=v.body.getAngle();return l.x*Math.cos(a)+l.y*Math.sin(a)},
 // hold fart v0 med enkel gassregulator
 thrFor(v0){const e=v0-this.fwd();return e>0?Math.min(1,.35+e*.5):Math.max(0,.35+e*.6)},
 launch(){const v=this.v;this.place(-60,-60,Math.PI/4,0);v.gear=1;const m={};let t=0,d=0,px=v.x,py=v.y,first=null,a01=null;
  for(let i=0;i<60*20;i++){this.step({throttle:1});t+=1/60;const k=v.speed()*3.6;d+=Math.hypot(v.x-px,v.y-py);px=v.x;py=v.y;
   if(a01==null&&t>=.1)a01=+(v.speed()/t/9.81).toFixed(2);
   for(const s of[30,60,100,150,200,250])if(m[s]==null&&k>=s)m[s]=+t.toFixed(2);if(m.d100==null&&k>=100)m.d100=Math.round(d);if(k>=252)break}
  m.g01=a01;m['60_200']=m[200]!=null&&m[60]!=null?+(m[200]-m[60]).toFixed(2):null;m['100_200']=m[200]!=null?+(m[200]-m[100]).toFixed(2):null;return m},
 // gassrespons: fra 60 km/t uten gass → full gass; tid til 50 % / 90 % av endelig akselerasjon (målt 0,5 s etter)
 thrResp(){const v=this.v;this.place(-60,-60,Math.PI/4,60/3.6);for(let i=0;i<30;i++)this.step({throttle:0});const acc=[];let pv=this.fwd();
  for(let i=0;i<60;i++){this.step({throttle:1});const f=this.fwd();acc.push((f-pv)*60);pv=f}
  const sm=acc.map((a,i)=>i<2?a:(acc[i]+acc[i-1]+acc[i-2])/3),fin=sm.slice(28,40).reduce((a,b)=>a+b,0)/12;const t50=sm.findIndex(a=>a>=fin*.5),t90=sm.findIndex(a=>a>=fin*.9);
  return{acc60:+(fin/9.81).toFixed(2),t50:+((t50+1)/60).toFixed(3),t90:+((t90+1)/60).toFixed(3)}},
 // rulling (gass av) og brems
 coast(kmh){const v=this.v;this.place(-60,-60,Math.PI/4,kmh/3.6);for(let i=0;i<10;i++)this.step({throttle:this.thrFor(kmh/3.6)});const s0=this.fwd();for(let i=0;i<60;i++)this.step({throttle:0});return +((s0-this.fwd())/9.81).toFixed(3)},
 brake(kmh){const v=this.v;this.place(-60,-60,Math.PI/4,kmh/3.6);let d=0,t=0,px=v.x,py=v.y;for(let i=0;i<60*8;i++){this.step({brake:1});t+=1/60;d+=Math.hypot(v.x-px,v.y-py);px=v.x;py=v.y;if(this.fwd()<.5)break}
  return{t:+t.toFixed(2),d:+d.toFixed(1),g:+((kmh/3.6)/t/9.81).toFixed(2)}},
 // styrerespons: rattsteg 0→st ved fart; tid til 90 % av endelig styreutslag, giring, sideakselerasjon; så retur
 steerStep(kmh,st,analog){const v=this.v,v0=kmh/3.6;this.place(300,300,0,v0);for(let i=0;i<20;i++)this.step({throttle:this.thrFor(v0)});
  const sig=s=>analog?{steerA:s}:{steer:s};const D=[],Wz=[],Ay=[];let a0=v.body.getAngle();
  for(let i=0;i<90;i++){this.step(Object.assign({throttle:this.thrFor(v0)},sig(st)));D.push(v.delta);Wz.push(v.body.getAngularVelocity());Ay.push(v.body.getAngularVelocity()*v.speed())}
  const dF=D[D.length-1],t90=D.findIndex(d=>Math.abs(d)>=Math.abs(dF)*.9),wz=Wz.slice(-15).reduce((a,b)=>a+b,0)/15,ay=Ay.slice(-15).reduce((a,b)=>a+b,0)/15;
  const w50=Wz.findIndex(w=>Math.abs(w)>=Math.abs(wz)*.63);
  const R=[];for(let i=0;i<40;i++){this.step(Object.assign({throttle:this.thrFor(v0)},sig(0)));R.push(v.delta)}const r10=R.findIndex(d=>Math.abs(d)<=Math.abs(dF)*.1);
  return{kmh:Math.round(this.sp()*3.6),delta:+dF.toFixed(3),tDelta90:+((t90+1)/60).toFixed(3),tYaw63:+((w50+1)/60).toFixed(3),yaw:+Math.abs(wz).toFixed(3),latG:+(Math.abs(ay)/9.81).toFixed(2),tRet:+((r10+1)/60).toFixed(3),drift:+Math.abs(v.drift).toFixed(3)}},
 // 90°-sving med fullt utslag og fartsholder (gass); tid og radius
 turn90(kmh){const v=this.v,v0=kmh/3.6;this.place(300,300,0,v0);for(let i=0;i<20;i++)this.step({throttle:this.thrFor(v0)});const a0=v.body.getAngle(),x0=v.x,y0=v.y;let t=0;
  for(let i=0;i<60*8;i++){this.step({throttle:this.thrFor(v0),steer:1});t+=1/60;if(Math.abs(v.body.getAngle()-a0)>=Math.PI/2)break}
  return{t:+t.toFixed(2),kmhOut:Math.round(this.sp()*3.6),R:+(Math.hypot(v.x-x0,v.y-y0)/Math.SQRT2).toFixed(1)}},
 run(car,up,o){o=o||{};this.setup(car,up);const r={car};try{
  r.launch=this.launch();r.thr=this.thrResp();r.coast60=this.coast(60);r.coast120=this.coast(120);r.coast200=this.coast(200);r.brake100=this.brake(100);r.brake200=this.brake(200);
  r.steer=[];for(const k of[40,80,120,180])for(const s of[.5,1])r.steer.push(Object.assign({set:k,st:s},this.steerStep(k,s,!!o.analog)));
  r.turn=[this.turn90(50),this.turn90(80),this.turn90(120)];
 }finally{this.done()}return r}};
