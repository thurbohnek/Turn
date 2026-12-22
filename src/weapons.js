/* ===== weapons.js – Agent VÅPEN: våpen, prosjektiler, treffeffekter, plukk, våpenbutikk og HUD =====
   Kontroller (kjernen): W.input.fire (holdt), weaponNext (kant), throwNow (kant), aimx/aimy.
   Til fots: auto-sikte på nærmeste mål i en kjegle rundt sikteretningen. I bil: drive-by (pistol/MP) eller bilvåpen (politibil).
   API: W.wep (se notes/api-v2.md), W.weaponName(). */
(function(){
'use strict';
const TAU=Math.PI*2,rnd=Math.random,rr=(a,b)=>a+rnd()*(b-a),cl=E.clamp,hyp=Math.hypot,cos=Math.cos,sin=Math.sin;
const V1=PL.Vec2(0,0),V2=PL.Vec2(0,0);
const GORE=()=>!!(W.settings&&W.settings.gore);
const BLOOD='#6e0b0b';

/* ---------- våpen ---------- */
const WP={
 neve:{n:'KNYTTNEVE',s:'NEVE',melee:1,rate:2.6,dmg:14,range:1.35},
 pistol:{n:'PISTOL',s:'PISTOL',mag:12,max:180,rate:4.2,dmg:24,spread:.03,rec:.015,range:48,snd:'pistol',reload:1.1,shell:1,flash:.9,loud:70,price:350},
 mp:{n:'MASKINPISTOL',s:'MP',mag:32,max:320,rate:13,dmg:14,spread:.07,rec:.008,range:40,snd:'mp',reload:1.5,shell:1,flash:.8,loud:75,price:900},
 hagle:{n:'HAGLE',s:'HAGLE',mag:6,max:60,rate:1.3,dmg:12,pellets:9,spread:.17,rec:.04,range:24,snd:'hagle',reload:2.2,shell:2,flash:1.6,loud:85,price:1100,kick:2.5},
 gevar:{n:'AUTOMATGEVÆR',s:'GEVÆR',mag:30,max:300,rate:9.5,dmg:30,spread:.025,rec:.01,range:75,snd:'gevar',reload:1.9,shell:1,flash:1.2,loud:95,price:1800},
 rakett:{n:'RAKETTKASTER',s:'RAKETT',mag:1,max:10,rate:.9,proj:1,power:2.2,range:120,speed:40,snd:'rakett',reload:1.6,flash:1.4,loud:95,price:3500,kick:3},
 flamme:{n:'FLAMMEKASTER',s:'FLAMME',mag:200,max:600,rate:24,flame:1,range:10,reload:2,loud:30,price:2600},
 granat:{n:'GRANATER',s:'GRANAT',throw:'granat',max:12,rate:1.2,price:150},
 molotov:{n:'MOLOTOVCOCKTAIL',s:'MOLOTOV',throw:'molotov',max:12,rate:1.2,price:90},
 bil:{n:'BILVÅPEN',s:'BILVÅPEN',rate:10,dmg:16,spread:.045,rec:0,range:55,snd:'mp',flash:1,loud:80,mounted:1}};
const ORDER=['neve','pistol','mp','hagle','gevar','rakett','flamme','granat','molotov'];
const CRATE_AMT={pistol:24,mp:64,hagle:12,gevar:60,rakett:3,flamme:200,granat:4,molotov:4};
const SHOP=[
 {id:'pistol',l:'Pistol',q:36,p:350},{id:'pistol',l:'Pistolammo',q:24,p:60,ammo:1},
 {id:'mp',l:'Maskinpistol',q:64,p:900},{id:'mp',l:'MP-ammo',q:64,p:120,ammo:1},
 {id:'hagle',l:'Hagle',q:12,p:1100},{id:'hagle',l:'Haglepatroner',q:12,p:100,ammo:1},
 {id:'gevar',l:'Automatgevær',q:60,p:1800},{id:'gevar',l:'Geværammo',q:60,p:180,ammo:1},
 {id:'rakett',l:'Rakettkaster',q:3,p:3500},{id:'rakett',l:'Raketter ×2',q:2,p:400,ammo:1},
 {id:'flamme',l:'Flammekaster',q:200,p:2600},{id:'granat',l:'Granater ×3',q:3,p:450},
 {id:'molotov',l:'Molotov ×3',q:3,p:250},{id:'hp',l:'Førstehjelp',q:60,p:150}];

const S={inv:{},cur:'neve',cd:0,rel:0,relId:null,rec:0,target:null,tgtT:0,tgtLos:true,tracers:[],flashes:[],shells:[],rockets:[],throws:[],flames:[],crates:[],hitMk:[],
 evT:-9,shop:null,shopOpen:false,shopRows:[],fl:null,faceT:0,faceA:0,wasDown:false,warnT:-9,barrel:0,gfT:0,bIgT:0,snd:[],firing:false,swT:0,stats:{shots:0,hits:0,kills:0,crates:0,bought:0}};
W.wep=S;S.WP=WP;

/* ---------- byggindeks og hjelpere ---------- */
function bAt(x,y,pad){pad=pad||0;const B=W.B,i=Math.floor(x/B),j=Math.floor(y/B);if(i<0||j<0||i>=W.N||j>=W.N)return null;const k=W.blocks[j*W.N+i];const L=k&&k._wb;if(!L)return null;
 for(const b of L){if(b.ruined)continue;if(b.round){if((x-b.x)**2+(y-b.y)**2<(b.w/2+pad)**2)return b}else if(x>b.x0-pad&&x<b.x1+pad&&y>b.y0-pad&&y<b.y1+pad)return b}return null}
function lvl(){return W.wanted?W.wanted.level||0:0}
function playerEnt(){const P=W.player;return P.mode==='car'?P.veh:P.ped}
function lying(p){return p.dead||p.injured||p.st==='down'||p.st==='dodge'&&p.stT<.22||p.inside||p.hidden}
/* sikt: blokkeres av bygninger og murer */
function los(ax,ay,bx,by){if(!W.pl)return true;let bl=false;V1.x=ax;V1.y=ay;V2.x=bx;V2.y=by;if(hyp(bx-ax,by-ay)<.05)return true;
 try{W.pl.rayCast(V1,V2,(f,pt,n,fr)=>{if(f.isSensor())return -1;const u=f.getBody().getUserData();if(!u||u.kind==='building'||u.kind==='wall'){bl=true;return 0}return -1})}catch(e){}return !bl}
S.los=los;
/* hitscan: nærmeste treff langs strålen. Ignorerer liggende folk (unntatt valgt mål), sensorer og skytterens egne kropper */
function hitscan(sx,sy,a,range,ig1,ig2,target){const ex=sx+cos(a)*range,ey=sy+sin(a)*range;let best=null,bf=2;
 V1.x=sx;V1.y=sy;V2.x=ex;V2.y=ey;
 try{W.pl.rayCast(V1,V2,(f,pt,n,fr)=>{if(f.isSensor())return -1;const b=f.getBody();if(b===ig1||b===ig2)return -1;const u=b.getUserData();
   if(u){if(u.kind==='person'&&u!==target&&lying(u))return -1;if(u.gib||u.kind==='debris'&&rnd()<.75)return -1;if(u.kind==='animal'&&u.dead)return -1}
   if(fr<bf){bf=fr;best={x:pt.x,y:pt.y,nx:n.x,ny:n.y,ud:u||null,fix:f,fr}}return fr})}catch(e){}
 if(best){best.d=range*best.fr;return best}
 return{x:ex,y:ey,nx:0,ny:0,ud:null,miss:true,d:range}}
function matOf(u){if(!u)return 'concrete';if(u.kind==='car')return 'metal';if(u.kind==='person'||u.kind==='animal')return 'flesh';if(u.kind==='building')return u.T&&u.T.weak?'wood':'concrete';
 if(u.kind==='prop')return u.mat==='wood'?'wood':u.mat==='plastic'?'plastic':u.mat==='metal'?'metal':'concrete';if(u.kind==='wall'||u.kind==='rail')return u.mat==='tegl'?'brick':u.mat==='metal'?'metal':'concrete';
 if(u.kind==='debris')return u.mat||'metal';return 'concrete'}

/* ---------- lyd (posisjonsbestemt, egne noder) ---------- */
function pbus(x,y,vol){const A=E.A;if(!A||!A.ok||!A.ctx)return null;const c=A.ctx,now=c.currentTime;
 const sn=S.snd;while(sn.length&&sn[0]<now)sn.shift();if(sn.length>22)return null;
 const dx=x-W.cam.x,dy=y-W.cam.y,d=hyp(dx,dy),v=vol/(1+Math.pow(d/26,1.45));if(v<.01)return null;sn.push(now+.35);
 const g=c.createGain();g.gain.value=v;const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=Math.max(420,17000/(1+d/20));g.connect(f);
 if(c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=cl(dx/45,-.85,.85);f.connect(p);p.connect(A.master)}else f.connect(A.master);return{g,v,d}}
const SFX={
 pistol(b){E.noise({f:2400,q:.6,d:.11,v:.55,dest:b.g,rev:.1*b.v});E.noise({ft:'lowpass',f:700,d:.22,v:.5,dest:b.g});E.tone({f:170,f2:45,d:.12,v:.55,dest:b.g})},
 mp(b){E.noise({f:2900,q:.7,d:.06,v:.45,dest:b.g,rev:.06*b.v});E.noise({ft:'lowpass',f:900,d:.1,v:.35,dest:b.g});E.tone({f:210,f2:70,d:.06,type:'triangle',v:.32,dest:b.g})},
 hagle(b){E.noise({ft:'lowpass',f:1600,f2:260,d:.42,v:.95,dest:b.g,rev:.18*b.v});E.noise({f:3500,q:.5,d:.08,v:.5,dest:b.g});E.tone({f:115,f2:30,d:.3,v:.75,dest:b.g});
  const t=E.now()+.42;E.tone({t,f:1500,d:.03,type:'square',v:.07,dest:b.g});E.noise({t:t+.13,f:2600,q:2,d:.05,v:.16,dest:b.g})},
 gevar(b){E.noise({f:1800,q:.5,d:.16,v:.65,dest:b.g,rev:.14*b.v});E.noise({ft:'highpass',f:5200,d:.03,v:.4,dest:b.g});E.tone({f:140,f2:36,d:.15,v:.6,dest:b.g})},
 rakett(b){E.noise({f:500,f2:2600,q:.8,d:.7,v:.6,dest:b.g,rev:.2*b.v});E.tone({f:90,f2:190,d:.6,type:'sawtooth',v:.12,lp:600,dest:b.g});E.noise({ft:'lowpass',f:420,d:.25,v:.7,dest:b.g})},
 punch(b){E.noise({ft:'lowpass',f:650,d:.08,v:.65,dest:b.g});E.tone({f:125,f2:55,d:.08,v:.55,dest:b.g})},
 swing(b){E.noise({f:1300,f2:420,q:1,d:.12,v:.14,dest:b.g})},
 click(b){E.tone({f:2600,d:.02,type:'square',v:.07,dest:b.g})},
 reload(b){const t=E.now();E.tone({t,f:1700,d:.025,type:'square',v:.08,dest:b.g});E.noise({t:t+.25,f:3000,q:3,d:.05,v:.12,dest:b.g});E.tone({t:t+.5,f:1200,d:.03,type:'square',v:.1,dest:b.g})},
 ric(b){E.tone({f:rr(2300,3400),f2:rr(900,1500),d:.16,type:'triangle',v:.1,dest:b.g})},
 tick(b){E.noise({f:rr(1800,3200),q:1.4,d:.04,v:.22,dest:b.g})},
 wood(b){E.noise({f:rr(700,1100),q:2,d:.05,v:.3,dest:b.g})},
 flesh(b){E.noise({ft:'lowpass',f:380,d:.07,v:.38,dest:b.g})},
 splat(b){E.noise({ft:'lowpass',f:520,f2:140,d:.28,v:.65,dest:b.g});E.noise({f:900,q:.8,d:.15,v:.25,dest:b.g})},
 water(b){E.noise({f:1400,f2:500,q:.7,d:.18,v:.22,dest:b.g})},
 throw(b){E.noise({f:900,f2:300,q:1,d:.22,v:.16,dest:b.g})},
 bounce(b){E.tone({f:rr(650,900),d:.05,type:'triangle',v:.16,dest:b.g});E.noise({f:2000,q:2,d:.03,v:.1,dest:b.g})},
 whoosh(b){E.noise({ft:'lowpass',f:300,f2:1900,d:.6,v:.6,dest:b.g,rev:.15*b.v})},
 pick(b){E.tone({f:660,d:.08,type:'triangle',v:.22,dest:b.g});E.tone({t:E.now()+.07,f:990,d:.13,type:'triangle',v:.22,dest:b.g})},
 heal(b){E.tone({f:520,d:.1,type:'sine',v:.2,dest:b.g});E.tone({t:E.now()+.09,f:780,d:.16,type:'sine',v:.2,dest:b.g})},
 cash(b){E.tone({f:1320,d:.06,type:'square',v:.06,dest:b.g});E.tone({t:E.now()+.06,f:1760,d:.12,type:'square',v:.06,dest:b.g})}};
function snd(n,x,y,vol){if(!SFX[n])return;const b=pbus(x,y,vol==null?1:vol);if(!b)return;try{SFX[n](b)}catch(e){}}
S.snd2=snd;
function flameLoop(on){const A=E.A;if(!A||!A.ok)return;const c=A.ctx;
 if(on&&!S.fl){try{const s=c.createBufferSource();s.buffer=A.noise;s.loop=true;const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=700;f.Q.value=.5;const f2=c.createBiquadFilter();f2.type='lowpass';f2.frequency.value=1600;
  const g=c.createGain();g.gain.value=0;g.gain.setTargetAtTime(.42,c.currentTime,.05);s.connect(f);f.connect(f2);f2.connect(g);g.connect(A.master);s.start();S.fl={s,g,f}}catch(e){}}
 else if(!on&&S.fl){const F=S.fl;S.fl=null;try{F.g.gain.setTargetAtTime(0,c.currentTime,.06);F.s.stop(c.currentTime+.4)}catch(e){}}
 if(S.fl)S.fl.f.frequency.value=550+rnd()*600}

/* ---------- inventar ---------- */
function give(id,amt,quiet){const w=WP[id];if(!w||w.mounted)return false;let it=S.inv[id];const fresh=!it;if(!it)it=S.inv[id]={mag:0,ammo:0};
 if(w.melee)return fresh;
 if(w.throw)it.ammo=Math.min(w.max,it.ammo+amt);
 else{it.ammo=Math.min(w.max,it.ammo+amt);if(it.mag<w.mag){const t=Math.min(w.mag-it.mag,it.ammo);it.mag+=t;it.ammo-=t}}
 if(fresh&&!quiet&&!w.throw)S.cur=id;
 return true}
function total(id){const it=S.inv[id];if(!it)return 0;return(it.mag||0)+(it.ammo||0)}
function usable(id){const w=WP[id];if(!S.inv[id])return false;return w.melee||total(id)>0}
function cycle(dir){const list=ORDER.filter(usable);if(!list.length){S.cur='neve';return}let i=list.indexOf(S.cur);i=(i+(dir||1)+list.length)%list.length;S.cur=list[i];S.rel=0;
 const P=W.player;snd('click',P.x,P.y,.6)}
function resetInv(){S.inv={neve:{mag:0,ammo:0}};S.cur='neve';S.rel=0}
S.give=give;S.total=total;S.has=id=>!!S.inv[id];S.range=id=>(WP[id]||WP.pistol).range;
S.heldId=()=>{const P=W.player;if(P.mode!=='foot')return null;return usable(S.cur)?S.cur:'neve'};
W.weaponName=function(){const P=W.player;if(P.mode==='car'&&P.veh){const g=carGun(P.veh);if(!g)return 'INGEN';if(g==='bil')return 'BILVÅPEN';return WP[g].s+' '+(S.inv[g]?S.inv[g].mag:0)}const id=usable(S.cur)?S.cur:'neve',w=WP[id];if(w.melee)return 'NEVE';if(w.throw)return w.s+' '+total(id);return w.s+' '+(S.inv[id]?S.inv[id].mag:0)};

/* ---------- effekter ---------- */
function tracer(x0,y0,x1,y1,w,col,life){const T=S.tracers;if(T.length>60)T.shift();T.push({x0,y0,x1,y1,t:0,life:life||.07,w:w||.07,col:col||'#fff4c0'})}
function flash(x,y,a,s){if(S.flashes.length>24)S.flashes.shift();S.flashes.push({x,y,a,t:0,s:s||1,r:rnd()*TAU});W.light(x,y,6*s,'#ffd890',.9,{bloom:.5})}
function shell(x,y,a,big){const L=S.shells;if(L.length>70){bakeShell(L.shift())}const side=a-Math.PI/2+rr(-.4,.4),sp=rr(2.5,4.5);
 L.push({x,y,vx:cos(side)*sp,vy:sin(side)*sp,z:1.1,vz:rr(2,3.5),a:rnd()*TAU,va:rr(-25,25),t:0,big:!!big,rest:false})}
function bakeShell(s){if(W.fx&&W.fx.skid){const l=s.big?.1:.07;W.fx.skid(s.x-cos(s.a)*l,s.y-sin(s.a)*l,s.x+cos(s.a)*l,s.y+sin(s.a)*l,s.big?.07:.045,.85,s.big?'#b8322a':'#c9a23a')}}
function hitMark(x,y,kill){if(S.hitMk.length>12)S.hitMk.shift();S.hitMk.push({x,y,t:0,kill:!!kill})}
function sparks(x,y,nx,ny,n){try{W.fx.sparks(x,y,nx*6+rr(-2,2),ny*6+rr(-2,2),n)}catch(e){}}
function impactFx(mat,x,y,nx,ny,dx,dy,u,big){const k=big?2:1;
 try{switch(mat){
  case 'metal':sparks(x,y,nx,ny,4*k);if(rnd()<.35)snd('ric',x,y,.7);else snd('tick',x,y,.5);break;
  case 'glass':W.fx.glass(x,y,3*k);if(rnd()<.5&&W.sfx.glass)W.sfx.glass(x,y);break;
  case 'wood':if(W.fx.splinters)W.fx.splinters(x,y,nx,ny,3*k);else W.fx.debris(x,y,'#a8824e',3*k,.07);snd('wood',x,y,.6);break;
  case 'flesh':break;
  case 'water':W.fx.water(x,y,0,0,5*k);snd('water',x,y,.6);break;
  case 'plastic':W.fx.debris(x,y,'#5a7a4a',2*k,.06);snd('tick',x,y,.4);break;
  case 'ground':W.fx.dust(x,y,1);if(rnd()<.25)sparks(x,y,0,0,1);break;
  default:{const col=u&&u.T?u.T.col:u&&u.col?u.col:'#9a968e';
   if(W.fx.plaster&&mat!=='concrete')W.fx.plaster(x,y,2*k);else if(W.fx.concrete)W.fx.concrete(x,y,2*k);else W.fx.dust(x,y,1+k);
   W.fx.debris(x,y,col,2*k,.06);if(rnd()<.15)sparks(x,y,nx,ny,1);snd('tick',x,y,.55)}}}catch(e){}}
function blood(x,y,dx,dy,n){if(!GORE())return;try{W.fx.debris(x+dx*.2,y+dy*.2,'#7a0c0c',n,.07);if(n>3)W.fx.smoke(x,y,.4,'#6a1010')}catch(e){}}
S.blood=blood;

/* ---------- treff ---------- */
function carHit(v,h,dmg,dx,dy,by,npc){const P=W.player;
 const c=cos(v.a||0),s=sin(v.a||0),lx=(h.x-v.x)*c+(h.y-v.y)*s,ly=-(h.x-v.x)*s+(h.y-v.y)*c,hl=(v.len||4.4)/2,hw=(v.wid||1.9)/2;
 const fx=lx/hl,zone=Math.abs(fx)>Math.abs(ly/hw)*.75?(fx>0?'f':'b'):(ly>0?'r':'l');
 try{v.hurt(dmg*(npc?.22:.55),{type:'bullet',zone,x:h.x,y:h.y,by})}catch(e){}
 // dekk
 const sp=v.spec;if(sp&&v.flat){const wf=sp.wbF||hl*.62,wb=sp.wbR||hl*.62;const wh=[[wf,-hw],[wf,hw],[-wb,-hw],[-wb,hw]];
  for(let i=0;i<4;i++){if(!v.flat[i]&&hyp(lx-wh[i][0],ly-wh[i][1])<.6&&rnd()<.75){v.flat[i]=true;try{W.sfx.play('pop',h.x,h.y)}catch(e){}W.fx.dust(h.x,h.y,2);break}}}
 const win=lx>-hl*.35&&lx<hl*.45&&Math.abs(ly)<hw*.8;
 impactFx(win&&rnd()<.45?'glass':'metal',h.x,h.y,h.nx,h.ny,dx,dy,v);
 if(v===P.veh&&npc){if(rnd()<(win?.18:.04)||v.hp<v.maxHp*.12){if(W.player.ped==null&&W.hurtPlayer)W.hurtPlayer(dmg*.25,{type:'bullet',dx,dy,by})}return}
 if(!npc){// sjåføren reagerer
  if(v.driver&&v.driver!=='player'&&v.type!=='politibil'&&rnd()<.3&&v.ejectDriver&&!v._shotEj){v._shotEj=true;try{v.ejectDriver()}catch(e){}}
  if(v.type==='politibil'&&W.event&&W.t-(S.copHitT||-9)>1.5&&(S.copHitT=W.t))W.event('crime',h.x,h.y,30,{by:'player',heat:.25,why:'skjøt på politiet',wit:false})}}
function applyHit(h,dmg,dx,dy,sx,sy,by,npc,w){const u=h.ud,P=W.player;
 if(h.miss){const g=W.groundAt?W.groundAt(h.x,h.y):'road';impactFx(g==='water'?'water':'ground',h.x,h.y,0,0,dx,dy,null);return}
 if(!u){impactFx('concrete',h.x,h.y,h.nx,h.ny,dx,dy,null);return}
 if(u.kind==='person'){if(u===P.ped&&npc){if(W.hurtPlayer)W.hurtPlayer(dmg*.34,{type:'bullet',dx,dy,by,x:sx,y:sy});blood(h.x,h.y,dx,dy,2);snd('flesh',h.x,h.y,.7);return}
  const wasDead=u.dead;try{u.hurt(dmg,{type:'bullet',x:sx,y:sy,dx,dy,by,hx:h.x,hy:h.y,gib:w&&w.gib})}catch(e){}
  blood(h.x,h.y,dx,dy,3);snd('flesh',h.x,h.y,.8);if(!npc){S.stats.hits++;const k=!wasDead&&u.dead;if(k)S.stats.kills++;hitMark(u.x,u.y,k)}return}
 if(u.kind==='animal'){try{u.hurt(dmg,{type:'bullet',x:sx,y:sy,dx,dy,by})}catch(e){}blood(h.x,h.y,dx,dy,2);snd('flesh',h.x,h.y,.6);if(!npc)hitMark(u.x,u.y,!!u.dead);return}
 if(u.kind==='car'){carHit(u,h,dmg,dx,dy,by,npc);if(!npc)S.stats.hits++;return}
 let mat=null;
 if(W.hitEntity){try{mat=W.hitEntity(u,1+dmg*.1,h.x,h.y,dx,dy)}catch(e){mat=null}}
 else if(u.kind==='building'){if(W.damageBuilding)try{W.damageBuilding(u,1+dmg*.1,h.x,h.y,.6)}catch(e){}}
 if(!W.hitEntity&&u.kind==='prop'){if(u.explosive&&!u.boomT&&u.state!=='gone'){u._bh=(u._bh||0)+1;if(u._bh>=2)u.boomT=rr(.1,.3)}}
 if(u.kind==='prop'&&u.body&&u.body.isDynamic&&u.body.isDynamic()){V1.x=dx*dmg*1.2;V1.y=dy*dmg*1.2;try{u.body.applyLinearImpulse(V1,u.body.getWorldCenter(),true)}catch(e){}}
 if(!mat||typeof mat!=='string')mat=matOf(u);if(mat==='stone'||mat==='brick'||mat==='building')mat=mat==='stone'?'concrete':'brick';
 if(u.kind==='building'&&u.hgt>5&&rnd()<.18)mat='glass';
 impactFx(mat,h.x,h.y,h.nx,h.ny,dx,dy,u,w&&w.dmg>25)}
function gunEvent(x,y,w,by,npc){if(npc){if(W.t-(S.nevT||-9)<.25)return;S.nevT=W.t}else{if(W.t-S.evT<.3)return;S.evT=W.t}W.event('gunshot',x,y,w.loud||70,{by,player:!npc,cop:!!(by&&by.cop)})}

/* ---------- skudd ---------- */
function fireGun(id,sx,sy,a,ig1,ig2,target,by,npc,inacc){const w=WP[id];const pel=w.pellets||1,dmg=w.dmg;
 for(let k=0;k<pel;k++){const aa=a+(rnd()-.5)*2*((w.spread||0)+(inacc||0))*(pel>1?1:.8);const dx=cos(aa),dy=sin(aa);
  const h=hitscan(sx,sy,aa,w.range*(pel>1?rr(.75,1):1),ig1,ig2,target);
  const d=h.d||w.range,dd=pel>1?dmg*(1-d/w.range*.55):dmg;
  applyHit(h,dd,dx,dy,sx,sy,by,npc,w);
  if(pel===1||k%2===0)tracer(sx,sy,h.x,h.y,pel>1?.05:id==='gevar'?.085:.065,npc?'#ffe6a0':'#fff6c8',pel>1?.06:.075)}
 flash(sx,sy,a,w.flash||1);if(w.shell)shell(sx-cos(a)*.3,sy-sin(a)*.3,a,w.shell===2);
 snd(w.snd||'pistol',sx,sy,npc?.85:1);gunEvent(sx,sy,w,by,npc)}
S.npcFire=function(sh,tx,ty,id,o){o=o||{};const w=WP[id]||WP.pistol;if(!sh||!W.pl)return;const a=Math.atan2(ty-sh.y,tx-sh.x);const sx=sh.x+cos(a)*.55+cos(a+Math.PI/2)*.1,sy=sh.y+sin(a)*.55+sin(a+Math.PI/2)*.1;
 if(w.proj){fireRocket(sx,sy,a,sh.body,sh,true);return}
 fireGun(WP[id]?id:'pistol',sx,sy,a,sh.body||null,o.ign||null,null,sh,true,o.inacc==null?.07:o.inacc);if(sh.kind==='person'){sh.h=a;sh.aimT=.4}};
S.npcPunch=function(p,tgt){if(!p||!tgt)return;const dx=tgt.x-p.x,dy=tgt.y-p.y,d=hyp(dx,dy)||1;snd('punch',tgt.x,tgt.y,.8);
 if(tgt===W.player.ped){if(W.hurtPlayer)W.hurtPlayer(rr(5,8),{type:'melee',dx:dx/d,dy:dy/d,by:p,x:p.x,y:p.y})}else if(tgt.hurt)tgt.hurt(rr(8,12),{type:'melee',dx:dx/d,dy:dy/d,by:p,x:p.x,y:p.y})};

/* rakett */
function fireRocket(sx,sy,a,ign,by,npc){const w=WP.rakett;S.rockets.push({x:sx,y:sy,vx:cos(a)*w.speed,vy:sin(a)*w.speed,t:0,d:0,ign,by,npc});flash(sx,sy,a,1.5);snd('rakett',sx,sy,1);gunEvent(sx,sy,w,by,npc);
 if(!npc)W.event('crime',sx,sy,30,{by:'player',heat:.5,why:'rakettkaster',wit:true});try{W.fx.smoke(sx-cos(a)*.8,sy-sin(a)*.8,3,.85)}catch(e){}}
function boom(x,y,p,by,src){try{W.explode(x,y,p,src||null)}catch(e){console.error(e)}if(by==='player'||by===W.player.ped||by===W.player.veh)W.event('crime',x,y,30,{by:'player',heat:.6,why:'eksplosjon',wit:true})}
function updRockets(dt){const L=S.rockets;for(let i=L.length-1;i>=0;i--){const r=L[i];r.t+=dt;const nx=r.x+r.vx*dt,ny=r.y+r.vy*dt,step=hyp(nx-r.x,ny-r.y),a=Math.atan2(r.vy,r.vx);
  const h=hitscan(r.x,r.y,a,step+.3,r.t<.25?r.ign:null,null,null);
  if(!h.miss||r.d>WP.rakett.range){const bx=h.miss?nx:h.x-cos(a)*.25,by2=h.miss?ny:h.y-sin(a)*.25;L.splice(i,1);boom(bx,by2,WP.rakett.power,r.npc?r.by:'player');continue}
  r.x=nx;r.y=ny;r.d+=step;try{W.fx.smoke(r.x-cos(a)*.6,r.y-sin(a)*.6,.7,.82)}catch(e){}W.light(r.x,r.y,5,'#ffb060',.9,{bloom:.6})}}

/* flammekaster */
function emitFlame(sx,sy,a,vx,vy){const L=S.flames;if(L.length>90)L.shift();const aa=a+rr(-.13,.13),sp=rr(11,15);L.push({x:sx,y:sy,vx:cos(aa)*sp+vx*.6,vy:sin(aa)*sp+vy*.6,t:0,life:rr(.42,.6),r:.25,stop:false,id:(S.fid=(S.fid||0)+1)})}
function updFlames(dt){const L=S.flames,P=W.player,pe=playerEnt();for(let i=L.length-1;i>=0;i--){const f=L[i];f.t+=dt;if(f.t>=f.life){
   if(rnd()<.05&&W.t>S.gfT&&W.ignite){S.gfT=W.t+.35;const g=W.groundAt?W.groundAt(f.x,f.y):'road';if(g!=='water')try{W.ignite({x:f.x,y:f.y},.6)}catch(e){}}
   if(rnd()<.3)try{W.fx.smoke(f.x,f.y,.6,.55)}catch(e){}L.splice(i,1);continue}
  if(!f.stop){const k=Math.exp(-1.6*dt);f.vx*=k;f.vy*=k;const nx=f.x+f.vx*dt,ny=f.y+f.vy*dt;const b=bAt(nx,ny,0);
   if(b){f.stop=true;f.vx=f.vy=0;if(W.t>S.bIgT&&rnd()<.06&&W.ignite){S.bIgT=W.t+.6;try{W.ignite(b,.4)}catch(e){}}}else{f.x=nx;f.y=ny}}
  f.r+=dt*2.4;
  if((f.id+W.fr2)%3===0){const near=W.near(f.x,f.y,f.r+.5,['person','animal','car','prop']);
   for(const e of near){if(e===pe||e._dead)continue;if((e._flT||0)>W.t)continue;e._flT=W.t+.16;
    if(e.kind==='person'||e.kind==='animal'){try{e.hurt(5,{type:'fire',x:P.x,y:P.y,by:P.ped||'player',flame:true})}catch(er){}}
    else if(e.kind==='car'){try{e.hurt(3,{type:'fire'})}catch(er){}if(rnd()<.05&&W.ignite)try{W.ignite(e,1)}catch(er){}}
    else if(e.kind==='prop'&&(e.flammable||e.explosive)&&rnd()<.12&&W.ignite)try{W.ignite(e,.7)}catch(er){}}}}
 if(L.length){const f=L[L.length-1];W.light(f.x,f.y,7,'#ff9a3a',.7,{bloom:.3})}}

/* kast: granat / molotov */
function throwIt(id,P){const it=S.inv[id];if(!it||it.ammo<=0)return false;it.ammo--;let x,y,vx,vy,vz,z;
 if(P.mode==='car'&&P.veh){const v=P.veh,lv=v.body?v.body.getLinearVelocity():{x:0,y:0},sa=(v.a||0)+Math.PI/2*(rnd()<.5?1:-1);x=v.x+cos(sa)*1.3;y=v.y+sin(sa)*1.3;vx=lv.x*.85+cos(sa)*3;vy=lv.y*.85+sin(sa)*3;vz=2;z=1.1}
 else{const p=P.ped,I=W.input;let tx,ty;const t=S.target;const a=Math.atan2(I.aimy,I.aimx);
  if(t&&hyp(t.x-p.x,t.y-p.y)<24){tx=t.x;ty=t.y}else{tx=p.x+cos(a)*12;ty=p.y+sin(a)*12}
  const d=cl(hyp(tx-p.x,ty-p.y),3,24),aa=Math.atan2(ty-p.y,tx-p.x),T=.35+d/22;x=p.x+cos(aa)*.5;y=p.y+sin(aa)*.5;vx=cos(aa)*d/T;vy=sin(aa)*d/T;vz=22*T/2-1.1/T;z=1.3;p.h=aa;S.faceT=.4;S.faceA=aa;p.punchT=.25}
 S.throws.push({id,x,y,z,vx,vy,vz,t:0,fuse:id==='granat'?2.3:99,a:rnd()*TAU,va:rr(-14,14),rest:false});snd('throw',x,y,.8);return true}
function shatter(o,hitEnt){const x=o.x,y=o.y;try{W.fx.glass(x,y,8);if(W.sfx.glass)W.sfx.glass(x,y)}catch(e){}snd('whoosh',x,y,1);
 const g=W.groundAt?W.groundAt(x,y):'road';if(g==='water'){try{W.fx.water(x,y,0,0,8);W.fx.smoke(x,y,2,.1)}catch(e){}return}
 if(W.ignite){try{if(hitEnt)W.ignite(hitEnt,1.2);W.ignite({x,y},1.3);const a=Math.atan2(o.vy,o.vx);for(let k=0;k<3;k++){const aa=a+rr(-1,1),r=rr(1,2.6);W.ignite({x:x+cos(aa)*r,y:y+sin(aa)*r},rr(.7,1.1))}}catch(e){}}
 for(const e of W.near(x,y,2.6,['person','animal'])){if(e===W.player.ped)continue;try{e.hurt(9,{type:'fire',x,y,by:'player',flame:true})}catch(er){}}
 W.light(x,y,10,'#ff8a2a',1,{bloom:1});W.event('crime',x,y,30,{by:'player',heat:.5,why:'brannstiftelse',wit:true})}
function updThrows(dt){const L=S.throws;for(let i=L.length-1;i>=0;i--){const o=L[i];o.t+=dt;
  if(o.id==='granat'&&o.t>=o.fuse){L.splice(i,1);const g=W.groundAt?W.groundAt(o.x,o.y):'road';if(g==='water'){try{W.fx.water(o.x,o.y,0,0,30);(W.fx.splash||W.fx.water)(o.x,o.y,3,3)}catch(e){}boom(o.x,o.y,.9,'player')}else boom(o.x,o.y,1.6,'player');continue}
  if(o.rest)continue;
  o.vz-=22*dt;let nx=o.x+o.vx*dt,ny=o.y+o.vy*dt,nz=o.z+o.vz*dt;o.a+=o.va*dt;
  const b=bAt(nx,ny,.1);if(b&&nz<b.hgt){if(o.id==='molotov'){L.splice(i,1);shatter(o,null);continue}
   if(bAt(nx,o.y,.1))o.vx=-o.vx*.4;if(bAt(o.x,ny,.1))o.vy=-o.vy*.4;nx=o.x;ny=o.y;snd('bounce',o.x,o.y,.7)}
  if(nz<1.8){const hit=W.near(nx,ny,1.4,['car','person']).find(e=>e!==playerEnt()&&!e._dead&&!(e.kind==='person'&&lying(e)));
   if(hit){if(o.id==='molotov'){o.x=nx;o.y=ny;L.splice(i,1);shatter(o,hit);continue}if(!o.hitE||o.hitE!==hit){o.hitE=hit;o.vx=-o.vx*.35;o.vy=-o.vy*.35;nx=o.x;ny=o.y;snd('bounce',o.x,o.y,.6)}}}
  if(nz<=0){nz=0;if(o.id==='molotov'){o.x=nx;o.y=ny;L.splice(i,1);shatter(o,null);continue}
   const g=W.groundAt?W.groundAt(nx,ny):'road';if(g==='water'){o.x=nx;o.y=ny;o.rest=true;o.sunk=true;try{W.fx.water(nx,ny,0,0,10)}catch(e){}snd('water',nx,ny,.8);continue}
   if(o.vz<-2.5)snd('bounce',nx,ny,.6);o.vz=Math.abs(o.vz)>2?-o.vz*.32:0;o.vx*=.6;o.vy*=.6;o.va*=.6}
  if(nz===0&&o.vz===0){const k=Math.exp(-3.5*dt);o.vx*=k;o.vy*=k;if(hyp(o.vx,o.vy)<.15)o.rest=true}
  o.x=nx;o.y=ny;o.z=nz}}

/* slag */
function punch(P){const p=P.ped;const I=W.input;const a0=Math.atan2(I.aimy,I.aimx);let best=null,bd=1e9;
 for(const e of W.near(p.x,p.y,1.9,['person','animal'])){if(e===p||e._dead||e.dead||e.inside||e.hidden)continue;const dx=e.x-p.x,dy=e.y-p.y,d=hyp(dx,dy),da=Math.abs(E.angDiff(a0,Math.atan2(dy,dx)));if(da>1.4&&d>.9)continue;const s=d+da*.6;if(s<bd){bd=s;best=e}}
 p.punchT=.2;S.faceT=.35;let a=a0;
 if(best){const dx=best.x-p.x,dy=best.y-p.y,d=hyp(dx,dy)||1;a=Math.atan2(dy,dx);
  if(d<1.6){try{best.hurt(WP.neve.dmg*rr(.85,1.15),{type:'melee',x:p.x,y:p.y,dx:dx/d,dy:dy/d,by:p})}catch(e){}snd('punch',best.x,best.y,1);E.shake(.03);hitMark(best.x,best.y,!!best.dead);
   if(lying(best)||best.dead){}else W.event('crime',p.x,p.y,20,{by:'player',heat:.2,why:'vold',wit:true});W.event('scream',best.x,best.y,12,{by:best})}
  else snd('swing',p.x,p.y,.7)}
 else{const v=W.near(p.x+cos(a)*.9,p.y+sin(a)*.9,1.6,['car'])[0];if(v){try{v.hurt(.5,{type:'melee'})}catch(e){}snd('punch',p.x+cos(a)*.8,p.y+sin(a)*.8,.6)}else snd('swing',p.x,p.y,.7)}
 S.faceA=a;p.h=a}

/* ---------- mål (auto-sikte) ---------- */
function findTarget(x,y,a0,range,cone,cars,ign,onScr){const L=W.near(x,y,range,['person','animal','car']);let best=null,bs=1e9;const L2=lvl();
 for(const e of L){if(e===ign||e._dead)continue;
  if(e.kind==='person'){if(e.player||e.dead||e.injured||!e.body||e.inside||e.hidden||e.st==='down')continue}
  else if(e.kind==='animal'){if(e.dead||!e.body||e.st==='tre')continue}
  else if(e.kind==='car'){if(e.wrecked||e===W.player.veh)continue;const hostile=e.type==='politibil'&&L2>0;if(!hostile&&!cars)continue}
  if(onScr&&!W.inView(e.x,e.y,-.3))continue;const dx=e.x-x,dy=e.y-y,d=hyp(dx,dy);if(d<.3)continue;const da=Math.abs(E.angDiff(a0,Math.atan2(dy,dx)));if(da>cone*(d<3?1.6:1))continue;
  let s=d/range+da*1.3;if(e.cop||e.st==='fight')s-=.4;if(e.kind==='animal')s+=.35;if(e.kind==='car')s+=e.type==='politibil'?.05:.3;if(s<bs){bs=s;best=e}}
 return best}
function updTarget(dt){const P=W.player;S.tgtT-=dt;if(S.tgtT>0){if(S.target&&(S.target._dead||S.target.dead||S.target.injured))S.target=null;return}S.tgtT=.1;S.target=null;
 if(P.downT!=null)return;
 if(P.mode==='foot'&&P.ped&&!P.ped._dead){const p=P.ped,I=W.input,id=usable(S.cur)?S.cur:'neve',w=WP[id];if(w.melee||p.inWater)return;const a0=Math.atan2(I.aimy,I.aimx);
  const rng=w.throw?24:w.flame?w.range:Math.min(w.range,40),t=findTarget(p.x,p.y,a0,rng,w.flame?.5:.6,false,p,true);if(t&&los(p.x,p.y,t.x,t.y))S.target=t}
 else if(P.mode==='car'&&P.veh){const v=P.veh,g=carGun(v);if(!g)return;const a=v.a||0;
  if(g==='bil'){const t=findTarget(v.x,v.y,a,55,.28,true,v);if(t&&los(v.x,v.y,t.x,t.y))S.target=t}
  else{const t=findTarget(v.x,v.y,a,30,2.5,false,v);if(t&&los(v.x,v.y,t.x,t.y))S.target=t}}}
function carGun(v){if(v.type==='politibil')return 'bil';if((S.cur==='mp'||S.cur==='pistol')&&total(S.cur)>0)return S.cur;if(total('mp')>0)return 'mp';if(total('pistol')>0)return 'pistol';return null}

/* ---------- spillerens skyting ---------- */
function startReload(id){const w=WP[id],it=S.inv[id];if(!it||it.ammo<=0||S.rel>0)return false;S.rel=w.reload||1.2;S.relId=id;const P=W.player;snd('reload',P.x,P.y,.8);return true}
function finishReload(){const id=S.relId,w=WP[id],it=S.inv[id];S.rel=0;S.relId=null;if(!it)return;const t=Math.min(w.mag-it.mag,it.ammo);it.mag+=t;it.ammo-=t}
function useAmmo(id){const it=S.inv[id];if(!it)return false;if(it.mag>0){it.mag--;if(it.mag===0&&it.ammo>0)startReload(id);return true}
 if(!startReload(id)){const P=W.player;if(W.t-S.warnT>.5){S.warnT=W.t;snd('click',P.x,P.y,.8)}if(total(id)<=0){const o=S.cur;cycle(1);if(S.cur!==o)W.toast('Tom for ammo – '+WP[S.cur].n.toLowerCase(),'#ffb08a')}}return false}
function playerFire(dt){const P=W.player,I=W.input;S.firing=false;if(P.downT!=null)return;
 if(P.mode==='foot'&&P.ped&&!P.ped._dead&&P.ped.body){const p=P.ped;if(p.st==='down'||p.st==='getup'||p.inWater)return;
  const id=usable(S.cur)?S.cur:'neve',w=WP[id];if(!I.fire||S.cd>0)return;if(!w.melee&&!w.throw&&S.rel>0&&S.relId===id)return;
  if(w.melee){S.cd=1/w.rate;punch(P);return}
  if(w.throw){S.cd=1/w.rate;if(!throwIt(id,P)){cycle(1)}return}
  if(!useAmmo(id)){S.cd=.25;return}
  S.cd=1/w.rate;S.firing=true;S.stats.shots++;S.lastShot=W.t;
  let a=Math.atan2(I.aimy,I.aimx);const t=S.target;if(t)a=Math.atan2(t.y-p.y,t.x-p.x);
  S.faceT=.5;S.faceA=a;p.h=a;
  const run=p.mv>1.2,inacc=(S.rec+(run?(w.spread||0)*.5:0))*(t?.6:1)-(t&&w.pellets==null?(w.spread||0)*.45:0);
  const sx=p.x+cos(a)*.62+cos(a+Math.PI/2)*.1,sy=p.y+sin(a)*.62+sin(a+Math.PI/2)*.1;
  if(w.flame){const lv=p.body.getLinearVelocity();emitFlame(sx,sy,a,lv.x,lv.y);if(rnd()<.5)emitFlame(sx,sy,a,lv.x,lv.y);W.light(sx,sy,4,'#ffb050',.8);if(rnd()<.2)gunEvent(sx,sy,w,p,false);return}
  if(w.proj){fireRocket(sx,sy,a+(rnd()-.5)*.02,p.body,p,false);E.shake(.12);kick(p,a,w.kick||0);return}
  fireGun(id,sx,sy,a,p.body,null,t,p,false,inacc);S.rec=Math.min(.16,S.rec+(w.rec||0));
  if(w.kick)kick(p,a,w.kick);E.shake(id==='hagle'?.07:id==='gevar'?.035:.02);if(id==='hagle'||id==='gevar')E.vib(10)}
 else if(P.mode==='car'&&P.veh&&!P.veh.wrecked){const v=P.veh;if(!I.fire||S.cd>0)return;const g=carGun(v);
  if(!g){if(W.t-S.warnT>4){S.warnT=W.t;W.toast('Du trenger pistol eller MP for å skyte fra bilen','#ffb08a')}return}
  const w=WP[g];if(g!=='bil'){if(S.rel>0&&S.relId===g)return;if(!useAmmo(g)){S.cd=.25;return}}
  S.cd=1/w.rate;S.firing=true;S.stats.shots++;const a0=v.a||0,t=S.target;let a=a0,sx,sy;
  if(g==='bil'){S.barrel^=1;const side=S.barrel?1:-1;sx=v.x+cos(a0)*(v.len/2+.35)+cos(a0+Math.PI/2)*side*.55;sy=v.y+sin(a0)*(v.len/2+.35)+sin(a0+Math.PI/2)*side*.55;if(t)a=Math.atan2(t.y-sy,t.x-sx)}
  else{if(t){a=Math.atan2(t.y-v.y,t.x-v.x);const rel=E.angDiff(a0,a);if(Math.abs(rel)<.5){sx=v.x+cos(a0)*(v.len/2+.3);sy=v.y+sin(a0)*(v.len/2+.3)}else{const sd=rel>0?1:-1;sx=v.x+cos(a0+sd*Math.PI/2)*(v.wid/2+.25);sy=v.y+sin(a0+sd*Math.PI/2)*(v.wid/2+.25)}}
   else{sx=v.x+cos(a0)*(v.len/2+.3);sy=v.y+sin(a0)*(v.len/2+.3)}}
  fireGun(g,sx,sy,a,v.body,null,t,v,false,g==='bil'?0:.03);E.shake(.015)}}
function kick(p,a,k){if(!p.body||!k)return;const m=p.body.getMass();V1.x=-cos(a)*m*k;V1.y=-sin(a)*m*k;try{p.body.applyLinearImpulse(V1,p.body.getWorldCenter(),true)}catch(e){}}

/* ---------- kasser (plukk) ---------- */
function genCrates(){S.crates=[];const R=E.seed(9191),r=(a,b)=>a+R()*(b-a);
 const W8={downtown:[['pistol',3],['mp',3],['hp',3],['molotov',1],['gevar',1]],res:[['pistol',3],['hp',3],['molotov',2],['granat',1],['hagle',1]],industry:[['hagle',2],['gevar',2],['granat',2],['rakett',1],['flamme',1],['hp',1]],
  park:[['hp',3],['molotov',2],['pistol',1]],farm:[['hagle',3],['molotov',2],['hp',1]],forest:[['gevar',2],['rakett',1],['granat',1],['hp',1]]};
 const pickW=a=>{let s=0;for(const x of a)s+=x[1];let q=R()*s;for(const x of a){q-=x[1];if(q<=0)return x[0]}return a[0][0]};
 const props=W.propSpots;
 const free=(x,y)=>{if(bAt(x,y,1.6))return false;for(const s of props){if(s.type==='mur'){if(E.segDist(x,y,s.x0,s.y0,s.x1,s.y1)<1.4)return false;continue}if(s.w&&s.h){if(x>s.x-1&&x<s.x+s.w+1&&y>s.y-1&&y<s.y+s.h+1&&s.type!=='aker')return false;continue}if((s.x-x)**2+(s.y-y)**2<2.2)return false}return true};
 for(const k of W.blocks){if(k.d==='river')continue;const p0={downtown:1,res:.4,industry:1,park:1,farm:.6,forest:.8}[k.d]||.3;if(R()>p0)continue;
  let x=0,y=0,ok=false;for(let t=0;t<20&&!ok;t++){x=r(k.ix0+3,k.ix1-3);y=r(k.iy0+3,k.iy1-3);ok=free(x,y)}
  if(!ok){const s=R()*4|0,sw=W.SW/2;x=s<2?r(k.x0+6,k.x1-6):s===2?k.x0+sw:k.x1-sw;y=s===0?k.y0+sw:s===1?k.y1-sw:r(k.y0+6,k.y1-6);if(!free(x,y))continue}
  const id=pickW(W8[k.d]||W8.res);S.crates.push({x,y,id,on:true,t:0,ph:R()*6})}
 // en pistol og et førstehjelpsskrin nær starten
 const k=W.blocks[4*W.N+3];if(k){S.crates.push({x:k.x0+1.5,y:k.y0+30,id:'pistol',on:true,t:0,ph:1});S.crates.push({x:k.x0+1.5,y:k.y0+42,id:'mp',on:true,t:0,ph:2})}
 const h=W.buildings.find(b=>b.type==='sykehus');if(h)S.crates.push({x:h.door.x+4,y:h.door.y,id:'hp',on:true,t:0,ph:3})}
function updCrates(dt){const P=W.player;if(P.downT!=null)return;const pe=playerEnt();if(!pe)return;const car=P.mode==='car';
 for(const c of S.crates){if(!c.on){c.t-=dt;if(c.t<=0&&hyp(c.x-P.x,c.y-P.y)>25)c.on=true;continue}
  const d=hyp(c.x-P.x,c.y-P.y);if(d>(car?2.6:1.3))continue;
  if(c.id==='hp'){if((P.hp==null?100:P.hp)>=100)continue;P.hp=Math.min(100,(P.hp==null?100:P.hp)+60);snd('heal',c.x,c.y,1);W.toast('Førstehjelp +60','#7dffb0')}
  else{const w=WP[c.id];if(total(c.id)>=w.max&&S.inv[c.id])continue;const had=!!S.inv[c.id];give(c.id,CRATE_AMT[c.id]||10,car);snd('pick',c.x,c.y,1);W.toast((had?w.n.toLowerCase()+' +':w.n+' ')+(CRATE_AMT[c.id]||''),'#ffd166')}
  c.on=false;c.t=rr(45,70);S.stats.crates++;try{W.fx.sparks(c.x,c.y,0,-1,6)}catch(e){}}}

/* ---------- våpenbutikk ---------- */
W.BT.vapen={n:'Våpenbutikk',col:'#7a6a58',roof:'#2e2622',h:[9,12],res:0,work:5,sign:'VÅPEN'};
function makeShop(){if(!W.buildings||!W.buildings.length)return;const tx=3*W.B+20,ty=4*W.B+20;let best=null,bd=1e9;
 for(const b of W.buildings){if(b.type!=='kontor'||!b.blk||b.blk.d!=='downtown')continue;const d=hyp(b.x-tx,b.y-ty);if(d<bd){bd=d;best=b}}
 if(!best)return;best.type='vapen';best.T=W.BT.vapen;best.name='Våpenbutikk';best.work=5;best.hgt=Math.min(best.hgt,13);best.shop=true}
const gen0=W.gen;W.gen=function(){const r=gen0.apply(this,arguments);try{makeShop()}catch(e){console.error(e)}return r};
function shopB(){if(S.shopB&&!S.shopB.ruined)return S.shopB;S.shopB=W.buildings.find(b=>b.type==='vapen'&&!b.ruined)||null;return S.shopB}
function updShop(){const P=W.player,b=shopB();S.shopOpen=false;if(!b||P.mode!=='foot'||!P.ped||P.downT!=null)return;const d=hyp(P.ped.x-b.door.x,P.ped.y-b.door.y);
 if(d<3.2){if(!S.shopIn){S.shopIn=true;snd('pick',b.door.x,b.door.y,.5)}S.shopOpen=true}else S.shopIn=false}
function canBuy(o){if(o.id==='hp')return(W.player.hp==null?100:W.player.hp)<100;const w=WP[o.id];if(o.ammo&&!S.inv[o.id])return false;if(S.inv[o.id]&&total(o.id)>=w.max)return false;return true}
function buy(o){const P=W.player;if(!canBuy(o)){W.toast(o.ammo&&!S.inv[o.id]?'Du må ha våpenet først':'Fullt','#ffb08a');return}if(P.money<o.p){W.toast('Ikke nok penger ('+o.p+' kr)','#ff8a8a');snd('click',P.x,P.y);return}
 P.money-=o.p;const b=shopB();if(b&&b.ec)b.ec.cash=(b.ec.cash||0)+o.p;
 if(o.id==='hp'){P.hp=Math.min(100,(P.hp==null?100:P.hp)+o.q);snd('heal',P.x,P.y,1)}else{give(o.id,o.q);snd('cash',P.x,P.y,1);if(!o.ammo)S.cur=o.id}
 S.stats.bought++;W.toast(o.l+' kjøpt (−'+o.p+' kr)','#ffd166')}
/* butikkpanelet ligger i høyre halvdel (venstre nedre del er styrespakens sone) */
function shopRect(){const R=W.ctrlRects();let x0=1e9,y0=1e9;for(const k in R){x0=Math.min(x0,R[k].x);y0=Math.min(y0,R[k].y)}const n=SHOP.length,xl=Math.ceil(E.W*.55)+6;
 if(E.W>E.H){const x=xl,w=Math.max(150,Math.min(260,x0-8-x)),y=8,h=E.H-16;return{x,y,w,h,rh:(h-30)/n,n,one:1}}
 const s=Math.min(118,E.W*.3),top=52+s+12,x=Math.max(xl,E.W-250),w=E.W-8-x,h=Math.min(y0-10-top,30+n*30);return{x,y:top,w,h,rh:(h-30)/n,n,one:1}}

/* ---------- HUD ---------- */
function icon(c,id,x,y,s,col){c.save();c.translate(x,y);c.scale(s,s);c.fillStyle=col||'#fff';c.strokeStyle=col||'#fff';c.lineCap='round';c.lineJoin='round';
 switch(id){
  case 'neve':c.beginPath();E.rr(c,-7,-6,13,11,4);c.fill();c.fillStyle='rgba(0,0,0,.35)';for(let i=0;i<3;i++)c.fillRect(-5+i*4,-6,.8,5);break;
  case 'pistol':c.fillRect(-10,-5,16,5);c.fillRect(-9,0,5,8);c.fillRect(6,-4,3,2);break;
  case 'mp':c.fillRect(-12,-5,20,5);c.fillRect(-6,0,4,9);c.fillRect(1,0,3,7);c.fillRect(8,-4,4,2);break;
  case 'hagle':c.fillRect(-15,-4,28,3);c.fillRect(-15,-2,9,6);c.fillRect(2,-1,7,3);break;
  case 'gevar':c.fillRect(-15,-4,26,4);c.fillRect(-15,0,8,5);c.beginPath();c.moveTo(0,0);c.lineTo(4,9);c.lineTo(7,8);c.lineTo(4,0);c.fill();c.fillRect(11,-3,4,2);break;
  case 'rakett':c.fillRect(-15,-3,26,6);c.beginPath();c.moveTo(11,-5);c.lineTo(16,0);c.lineTo(11,5);c.fill();c.fillRect(-4,3,3,5);break;
  case 'flamme':c.fillRect(-14,-3,18,5);c.beginPath();c.arc(-12,4,4,0,TAU);c.fill();c.fillStyle='#ff8a2a';c.beginPath();c.moveTo(5,-4);c.quadraticCurveTo(14,-6,16,0);c.quadraticCurveTo(14,6,5,3);c.fill();break;
  case 'granat':c.beginPath();c.ellipse(0,2,6,7,0,0,TAU);c.fill();c.fillRect(-3,-8,6,4);c.lineWidth=1.6;c.beginPath();c.arc(5,-6,3,0,Math.PI*1.3);c.stroke();break;
  case 'molotov':c.beginPath();E.rr(c,-4,-2,8,12,2);c.fill();c.fillRect(-2,-7,4,6);c.fillStyle='#ff9a2a';c.beginPath();c.moveTo(0,-13);c.quadraticCurveTo(4,-9,0,-7);c.quadraticCurveTo(-4,-9,0,-13);c.fill();break;
  case 'bil':c.fillRect(-12,-6,20,4);c.fillRect(-12,2,20,4);c.fillRect(-14,-3,8,6);break;
  case 'hp':c.fillRect(-8,-3,16,6);c.fillRect(-3,-8,6,16);break}
 c.restore()}
function boxRect(){const s=Math.min(118,E.W*.3),mx=E.W-s-14,w=132,h=46;let r={x:E.W-10-w,y:52+s+14,w,h};const R=W.ctrlRects();
 for(const k in R){const q=R[k];if(r.x<q.x+q.w&&r.x+w>q.x&&r.y<q.y+q.h&&r.y+h>q.y){r={x:mx-w-8,y:52,w,h};break}}return r}
function drawHUD(c){const P=W.player,car=P.mode==='car';const b=boxRect();
 const id=car&&P.veh?carGun(P.veh):(usable(S.cur)?S.cur:'neve');
 c.save();c.globalAlpha=.9;c.fillStyle='rgba(10,12,20,.66)';E.rr(c,b.x,b.y,b.w,b.h,10);c.fill();c.globalAlpha=1;
 if(id){const w=WP[id];icon(c,id,b.x+26,b.y+19,1.05,S.rel>0&&S.relId===id?'rgba(255,255,255,.45)':'#ffffff');E.txt(w.n,b.x+50,b.y+11,9,'rgba(255,255,255,.65)','left',800,1,.5);
  let am='';if(w.melee)am='—';else if(w.mounted)am='∞';else if(w.throw)am=''+total(id);else am=(S.inv[id]?S.inv[id].mag:0)+' | '+(S.inv[id]?S.inv[id].ammo:0);
  if(S.rel>0&&S.relId===id)E.txt('LADER …',b.x+50,b.y+27,13,'#ffd166','left',900);else E.txt(am,b.x+50,b.y+27,15,'#ffffff','left',900)}
 else{icon(c,'pistol',b.x+26,b.y+19,1,'rgba(255,255,255,.3)');E.txt('INGEN VÅPEN',b.x+50,b.y+20,10,'rgba(255,255,255,.6)','left',800)}
 // helse
 const hp=cl((P.hp==null?100:P.hp)/100,0,1),hy=b.y+b.h-8;c.fillStyle='rgba(255,255,255,.14)';E.rr(c,b.x+8,hy,b.w-16,4,2);c.fill();
 c.fillStyle=hp>.5?'#ff5a6a':hp>.25?'#ff8a3a':(Math.floor(W.t*4)%2?'#ff2a2a':'#ffd166');E.rr(c,b.x+8,hy,(b.w-16)*hp,4,2);c.fill();
 c.restore();
 if(!car){c.fillStyle='rgba(255,255,255,.15)';E.rr(c,16,82,90,6,3);c.fill();c.fillStyle=hp>.5?'#ff5a6a':hp>.25?'#ff8a3a':'#ff2a2a';E.rr(c,16,82,90*hp,6,3);c.fill();E.txt('♥ '+Math.round(hp*100),112,85,11,'#ffb0b8','left',800)}
 // skadeblink
 const ht=P.hurtT!=null?W.t-P.hurtT:9;if(ht<.5){const a=(1-ht/.5)*.45;const g=c.createRadialGradient(E.W/2,E.H/2,Math.min(E.W,E.H)*.3,E.W/2,E.H/2,Math.max(E.W,E.H)*.7);g.addColorStop(0,'rgba(200,0,0,0)');g.addColorStop(1,'rgba(200,0,0,'+a+')');c.fillStyle=g;c.fillRect(0,0,E.W,E.H)}
 if(P.hp!=null&&P.hp<25&&P.downT==null){const a=.18+.12*Math.sin(W.t*6);c.strokeStyle='rgba(255,30,30,'+a+')';c.lineWidth=10;c.strokeRect(5,5,E.W-10,E.H-10)}}
function drawShop(c){const R=shopRect(),P=W.player;S.shopRows=[];c.save();c.fillStyle='rgba(12,10,8,.9)';E.rr(c,R.x,R.y,R.w,R.h,12);c.fill();c.strokeStyle='rgba(255,138,58,.6)';c.lineWidth=1.5;c.stroke();
 E.txt(R.w<200?'VÅPEN':'VÅPENBUTIKK',R.x+10,R.y+15,12,'#ff9a4a','left',900,1,1);E.txt(Math.round(P.money)+' kr',R.x+R.w-10,R.y+15,12,'#ffd166','right',800);
 const cw=R.w-16;SHOP.forEach((o,i)=>{const x=R.x+8,y=R.y+28+i*R.rh,h=R.rh-3,ok=canBuy(o)&&P.money>=o.p;
  c.fillStyle=ok?'rgba(255,255,255,.08)':'rgba(255,255,255,.03)';E.rr(c,x,y,cw,h,7);c.fill();icon(c,o.id==='hp'?'hp':o.id,x+16,y+h/2,.62,ok?(o.id==='hp'?'#7dffb0':'#fff'):'rgba(255,255,255,.35)');
  E.txt(o.l,x+30,y+h/2,Math.min(11,h*.45),ok?'#fff':'rgba(255,255,255,.45)','left',700);E.txt(o.p+'',x+cw-6,y+h/2,11,ok?'#ffd166':'rgba(255,209,102,.4)','right',800);
  S.shopRows.push({r:{x,y,w:cw,h},o})});c.restore()}

/* ---------- tegning i verden ---------- */
function drawCrates(c){const z=W.cam.z,big=z<9?Math.min(1.8,9/z):1;
 for(const k of S.crates){if(!k.on||!W.inView(k.x,k.y,3))continue;const t=W.t+k.ph,bob=Math.sin(t*3)*.08,col=k.id==='hp'?'#4adf7a':k.id==='rakett'||k.id==='granat'||k.id==='flamme'?'#ff6a3a':'#ffc23a';
  c.save();c.translate(k.x,k.y);c.globalCompositeOperation='lighter';E.drawGlow(c,0,0,1.5*big+Math.sin(t*4)*.15,col,.55);c.globalCompositeOperation='source-over';
  c.fillStyle='rgba(0,0,0,.35)';c.fillRect(-.42*big+.1,-.42*big+.12,.84*big,.84*big);c.translate(0,bob);c.rotate(Math.sin(t*.7)*.15);c.scale(big,big);
  c.fillStyle=k.id==='hp'?'#f4f4f0':'#8a6a3a';c.fillRect(-.42,-.42,.84,.84);c.strokeStyle=k.id==='hp'?'#d22':'#5a4220';c.lineWidth=.06;c.strokeRect(-.42,-.42,.84,.84);
  if(k.id==='hp'){c.fillStyle='#d82a2a';c.fillRect(-.28,-.09,.56,.18);c.fillRect(-.09,-.28,.18,.56)}else{c.beginPath();c.moveTo(-.42,-.42);c.lineTo(.42,.42);c.moveTo(.42,-.42);c.lineTo(-.42,.42);c.stroke();icon(c,k.id,0,0,.028,'#ffe9a8')}
  c.restore();W.light(k.x,k.y,3.5,col,.6)}}
function drawShells(c){for(const s of S.shells){if(!W.inView(s.x,s.y,1))continue;c.save();c.translate(s.x-s.z*.15,s.y-s.z*.25);c.rotate(s.a);c.fillStyle=s.big?'#c8342a':'#e0b84a';c.fillRect(-(s.big?.1:.07),-.025,s.big?.2:.14,s.big?.06:.045);c.restore()}}
function drawThrows(c){for(const o of S.throws){if(!W.inView(o.x,o.y,2)||o.sunk)continue;const s=1+o.z*.07;c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.ellipse(o.x+.05,o.y+.06,.16,.12,0,0,TAU);c.fill();
  c.save();c.translate(o.x-o.z*.18,o.y-o.z*.26);c.rotate(o.a);c.scale(s,s);
  if(o.id==='granat'){c.fillStyle='#3e4a2e';c.beginPath();c.ellipse(0,0,.13,.1,0,0,TAU);c.fill();c.fillStyle='#8a8a80';c.fillRect(.08,-.03,.07,.06);if(o.t>o.fuse-.8&&Math.floor(W.t*12)%2){c.fillStyle='#ff3a2a';c.beginPath();c.arc(0,0,.05,0,TAU);c.fill()}}
  else{c.fillStyle='#4a7a3a';c.fillRect(-.12,-.06,.2,.12);c.fillStyle='#d8c8a0';c.fillRect(.08,-.03,.08,.06);c.globalCompositeOperation='lighter';E.drawGlow(c,.18,0,.25,'#ff9a2a',.8);c.globalCompositeOperation='source-over';W.light(o.x,o.y,3,'#ff9a3a',.5)}
  c.restore()}}
function drawShots(c){c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
 for(const t of S.tracers){const k=1-t.t/t.life;if(k<=0)continue;const g=c.createLinearGradient(t.x0,t.y0,t.x1,t.y1);g.addColorStop(0,'rgba(255,240,190,0)');g.addColorStop(.7,'rgba(255,236,170,'+(.55*k)+')');g.addColorStop(1,'rgba(255,255,230,'+(.95*k)+')');
  c.strokeStyle=g;c.lineWidth=Math.max(t.w,1.7/W.cam.z);c.beginPath();c.moveTo(t.x0,t.y0);c.lineTo(t.x1,t.y1);c.stroke()}
 for(const f of S.flashes){const k=1-f.t/.06;if(k<=0)continue;c.save();c.translate(f.x,f.y);c.rotate(f.a);const s=f.s*(.7+.3*k);E.drawGlow(c,.15*s,0,.9*s,'#ffcf70',.9*k);
  c.fillStyle='rgba(255,250,210,'+k+')';c.beginPath();c.moveTo(0,-.12*s);c.lineTo(.75*s,0);c.lineTo(0,.12*s);c.lineTo(.2*s,0);c.closePath();c.fill();c.beginPath();c.moveTo(.05,0);c.lineTo(.3*s,-.32*s);c.lineTo(.18*s,0);c.lineTo(.3*s,.32*s);c.closePath();c.fill();c.restore()}
 for(const r of S.rockets){const a=Math.atan2(r.vy,r.vx);E.drawGlow(c,r.x-cos(a)*.5,r.y-sin(a)*.5,1.1+rnd()*.3,'#ff9a3a',.9)}
 for(const f of S.flames){const k=f.t/f.life,a=(1-k)*(k<.2?.35:.5);E.drawGlow(c,f.x,f.y,f.r*(k<.2?1.3:1.9),k<.2?'#ffd060':k<.6?'#ff7a1a':'#b8360e',a)}
 c.restore();
 for(const r of S.rockets){const a=Math.atan2(r.vy,r.vx);c.save();c.translate(r.x,r.y);c.rotate(a);c.fillStyle='#4a5a3a';c.fillRect(-.35,-.07,.6,.14);c.fillStyle='#c8c0a8';c.beginPath();c.moveTo(.25,-.07);c.lineTo(.42,0);c.lineTo(.25,.07);c.fill();c.restore()}}
function drawMarker(c){const t=S.target,z=W.cam.z;if(!t||t._dead)return;const P=W.player;if(P.downT!=null)return;
 const r=(t.kind==='car'?Math.max(t.len||4,3)*.55:.55)+(14/z)*(t.kind==='car'?0:1)*.3,s=1/z,rot=W.t*2.2;c.save();c.translate(t.x,t.y);c.rotate(rot);c.strokeStyle='rgba(255,60,50,.95)';c.lineWidth=2.2*s;
 for(let i=0;i<4;i++){c.rotate(Math.PI/2);c.beginPath();c.moveTo(r,-r*.45);c.lineTo(r,-r);c.lineTo(r*.45,-r);c.stroke()}c.restore();
 c.fillStyle='rgba(255,60,50,.9)';c.beginPath();c.arc(t.x,t.y,1.8*s,0,TAU);c.fill()}
function drawHitMk(c){const s=1/W.cam.z;for(const h of S.hitMk){const k=1-h.t/.35;if(k<=0)continue;const r=(h.kill?9:6)*s*(1.3-.3*k);c.strokeStyle=h.kill?'rgba(255,50,40,'+k+')':'rgba(255,255,255,'+k+')';c.lineWidth=2*s;c.beginPath();
  c.moveTo(h.x-r,h.y-r);c.lineTo(h.x-r*.4,h.y-r*.4);c.moveTo(h.x+r,h.y-r);c.lineTo(h.x+r*.4,h.y-r*.4);c.moveTo(h.x-r,h.y+r);c.lineTo(h.x-r*.4,h.y+r*.4);c.moveTo(h.x+r,h.y+r);c.lineTo(h.x+r*.4,h.y+r*.4);c.stroke()}}
function drawShopRing(c){const b=shopB();if(!b||!W.inView(b.door.x,b.door.y,4))return;const P=W.player,pul=1+Math.sin(W.t*4)*.08;c.save();c.strokeStyle=S.shopOpen?'#ffd166':'#ff8a3a';c.lineWidth=.22;c.setLineDash([.7,.45]);c.lineDashOffset=-W.t;
 c.beginPath();c.arc(b.door.x,b.door.y,2.2*pul,0,TAU);c.stroke();c.setLineDash([]);c.globalAlpha=.16;c.fillStyle='#ff8a3a';c.beginPath();c.arc(b.door.x,b.door.y,2.2*pul,0,TAU);c.fill();c.restore();
 if(P.mode==='foot'&&!S.shopOpen&&hyp(P.x-b.door.x,P.y-b.door.y)<25){const s=1/W.cam.z;c.save();c.font='800 '+(11*s)+'px sans-serif';c.textAlign='center';c.fillStyle='#ffb070';c.fillText('VÅPENBUTIKK',b.door.x,b.door.y-2.8);c.restore()}
 W.light(b.door.x,b.door.y,4,'#ff9a4a',.5)}

/* ---------- oppdatering ---------- */
function updFx(dt){for(const t of S.tracers)t.t+=dt;S.tracers=S.tracers.filter(t=>t.t<t.life);for(const f of S.flashes)f.t+=dt;S.flashes=S.flashes.filter(f=>f.t<.06);
 for(const h of S.hitMk)h.t+=dt;S.hitMk=S.hitMk.filter(h=>h.t<.35);
 const L=S.shells;for(let i=L.length-1;i>=0;i--){const s=L[i];s.t+=dt;if(s.rest){if(s.t>.4||!W.inView(s.x,s.y,2)){bakeShell(s);L.splice(i,1)}continue}
  s.vz-=20*dt;s.z+=s.vz*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.a+=s.va*dt;
  if(s.z<=0){s.z=0;if(s.vz<-1.5){s.vz=-s.vz*.3;s.vx*=.5;s.vy*=.5;s.va*=.5;if(rnd()<.3&&s.t<.7)snd('tick',s.x,s.y,.12)}else{s.vz=0;s.vx*=.8;s.vy*=.8;if(hyp(s.vx,s.vy)<.2){s.rest=true;s.t=0}}}}}
function updPlayer(dt){const P=W.player,I=W.input;if(P.hp==null)P.hp=100;
 if(P.downT!=null)S.wasDown=true;else if(S.wasDown){S.wasDown=false;const lost=ORDER.some(id=>id!=='neve'&&S.inv[id]);P.hp=100;resetInv();if(lost)W.toast('Du mistet våpnene dine','#ffb08a')}
 if(I.weaponNext){I.weaponNext=false;if(P.mode==='foot')cycle(1);else{cycle(1)}}
 if(I.throwNow){I.throwNow=false;if(P.downT==null&&(P.mode==='car'||P.ped&&!P.ped.inWater)){const cur=WP[S.cur]&&WP[S.cur].throw&&total(S.cur)>0?S.cur:total('granat')>0?'granat':total('molotov')>0?'molotov':null;
   if(cur)throwIt(cur,P);else if(W.t-S.warnT>1.5){S.warnT=W.t;W.toast('Ingen granater eller molotov','#ffb08a')}}}
 if(S.rel>0){S.rel-=dt;if(S.rel<=0)finishReload()}
 if(S.cd>0)S.cd-=dt;S.rec*=Math.exp(-6*dt);if(S.faceT>0)S.faceT-=dt;
 updTarget(dt);playerFire(dt);
 const flOn=S.firing&&P.mode==='foot'&&S.cur==='flamme';if(flOn)S.flT=.12;else if(S.flT>0)S.flT-=dt;flameLoop(S.flT>0);
 // regenerering (sakte opp til 40)
 if(P.downT==null&&P.hp<40&&W.t-(P.hurtT||-99)>6)P.hp=Math.min(40,P.hp+dt*.8)}

/* kampkamera: til fots i kamp (nylig skutt eller ettersøkt ≥ 2) zoomes det litt ut, så man ser motstanderne.
   Kjernens zoom beholdes som grunnlag (W.cam.z settes tilbake før kjernen regner, og ganges med faktoren etterpå). */
const uc0=W.updateCam;if(uc0&&!uc0._wep){W.updateCam=function(rdt){if(S.zc)W.cam.z=S.zc;uc0(rdt);S.zc=W.cam.z;const P=W.player;
  const want=P.mode==='foot'&&P.downT==null&&(W.t-(S.lastShot||-99)<6||lvl()>=2||S.target&&S.target.cop)?.74:1;S.zf=E.damp(S.zf||1,want,1.2,rdt);
  if(Math.abs(S.zf-1)>.002){W.cam.z=S.zc*S.zf;const hw=E.W/2/W.cam.z,hh=E.H/2/W.cam.z;W.cam.view={x0:W.cam.x-hw,y0:W.cam.y-hh,x1:W.cam.x+hw,y1:W.cam.y+hh}}};W.updateCam._wep=true}
W.mods.push({name:'weapons',order:28,
 init(){S.zc=0;S.zf=1;S.lastShot=-99;S.tracers=[];S.flashes=[];S.shells=[];S.rockets=[];S.throws=[];S.flames=[];S.hitMk=[];S.target=null;S.cd=0;S.rel=0;S.rec=0;S.shopB=null;S.wasDown=false;S.snd=[];flameLoop(false);S.flT=0;
  S.stats={shots:0,hits:0,kills:0,crates:0,bought:0};resetInv();W.player.hp=100;
  for(const k of W.blocks)k._wb=[];for(const b of W.buildings)if(b.blk&&b.blk._wb)b.blk._wb.push(b);
  if(!W.buildings.some(b=>b.type==='vapen'))makeShop();genCrates()},
 update(dt){W.fr2=(W.fr2||0)+1;if(!W.pl)return;updPlayer(dt);updRockets(dt);updFlames(dt);updThrows(dt);updFx(dt);updCrates(dt);updShop()},
 drawLow(c){drawCrates(c);drawShells(c)},
 drawMid(c){drawThrows(c);drawShots(c)},
 drawHigh(c){drawShopRing(c);drawMarker(c);drawHitMk(c)},
 drawScreen(c){if(E.mode!=='play')return;drawHUD(c);if(S.shopOpen)drawShop(c)},
 tap(x,y){if(!S.shopOpen)return false;const R=shopRect();if(!E.inR(R,x,y))return false;for(const r of S.shopRows)if(E.inR(r.r,x,y)){buy(r.o);return true}return true}});
if(typeof window!=='undefined'&&!window.__wepKeys){window.__wepKeys=true;addEventListener('keydown',e=>{if(E.mode!=='play'||!S.shopOpen)return;const m=/^Digit(\d)$/.exec(e.code);if(!m)return;let i=+m[1]-1;if(i<0)i=9;if(e.shiftKey)i+=10;const o=SHOP[i];if(o)buy(o)})}
})();
