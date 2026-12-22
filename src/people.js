/* ===== people.js – Agent LIV: innbyggere med egne liv, reaksjoner, skader, spillerens gange og dyr =====
   Behov (0..1): sult (0 = mett, 1 = skrubbsulten), energi (1 = uthvilt), sosialt (1 = fornøyd), moro (1 = fornøyd).
   W.people   = bare materialiserte personer med fysikkropp (+ spillerens person og personer andre moduler har laget).
   W.citizens = alle innbyggere (vedvarende liv, også de abstrakte uten kropp).
   W.animals  = materialiserte dyr med kropp (hund, katt, ku, elg). Fugleflokker ligger i W.flocks (uten kropp). */
(function(){
'use strict';
const TAU=Math.PI*2,R_IN=110,R_OUT=135,MAXB=85,NPOP=1300,VS=1.3,VA=13,AR_IN=125,AR_OUT=150,MAXA=22;
const C=W.CAT,M_ALL=127,M_INJ=127&~2,M_SIT=127&~(8|4);
const PK=['person'],INS={sleep:1,work:1,shop:1,cafe:1,home:1,visit:1,hospital:1};
const L={cit:[],ani:[],flocks:[],q:[],H:7.5,lodT:0,scanT:0,cars:[],carPool:[],wild:0,card:null,sfxT:{},help:[],nid:1,rb:0,fr:0,
 drv:[],prof:{},cafes:[],shops:[],parks:[],benches:[],trees:[],hosp:null,autoPed:true,cand:[],perf:0};
W.liv=L;W.citizens=L.cit;W.flocks=L.flocks;
const rnd=Math.random,rr=(a,b)=>a+rnd()*(b-a),pick=a=>a[(rnd()*a.length)|0],cl=E.clamp,dd2=(a,b,c,d)=>(a-c)*(a-c)+(b-d)*(b-d);
const TV=PL.Vec2(0,0);
const setV=(b,x,y)=>{TV.x=x;TV.y=y;b.setLinearVelocity(TV)};
const kick=(b,x,y)=>{TV.x=x;TV.y=y;b.applyLinearImpulse(TV,b.getWorldCenter(),true)};
const lerpA=(a,b,k)=>a+E.angDiff(a,b)*k;
const hrsTo=(h,t)=>(((t-h)%24)+24)%24;
const inWin=(h,s,e)=>s<=e?(h>=s&&h<e):(h>=s||h<e);
function sfx(n,x,y,cd,key){const k=key||n;if(cd&&L.sfxT[k]!=null&&W.t-L.sfxT[k]<cd)return;L.sfxT[k]=W.t;try{if(W.sfx&&W.sfx.play)W.sfx.play(n,x,y)}catch(e){}}
function nearPlayer(x,y,r){return dd2(x,y,W.player.x,W.player.y)<r*r}

/* ---------- navn og utseende ---------- */
const MN='Ole Lars Per Jan Kjell Arne Knut Bjørn Hans Tor Erik Magnus Jonas Henrik Sander Emil Mathias Kristian Martin Andreas Even Sindre Vegard Tore Geir Rune Odd Svein Terje Jørgen Håkon Øyvind Eirik Aksel Filip Johannes Noah Oskar Isak Leon Ivar Trond Stian Morten Gunnar Asbjørn Petter Ola Vidar Kåre'.split(' ');
const FN='Anne Inger Kari Marit Ingrid Liv Eva Berit Astrid Bjørg Hilde Nina Ida Nora Emma Sara Thea Maja Sofie Hanne Silje Kristin Tone Randi Solveig Siri Mari Camilla Linnea Ella Frida Vilde Tuva Ragnhild Gunn Turid Åse Wenche Lene Marte Synnøve Heidi Guro Ane Sigrid Oda Karoline Ellinor Unni Grete'.split(' ');
const SUR='Hansen Johansen Olsen Larsen Andersen Pedersen Nilsen Kristiansen Jensen Karlsen Johnsen Pettersen Eriksen Berg Haugen Hagen Johannessen Andreassen Jacobsen Dahl Jørgensen Halvorsen Henriksen Lund Sørensen Moen Gundersen Iversen Strand Solberg Svendsen Eide Knutsen Martinsen Paulsen Bakken Kristoffersen Mathisen Lie Amundsen Nguyen Rasmussen Ali Berntsen Lunde Solheim Holm Bakke Myhre Nordli Fjellheim Tangen Rønning Aas Sæther Hauge Brekke Engen Nyland Vik Kaur Haugland Storvik'.split(' ');
const DOGN='Bamse Luna Max Bella Tassen Rex Molly Fido Kira Leo Rocky Bruno Nala Passop Lady Trofast'.split(' ');
const CATN='Pusur Mons Nusse Tiger Mio Snøball Felix Missy Pjokken Frøken Sotus Simba'.split(' ');
const COWN='Dagros Rosa Stjerna Fagerlin Litago Mari Dokka Gullhorn Rølin Blomma'.split(' ');
const SKIN=['#f1d3b8','#e8c4a0','#f5dcc6','#eac0a0','#d9a87e','#c08a62','#9a6644','#6e4630','#f0c9a8'];
const HAIR=['#e8d27a','#d8b860','#c89a4a','#a87a40','#7a5230','#4a3020','#2a1c14','#141010','#b5482a','#8a8a8a'];
const TOP=['#2f5fa8','#c8302a','#2e8a4e','#9a8a3a','#7a3fa0','#d8d8d8','#2a2a2e','#e06a2a','#3aa0b8','#a8325a','#5a6e3a','#f4f4f4','#1e3a6a','#8a5a3a','#d85a8a','#4a8ad8','#6a6a72'];
const PANTS=['#2b3a5a','#1e2430','#4a4a52','#6a5a40','#2a2a2a','#3a4a6a','#5a4a3a'];
const HAT=['#c8302a','#2f5fa8','#e8b830','#2e8a4e','#222222','#e8e8e8','#d85a8a'];
function genLook(R,age,male){const pk=a=>a[(R()*a.length)|0],old=age>=67;
 const hc=old?(R()<.6?'#c8c8c8':'#9a9a9a'):pk(HAIR);
 let hair=male?(R()<.12&&age>35?2:0):(R()<.55?1:R()<.5?3:0);if(old&&male&&R()<.4)hair=2;
 return{skin:pk(SKIN),hair,hc,top:pk(TOP),pants:pk(PANTS),hat:R()<(old?.35:.15)?pk(HAT):null,sc:age<8?.66:age<13?.76:age<16?.88:1,shoe:R()<.5?'#222':'#5a4030'}}

/* ---------- person ---------- */
function Person(){this.kind='person';this.id=L.nid++;this.x=0;this.y=0;this.a=0;this.h=rnd()*TAU;this.body=null;this.mat=false;this.inside=null;this.hidden=false;
 this.hp=100;this.injured=false;this.inj=null;this.player=false;this.st='idle';this.stT=0;this.ctrl={mx:0,my:0,run:false};
 this.needs={sult:.3,energi:.8,sosialt:.7,moro:.7};this.money=500;this.food=2;this.act=null;this.route=null;this.ri=0;this.lin=null;
 this.ph=rnd()*6;this.mv=0;this.icon=null;this.iconT=0;this.carry=null;this.carryT=0;this.react=.3;this.curious=.5;this.ws=1.3;this.runS=4.8;
 this.chatCd=rnd()*8;this.noticeT=0;this.lieA=0;this.born=W.t;this.limp=0;this.wAcc=0;this.cd={};this.stuck=0;this.progT=0;this.progD=1e9;this.look=null}
Person.prototype.hurt=function(amount,info){hurtP(this,+amount||0,info||{})};
Person.prototype.pickup=function(){return pickupP(this)};
Person.prototype.onRemoved=function(){removedP(this)};
Person.prototype.describe=function(){return describeP(this)};
Person.prototype.leaveVehicle=function(v,x,y){return leaveCar(this,v,x,y)};
Object.defineProperty(Person.prototype,'state',{get(){return this.st},set(v){this.st=v}});

function makeBody(e,r,dens,cat,mask,box){const b=W.pl.createBody({type:'dynamic',position:PL.Vec2(e.x,e.y),fixedRotation:!box,linearDamping:.5,angularDamping:4,angle:box?e.h:0});
 b.createFixture(box?PL.Box(box[0],box[1]):PL.Circle(r),{density:dens,friction:.3,restitution:.08,filterCategoryBits:cat,filterMaskBits:mask});b.setUserData(e);e.body=b;return b}
function setMask(e,m){const f=e.body&&e.body.getFixtureList();if(f&&f.getFilterMaskBits()!==m)f.setFilterMaskBits(m)}
function killBody(e){if(e.body){try{W.pl.destroyBody(e.body)}catch(_){ }e.body=null}}
function listDel(Ls,e){const i=Ls.indexOf(e);if(i>=0)Ls.splice(i,1)}

/* ---------- byens steder ---------- */
function blk(bx,by){return W.blocks[by*W.N+bx]}
/* rask bygningstest via kvartalsindeks (W.buildingAt går gjennom alle bygninger) */
function bAt(x,y,pad){pad=pad||0;const B=W.B,i=Math.floor(x/B),j=Math.floor(y/B);if(i<0||j<0||i>=W.N||j>=W.N)return null;const k=W.blocks[j*W.N+i];const L2=k&&k._bl;if(!L2)return null;
 for(const b of L2){if(b.round){if((x-b.x)**2+(y-b.y)**2<(b.w/2+pad)**2)return b}else if(x>b.x0-pad&&x<b.x1+pad&&y>b.y0-pad&&y<b.y1+pad)return b}return null}
function nearestB(list,x,y,k){if(!list.length)return null;const s=list.filter(b=>!b.ruined).map(b=>[Math.abs(b.x-x)+Math.abs(b.y-y),b]).sort((a,b)=>a[0]-b[0]);if(!s.length)return null;return s[(rnd()*Math.min(k||1,s.length))|0][1]}
function freeSpot(x,y){return !bAt(x,y,.6)}
function swPoint(x,y,rmin,rmax){for(let i=0;i<12;i++){const a=rnd()*TAU,r=rr(rmin,rmax),tx=cl(x+Math.cos(a)*r,8,W.SIZE-8),ty=cl(y+Math.sin(a)*r,8,W.SIZE-8),p=W.projSidewalk(tx,ty);if(p&&p.blk&&p.blk.d!=='forest')return{x:p.x,y:p.y}}const p=W.projSidewalk(x,y);return{x:p.x,y:p.y}}
function parkPoint(k){for(let i=0;i<10;i++){const x=rr(k.ix0+3,k.ix1-3),y=rr(k.iy0+3,k.iy1-3),dx=x-(k.ix0+(k.ix1-k.ix0)*.55),dy=y-(k.iy0+(k.iy1-k.iy0)*.5);if(dx*dx+dy*dy>12*12)return{x,y}}return{x:k.ix0+4,y:k.iy0+4}}
function onRoad(x,y){const B=W.B,h=W.RW/2,gx=Math.abs(x-Math.round(x/B)*B),gy=Math.abs(y-Math.round(y/B)*B);return(gx<h||gy<h)&&x>-h&&y>-h&&x<W.SIZE+h&&y<W.SIZE+h}

/* ---------- generering av innbyggere ---------- */
function genCitizens(){const R=E.seed(4242),r=(a,b)=>a+R()*(b-a),pk=a=>a[(R()*a.length)|0];
 const homes=W.buildings.filter(b=>b.res>0);for(let i=homes.length-1;i>0;i--){const j=(R()*(i+1))|0;const t=homes[i];homes[i]=homes[j];homes[j]=t}
 for(const b of W.buildings){b._jobs=0;b.workersOn=0;b.occ=0;b.residents=[]}
 const mk=(home,sur,age,male)=>{const p=new Person();p.name=pk(male?MN:FN)+' '+sur;p.age=age|0;p.male=male;p.kid=age<16;p.old=age>=67;p.home=home;home.residents.push(p);
  p.look=genLook(R,age,male);p.ws=p.old?r(.85,1.1):p.kid?r(1.2,1.5):r(1.15,1.5);p.runS=p.old?r(2.2,3):p.kid?r(3.8,4.8):r(4.3,5.8);
  p.react=p.old?r(.45,.8):p.kid?r(.3,.6):r(.15,.42);p.curious=R();p.money=Math.round(p.kid?r(20,200):r(300,4000));p.food=(R()*4)|0;p.hasCar=!p.kid&&age>=18&&R()<.4;p.carCol=pk(['#e8e8e8','#2a2a2e','#8a9098','#c8302a','#2f5fa8','#1e3a6a','#6a6e72','#e8b830','#3a6a4a']);
  p.sleepH=p.kid?r(20.5,21.5):p.old?r(21.5,23):r(22.5,24.5)%24;p.wakeH=p.kid?r(6.8,7.4):p.old?r(6.5,8.5):r(6,7.5);
  p.needs={sult:r(.15,.5),energi:r(.6,.95),sosialt:r(.35,.9),moro:r(.35,.9)};p.lastWalk=7.5-r(2,10);p.brave=!p.kid&&!p.old&&R()<(male?.2:.08);L.cit.push(p);return p};
 let hi=0;while(L.cit.length<NPOP&&hi<homes.length*14){const b=homes[hi%homes.length];hi++;const big=b.type==='blokk';
  if(!big&&b.residents.length)continue;if(b.residents.length>=Math.min(b.res,big?32:b.res))continue;
  const sur=pk(SUR),n=Math.min(b.res-b.residents.length,big?1+((R()*3)|0):1+((R()*4)|0));
  const senior=R()<.2,a1=senior?r(67,90):r(21,66),m1=R()<.5,mem=[mk(b,sur,a1,m1)];
  if(n>1&&R()<.6)mem.push(mk(b,R()<.75?sur:pk(SUR),cl(a1+r(-6,6),19,92),!m1));
  while(mem.length<n){if(a1<56)mem.push(mk(b,sur,r(3,17),R()<.5));else mem.push(mk(b,pk(SUR),r(19,30),R()<.5))}
  if(R()<.15){const o=mem[0];o.dogPending=true}}
 // jobber
 const works=W.buildings.filter(b=>b.work>0&&b.type!=='tank');
 for(const p of L.cit){if(p.age<19||p.age>66||R()>.88)continue;let best=null,bd=1e9;
  for(let i=0;i<7;i++){const b=pk(works);if(b._jobs>=b.work)continue;const d=Math.abs(b.x-p.home.x)+Math.abs(b.y-p.home.y)+R()*120;if(d<bd){bd=d;best=b}}
  if(!best)continue;p.work=best;best._jobs++;const t=best.type;let ws;
  if(t==='kontor'||t==='bank')ws=r(7.5,9);else if(t==='butikk'||t==='kafe'||t==='varehus'||t==='bensin')ws=R()<.5?r(7,9):r(12,14);
  else if(t==='sykehus'||t==='politi'||t==='brann')ws=R()<.22?22:R()<.6?7:15;else if(t==='gard')ws=r(5,6.5);else ws=R()<.22?14:r(6,7.5);
  p.ws0=ws;p.we=(ws+(t==='gard'?9:7.5))%24;
  if(ws===22){p.wakeH=15;p.sleepH=7.3}else if(ws>=12){p.wakeH=r(8,9.5);p.sleepH=r(23.5,25)%24}else{p.wakeH=Math.max(4.5,ws-r(1,1.5));if(ws<6.6)p.sleepH=r(21.5,22.5)}}
 for(const p of L.cit){for(let i=0;i<10;i++){const q=pk(L.cit);if(q.home!==p.home&&Math.abs(q.home.x-p.home.x)+Math.abs(q.home.y-p.home.y)<320){p.friend=q;break}}}
 return R}

/* ---------- aktiviteter og planlegging ---------- */
function A(type,b,dur,extra){const a={type,b,dur:dur||0,phase:'go',tx:0,ty:0};if(b&&b.door){a.tx=b.door.x;a.ty=b.door.y}return Object.assign(a,extra||{})}
function posOf(p){return p.inside?p.inside.door:p}
function parkAct(p){const o=posOf(p);let k=null,bd=1e9;for(const pk of L.parks){const d=Math.abs(pk.x0+36-o.x)+Math.abs(pk.y0+36-o.y)+rnd()*150;if(d<bd){bd=d;k=pk}}if(!k)return null;
 const bs=L.benches.filter(s=>s.blk===k&&(s.occ||0)<2);if(bs.length&&rnd()<.55){const s=pick(bs);s.occ=(s.occ||0)+1;const off=(s.occ===1?-.45:.45);return A('park',null,rr(.6,1.8),{tx:s.x+off,ty:s.y,sit:true,bench:s,face:Math.atan2(k.iy0+(k.iy1-k.iy0)*.5-s.y,k.ix0+(k.ix1-k.ix0)*.55-s.x)})}
 const pt=parkPoint(k);return A('park',null,rr(.5,1.5),{tx:pt.x,ty:pt.y,blk:k})}
function benchAct(p){const o=posOf(p);let s=null,bd=170;for(const b of L.benches){if(b.park||(b.occ||0)>=2)continue;const d=Math.abs(b.x-o.x)+Math.abs(b.y-o.y);if(d<bd){bd=d;s=b}}if(!s)return null;s.occ=(s.occ||0)+1;
 return A('bench',null,rr(.4,1),{tx:s.x+(s.occ===1?-.45:.45),ty:s.y,sit:true,bench:s,face:Math.PI/2})}
function strollAct(p){const o=posOf(p),pt=swPoint(o.x,o.y,70,180);return A('stroll',null,0,{tx:pt.x,ty:pt.y})}
function dogAct(p){const o=posOf(p),pt=swPoint(o.x,o.y,50,110);p.dogOut=true;return A('dogwalk',null,0,{tx:pt.x,ty:pt.y})}
function clearAct(p){const a=p.act;if(a&&a.bench){a.bench.occ=Math.max(0,(a.bench.occ||1)-1);a.bench=null}}
function decide(p){if(p.player)return;const h=W.clock,n=p.needs,o=posOf(p);p.resume=null;
 if(!p.home||p.home.ruined)rehome(p);
 if((inWin(h,p.sleepH,p.wakeH)&&n.energi<.92)||n.energi<.08)return setAct(p,A('sleep',p.home,0,{endH:L.H+Math.max(.5,inWin(h,p.sleepH,p.wakeH)?hrsTo(h,p.wakeH):6)}));
 if(p.work&&p.work.ruined)p.work=null;
 if(p.work&&!p.workedToday&&inWin(h,(p.ws0-.6+24)%24,(p.we-.4+24)%24)){const endH=L.H+hrsTo(h,p.we),len=hrsTo(p.ws0,p.we);
  return setAct(p,A('work',p.work,0,{endH,brk:rnd()<.75?endH-len*rr(.4,.6):0}))}
 let best=null,bs=-1;const add=(s,f)=>{s+=rnd()*.35;if(s>bs){bs=s;best=f}};const day=h>=7&&h<21;
 if(n.sult>.4){const c=nearestB(L.cafes,o.x,o.y,3);if(c&&p.money>70&&h>=7&&h<22&&!p.kid)add(n.sult*1.1+(1-n.sosialt)*.25,()=>A('cafe',c,rr(.4,.9)));
  if(p.food>0)add(n.sult*1.0,()=>A('home',p.home,rr(.6,1.2),{eat:true}))}
 if(p.food<2&&!p.kid&&h>=7&&h<23&&p.money>120){const s=nearestB(L.shops,o.x,o.y,3);if(s)add(.4+(2-p.food)*.15+n.sult*.3,()=>A('shop',s,rr(.25,.45)))}
 if(day){add(((1-n.moro)*.75+(1-n.sosialt)*.45+(p.kid?.35:0))*(h<9.5?.45:1),()=>parkAct(p));add((1-n.moro)*.45+.05,()=>strollAct(p));if(p.old)add(.2+(1-n.moro)*.35,()=>benchAct(p))}
 if(p.dog&&h>=6.5&&h<23)add(Math.min(1.5,.15+(L.H-p.lastWalk)*.12),()=>dogAct(p));
 if(p.friend&&h>=9&&h<21&&p.friend.home&&!p.friend.home.ruined)add((1-n.sosialt)*.7,()=>A('visit',p.friend.home,rr(.8,1.8)));
 add(.3+(h>=19||h<7?.45:0)+(1-n.energi)*.5,()=>A('home',p.home,rr(.8,2)));
 let a=best?best():null;if(!a)a=A('home',p.home,rr(.8,2));setAct(p,a)}
function rehome(p){const hs=W.buildings.filter(b=>b.res>0&&!b.ruined);if(!hs.length)return;let best=hs[0],bd=1e9;for(let i=0;i<8;i++){const b=pick(hs),d=(b.residents?b.residents.length:0)*30+rnd()*200;if(d<bd){bd=d;best=b}}
 if(p.home&&p.home.residents)listDel(p.home.residents,p);p.home=best;(best.residents||(best.residents=[])).push(p)}
function setAct(p,a){clearAct(p);p.act=a;a.phase='go';p.route=null;p.lin=null;p.back=false;p.needRoute=false;
 if(a.b&&p.inside===a.b&&INS[a.type]){a.phase='do';a.until=a.endH!=null?a.endH:L.H+a.dur;if(a.type==='work'&&!p.atWork){p.atWork=true;a.b.workersOn++}return}
 const s=posOf(p),dist=Math.abs(a.tx-s.x)+Math.abs(a.ty-s.y),fromB=p.inside;
 if(p.inside)exitBld(p);
 if(fromB&&p.hasCar&&dist>200&&!p.car&&nearPlayer(fromB.x,fromB.y,R_IN-15)&&spawnCitCar(p,fromB)){matP(p);if(p.mat)return;clearCar(p)}
 if(dist<1.2){arrive(p);return}
 if(p.mat){p.st='walk';routeTo(p,a.tx,a.ty)}
 else{const drive=p.hasCar&&dist>200;p.hidden=drive;linSet(p,a.tx,a.ty,drive?24:VA)}}
function linSet(p,tx,ty,v){p.lin={sx:p.x,sy:p.y,tx,ty,L:Math.abs(tx-p.x)+Math.abs(ty-p.y),s:0,v}}
function routeTo(p,tx,ty){p.rtx=tx;p.rty=ty;if(L.rb>0){L.rb--;p.route=W.walkRoute(p.x,p.y,tx,ty);p.ri=1;p.needRoute=false;p.progD=1e9;p.progT=0;p.stuck=0}else{p.route=null;if(!p.needRoute){p.needRoute=true;L.q.push(p)}}}
function arrive(p){const a=p.act;p.route=null;p.lin=null;const wasHidden=p.hidden;p.hidden=false;
 if(!a){decide(p);return}
 if(p.back||a.phase==='do'){p.back=false;p.st=a.sit?'sit':'idle';if(a.sit)p.h=a.face||0;return}
 a.phase='do';a.until=a.endH!=null?a.endH:L.H+a.dur;
 if(INS[a.type]&&a.b&&!a.b.ruined){enterBld(p,a.b);return}
 if(INS[a.type]){a.until=L.H;return}
 if(!(a.dur>0)){finishAct(p);return}
 p.st=a.sit?'sit':'idle';if(a.sit)p.h=a.face||0;p.millT=rr(2,8)}
function enterBld(p,b){if(p.mat)demat(p);p.inside=b;p.x=b.door.x;p.y=b.door.y;p.lin=null;p.route=null;b.occ=(b.occ||0)+1;p.dogOut=false;
 if(p.act&&p.act.type==='work'&&!p.atWork){p.atWork=true;b.workersOn=(b.workersOn||0)+1}
 if(W.inView(b.door.x,b.door.y,2))sfx('door',b.door.x,b.door.y,.4)}
function exitBld(p){const b=p.inside;if(!b)return;if(p.atWork){p.atWork=false;b.workersOn=Math.max(0,(b.workersOn||1)-1);if(p.wAcc>.05){wage(p,b,p.wAcc);p.wAcc=0}}
 b.occ=Math.max(0,(b.occ||1)-1);p.inside=null;const j=rr(-.8,.8);p.x=b.door.x+(b.face==='n'||b.face==='s'?j:0);p.y=b.door.y+(b.face==='e'||b.face==='w'?j:0)}
function buy(p,b,item,qty){const m0=p.money;let ok=true,price=0;
 if(W.econ&&typeof W.econ.buy==='function'){try{const r=W.econ.buy(b,item,qty,p);if(r){ok=!!r.ok;price=+r.price||0}else ok=false}catch(e){ok=false}if(ok&&p.money===m0)p.money-=price}
 else{price=(b&&b.type==='kafe'?65:55)*qty;if(p.money<price)ok=false;else p.money-=price}
 L.stats.spent+=ok?price:0;return ok}
function wage(p,b,hours){const m0=p.money;let w=0;
 if(W.econ&&typeof W.econ.work==='function'){try{w=+W.econ.work(b,p,hours)||0}catch(e){w=0}if(p.money===m0)p.money+=w}else{w=190*hours;p.money+=w}L.stats.wages+=w}
function finishAct(p){const a=p.act,n=p.needs;if(!a){decide(p);return}
 switch(a.type){
  case 'sleep':p.workedToday=false;break;
  case 'work':if(L.H>=a.endH-.05)p.workedToday=true;break;
  case 'shop':if(buy(p,a.b,'mat',1)){p.food+=2;p.carry='pose';p.carryT=45;p.icon='kurv';p.iconT=3}else{p.icon='?';p.iconT=3}break;
  case 'cafe':if(buy(p,a.b,'mat',1)){n.sult=Math.max(0,n.sult-.75);n.sosialt=Math.min(1,n.sosialt+.15);if(rnd()<.5){p.carry='kopp';p.carryT=30}p.icon='kopp';p.iconT=3}break;
  case 'home':if(a.eat&&p.food>0){p.food--;n.sult=Math.max(0,n.sult-.65)}break;
  case 'dogwalk':p.lastWalk=L.H;break;
  case 'hospital':p.hp=100;break;
  case 'away':p.hidden=false;p.inside=null;p.x=p.home.door.x;p.y=p.home.door.y;enterBld(p,p.home);break}
 if(p.resume){const r=p.resume;p.resume=null;clearAct(p);p.act=null;setAct(p,r);return}
 decide(p)}
function startBreak(p){const a=p.act,b=a.b;const c=nearestB(L.cafes,b.x,b.y,1);let br;
 if(c&&Math.abs(c.x-b.x)+Math.abs(c.y-b.y)<150&&rnd()<.35&&p.money>70)br=A('cafe',c,.4);
 else{const ns=b.face==='n'||b.face==='s',o=rr(1.4,3)*(rnd()<.5?-1:1);br=A('break',null,rr(.25,.4),{tx:b.door.x+(ns?o:0),ty:b.door.y+(ns?0:o),face:{n:-Math.PI/2,s:Math.PI/2,e:0,w:Math.PI}[b.face]+Math.PI});p.carry='kopp';p.carryT=40}
 const keep=a;p.act=null;setAct(p,br);p.resume=keep}

/* ---------- egne biler (pendling) ---------- */
function spawnCitCar(p,b){if(!W.spawnVehicle||L.drv.length>=4||!b.dock)return null;const d=b.dock;if(W.near(d.x,d.y,4,['car']).length)return null;let v=null;
 const da=b.face==='n'?0:b.face==='s'?Math.PI:d.a;try{v=W.spawnVehicle('personbil',d.x,d.y,da,{color:p.carCol})}catch(e){v=null}if(!v||!v.body)return null;v.citizen=p;v.parked=true;p.car=v;p.carSt='to';L.drv.push(p);return v}
function clearCar(p){const v=p.car;if(v){if(v.driver===p){v.driver=null;v.abandoned=true;if(v.ctrl)v.ctrl={throttle:0,brake:0,steer:0,hand:true};v.ai=null}if(v.citizen===p)v.citizen=null;if(p.carSt==='to'&&!v._dead&&v.driver!=='player'&&!W.inView(v.x,v.y,8))W.remove(v)}p.car=null;p.carSt=null;listDel(L.drv,p)}
function enterCar(p,v){demat(p);p.lin=null;p.route=null;p.hidden=true;p.carSt='drive';p.driveT=W.t;v.driver=p;v.parked=false;sfx('door',v.x,v.y,.3);
 const a=p.act,dst=a&&a.b&&a.b.dock?a.b.dock:W.nearestRoad(a?a.tx:v.x,a?a.ty:v.y);try{v.goTo(dst.x,dst.y,{tol:4},()=>carArrive(p,v))}catch(e){leaveCar(p,v,v.x,v.y)}}
function carArrive(p,v){if(p.car!==v)return;listDel(L.drv,p);p.car=null;p.carSt=null;v.driver=null;v.parked=true;v.abandoned=true;v.ai=null;if(v.ctrl)v.ctrl={throttle:0,brake:0,steer:0,hand:true};
 const sp=v.seatPoint?v.seatPoint():{x:v.x,y:v.y};p.hidden=false;p.x=sp.x;p.y=sp.y;sfx('door',v.x,v.y,.3);if(nearPlayer(p.x,p.y,R_IN))matP(p);else if(p.act)linSet(p,p.act.tx,p.act.ty,VA)}
function leaveCar(p,v,x,y){listDel(L.drv,p);p.car=null;p.carSt=null;if(v&&v.citizen===p)v.citizen=null;p.hidden=false;p.x=x;p.y=y;p.born=W.t;if(!p.mat&&!p.inside){matP(p)}return p}
function updDrivers(){for(let i=L.drv.length-1;i>=0;i--){const p=L.drv[i],v=p.car;if(!v){L.drv.splice(i,1);continue}
  if(p.carSt==='to'){if(!p.mat){clearCar(p)}continue}
  if(v._dead){L.drv.splice(i,1);p.car=null;p.carSt=null;p.hidden=true;if(p.act)linSet(p,p.act.tx,p.act.ty,24);continue}
  if(v.driver!==p||v.wrecked){const sp=v.seatPoint?v.seatPoint():{x:v.x,y:v.y};leaveCar(p,v,sp.x,sp.y);if(v.wrecked&&p.mat){stumble(p,rr(1,2));p.after=null}continue}
  p.x=v.x;p.y=v.y;
  if((!v.ai&&W.t-p.driveT>2)||(dd2(v.x,v.y,W.player.x,W.player.y)>(R_OUT+40)**2&&!W.inView(v.x,v.y,10))){if(v.ai){v.driver=null;W.remove(v);L.drv.splice(i,1);p.car=null;p.carSt=null;if(p.act)linSet(p,p.act.tx,p.act.ty,24)}else carArrive(p,v)}}}

/* ---------- LOD: materialisering ---------- */
function canDemat(p,d2){if(p.dead)return d2>170*170||!W.inView(p.x,p.y,4)&&d2>130*130;if(p.injured)return d2>300*300;if(p.st==='flee'||p.st==='watch'||p.st==='angry'||p.st==='call'||p.st==='goto'||p.st==='dodge'||p.st==='down'||p.st==='getup')return d2>200*200;return true}
function matP(p){if(p.mat||p.inside||p.hidden)return;
 if(p.lin){const pr=W.projSidewalk(p.x,p.y);p.x=pr.x;p.y=pr.y;p.lin=null}
 makeBody(p,p.look.sc<.9?.22:.28,p.look.sc<.9?260:280,C.PERSON,M_ALL);W.people.push(p);p.mat=true;p.noticeT=0;
 const a=p.act;if(!a){p.st='idle';decide(p);return}
 if(p.car&&p.carSt==='to'){p.st='tocar';p.gotoT=25;return}
 if(a.phase==='go'){p.st='walk';routeTo(p,a.tx,a.ty)}
 else if(!INS[a.type]){if(dd2(p.x,p.y,a.tx,a.ty)>4){p.back=true;p.st='walk';routeTo(p,a.tx,a.ty)}else{p.st=a.sit?'sit':'idle';if(a.sit)p.h=a.face||0}}
 else p.st='idle';
 if(p.dog&&p.dogOut)matA(p.dog,p.x+rr(-1,1),p.y+rr(-1,1))}
function demat(p){if(!p.mat)return;killBody(p);listDel(W.people,p);p.mat=false;p.partner=null;if(p.onFire>0)endBurn(p);
 if(p.dog&&p.dog.mat)dematA(p.dog);
 if(p.dead){removeCit(p);return}
 if(p.injured){p.injured=false;p.inj=null;toHospital(p);return}
 const a=p.act;p.st='idle';
 if(a&&(a.phase==='go'||p.back)){p.route=null;p.needRoute=false;linSet(p,a.tx,a.ty,VA)}}
function lodTick(){const px=W.player.x,py=W.player.y;let nb=0;const cand=L.cand;cand.length=0;
 for(const p of L.cit){if(p.mat){const d=dd2(p.x,p.y,px,py);if(d>R_OUT*R_OUT&&canDemat(p,d))demat(p);else nb++}else if(!p.inside&&!p.hidden){const d=dd2(p.x,p.y,px,py);if(d<R_IN*R_IN){p._d=d;cand.push(p)}}}
 if(cand.length){cand.sort((a,b)=>a._d-b._d);let k=0,i=0;for(;i<cand.length;i++){const p=cand[i];if(nb>=MAXB||k>=(L.fr<3?400:8))break;matP(p);nb++;k++}
  // bytt: nærmere kandidater får kropp før fjerne (begge utenfor skjermen)
  let sw=0;for(;i<cand.length&&sw<4;i++){const p=cand[i];if(W.inView(p.x,p.y,6))continue;let far=null,fd=0;for(const q of W.people){if(q.player||!q.mat||q.injured)continue;if(!q.home||W.inView(q.x,q.y,6)||!canDemat(q,1))continue;const d=dd2(q.x,q.y,px,py);if(d>fd){fd=d;far=q}}
   if(!far||fd<p._d*1.6||fd<55*55)break;demat(far);matP(p);sw++}}
 if(nb>MAXB){let far=null,fd=0;for(const p of L.cit)if(p.mat&&!p.injured){const d=dd2(p.x,p.y,px,py);if(d>fd){fd=d;far=p}}if(far)demat(far)}
 L.nb=nb}

/* ---------- abstrakt simulering ---------- */
function needsTick(p,dh){const n=p.needs,a=p.act,t=a&&a.phase==='do'?a.type:'go',inside=!!p.inside;
 let s=.07,e=-.05,so=-.035,m=-.04;
 if(t==='sleep'){s=.02;e=.16;so=0;m=0}else if(t==='work'){e=-.06;m=-.06;so=.02}else if(t==='home'||t==='hospital'){e=.03;m=.03;so=.04}
 else if(t==='cafe'){so=.3;m=.2}else if(t==='park'||t==='bench'){m=.3;so=.12;e=0}else if(t==='visit'){so=.4;m=.15}else if(t==='break'){m=.15;so=.15;e=.04}
 if(!inside&&a&&(a.type==='dogwalk'||a.type==='stroll'))m=.25;
 if(p.st==='chat')so=.6;
 n.sult=cl(n.sult+s*dh,0,1);n.energi=cl(n.energi+e*dh,0,1);n.sosialt=cl(n.sosialt+so*dh,0,1);n.moro=cl(n.moro+m*dh,0,1)}
function updAbs(p,dt,dh){const a=p.act;
 if(p.lin){const l=p.lin;l.s+=l.v*dt*720/W.dayLen;if(l.s>=l.L){p.x=l.tx;p.y=l.ty;arrive(p);return}const dx=l.tx-l.sx,ax=Math.abs(dx);
  if(l.s<ax){p.x=l.sx+Math.sign(dx)*l.s;p.y=l.sy}else{p.x=l.tx;p.y=l.sy+Math.sign(l.ty-l.sy)*(l.s-ax)}return}
 if(!a){decide(p);return}
 if(a.phase==='go'&&!p.route&&!p.needRoute){linSet(p,a.tx,a.ty,VA);return}
 if(a.phase==='do'){if(p.atWork){p.wAcc+=dh;if(p.wAcc>=1){wage(p,a.b,1);p.wAcc-=1}if(a.brk&&L.H>=a.brk){a.brk=0;startBreak(p);return}}
  if(p.inside&&(p.inside.ruined||(p.inside.burning||0)>.05)){evacuate(p);return}
  if(L.H>=a.until)finishAct(p)}}
function toHospital(p){clearAct(p);clearCar(p);const h=L.hosp&&!L.hosp.ruined?L.hosp:(W.buildings.find(b=>b.type==='sykehus'&&!b.ruined)||p.home);p.route=null;p.lin=null;p.hidden=false;
 if(p.inside)exitBld(p);p.x=h.door.x;p.y=h.door.y;p.act=A('hospital',h,rr(2,5));p.act.phase='do';p.act.until=L.H+p.act.dur;p.inside=h;h.occ=(h.occ||0)+1;p.st='idle';p.hp=60;L.stats.hospital++}
function evacuate(p){const b=p.inside;exitBld(p);p.evac=b;clearAct(p);p.act=A('home',p.home===b?null:p.home,1);if(!p.act.b){rehome(p);p.act=A('home',p.home,1)}p.act.phase='go';
 if(nearPlayer(p.x,p.y,R_IN)&&(L.nb||0)<MAXB+8){matP(p);L.nb=(L.nb||0)+1;if(p.mat){flee(p,b.x,b.y,rr(3,5),true);p.after={x:b.x,y:b.y,d:Math.max(b.w,b.h)/2+rr(8,14)}}}else linSet(p,p.act.tx,p.act.ty,VA)}

/* ---------- reaksjoner ---------- */
const UP={walk:1,wait:1,idle:1,sit:1,chat:1,watch:1,goto:1,call:1,angry:1,fight:1,cop:1};
function upright(p){return !!UP[p.st]}
function setIcon(p,ic,t){p.icon=ic;p.iconT=t||2}
function scream(p,ch){if(rnd()<(ch==null?1:ch)){sfx('scream',p.x,p.y,.7);if(!L.scrT||W.t-L.scrT>1){L.scrT=W.t;W.event('scream',p.x,p.y,15,{by:p})}}}
function flee(p,x,y,dur,run){if(!p.mat||p.injured||p.player||p.dead||p.cop)return;if(p.st==='fight'&&rnd()<.7)return;if(p.st==='down'||p.st==='dodge'||p.st==='getup')return;endChat(p);p.st='flee';p.fx=x;p.fy=y;p.stT=dur;p.fleeRun=run!==false;setIcon(p,'!',dur);
 p.after=p.curious>.45&&rnd()<.7?{x,y,d:Math.max(8,Math.sqrt(dd2(p.x,p.y,x,y))+rr(2,6))}:null}
function watch(p,x,y,dist,dur){if(!p.mat||p.injured||p.player||p.noAI||p.econHold||p.dead||p.cop||p.st==='fight'||p.st==='swim')return;endChat(p);const d=Math.sqrt(dd2(p.x,p.y,x,y))||1,j=rr(-.6,.6),ux=(p.x-x)/d,uy=(p.y-y)/d,c=Math.cos(j),s=Math.sin(j);
 p.gx=x+(ux*c-uy*s)*dist;p.gy=y+(ux*s+uy*c)*dist;p.wx=x;p.wy=y;p.st='goto';p.next='watch';p.stT=dur;p.gotoT=20;setIcon(p,'?',1.5)}
function stumble(p,t){if(!p.body||p.injured||p.dead)return;if(p.st==='down')return;endChat(p);p.st='down';p.stT=t||rr(1.2,2.2);const v=p.body.getLinearVelocity();p.lieA=Math.hypot(v.x,v.y)>.5?Math.atan2(v.y,v.x):p.h;p.body.setLinearDamping(3)}
function endChat(p){const q=p.partner;p.partner=null;if(q&&q.partner===p){q.partner=null;if(q.st==='chat')resume(q)}}
function resume(p){if(p.player){p.st='idle';return}if(p.dead)return;if(p.cop){p.st='cop';return}p.st='idle';p.partner=null;const a=p.act;if(!p.mat)return;if(!a){decide(p);return}
 if(a.phase==='go'){p.st='walk';routeTo(p,a.tx,a.ty)}
 else if(INS[a.type]){a.phase='go';p.st='walk';routeTo(p,a.tx,a.ty)}
 else if(dd2(p.x,p.y,a.tx,a.ty)>4){p.back=true;p.st='walk';routeTo(p,a.tx,a.ty)}else{p.st=a.sit?'sit':'idle';if(a.sit)p.h=a.face||0}}
function injure(p,I,by,why){if(p.injured||!p.body||p.dead)return;endChat(p);p.injured=true;const light=I<650;p.inj={sev:I,t:W.t,light,by,rec:light?rr(22,40):rr(110,150),why};p.st='injured';p.hp=Math.max(5,100-I/10);
 const v=p.body.getLinearVelocity();p.lieA=Math.hypot(v.x,v.y)>.5?Math.atan2(v.y,v.x):p.h+Math.PI;p.body.setLinearDamping(2.2);setMask(p,M_INJ);
 if(p.dog&&p.dog.mat){p.dog.st='guard'}
 W.event('injured',p.x,p.y,20,{victim:p});if(by&&by.kind)W.event('hit_person',p.x,p.y,30,{victim:p,by,why});scream(p,.9);L.stats.injured++;
 L.help.push({v:p,t:W.t+rr(2,4),n:0});
 let k=0;for(const q of W.people){if(q===p||q.player||!q.mat||q.injured||!upright(q))continue;const d=dd2(q.x,q.y,p.x,p.y);if(d>40*40)continue;
  if(k<7&&rnd()<.35+q.curious*.55){watch(q,p.x,p.y,rr(3.5,6.5),rr(10,24));k++}else{setIcon(q,'!',2);q.face=Math.atan2(p.y-q.y,p.x-q.x)}}}
function recover(p){p.injured=false;p.inj=null;p.hp=60;setMask(p,M_ALL);if(p.body)p.body.setLinearDamping(.5);p.st='getup';p.stT=.9;p.limp=50;clearAct(p);p.act=A('home',p.home,1.5)}
const WHY={explosion:'eksplosjon',fire:'brann',crash:'påkjørt',bullet:'skutt',melee:'slått ned',collapse:'raset',fall:'falt',water:'druknet'};
const GORE=()=>!!(W.settings&&W.settings.gore);
function hurtP(p,amount,info){const why=info.reason||WHY[info.type]||'skadet';
 if(p.player){if(W.player.ped===p)hurtPlayer(amount,info);return}
 if(p.dead){if(GORE()&&p.mat&&(info.type==='explosion'&&amount>=45||info.gib))gib(p,info);else if(info.type==='bullet'&&GORE())bleedDot(p,.3);return}
 if(info.type==='bullet'||info.type==='melee'){combatHurt(p,amount,info,why);return}
 if(info.type==='explosion'&&p.mat){if(amount>=95){die(p,info,why);if(GORE())gib(p,info);return}if(amount>=62){die(p,info,why);return}}
 if(info.type==='collapse'&&amount>=60&&p.mat){die(p,info,why);return}
 if(info.type==='fire'&&p.mat&&(info.flame||amount>=8||rnd()<.35)){setOnFire(p,info);if(!p.injured)return}
 if(p.injured){if(p.mat&&amount>=40){p.hp-=amount;if(p.hp<=0)die(p,info,why)}return}
 p.hp-=amount;if(!p.mat){if(amount>=18||p.hp<30){toHospital(p)}return}
 if(info.type==='fire'&&info.x!=null&&amount<18&&p.hp>=40){flee(p,info.x,info.y,rr(2,3.5),true);scream(p,.5);return}
 if(amount>=18||p.hp<40)injure(p,260+amount*20,info.by||null,why);else if(amount>=5)stumble(p)}
function knockPlayer(p,why){if(p.st!=='down'){stumble(p,3);p.st='down'}if(W.player.ped===p&&W.playerDown)W.playerDown(why||'påkjørt')}
/* spillerens helse: W.player.hp (vedvarer når spilleren går inn/ut av biler). Brukes også av våpenmodulen. */
function hurtPlayer(amount,info){const P=W.player;info=info||{};if(P.downT!=null||!(amount>0))return;if(P.hp==null)P.hp=100;const p=P.ped;
 P.hp-=amount;P.hurtT=W.t;const why=info.reason||WHY[info.type]||'skadet';
 if(p&&p.body&&(info.type==='bullet'||info.type==='melee')){if(GORE()&&info.type==='bullet'&&W.wep&&W.wep.blood)W.wep.blood(p.x,p.y,info.dx||0,info.dy||0,2);
  const m=p.body.getMass();if(info.dx!=null)kick(p.body,info.dx*m*(info.type==='melee'?1.8:.8),info.dy*m*(info.type==='melee'?1.8:.8))}
 if(p)sfx('scream',p.x,p.y,1.2,'pl');
 if(P.hp<=0){P.hp=0;if(p)knockPlayer(p,why);else if(W.playerDown)W.playerDown(why);return}
 if(p&&(amount>=25||info.type==='melee'&&amount>=7&&rnd()<.3||info.type==='explosion'&&amount>=12))stumble(p,amount>=25?1.2:.6)}
W.hurtPlayer=hurtPlayer;

/* ---------- kamp: skudd, slag, død, kroppsdeler, brann ---------- */
function combatHurt(p,amount,info,why){p.hp-=amount;p.lastHitT=W.t;p.lastBy=info.by||null;const dx=info.dx||0,dy=info.dy||0;
 if(!p.mat){if(p.hp<=0){p.dead=true;removeCit(p)}else if(p.hp<40)toHospital(p);return}
 if(p.body){const m=p.body.getMass(),k=info.type==='melee'?2.4:p.injured?.4:1.3;kick(p.body,dx*m*k,dy*m*k)}
 if(p.hp<=0){die(p,info,why);return}
 if(p.injured){if(p.inj){p.inj.bleed=Math.min(3,(p.inj.bleed||0)+(info.type==='bullet'?.6:.1))}return}
 if(info.type==='bullet'&&p.hp<45||info.type==='melee'&&p.hp<28){const b=info.by&&info.by.kind?info.by:null;injure(p,info.type==='bullet'?900:500,b,why);
  if(p.inj&&info.type==='bullet'){p.inj.bleed=1;p.inj.crawl=rr(8,16);p.inj.rec=1e9;p.inj.fx=info.x;p.inj.fy=info.y}return}
 if(p.cop){p.flinchT=.22;return}
 p.fightAfter=info.type==='melee'&&p.brave&&!p.kid&&!p.old;endChat(p);p.st='hit';p.stT=info.type==='melee'?.45:.3;p.hitX=info.x;p.hitY=info.y;p.hitMelee=info.type==='melee';p.lieA=p.h;
 if(info.type==='melee'&&rnd()<.45){stumble(p,rr(.8,1.4));p.after=null}scream(p,.7)}
function die(p,info,why){if(p.dead)return;const by=info&&info.by||null;endChat(p);clearAct(p);
 if(!p.mat){p.dead=true;removeCit(p);return}
 p.dead=true;p.injured=false;p.inj=null;p.st='dead';p.hp=0;p.deadT=W.t;p.pool=0;p.poolT=0;p.icon=null;p.onFire=0;if(p.flame){p.flame.alive=false;p.flame=null}
 if(p.body){const v=p.body.getLinearVelocity();p.lieA=Math.hypot(v.x,v.y)>.6?Math.atan2(v.y,v.x):info&&info.dx!=null?Math.atan2(info.dy,info.dx):p.h+Math.PI;p.body.setLinearDamping(4)}
 setMask(p,M_INJ);if(p.bench){}if(p.dog&&p.dog.mat)p.dog.st='guard';
 W.event('killed',p.x,p.y,40,{victim:p,by,why});L.stats.killed=(L.stats.killed||0)+1;
 forMat(q=>{if(q===p||!upright(q)||q.cop||q.st==='fight')return;const d=dd2(q.x,q.y,p.x,p.y);if(d<28*28){flee(q,p.x,p.y,rr(4,8),true);scream(q,.35)}})}
function removeCit(p){p.gone=true;listDel(L.cit,p);if(p.home&&p.home.residents)listDel(p.home.residents,p);if(p.inside){p.inside.occ=Math.max(0,(p.inside.occ||1)-1);if(p.atWork){p.atWork=false;p.inside.workersOn=Math.max(0,(p.inside.workersOn||1)-1)}p.inside=null}}
function bleedDot(p,r){if(!GORE()||!W.fx||!W.fx.skid)return;const x=p.x+rr(-.25,.25),y=p.y+rr(-.25,.25);W.fx.skid(x,y,x+.01,y+.01,r,.45,'#5e0808')}
/* kroppsdeler (bare med gore): hode, overkropp, armer, bein blir egne fysikkropper som flyr og blør */
const GIBS=[],GIBS_REST=[],MAXGIB=42,MAXREST=110;
function gib(p,info){if(!GORE()||p.gibbed||!p.mat)return;const lk=p.look||playerLook(),sc=lk.sc||1;p.gibbed=true;p.dead=true;
 let ux=0,uy=0;if(info&&info.x!=null){ux=p.x-info.x;uy=p.y-info.y}else if(info&&info.dx!=null){ux=info.dx;uy=info.dy}else{const v=p.body?p.body.getLinearVelocity():{x:0,y:0};ux=v.x;uy=v.y}
 const n=Math.hypot(ux,uy)||1;ux/=n;uy/=n;const pw=info&&info.power?info.power:1,base=info&&info.type==='crash'?rr(5,9):rr(7,14);
 const parts=[['head',.14,.14],['torso',.3,.18],['armL',.34,.07],['armR',.34,.07],['legL',.42,.08],['legR',.42,.08]];
 for(const [part,w,h] of parts){if(GIBS.length>=MAXGIB){const o=GIBS.shift();restGib(o)}
  const a=rnd()*TAU,ox=Math.cos(a)*.25,oy=Math.sin(a)*.25,x=p.x+ox,y=p.y+oy;let body=null;
  try{body=W.pl.createBody({type:'dynamic',position:PL.Vec2(x,y),angle:rnd()*TAU,linearDamping:2.4,angularDamping:2});
   body.createFixture(part==='head'?PL.Circle(w/2*sc):PL.Box(w/2*sc,h/2*sc),{density:part==='torso'?60:40,friction:.6,restitution:.25,filterCategoryBits:C.DEBRIS,filterMaskBits:C.STATIC|C.CAR|C.DEBRIS|C.PROP});
   const sp=base*(part==='torso'?.55:1)*rr(.7,1.2);body.setLinearVelocity(PL.Vec2(ux*sp+ox*rr(6,12)+rr(-2,2),uy*sp+oy*rr(6,12)+rr(-2,2)));body.setAngularVelocity(rr(-18,18))}catch(e){body=null}
  const g={kind:'debris',gib:true,mat:'soft',part,look:lk,sc,body,x,y,a:body?body.getAngle():0,t:W.t,lx:x,ly:y,still:0,char:!!p.charred};if(body)body.setUserData(g);GIBS.push(g)}
 if(W.fx){try{W.fx.debris(p.x,p.y,'#7a0c0c',24,.1);W.fx.debris(p.x,p.y,lk.top||'#888',6,.08);W.fx.smoke(p.x,p.y,1.2,'#6a1010')}catch(e){}
  if(W.fx.skid)for(let i=0;i<7;i++){const x=p.x+rr(-.9,.9),y=p.y+rr(-.9,.9),r=rr(.25,.8);W.fx.skid(x,y,x+.01,y+.01,r,.5,'#5e0808')}}
 if(W.wep&&W.wep.snd2)W.wep.snd2('splat',p.x,p.y,1);
 W.remove(p)}
function restGib(g){if(g.body){try{W.pl.destroyBody(g.body)}catch(e){}g.body=null}if(GIBS_REST.length>=MAXREST)GIBS_REST.shift();GIBS_REST.push(g)}
function updGibs(dt){const gore=GORE(),px=W.player.x,py=W.player.y;
 for(let i=GIBS.length-1;i>=0;i--){const g=GIBS[i];if(!g.body){GIBS.splice(i,1);continue}const pos=g.body.getPosition(),v=g.body.getLinearVelocity(),s=Math.hypot(v.x,v.y);g.x=pos.x;g.y=pos.y;g.a=g.body.getAngle();
  if(gore&&W.fx&&W.fx.skid&&W.t-g.t<2.5){const d=Math.hypot(g.x-g.lx,g.y-g.ly);if(d>.18){if(s>1.2)W.fx.skid(g.lx,g.ly,g.x,g.y,g.part==='torso'?.13:.07,.55,'#640909');g.lx=g.x;g.ly=g.y}}
  const wtr=W.groundAt&&((W.fr2||L.fr)+i)%10===0&&W.groundAt(g.x,g.y)==='water';if(wtr){if(W.fx){try{W.fx.water(g.x,g.y,0,0,4)}catch(e){}}g.sunk=true;try{W.pl.destroyBody(g.body)}catch(e){}g.body=null;GIBS.splice(i,1);continue}
  if(s<.35)g.still+=dt;else g.still=0;if(g.still>.6||W.t-g.t>12){if(gore&&g.part==='torso')bleedAt(g.x,g.y,.55);GIBS.splice(i,1);restGib(g)}}
 for(let i=GIBS_REST.length-1;i>=0;i--){const g=GIBS_REST[i];if(dd2(g.x,g.y,px,py)>230*230)GIBS_REST.splice(i,1)}}
function bleedAt(x,y,r){if(W.fx&&W.fx.skid)W.fx.skid(x,y,x+.01,y+.01,r,.5,'#5e0808')}
function drawGib(c,g){const lk=g.look,sc=g.sc*(L.gs||1),ch=g.char;c.save();c.translate(g.x,g.y);c.rotate(g.a);c.scale(sc,sc);c.lineCap='round';
 const skin=ch?'#2a2220':lk.skin,top=ch?'#1e1a18':lk.top,pants=ch?'#1a1614':lk.pants,red='#8a1010';
 if(g.part==='head'){c.fillStyle=skin;c.beginPath();c.arc(0,0,.115,0,TAU);c.fill();if(!ch&&lk.hair!==2){c.fillStyle=lk.hat||lk.hc;c.beginPath();c.ellipse(-.03,0,.1,.115,0,0,TAU);c.fill()}c.fillStyle=red;c.beginPath();c.arc(.1,0,.045,0,TAU);c.fill()}
 else if(g.part==='torso'){c.fillStyle=top;c.beginPath();c.ellipse(0,0,.15,.25,0,0,TAU);c.fill();c.strokeStyle='rgba(0,0,0,.4)';c.lineWidth=.03;c.stroke();c.fillStyle=red;c.beginPath();c.arc(.13,0,.06,0,TAU);c.arc(0,-.22,.04,0,TAU);c.arc(0,.22,.04,0,TAU);c.fill()}
 else if(g.part==='armL'||g.part==='armR'){c.strokeStyle=lk._arm||top;c.lineWidth=.09;c.beginPath();c.moveTo(-.16,0);c.lineTo(.14,0);c.stroke();c.fillStyle=skin;c.beginPath();c.arc(.17,0,.045,0,TAU);c.fill();c.fillStyle=red;c.beginPath();c.arc(-.17,0,.04,0,TAU);c.fill()}
 else{c.strokeStyle=pants;c.lineWidth=.12;c.beginPath();c.moveTo(-.2,0);c.lineTo(.17,0);c.stroke();c.fillStyle=ch?'#111':lk.shoe;c.beginPath();c.arc(.2,0,.055,0,TAU);c.fill();c.fillStyle=red;c.beginPath();c.arc(-.21,0,.05,0,TAU);c.fill()}
 c.restore()}
/* folk i brann: løper i panikk med flammer på seg */
let NBURN=0;
function setOnFire(p,info){if(p.dead||!p.mat||p.player)return;if(p.onFire>0){p.onFire=Math.max(p.onFire,2.5);return}if(NBURN>=6)return;NBURN++;
 p.onFire=rr(3,4.5);endChat(p);if(!p.injured){p.st='burn';p.stT=p.onFire}p.burnA=rnd()*TAU;scream(p,1);
 try{p.flame=W.fx&&W.fx.fire?W.fx.fire(p.x,p.y,.55):null;if(p.flame){p.flame.h=.6;p.flame.smoke=.6}}catch(e){p.flame=null}}
function updBurn(p,dt){p.onFire-=dt;p.hp-=dt*(p.cop?9:11);if(p.flame){p.flame.x=p.x;p.flame.y=p.y}W.light(p.x,p.y,4,'#ff8a3a',.6);
 if(W.groundAt&&((L.fr+p.id)&7)===0&&W.groundAt(p.x,p.y)==='water')p.onFire=0;
 if(p.hp<=0){p.charred=true;endBurn(p);die(p,{type:'fire'},'brant');return}
 if(p.onFire<=0){endBurn(p);if(p.st==='burn'){p.st='down';p.stT=rr(1.5,2.5);p.after=null;if(p.body)p.body.setLinearDamping(4)}}}
function endBurn(p){p.onFire=0;NBURN=Math.max(0,NBURN-1);if(p.flame){p.flame.alive=false;p.flame=null}}
/* slåsskamp: innbyggere som slår tilbake */
function fight(p){if(!p.mat||p.injured||p.dead||p.kid||p.old||p.cop||p.player)return;const P=W.player;if(P.mode!=='foot'||!P.ped)return;endChat(p);p.st='fight';p.stT=rr(10,16);setIcon(p,'sint',3);p.punchCd=rr(.3,.6);p.after=null}
function pickupP(p){if(p.player)return false;if(p.dead){if(p.mat)demat(p);else removeCit(p);p._picked=true;L.stats.bodies=(L.stats.bodies||0)+1;return true}const wasInj=p.injured;if(p.mat)demat(p);if(wasInj||p.injured){p.injured=false;p.inj=null}if(!p.inside||p.inside.type!=='sykehus')toHospital(p);L.stats.pickups++;return true}
function removedP(p){p.body=null;if(p.onFire>0)endBurn(p);if(p.dead||p.gibbed){p.mat=false;removeCit(p);return}p._dead=false;if(p.player)return;const was=p.mat;p.mat=false;p.partner=null;if(p.dog&&p.dog.mat)dematA(p.dog);
 if(p.transient){listDel(L.cit,p);return}
 if(was){if(p.injured){p.injured=false;toHospital(p);return}clearAct(p);p.route=null;p.lin=null;p.act=A('away',null,1.5);p.act.phase='do';p.act.until=L.H+1.5;p.hidden=true;p.st='idle'}}

/* biler som trusler */
function buildCars(){const out=L.cars;out.length=0;const px=W.player.x,py=W.player.y,R2=(R_OUT+40)**2;let k=0;
 for(const v of W.vehicles){if(!v.body||v._dead)continue;if(dd2(v.x,v.y,px,py)>R2)continue;const lv=v.body.getLinearVelocity(),s=Math.hypot(lv.x,lv.y);if(s<2)continue;
  let o=L.carPool[k];if(!o)o=L.carPool[k]={};k++;o.x=v.x;o.y=v.y;o.vx=lv.x;o.vy=lv.y;o.s=s;o.hw=(v.wid||1.9)/2;o.hl=(v.len||4.4)/2;o.v=v;out.push(o)}
 if(W.player.dbg){const b=W.player.dbg,lv=b.getLinearVelocity(),s=Math.hypot(lv.x,lv.y);if(s>2){let o=L.carPool[k];if(!o)o=L.carPool[k]={};const pp=b.getPosition();o.x=pp.x;o.y=pp.y;o.vx=lv.x;o.vy=lv.y;o.s=s;o.hw=.8;o.hl=.8;o.v=null;out.push(o)}}}
function threat(p,dt){let hit=null,best=9;for(const c of L.cars){const rx=p.x-c.x,ry=p.y-c.y,lim=c.s*1.6+8;if(rx*rx+ry*ry>lim*lim)continue;const ux=c.vx/c.s,uy=c.vy/c.s,al=rx*ux+ry*uy;if(al<-.5)continue;
  const lat=ux*ry-uy*rx;if(Math.abs(lat)>c.hw+.9)continue;const tti=(al-c.hl)/c.s;if(tti>1.5)continue;if(tti<best){best=tti;hit={c,lat,ux,uy,tti}}}
 if(!hit){p.noticeT=Math.max(0,p.noticeT-dt*2);return false}
 p.noticeT+=dt;if(p.noticeT<p.react)return false;
 // dykk unna!
 const c=hit.c;let sg=Math.abs(hit.lat)<.25?(rnd()<.5?1:-1):Math.sign(hit.lat);const nx=-hit.uy*sg,ny=hit.ux*sg;endChat(p);
 p.st='dodge';p.stT=.42;p.lieA=Math.atan2(ny,nx);const sp=p.old?3.6:p.kid?5:6.2;setV(p.body,nx*sp+hit.ux*.6,ny*sp+hit.uy*.6);p.h=p.lieA;p.noticeT=0;setIcon(p,'!',3);
 scream(p,.6);p.after=p.curious>.6?{x:c.x+c.vx*.8,y:c.y+c.vy*.8,d:7}:null;L.stats.dodges++;return true}
function carComing(x,y){for(const c of L.cars){if(c.s<3.5)continue;const rx=x-c.x,ry=y-c.y;if(rx*rx+ry*ry>22*22)continue;if(rx*c.vx+ry*c.vy>0)return true}return false}

/* ---------- materialisert oppførsel ---------- */
function updMat(p,dt){const b=p.body;if(!b||p._dead)return;const pos=b.getPosition();p.x=pos.x;p.y=pos.y;const v=b.getLinearVelocity(),spd=Math.hypot(v.x,v.y);
 let dx=0,dy=0,ctl=true,sp=0,sp2=0,k=9;p.stT-=dt;if(p.iconT>0)p.iconT-=dt;if(p.carryT>0){p.carryT-=dt;if(p.carryT<=0)p.carry=null}if(p.limp>0)p.limp-=dt;if(p.chatCd>0)p.chatCd-=dt;
 if(p.dead){updDead(p,dt,b,v,spd);return}
 if(p.onFire>0){updBurn(p,dt);if(p.dead)return}
 if(p.flinchT>0)p.flinchT-=dt;if(p.punchT>0)p.punchT-=dt;if(p.aimT>0)p.aimT-=dt;
 if(((L.fr+p.id)&7)===0&&W.groundAt){const w=W.groundAt(p.x,p.y)==='water';if(w&&!p.inWater){p.inWater=true;startSwim(p)}else if(!w&&p.inWater){p.inWater=false;if(p.st==='swim'){p.st='idle';b.setLinearDamping(.5);resume(p);return}}}
 if(p.cop&&(p.st==='idle'||p.st==='walk'||p.st==='wait'||p.st==='watch'||p.st==='goto'||p.st==='flee'||p.st==='sit'||p.st==='chat'))p.st='cop';
 if(upright(p)&&L.cars.length&&threat(p,dt))return;
 const st=p.st;
 if(st==='walk'){const r=p.route;if(!r){if(!p.needRoute){resume(p);return}}else{let t=r[p.ri];
   if(!t){arrive(p);return}
   let tx=t.x-p.x,ty=t.y-p.y,d=Math.hypot(tx,ty);const last=p.ri>=r.length-1;
   if(d<(last?.5:.75)){p.crossing=null;if(t.cross&&!last){p.st='wait';p.wc=t.cross;p.h=Math.atan2(r[p.ri+1].y-p.y,r[p.ri+1].x-p.x)}else{p.ri++;if(p.ri>=r.length){arrive(p);return}}}
   else{sp=p.ws*(p.limp>0?.55:1);if(p.crossing&&W.pedSignal(p.crossing.node,p.crossing.axis)!=='walk')sp*=1.7;dx=tx/d;dy=ty/d;
    p.progT+=dt;if(p.progT>3){if(d>p.progD-.4){p.stuck++;if(d<3||p.stuck>3){p.ri++;p.stuck=0}else p.nudge=1}p.progT=0;p.progD=d}
    const pv=r[p.ri-1];if(pv&&!p.crossing&&p.ri>1){const sx=t.x-pv.x,sy=t.y-pv.y,sl=Math.hypot(sx,sy);if(sl>1){const lat=((p.x-pv.x)*sy-(p.y-pv.y)*sx)/sl;if(Math.abs(lat)>.6){const k2=cl((Math.abs(lat)-.6)*.8,0,.8)*Math.sign(lat);dx-=sy/sl*k2;dy+=sx/sl*k2}}}
    if(p.nudge>0){p.nudge-=dt;const s=(p.id&1)?1:-1;dx+=-dy*s*.8;dy+=dx*s*.8}
    // prat med naboer
    if(p.chatCd<=0&&!p.crossing&&!onRoad(p.x,p.y)){p.chatCd=rr(2,4);tryChat(p)}}}}
 else if(st==='wait'){const c=p.wc;const n=c&&W.nodes[c.node];const ok=!n||W.pedSignal(c.node,c.axis)==='walk';const r=p.route;
  if(!r){p.st='idle'}else if(ok&&!carComing(p.x,p.y)){p.st='walk';p.crossing=c;p.ri++;p.progD=1e9;p.progT=0}else{const t=r[p.ri];if(t){const tx=t.x-p.x,ty=t.y-p.y,d=Math.hypot(tx,ty);if(d>.4){dx=tx/d;dy=ty/d;sp=.6}}}}
 else if(st==='idle'||st==='sit'){const a=p.act;
  if(a&&a.phase==='do'&&L.H>=a.until){finishAct(p);return}
  if(!a||(a.phase==='go'&&!p.route&&!p.needRoute)){resume(p);return}
  if(st==='idle'&&a&&a.phase==='do'){p.millT=(p.millT||5)-dt;if(p.millT<=0){p.millT=rr(5,14);if(a.type==='park'&&!a.sit){const r=p.kid?6:3;p.gx=a.tx+rr(-r,r);p.gy=a.ty+rr(-r,r);p.st='goto';p.next='idle';p.gotoT=12;p.goRun=p.kid&&rnd()<.6}
    // grupper: snu seg mot noen i nærheten
    const nb=W.near(p.x,p.y,5,PK);for(const q of nb){if(q!==p&&q.mat&&(q.st==='idle'||q.st==='sit')&&!q.player){p.face=Math.atan2(q.y-p.y,q.x-p.x);if(rnd()<.5)setIcon(p,'prat',2.5);break}}}}
  if(st==='sit'){if(a&&a.sit)p.h=lerpA(p.h,a.face||0,dt*3)}}
 else if(st==='chat'){const q=p.partner;if(!q||q.st!=='chat'||!q.mat||p.stT<=0){p.needs.sosialt=Math.min(1,p.needs.sosialt+.25);p.chatCd=rr(40,90);endChat(p);resume(p);return}
  const tx=q.x-p.x,ty=q.y-p.y,d=Math.hypot(tx,ty)||1;p.face=Math.atan2(ty,tx);if(d>1.25){dx=tx/d;dy=ty/d;sp=.7}else if(d<.85){dx=-tx/d;dy=-ty/d;sp=.4}
  if(((W.t*.7+p.id*.37)%2)<1&&(p.id<q.id)===(((W.t*.35)|0)%2===0))setIcon(p,'prat',.3)}
 else if(st==='goto'){p.gotoT-=dt;const tx=p.gx-p.x,ty=p.gy-p.y,d=Math.hypot(tx,ty);
  if(d<.6||p.gotoT<=0){p.st=p.next||'idle';p.goRun=false;if(p.st==='watch'){p.face=Math.atan2(p.wy-p.y,p.wx-p.x)}if(p.st==='idle'&&p.act&&p.act.phase!=='do'){resume(p);return}}
  else{dx=tx/d;dy=ty/d;sp=(p.goRun?p.runS*.8:p.ws*1.25)*(d<2?.6:1)}}
 else if(st==='tocar'){const v=p.car;p.gotoT-=dt;
  if(!v||v._dead||v.wrecked||p.gotoT<=0){clearCar(p);resume(p);return}
  if(v.driver==='player'){clearCar(p);p.st='angry';p.stT=rr(5,7);setIcon(p,'sint',6);scream(p,1);W.event('carjack',v.x,v.y,15,{victim:p,by:'player'});L.stats.carjacks++;return}
  const sp=v.seatPoint?v.seatPoint():{x:v.x,y:v.y},tx=sp.x-p.x,ty=sp.y-p.y,d=Math.hypot(tx,ty);if(d<1.3){enterCar(p,v);return}dx=tx/d;dy=ty/d;sp2=p.ws}
 else if(st==='watch'){p.face=Math.atan2(p.wy-p.y,p.wx-p.x);if(p.stT<=0){resume(p);return}if(p.stT>3&&rnd()<dt*.15)setIcon(p,rnd()<.5?'tlf':'?',2)}
 else if(st==='call'){p.face=Math.atan2(p.wy-p.y,p.wx-p.x);if(p.stT<=0){resume(p);return}}
 else if(st==='flee'){const tx=p.x-p.fx,ty=p.y-p.fy,d=Math.hypot(tx,ty)||1;dx=tx/d;dy=ty/d;
  if(bAt(p.x+dx*1.6,p.y+dy*1.6,.3)){const s=(p.id&1)?1:-1,c=Math.cos(1.2*s),sn=Math.sin(1.2*s);const nx=dx*c-dy*sn,ny=dx*sn+dy*c;dx=nx;dy=ny}
  sp=p.fleeRun?p.runS:p.ws*1.8;if(d>60)sp*=.5;
  if(p.stT<=0){const af=p.after;p.after=null;if(af)watch(p,af.x,af.y,af.d,rr(10,22));else resume(p);return}}
 else if(st==='dodge'){ctl=false;if(p.stT<=0){p.st='down';p.stT=rr(.6,1.1);b.setLinearDamping(5)}}
 else if(st==='down'){ctl=false;if(p.stT<=0){p.st='getup';p.stT=.6;b.setLinearDamping(.5)}}
 else if(st==='getup'){sp=0;if(p.stT<=0){if(p.fightAfter){p.fightAfter=false;fight(p);if(p.st==='fight')return}const af=p.after;p.after=null;if(af&&!p.player)watch(p,af.x,af.y,af.d,rr(8,16));else resume(p);return}}
 else if(st==='injured'){ctl=false;const I=p.inj;if(I){if(W.t-I.t>1)b.setLinearDamping(7);I.rec-=dt;if(I.rec<=0){recover(p);return}
   if(I.bleed>0){p.hp-=I.bleed*dt;I.bleed=Math.max(0,I.bleed-dt*.012);if(GORE()){I.bt=(I.bt||0)-dt;if(I.bt<=0){I.bt=I.crawl>0?.22:.7;bleedDot(p,rr(.16,.32))}}if(p.hp<=0){die(p,{type:'bullet',by:p.lastBy},'blødde i hjel');return}}
   if(I.crawl>0&&W.t-I.t>1.2){I.crawl-=dt;let ax=p.x-(I.fx==null?p.x-Math.cos(p.lieA):I.fx),ay=p.y-(I.fy==null?p.y-Math.sin(p.lieA):I.fy);const d=Math.hypot(ax,ay)||1;ax/=d;ay/=d;
    if(bAt(p.x+ax*1.2,p.y+ay*1.2,.2)){const t=ax;ax=-ay;ay=t}ctl=true;dx=ax;dy=ay;sp=.3;k=3;p.crawlPh=(p.crawlPh||0)+dt*5;p.lieA=lerpA(p.lieA,Math.atan2(ay,ax),dt*1.5)}}}
 else if(st==='hit'){ctl=false;if(p.stT<=0){if(p.hitMelee&&p.brave&&!p.kid)fight(p);else if(p.hitX!=null){p.st='idle';flee(p,p.hitX,p.hitY,rr(4,7),true)}else resume(p);if(p.st==='hit')resume(p);return}}
 else if(st==='burn'){p.burnA+=rr(-3,3)*dt*2;dx=Math.cos(p.burnA);dy=Math.sin(p.burnA);if(bAt(p.x+dx*1.4,p.y+dy*1.4,.2)){p.burnA+=Math.PI*.6;dx=Math.cos(p.burnA);dy=Math.sin(p.burnA)}sp=p.runS*.9;if(rnd()<dt*1.5)scream(p,.6);setIcon(p,'!',.5)}
 else if(st==='swim'){const t=p.swimT;if(!t||p.stT<=0){findShore(p);p.stT=4}const tx=(p.swimT?p.swimT.x:p.x)-p.x,ty=(p.swimT?p.swimT.y:p.y+1)-p.y,d=Math.hypot(tx,ty)||1;dx=tx/d;dy=ty/d;sp=Math.max(.7,p.ws*.65);k=2.5;p.ph+=dt*3}
 else if(st==='fight'){const P=W.player,t=P.mode==='foot'?P.ped:null;
  if(!t||t._dead||P.downT!=null||p.stT<=0||p.hp<35||t.inWater){p.st='angry';p.stT=2.5;if(p.hp<35){p.st='idle';flee(p,P.x,P.y,rr(3,5),true)}return}
  const tx=t.x-p.x,ty=t.y-p.y,d=Math.hypot(tx,ty)||1;p.face=Math.atan2(ty,tx);p.h=lerpA(p.h,p.face,Math.min(1,dt*10));p.punchCd-=dt;
  if(d>1.05){dx=tx/d;dy=ty/d;sp=p.runS*.88}else if(p.punchCd<=0){p.punchCd=rr(.55,.9);p.punchT=.2;if(W.wep&&W.wep.npcPunch)W.wep.npcPunch(p,t);else hurtPlayer(rr(5,8),{type:'melee',dx:tx/d,dy:ty/d,by:p})}
  if(d>30)p.stT=Math.min(p.stT,1)}
 else if(st==='cop'){const o=copAI(p,dt);dx=o.dx;dy=o.dy;sp=o.sp;if(o.k)k=o.k}
 else if(st==='angry'){const P=W.player;const tx=P.x-p.x,ty=P.y-p.y,d=Math.hypot(tx,ty)||1;p.face=Math.atan2(ty,tx);
  if(p.stT>3.5&&d>2.5&&d<40){dx=tx/d;dy=ty/d;sp=p.runS*.8}if(p.stT<=0){p.st='call';p.stT=rr(3,5);p.wx=P.x;p.wy=P.y;setIcon(p,'tlf',4)}}
 if(sp2)sp=sp2;
 // styring
 if(ctl){let ax=p.ax||0,ay=p.ay||0;if(((L.fr+p.id)&1)===0){ax=0;ay=0;const nb=W.near(p.x,p.y,1.3,PK);for(const q of nb){if(q===p)continue;const rx=p.x-q.x,ry=p.y-q.y,d=Math.hypot(rx,ry);if(d<.001||d>1.1)continue;const f=(1.1-d)*1.6;ax+=rx/d*f;ay+=ry/d*f;
   if(sp>0&&q.mat&&(rx*dx+ry*dy)<0&&d<1.1){ax+=-dy*.35;ay+=dx*.35}}p.ax=ax;p.ay=ay}
  const tvx=dx*sp+ax,tvy=dy*sp+ay,kk=1-Math.exp(-k*dt);setV(b,v.x+(tvx-v.x)*kk,v.y+(tvy-v.y)*kk)}
 // retning og animasjon
 if(p.aimT>0||p.st==='fight'&&p.face!=null){if(p.face!=null&&p.st!=='cop')p.h=lerpA(p.h,p.face,Math.min(1,dt*12))}
 else if(spd>.3&&p.st!=='dodge'&&p.st!=='down'&&p.st!=='injured'&&p.st!=='sit'&&p.st!=='hit')p.h=lerpA(p.h,Math.atan2(v.y,v.x),Math.min(1,dt*10));
 else if(p.face!=null&&(p.st==='idle'||p.st==='watch'||p.st==='chat'||p.st==='call'||p.st==='angry'||p.st==='wait'))p.h=lerpA(p.h,p.face,Math.min(1,dt*5));
 p.mv=E.damp(p.mv,cl(spd/1.3,0,1.6),10,dt);p.ph+=spd*dt*4.4;
 setMask(p,p.injured?M_INJ:p.st==='sit'?M_SIT:M_ALL)}
function updDead(p,dt,b,v,spd){p.mv=0;if(((L.fr+p.id)&15)===0&&W.groundAt)p.inWater=W.groundAt(p.x,p.y)==='water';
 if(p.inWater){setV(b,.35,Math.sin(W.t*.5+p.id)*.1);return}
 if(GORE()&&W.fx&&W.fx.skid){if(p.pool<1&&W.t-p.deadT>.3){p.poolT-=dt;if(p.poolT<=0){p.poolT=.4;p.pool+=.07;const r=.3+p.pool*1.0,cx=p.x-Math.cos(p.lieA)*.08,cy=p.y-Math.sin(p.lieA)*.08;W.fx.skid(cx,cy,cx+.01,cy+.01,r,.3,'#640808')}}
  if(spd>.9&&W.t-p.deadT<3){const lx=p.smX==null?p.x:p.smX,ly=p.smY==null?p.y:p.smY;if(Math.hypot(p.x-lx,p.y-ly)>.2){W.fx.skid(lx,ly,p.x,p.y,.22,.45,'#5e0808');p.smX=p.x;p.smY=p.y}}}}
function startSwim(p){if(p.dead)return;if(p.injured){p.injured=false;p.inj=null;setMask(p,M_ALL)}if(p.onFire>0)endBurn(p);endChat(p);if(p.st==='sit')clearAct(p);
 p.st='swim';p.stT=0;p.swimT=null;if(p.body)p.body.setLinearDamping(1.5);if(W.fx){try{(W.fx.splash||W.fx.water)(p.x,p.y,.8,.8)}catch(e){}}sfx('splash',p.x,p.y,.4)}
function findShore(p){let best=null,bd=1e9;for(let r=2;r<=26&&!best;r+=3)for(let i=0;i<12;i++){const a=i/12*TAU,x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r;if(W.groundAt(x,y)!=='water'&&!bAt(x,y,.3)){const d=r;if(d<bd){bd=d;best={x:x+Math.cos(a)*.8,y:y+Math.sin(a)*.8}}}}
 if(!best&&W.river){const R=W.river;best={x:p.x,y:p.y-R.y0<R.y1-p.y?R.y0-1.5:R.y1+1.5}}p.swimT=best}
/* politi til fots: går mot spilleren, holder avstand og skyter fra ettersøkt-nivå 2 */
const CO={dx:0,dy:0,sp:0,k:0};
function copAI(p,dt){const P=W.player,o=CO;o.dx=0;o.dy=0;o.sp=0;o.k=0;const lv=W.wanted?W.wanted.level||0:0;
 const tgt=P.mode==='car'&&P.veh?P.veh:P.ped;if(!tgt||P.downT!=null){return o}
 if(lv===0){p.copT=(p.copT||0)+dt;const tx=p.x-tgt.x,ty=p.y-tgt.y,d=Math.hypot(tx,ty)||1;if(p.copT>2.5){o.dx=tx/d;o.dy=ty/d;o.sp=p.ws}if(!W.inView(p.x,p.y,3)&&p.copT>3)W.remove(p);return o}
 p.copT=0;const tx=tgt.x-p.x,ty=tgt.y-p.y,d=Math.hypot(tx,ty)||1;p.face=Math.atan2(ty,tx);
 p.losT=(p.losT||0)-dt;if(p.losT<=0){p.losT=.25+rnd()*.1;p.los=W.wep&&W.wep.los?W.wep.los(p.x,p.y,tgt.x,tgt.y):true}
 const armed=lv>=2&&W.wep&&W.wep.npcFire,rng=p.gun==='gevar'?30:p.gun==='mp'?24:22,vis=d<11||W.inView(p.x,p.y,-1.5);
 if(armed&&p.los&&d<rng&&vis){p.h=lerpA(p.h,p.face,Math.min(1,dt*10));p.aimT=.3;
  if(d<6){o.dx=-tx/d;o.dy=-ty/d;o.sp=p.ws}else if(((W.t*.6+p.id)%5)<1.6){const s=(p.id&1)?1:-1;o.dx=-ty/d*s;o.dy=tx/d*s;o.sp=p.ws*.8}
  p.wcd=(p.wcd==null?rr(.3,.9):p.wcd)-dt;
  if(p.wcd<=0&&(p.flinchT||0)<=0){if((p.burst||0)>0){p.burst--;const lead=tgt.body?tgt.body.getLinearVelocity():{x:0,y:0};W.wep.npcFire(p,tgt.x+lead.x*.15,tgt.y+lead.y*.15,p.gun||'pistol',{inacc:p.gun==='gevar'?.05:.08});p.wcd=p.gun==='pistol'?rr(.35,.55):p.gun==='hagle'?1:.1}
   else{p.burst=p.gun==='pistol'?2+(rnd()*2|0):p.gun==='hagle'?1:4+(rnd()*4|0);p.wcd=rr(.6,1.4)}}
  return o}
 // gå/løp mot målet (unngå bygninger)
 const stop=lv>=2?6:2.2;if(d>stop){let ux=tx/d,uy=ty/d;if(bAt(p.x+ux*1.6,p.y+uy*1.6,.3)){const s=(p.id&1)?1:-1,c=Math.cos(1.3*s),sn=Math.sin(1.3*s);const nx=ux*c-uy*sn,ny=ux*sn+uy*c;ux=nx;uy=ny}
  o.dx=ux;o.dy=uy;o.sp=d>12?p.runS*.9:p.ws*1.5}
 return o}
function tryChat(p){if(p.needs.sosialt>.85||!p.act||p.player)return;if(p.act.type==='work'&&L.H>p.act.endH-7)return;const nb=W.near(p.x,p.y,2.6,PK);
 for(const q of nb){if(q===p||!q.mat||q.player||q.st!=='walk'||q.chatCd>0||!q.act||q.transient)continue;const know=q.home===p.home||(p.work&&q.work===p.work)||q===p.friend||p===q.friend;
  const pr=know?.6:.1*(1.2-p.needs.sosialt);if(rnd()<pr){const T=rr(7,16);p.st=q.st='chat';p.stT=q.stT=T;p.partner=q;q.partner=p;p.chatCd=q.chatCd=60;setIcon(p,'prat',2);L.stats.chats++;return}}}

/* ---------- spillerens person ---------- */
function playerLook(){return{skin:'#e8c4a0',hair:0,hc:'#2a1c14',top:'#ffc21a',pants:'#1e2430',hat:null,sc:1.06,shoe:'#111'}}
function updPlayerPed(p,dt){const b=p.body;if(!b||p._dead)return;p.hp=W.player.hp==null?100:W.player.hp;const pos=b.getPosition();p.x=pos.x;p.y=pos.y;const v=b.getLinearVelocity(),spd=Math.hypot(v.x,v.y);p.stT-=dt;if(p.punchT>0)p.punchT-=dt;
 if(((L.fr)&3)===0&&W.groundAt){const w=W.groundAt(p.x,p.y)==='water';if(w&&!p.inWater){p.inWater=true;if(W.fx){try{(W.fx.splash||W.fx.water)(p.x,p.y,1,1)}catch(e){}}sfx('splash',p.x,p.y,.3);if(p.st==='down'&&W.player.downT==null){p.st='idle'}}else if(!w&&p.inWater)p.inWater=false}
 const WP2=W.wep;
 if(p.st==='down'){if(W.player.downT==null&&p.stT<=0){p.st='getup';p.stT=.4;b.setLinearDamping(.5)}}
 else if(p.st==='getup'){if(p.stT<=0)p.st='idle';setV(b,v.x*.8,v.y*.8)}
 else{const c=p.ctrl||{};let mx=c.mx||0,my=c.my||0;const m=Math.hypot(mx,my);if(m>1){mx/=m;my/=m}const sp=c.run?6.4:2.8,kk=1-Math.exp(-14*dt);
  const sw=p.inWater,spd2=sw?1.8:sp,kk2=sw?1-Math.exp(-4*dt):kk;
  setV(b,v.x+(mx*spd2-v.x)*kk2,v.y+(my*spd2-v.y)*kk2);if(WP2&&WP2.faceT>0)p.h=lerpA(p.h,WP2.faceA,Math.min(1,dt*20));else if(m>.1)p.h=lerpA(p.h,Math.atan2(my,mx),Math.min(1,dt*14));p.st=m>.1?'walk':'idle';
  if(sw){p.ph+=dt*(m>.1?4:1.5);if(m>.1&&rnd()<dt*2&&W.fx)try{W.fx.water(p.x,p.y,0,0,1)}catch(e){}}
  if(spd>4.5&&rnd()<dt*2){const nb=W.near(p.x,p.y,3,PK);for(const q of nb)if(q!==p&&q.mat&&upright(q)&&q.st!=='chat'&&rnd()<.5){setIcon(q,'!',1.2);q.face=Math.atan2(p.y-q.y,p.x-q.x)}}}
 p.mv=E.damp(p.mv,cl(spd/1.6,0,1.6),12,dt);p.ph+=spd*dt*(spd>4?3.4:4.2)}

/* ---------- hendelser ---------- */
function forMat(fn){for(let i=W.people.length-1;i>=0;i--){const p=W.people[i];if(p&&p.mat&&!p._dead&&!p.player)fn(p)}}
function handleEvent(e){const x=e.x,y=e.y;
 switch(e.type){
  case 'explosion':{const R=Math.max(12,e.r||(e.power||3)*8);
   const P=W.player.ped;if(P&&W.player.mode==='foot'&&!P._dead){const d=Math.sqrt(dd2(P.x,P.y,x,y));if(d<R*.3){if(W.VK)stumble(P,1.5);else hurtPlayer(70*(1-d/(R*.3))+30,{type:'explosion'})}else if(d<R*.55&&P.body){stumble(P,1);const k2=P.body.getMass()*6/(d+1);kick(P.body,(P.x-x)/(d+.1)*k2,(P.y-y)/(d+.1)*k2)}}
   forMat(p=>{const d=Math.sqrt(dd2(p.x,p.y,x,y));if(d>R*2.6)return;const ux=(p.x-x)/(d+.1),uy=(p.y-y)/(d+.1);
    if(p.dead)return;if(d<R*.35){if(!p.injured&&!W.VK){kick(p.body,ux*p.body.getMass()*(9*(1-d/(R*.35))+4),uy*p.body.getMass()*(9*(1-d/(R*.35))+4));injure(p,700+600*(1-d/(R*.35)),null,'eksplosjon')}else if(!p.injured&&p.st!=='down')stumble(p,rr(1.5,2.5))}
    else if(d<R*.6){if(!p.injured){kick(p.body,ux*p.body.getMass()*4,uy*p.body.getMass()*4);stumble(p,rr(1.2,2));p.after={x,y,d:R*1.3+rr(0,6)}}}
    else if(!p.injured&&p.st!=='down'){flee(p,x,y,rr(3.5,7),true);if(p.after)p.after.d=Math.max(p.after.d,R*1.3+rr(0,8));scream(p,.4)}});
   aniScare(x,y,R*3,true);birdScare(x,y,170);break}
  case 'gunshot':{const R2=e.r||70,pl=e.player;forMat(p=>{if(p.cop||p.dead||p.injured||p===e.by)return;const d=Math.sqrt(dd2(p.x,p.y,x,y));if(d>R2)return;
    if(pl&&p.brave&&d<16&&p.st!=='fight'&&p.st!=='flee'&&rnd()<.35&&W.player.mode==='foot'){fight(p);return}
    if(p.st==='fight')return;if(p.st==='flee'&&p.stT>2)return;flee(p,x,y,rr(4,8)*(d<25?1:.7),true);if(p.after)p.after=rnd()<.25?{x,y,d:rr(25,40)}:null;scream(p,d<30?.4:.15)});
   aniScare(x,y,R2*.6,true);birdScare(x,y,R2*1.3);break}
  case 'killed':{forMat(p=>{if(p.cop||p.dead||p===e.victim||!upright(p)||p.st==='fight')return;const d=dd2(p.x,p.y,x,y);if(d<30*30&&p.st!=='flee'){flee(p,x,y,rr(4,7),true);scream(p,.3)}});break}
  case 'fire':{forMat(p=>{const d=dd2(p.x,p.y,x,y);if(d<12*12){flee(p,x,y,rr(2.5,4),true);if(p.after)p.after.d=rr(15,20)}else if(d<40*40&&upright(p)&&p.st!=='watch'&&p.curious>.55&&rnd()<.5)watch(p,x,y,rr(15,20),rr(10,20))});break}
  case 'crash':{const I=e.imp||0;if(I<1200)break;forMat(p=>{if(!upright(p)||p.injured)return;const d=Math.sqrt(dd2(p.x,p.y,x,y));if(d>32)return;
    if(d<7&&I>3000){flee(p,x,y,rr(1.5,2.5),true);scream(p,.3)}else if(I>3500&&p.curious>.5&&rnd()<.6&&p.st!=='watch'&&p.st!=='goto')watch(p,x,y,rr(8,12),rr(8,18));else{setIcon(p,'!',1.5);p.face=Math.atan2(y-p.y,x-p.x)}});
   if(I>2000){birdScare(x,y,60);aniScare(x,y,25,false)}break}
  case 'horn':forMat(p=>{if(!upright(p))return;const d=dd2(p.x,p.y,x,y);if(d<15*15){setIcon(p,'!',1);if(p.st!=='walk'&&p.st!=='wait')p.face=Math.atan2(y-p.y,x-p.x);if(p.crossing)p.limp=0}});birdScare(x,y,35);aniScare(x,y,20,false);break;
  case 'siren':forMat(p=>{if(upright(p)&&p.st!=='walk'&&dd2(p.x,p.y,x,y)<30*30)p.face=Math.atan2(y-p.y,x-p.x)});birdScare(x,y,25);
   for(const a of W.animals)if(a.sp==='hund'&&dd2(a.x,a.y,x,y)<40*40&&rnd()<.3)bark(a);break;
  case 'scream':if(e.by&&e.by.kind==='person'){forMat(p=>{if(p!==e.by&&upright(p)&&dd2(p.x,p.y,x,y)<15*15){setIcon(p,'!',1.2);if(p.st!=='walk')p.face=Math.atan2(y-p.y,x-p.x)}})}birdScare(x,y,22);break;
  case 'carjack':{let vic=null,bd=64;forMat(p=>{if(p.cop||p.dead||p.injured)return;const d=dd2(p.x,p.y,x,y);if(W.t-p.born<1.5&&d<bd){bd=d;vic=p}});
   if(vic){endChat(vic);vic.st='angry';vic.stT=rr(5,7);setIcon(vic,'sint',6);scream(vic,1);vic.wx=x;vic.wy=y;L.stats.carjacks++;if(!vic.act||vic.transient){vic.act=A('home',vic.home,1);vic.act.phase='go'}}
   forMat(p=>{if(p===vic||!upright(p))return;const d=dd2(p.x,p.y,x,y);if(d<20*20){if(p.curious>.6)watch(p,x,y,rr(8,12),rr(6,12));else flee(p,x,y,rr(2,3.5),true);scream(p,.2)}});break}
  case 'hit_person':{if(e.victim&&e.victim.kind==='person'&&!L.cit.includes(e.victim)){forMat(p=>{if(upright(p)&&dd2(p.x,p.y,x,y)<30*30&&p.curious>.5&&p.st!=='watch')watch(p,x,y,rr(4,7),rr(8,18))})}break}}}
function processEvents(){const ev=W.events;for(let i=0;i<ev.length;i++){const e=ev[i];if(e._lv)continue;e._lv=1;try{handleEvent(e)}catch(err){console.error(err)}}}
function updWild(dt){const P=W.player;L.wild=Math.max(0,L.wild-dt*.18);if(P.mode!=='car'||!P.veh||!P.veh.body)return;const sp=Math.hypot(P.vx,P.vy);
 if(sp>3&&!onRoad(P.x,P.y))L.wild=Math.min(2,L.wild+dt*1.4);if(sp>24)L.wild=Math.min(2,L.wild+dt*.25);
 for(const e of W.events)if(e.type==='crash'&&!e._lw&&(e.ent===P.veh||e.a===P.veh||e.b===P.veh||dd2(e.x,e.y,P.x,P.y)<36)){e._lw=1;L.wild=Math.min(2,L.wild+.45)}
 if(L.wild>.55){forMat(p=>{if(!upright(p)||p.st==='flee')return;if(dd2(p.x,p.y,P.x,P.y)>26*26)return;if((p.cd.wild||0)>W.t)return;p.cd.wild=W.t+6;flee(p,P.x,P.y,rr(2.5,4),true);p.after=null;scream(p,.25)})}}
function updHelp(){for(let i=L.help.length-1;i>=0;i--){const h=L.help[i],v=h.v;if(!v.injured||!v.mat){L.help.splice(i,1);continue}if(W.t<h.t)continue;
  let caller=null,bd=45*45;forMat(p=>{if(p===v||p.injured||!upright(p)||p.cop||p.st==='fight')return;const d=dd2(p.x,p.y,v.x,v.y);if(d<bd){bd=d;caller=p}});
  if(caller){caller.st='call';caller.stT=rr(4,6);caller.wx=v.x;caller.wy=v.y;setIcon(caller,'tlf',5);if(bd>8*8){caller.gx=v.x+(caller.x-v.x)/Math.sqrt(bd)*4;caller.gy=v.y+(caller.y-v.y)/Math.sqrt(bd)*4;caller.st='goto';caller.next='call';caller.gotoT=8}}
  W.event('help',v.x,v.y,20,{victim:v,caller:caller||null});L.stats.helps++;h.n++;h.t=W.t+45;if(h.n>=2)L.help.splice(i,1)}}
function scanFires(){const px=W.player.x,py=W.player.y;
 for(const b of W.buildings){if(!((b.burning||0)>.04||b.ruined&&!b._ruinSeen))continue;if(b.ruined)b._ruinSeen=true;if(dd2(b.x,b.y,px,py)>170*170)continue;
  const r=Math.max(b.w,b.h)/2;forMat(p=>{if(!upright(p)||p.st==='flee')return;const d=Math.sqrt(dd2(p.x,p.y,b.x,b.y));if(d<r+6){flee(p,b.x,b.y,rr(3,5),true);if(p.after)p.after.d=r+rr(10,16)}else if(d<r+35&&p.st!=='watch'&&p.st!=='goto'&&p.curious>.5&&rnd()<.35)watch(p,b.x,b.y,r+rr(12,18),rr(10,25))})}
 for(const p of L.cit)if(p.inside&&(p.inside.ruined||(p.inside.burning||0)>.05))evacuate(p);
 for(const v of W.vehicles){if(!v.burning||v._dead||dd2(v.x,v.y,px,py)>140*140)continue;forMat(p=>{if(!upright(p)||p.st==='flee'||p.st==='watch'||p.st==='goto')return;const d=dd2(p.x,p.y,v.x,v.y);if(d<10*10){flee(p,v.x,v.y,rr(2,4),true);if(p.after)p.after.d=rr(15,20)}else if(d<35*35&&p.curious>.6&&rnd()<.25)watch(p,v.x,v.y,rr(15,20),rr(8,18))})}}

/* ---------- kontakt ---------- */
function hitPerson(p,o,info){if(!o||o.kind==='building'||p._dead||o.gib)return;if(p.dead){if(o.kind==='car'&&info.imp>1750&&GORE()&&p.mat)gib(p,{type:'crash',dx:info.rvx,dy:info.rvy,x:info.x-(info.rvx||0),y:info.y-(info.rvy||0)});return}
 if(o.kind==='person'){if(o.player&&!p.player&&info.imp>140&&upright(p)){stumble(p,rr(.8,1.4));setIcon(p,'sint',2.5);p.after=null}return}
 const f=o.kind==='car'?1:o.kind==='animal'?.8:.7,I=info.imp*f;
 if(p.cop&&o.kind==='car'&&o.type==='politibil'&&o.driver!=='player'){if(I>200)stumble(p,.8);return}
 if(p.player){if(W.player.ped!==p)return;if(I>130){const dmg=(I-150)*.09;stumble(p,dmg>30?1.4:.8);const pv=p.body.getLinearVelocity();p.lieA=Math.atan2(pv.y,pv.x);if(dmg>=4)hurtPlayer(dmg,{type:'crash',reason:'påkjørt'});if(I>330)W.event('hit_person',p.x,p.y,30,{victim:p,by:o})}return}
 if(o.kind==='car'&&I>1050&&p.mat){const ux=info.rvx||0,uy=info.rvy||0,n=Math.hypot(ux,uy)||1;const inf={type:'crash',by:o,dx:ux/n,dy:uy/n,x:p.x-ux/n,y:p.y-uy/n};if(!p.injured)W.event('hit_person',p.x,p.y,30,{victim:p,by:o});die(p,inf,'påkjørt');if(I>1750&&GORE())gib(p,inf);return}
 if(p.injured)return;
 if(I>230){injure(p,I,o,'påkjørt')}else if(I>95){stumble(p);setIcon(p,'!',2);p.after=null}else if(o.kind==='car'&&upright(p)){setIcon(p,'sint',1.5)}}
function hitAnimal(a,o,info){if(!o||o.kind==='building'||!a.body)return;if(o.kind==='person'&&!o.player)return;const m=a.body.getMass()||1,dv=info.imp/m;
 if(a.sp==='katt'){if(dv>.8){a.st='flee';a.stT=rr(2,4);a.fx=o.x;a.fy=o.y}return}
 if(a.sp==='hund'){if(dv>2.6&&a.st!=='hurt'){a.st='hurt';a.stT=rr(3,6);a.lieA=a.h;a.body.setLinearDamping(4);sfx('dog',a.x,a.y,.3,'dogy')}else if(dv>.8){bark(a)}return}
 if(dv>2&&a.st!=='down'){a.st='down';a.stT=rr(3,5);a.body.setLinearDamping(3);if(a.sp==='ku')sfx('moo',a.x,a.y,1.5);W.event('crash',a.x,a.y,20,{imp:info.imp,ent:a})}}

/* ---------- dyr ---------- */
function Animal(sp){this.kind='animal';this.sp=sp;this.id=L.nid++;this.x=0;this.y=0;this.a=0;this.h=rnd()*TAU;this.body=null;this.mat=false;this.st='idle';this.stT=rr(1,4);this.ph=rnd()*6;this.mv=0;this.barkCd=0;this.down=false}
Animal.prototype.hurt=function(amount,info){if(!this.body||this.dead)return;info=info||{};if(info.type==='bullet'||info.type==='melee'||info.type==='explosion'&&amount>20||info.type==='fire'&&amount>=5){this.hp=(this.hp==null?(this.sp==='ku'||this.sp==='elg'?160:60):this.hp)-amount;
  if(info.dx!=null){const m=this.body.getMass();kick(this.body,info.dx*m*1.2,info.dy*m*1.2)}if(this.hp<=0){this.dead=true;this.st='dead';this.stT=1e9;this.lieA=this.h;this.body.setLinearDamping(6);setMask(this,M_INJ);if(this.sp==='hund')sfx('dog',this.x,this.y,.3,'dogy');if(this.sp==='ku')sfx('moo',this.x,this.y,.5);return}}
 if(amount>5&&this.st!=='down'&&this.st!=='hurt'){this.st=this.sp==='hund'?'hurt':this.sp==='katt'?'flee':'down';this.stT=rr(3,5);this.fx=this.x+rr(-1,1);this.fy=this.y+rr(-1,1)}};
Animal.prototype.onRemoved=function(){this.body=null;this._dead=false;this.mat=false};
const SPC={hund:{r:.26,d:120},katt:{r:.14,d:65},ku:{box:[.95,.38],d:420},elg:{box:[1.1,.36],d:300}};
function matA(a,x,y){if(a.mat)return;if(x!=null){a.x=x;a.y=y}const s=SPC[a.sp];makeBody(a,s.r,s.d,C.ANIMAL,a.st==='tre'?0:M_ALL,s.box);a.mat=true;W.animals.push(a)}
function dematA(a){if(!a.mat)return;killBody(a);listDel(W.animals,a);a.mat=false}
function genAnimals(R){const r=(a,b)=>a+R()*(b-a),pk=a=>a[(R()*a.length)|0];const resB=W.blocks.filter(k=>k.d==='res');
 for(const p of L.cit)if(p.dogPending){delete p.dogPending;const d=new Animal('hund');d.owner=p;p.dog=d;d.name=pk(DOGN);d.sc=r(.75,1.25);d.col=pk(['#8a5a30','#2a2420','#d8c090','#f0ece4','#6a4a30','#c89050','#3a3a3a']);d.col2=W.shade(d.col.length===7?d.col:'#8a5a30',.7);d.x=p.home.door.x;d.y=p.home.door.y;L.ani.push(d)}
 for(let i=0;i<4;i++){const k=pk(resB),d=new Animal('hund');d.loose=true;d.name=pk(DOGN);d.sc=r(.8,1.2);d.col=pk(['#8a5a30','#2a2420','#d8c090','#6a4a30']);d.col2=W.shade(d.col,.7);d.hx=r(k.x0+2,k.x1-2);d.hy=k.y0+1.5;d.hr=60;d.x=d.hx;d.y=d.hy;L.ani.push(d)}
 for(let i=0;i<10;i++){const k=pk(resB),c=new Animal('katt');c.name=pk(CATN);c.sc=r(.85,1.1);c.col=pk(['#8a8a8a','#e08a3a','#222222','#f0f0ea','#a07850','#5a5a5a']);c.col2=W.shade(c.col,.7);c.hx=r(k.ix0,k.ix1);c.hy=r(k.iy0,k.iy1);
  for(let t=0;t<8&&bAt(c.hx,c.hy,.8);t++){c.hx=r(k.x0+1,k.x1-1);c.hy=k.y1-1.5}c.hr=35;c.x=c.hx;c.y=c.hy;L.ani.push(c)}
 for(const s of W.propSpots){if(s.type==='dyr_ku'){const c=new Animal('ku');c.name=pk(COWN);c.x=s.x;c.y=s.y;c.blk=W.blockAt(s.x,s.y);c.spots=[r(-.5,.5),r(-.2,.2),r(.2,.5),r(-.3,.3),r(-.6,-.2),r(-.3,.3)];c.col=R()<.25?'#8a5a3a':'#f4f2ee';c.col2=R()<.25?'#f4f2ee':'#2a2624';L.ani.push(c)}
  if(s.type==='elg'){const e=new Animal('elg');e.name=R()<.5?'Elgen':'Elgku';e.male=e.name==='Elgen';e.x=s.x;e.y=s.y;e.blk=W.blockAt(s.x,s.y);e.crossT=r(25,60);L.ani.push(e)}}}
function randIn(k,pad){let p;for(let i=0;i<10;i++){p={x:rr(k.ix0+pad,k.ix1-pad),y:rr(k.iy0+pad,k.iy1-pad)};if(!bAt(p.x,p.y,2))return p}return p}
function unstuck(a){const b=bAt(a.x,a.y,1.5);if(!b)return;const k=W.blockAt(a.x,a.y);for(let i=0;i<20;i++){const x=a.x+rr(-15,15),y=a.y+rr(-15,15);if(!bAt(x,y,1.8)&&(!k||x>k.ix0+2&&x<k.ix1-2&&y>k.iy0+2&&y<k.iy1-2)){a.x=x;a.y=y;return}}}
function bark(a){if(a.barkCd>0)return;a.barkCd=rr(.5,1.2);a.barkT=.25;sfx('dog',a.x,a.y,.25,'dog'+(a.id%3))}
function aniScare(x,y,r,big){for(const a of W.animals){const d=dd2(a.x,a.y,x,y);if(d>r*r)continue;if(a.sp==='hund'){bark(a);if(big&&!a.owner){a.st='flee';a.stT=rr(3,6);a.fx=x;a.fy=y}}else if(a.st!=='down'&&a.st!=='tre'){a.st='flee';a.stT=rr(2,5);a.fx=x;a.fy=y;if(a.sp==='ku'&&rnd()<.5)sfx('moo',a.x,a.y,2)}}}
function updAnimals(dt){const px=W.player.x,py=W.player.y;let na=W.animals.length;
 for(const a of L.ani){if(a.owner){const o=a.owner,want=o.mat&&o.dogOut;if(want&&!a.mat){matA(a,o.x+rr(-1,1),o.y+rr(-1,1));na++}else if(!want&&a.mat)dematA(a)}
  else{const d=dd2(a.x,a.y,px,py);if(!a.mat&&d<AR_IN*AR_IN&&na<MAXA){matA(a);na++}else if(a.mat&&d>AR_OUT*AR_OUT)dematA(a)}
  if(a.mat&&a.body&&!a._dead)updAnimal(a,dt)}}
function steerA(a,dt,dx,dy,sp,k){const b=a.body,v=b.getLinearVelocity(),kk=1-Math.exp(-(k||6)*dt);setV(b,v.x+(dx*sp-v.x)*kk,v.y+(dy*sp-v.y)*kk)}
function updAnimal(a,dt){const b=a.body,pos=b.getPosition();a.x=pos.x;a.y=pos.y;if(a.dead){a.mv=0;return}const v=b.getLinearVelocity(),spd=Math.hypot(v.x,v.y);a.stT-=dt;if(a.barkCd>0)a.barkCd-=dt;if(a.barkT>0)a.barkT-=dt;
 let dx=0,dy=0,sp=0,ctl=true,k=6;const st=a.st;
 if(st==='down'||st==='hurt'){ctl=false;if(a.stT<=0){a.st=a.sp==='hund'||a.sp==='katt'?'flee':'idle';a.stT=2;a.fx=a.x-Math.cos(a.h);a.fy=a.y-Math.sin(a.h);b.setLinearDamping(.5)}}
 else if(st==='flee'&&a.sp==='katt'&&a.scared&&!a.treeTried){a.treeTried=true;let best=null,bd=25*25;for(const t of L.trees){const d=dd2(t.x,t.y,a.x,a.y);if(d<bd){bd=d;best=t}}if(best){a.st='totre';a.tx=best.x;a.ty=best.y;a.stT=5}}
 else if(st==='flee'){const tx=a.x-a.fx,ty=a.y-a.fy,d=Math.hypot(tx,ty)||1;dx=tx/d;dy=ty/d;sp=a.sp==='katt'?7:a.sp==='hund'?6:a.sp==='elg'?6:3;if(bAt(a.x+dx*1.5,a.y+dy*1.5,.2)){const nx=-dy,ny=dx;dx=nx;dy=ny}if(a.stT<=0){a.st='idle';a.stT=rr(1,3)}}
 else if(a.sp==='hund'){const o=a.owner;
  if(o&&o.mat){const lx=o.x-a.x,ly=o.y-a.y,ld=Math.hypot(lx,ly)||1;
   if(st==='guard'){if(!o.injured)a.st='idle';if(ld>1.2){dx=lx/ld;dy=ly/ld;sp=2}if(rnd()<dt*.8)bark(a)}
   else{if(a.stT<=0){a.stT=rr(1.5,4);a.sniff=rnd()<.4;a.ox=rr(-1.3,1.3);a.oy=rr(-1.3,1.3)}const os=o.body?Math.hypot(o.body.getLinearVelocity().x,o.body.getLinearVelocity().y):0;
    const tx=o.x+(a.ox||0)+Math.cos(o.h)*.8-a.x,ty=o.y+(a.oy||0)+Math.sin(o.h)*.8-a.y,td=Math.hypot(tx,ty)||1;
    if(a.sniff&&ld<2.2){sp=0}else{dx=tx/td;dy=ty/td;sp=Math.min(6,td*1.8+os*.6)}if(ld>2.6){dx=lx/ld;dy=ly/ld;sp=Math.max(sp,os+1.5,(ld-2.4)*6);k=12}}}
  else if(a.loose){
   if(st==='chase'){const t=a.tgt;if(!t||t._dead||!t.mat&&t.kind!=='car'||a.stT<=0){a.st='idle';a.stT=rr(2,5);a.tgt=null}else{const tx=t.x-a.x,ty=t.y-a.y,d=Math.hypot(tx,ty)||1;dx=tx/d;dy=ty/d;sp=t.kind==='car'?7.5:6.4;if(d<1.6&&t.kind==='car'){sp=0}if(rnd()<dt*2.5)bark(a);if(t.st==='tre'&&d<3){a.st='barktree';a.stT=rr(3,6)}}}
   else if(st==='barktree'){if(rnd()<dt*3)bark(a);if(a.stT<=0){a.st='walk';a.tx=a.hx+rr(-30,30);a.ty=a.hy+rr(-30,30);a.stT=15}}
   else{if(a.stT<=0){if(st==='walk'||rnd()<.4){a.st='idle';a.stT=rr(2,6)}else{const p=swPoint(a.hx,a.hy,5,a.hr);a.tx=p.x;a.ty=p.y;a.st='walk';a.stT=20}}
    if(a.st==='walk'){const tx=a.tx-a.x,ty=a.ty-a.y,d=Math.hypot(tx,ty);if(d<.8){a.st='idle';a.stT=rr(2,5)}else{dx=tx/d;dy=ty/d;sp=1.6}}
    if((a.lookT=(a.lookT||0)-dt)<=0){a.lookT=.4;const nb=W.near(a.x,a.y,16,['animal','car']);for(const t of nb){if(t===a)continue;if(t.sp==='katt'&&t.st!=='tre'&&rnd()<.6){a.st='chase';a.tgt=t;a.stT=rr(4,7);bark(a);t.st='flee';t.fx=a.x;t.fy=a.y;t.stT=5;t.scared=a;break}
      if(t.kind==='car'&&t.body){const lv=t.body.getLinearVelocity(),s=Math.hypot(lv.x,lv.y);if(s>5&&s<22&&dd2(t.x,t.y,a.x,a.y)<10*10&&rnd()<.35){a.st='chase';a.tgt=t;a.stT=rr(2,3.5);bark(a);break}}}}}}
  else{dematA(a);return}
  if(a.owner&&(a.lookT=(a.lookT||0)-dt)<=0){a.lookT=.5;for(const c of L.cars){if(c.s>6&&dd2(c.x,c.y,a.x,a.y)<10*10&&rnd()<.35){bark(a);break}}const nb=W.near(a.x,a.y,12,['animal']);for(const t of nb)if(t!==a&&(t.sp==='katt'||t.sp==='hund')&&rnd()<.3){bark(a);if(t.sp==='katt'&&t.st!=='tre'){t.st='flee';t.fx=a.x;t.fy=a.y;t.stT=3}break}}}
 else if(a.sp==='katt'){
  if(st==='tre'){ctl=false;setV(b,0,0);if(a.stT<=0){a.st='idle';a.stT=2;setMask(a,M_ALL)}}
  else if(st==='totre'){const tx=a.tx-a.x,ty=a.ty-a.y,d=Math.hypot(tx,ty);if(d<.6||a.stT<=0){a.st='tre';a.stT=rr(8,18);setMask(a,0);b.setPosition(PL.Vec2(a.tx,a.ty))}else{dx=tx/d;dy=ty/d;sp=7.2;k=10}}
  else{if(st==='flee'&&a.scared&&!a.treeTried){a.treeTried=true;let best=null,bd=22*22;for(const t of L.trees){const d=dd2(t.x,t.y,a.x,a.y);if(d<bd){bd=d;best=t}}if(best){a.st='totre';a.tx=best.x;a.ty=best.y;a.stT=5}}
   if(st==='idle'||st==='sit'||st==='walk'){a.treeTried=false;a.scared=null;if(a.stT<=0){const r=rnd();if(r<.35){a.st='sit';a.stT=rr(4,12)}else if(r<.7){a.st='walk';a.tx=a.hx+rr(-a.hr,a.hr);a.ty=a.hy+rr(-a.hr,a.hr);if(bAt(a.tx,a.ty,.5)){a.tx=a.hx;a.ty=a.hy}a.stT=14}else{a.st='idle';a.stT=rr(2,5)}}
    if(a.st==='walk'){const tx=a.tx-a.x,ty=a.ty-a.y,d=Math.hypot(tx,ty);if(d<.6){a.st='sit';a.stT=rr(3,8)}else{dx=tx/d;dy=ty/d;sp=1.1}}
    if((a.lookT=(a.lookT||0)-dt)<=0){a.lookT=.35;for(const c of L.cars)if(c.s>3&&dd2(c.x,c.y,a.x,a.y)<6*6){a.st='flee';a.fx=c.x;a.fy=c.y;a.stT=1.5;break}
     const nb=W.near(a.x,a.y,4,PK);for(const q of nb){const qv=q.body?q.body.getLinearVelocity():null;if(qv&&Math.hypot(qv.x,qv.y)>2.6){a.st='flee';a.fx=q.x;a.fy=q.y;a.stT=1.6;break}}}}}}
 else if(a.sp==='ku'){const kb=a.blk;k=3;
  if(st==='walk'){const tx=a.tx-a.x,ty=a.ty-a.y,d=Math.hypot(tx,ty);if(d<.8||a.stT<=0){a.st='idle';a.stT=rr(5,14)}else{dx=tx/d;dy=ty/d;sp=.55}}
  else if(a.stT<=0){const p=randIn(kb,3);a.tx=E.clamp(a.x+rr(-12,12),kb.ix0+3,kb.ix1-3);a.ty=E.clamp(a.y+rr(-12,12),kb.iy0+3,kb.iy1-3);if(rnd()<.2||bAt(a.tx,a.ty,2)){a.tx=p.x;a.ty=p.y}a.st='walk';a.stT=30}
  if(nearPlayer(a.x,a.y,60)&&rnd()<dt*.02)sfx('moo',a.x,a.y,9,'moo')}
 else if(a.sp==='elg'){const kb=a.blk;k=3;a.crossT-=dt;
  if(st==='walk'||st==='cross'){const tx=a.tx-a.x,ty=a.ty-a.y,d=Math.hypot(tx,ty);
   if(d<1||a.stT<=0){if(st==='cross'){a.away=!a.away;a.blk2=W.blockAt(a.tx,a.ty)||kb}a.st='idle';a.stT=rr(4,10)}
   else{dx=tx/d;dy=ty/d;sp=st==='cross'?1.5:.8;if(st==='cross'&&onRoad(a.x,a.y)&&!a.stopped&&rnd()<dt*.25){a.stopped=true;a.st='stare';a.stT=rr(2.5,5)}}}
  else if(st==='stare'){if(a.stT<=0){a.st='cross';a.stT=40}for(const c of L.cars)if(c.s>4&&dd2(c.x,c.y,a.x,a.y)<14*14&&rnd()<dt*.5){a.st='flee';a.fx=c.x;a.fy=c.y;a.stT=2.5}}
  else if(a.stT<=0){const home=a.away?(a.blk2||kb):kb;
   if(a.crossT<=0&&nearPlayer(a.x,a.y,230)){a.crossT=rr(40,90);a.stopped=false;const k2=a.away?kb:pickNb(kb);const p=randIn(k2,4);a.tx=p.x;a.ty=p.y;a.st='cross';a.stT=60}
   else{const p=randIn(home,4);a.tx=E.clamp(a.x+rr(-10,10),home.ix0+3,home.ix1-3);a.ty=E.clamp(a.y+rr(-10,10),home.iy0+3,home.iy1-3);if(rnd()<.15||bAt(a.tx,a.ty,2.5)){a.tx=p.x;a.ty=p.y}a.st='walk';a.stT=30}}}
 if(ctl)steerA(a,dt,dx,dy,sp,k);
 const v2=b.getLinearVelocity(),s2=Math.hypot(v2.x,v2.y);
 if(SPC[a.sp].box){const want=s2>.15?Math.atan2(v2.y,v2.x):b.getAngle();if(ctl&&a.st!=='down')b.setAngularVelocity(E.angDiff(b.getAngle(),want)*3);a.h=b.getAngle()}
 else if(s2>.25&&a.st!=='hurt'&&a.st!=='tre')a.h=lerpA(a.h,Math.atan2(v2.y,v2.x),Math.min(1,dt*8));
 a.mv=E.damp(a.mv,cl(s2/1.2,0,2),8,dt);a.ph+=s2*dt*(a.sp==='ku'||a.sp==='elg'?2.5:7)}
function pickNb(k){const c=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,y])=>W.blocks[(k.by+y)*W.N+(k.bx+x)]).filter(b=>b&&Math.abs(b.bx-k.bx)+Math.abs(b.by-k.by)===1);return c.length?pick(c):k}

/* ---------- fugler (boids) ---------- */
const BK={due:{col:'#8a8f9a',col2:'#5a6070',sz:1},kraake:{col:'#222326',col2:'#3a3c44',sz:1.25},spurv:{col:'#8a6a4a',col2:'#5a4430',sz:.75},make:{col:'#f2f2f2',col2:'#9aa0a8',sz:1.4}};
function mkFlock(kind,x,y,alt,b,n){const f={kind,K:BK[kind],home:{x,y,alt,b},cur:{x,y,alt,b},st:'ground',t:0,birds:[],restT:rr(20,40)};
 for(let i=0;i<n;i++){const o=landOff(f.cur);f.birds.push({x:o.x,y:o.y,alt,vx:0,vy:0,va:0,h:rnd()*TAU,ph:rnd()*6,peck:rnd()*3,ox:o.x-x,oy:o.y-y})}L.flocks.push(f);return f}
function landOff(s){if(s.b){const b=s.b;return{x:rr(b.x0+1,b.x1-1),y:rr(b.y0+1,b.y1-1)}}const a=rnd()*TAU,r=Math.sqrt(rnd())*3;return{x:s.x+Math.cos(a)*r,y:s.y+Math.sin(a)*r}}
function genBirds(R){const pk=a=>a[(R()*a.length)|0];
 for(const s of W.propSpots)if(s.type==='fugler')mkFlock('due',s.x,s.y,0,null,12);
 const tall=W.buildings.filter(b=>(b.type==='kontor'||b.type==='bank'||b.type==='varehus')&&!b.round);for(let i=0;i<3&&tall.length;i++){const b=pk(tall);mkFlock(i===0?'make':'due',b.x,b.y,b.hgt,b,8+((R()*5)|0))}
 const fields=W.propSpots.filter(s=>s.type==='aker');for(let i=0;i<2&&fields.length;i++){const s=pk(fields);mkFlock('kraake',s.x+(s.w||20)/2,s.y+(s.h||20)/2,0,null,9)}
 const hus=W.buildings.filter(b=>b.type==='hus');for(let i=0;i<3&&hus.length;i++){const b=pk(hus);mkFlock('spurv',b.x,b.y,b.hgt,b,6+((R()*4)|0))}
 const ind=W.buildings.filter(b=>b.type==='lager'||b.type==='fabrikk');if(ind.length){const b=pk(ind);mkFlock('make',b.x,b.y,b.hgt,b,7)}}
function takeOff(f,fx,fy){if(f.st==='fly')return;f.st='fly';f.t=0;f.dur=rr(6,13);const sp=landTarget(f);f.dst=sp;f.ocx=f.cur.x;f.ocy=f.cur.y;f.cruise=Math.max(f.cur.alt,f.dst.alt)+rr(10,18);
 for(const bd of f.birds){const a=fx!=null?Math.atan2(bd.y-fy,bd.x-fx)+rr(-.7,.7):rnd()*TAU,s=rr(4,7);bd.vx=Math.cos(a)*s;bd.vy=Math.sin(a)*s;bd.va=rr(5,9)}
 if(nearPlayer(f.cur.x,f.cur.y,90))sfx('bird',f.cur.x,f.cur.y,.5);L.stats.takeoffs++}
function landTarget(f){const h=f.home;if(rnd()<.45||!h)return{x:h.x,y:h.y,alt:h.alt,b:h.b};
 const bs=W.buildingsNear(f.cur.x,f.cur.y,70).filter(b=>!b.round&&!b.ruined&&b.w>6&&(b.burning||0)<.02);if(bs.length&&rnd()<.7){const b=pick(bs);return{x:b.x,y:b.y,alt:b.hgt,b}}
 const p=swPoint(f.cur.x,f.cur.y,15,50);return{x:p.x,y:p.y,alt:0,b:null}}
function birdScare(x,y,r){for(const f of L.flocks){if(f.st==='fly')continue;if(dd2(f.cur.x,f.cur.y,x,y)<r*r)takeOff(f,x,y)}}
function updBirds(dt){const px=W.player.x,py=W.player.y;
 for(const f of L.flocks){const near=dd2(f.cur.x,f.cur.y,px,py)<240*240;
  if(f.st==='ground'){f.t+=dt;
   if(!near)continue;
   if(f.cur.alt<=0&&(f.chk=(f.chk||0)-dt)<=0){f.chk=.25;const nb=W.near(f.cur.x,f.cur.y,8,['person','car','animal']);
    for(const e of nb){if(!e.body)continue;const v=e.body.getLinearVelocity(),s=Math.hypot(v.x,v.y),d=dd2(e.x,e.y,f.cur.x,f.cur.y);
     if((e.kind==='person'&&(s>2.4&&d<16||e.player&&d<9&&s>.5))||(e.kind==='car'&&s>2&&d<49)||(e.kind==='animal'&&(e.sp==='hund'||e.sp==='katt')&&d<36)){takeOff(f,e.x,e.y);break}}}
   if(f.st==='ground'&&f.t>f.restT&&(f.cur.x!==f.home.x||f.cur.y!==f.home.y)){f.restT=rr(25,45);takeOff(f);f.dst={x:f.home.x,y:f.home.y,alt:f.home.alt,b:f.home.b}}
   if(f.st==='ground')for(const bd of f.birds){bd.peck-=dt;if(bd.peck<=0){bd.peck=rr(.6,2.5);if(rnd()<.35){const a=rnd()*TAU;bd.x+=Math.cos(a)*.25;bd.y+=Math.sin(a)*.25;bd.h=a;if(dd2(bd.x,bd.y,f.cur.x,f.cur.y)>16){bd.x=f.cur.x+bd.ox;bd.y=f.cur.y+bd.oy}}}}
   continue}
  // flyr
  f.t+=dt;if(!near&&f.t>2){landAll(f);continue}
  const n=f.birds.length;let cx=0,cy=0,avx=0,avy=0;for(const bd of f.birds){cx+=bd.x;cy+=bd.y;avx+=bd.vx;avy+=bd.vy}cx/=n;cy/=n;avx/=n;avy/=n;
  const landing=f.t>f.dur;let gx,gy;if(!landing){const w=.5,R2=14;gx=E.lerp(f.ocx,f.dst.x,cl(f.t/f.dur,0,1))+Math.cos(f.t*w)*R2;gy=E.lerp(f.ocy,f.dst.y,cl(f.t/f.dur,0,1))+Math.sin(f.t*w)*R2}
  let landed=0;
  for(const bd of f.birds){if(bd.land){landed++;continue}let ax=0,ay=0;
   if(landing){if(bd.tx==null){const o=landOff(f.dst);bd.tx=o.x;bd.ty=o.y}const tx=bd.tx-bd.x,ty=bd.ty-bd.y,d=Math.hypot(tx,ty)||1;ax+=tx/d*Math.min(9,d*1.2)-bd.vx;ay+=ty/d*Math.min(9,d*1.2)-bd.vy;
    bd.alt=E.damp(bd.alt,f.dst.alt+Math.min(14,d*.6),2.5,dt);if(d<.5&&Math.abs(bd.alt-f.dst.alt)<.8){bd.land=true;bd.vx=bd.vy=0;bd.alt=f.dst.alt;bd.x=bd.tx;bd.y=bd.ty;bd.ox=bd.x-f.dst.x;bd.oy=bd.y-f.dst.y;bd.tx=null;landed++;continue}}
   else{ax+=(gx-bd.x)*.35+(cx-bd.x)*.25+(avx-bd.vx)*.6;ay+=(gy-bd.y)*.35+(cy-bd.y)*.25+(avy-bd.vy)*.6;bd.alt=E.damp(bd.alt,f.cruise+Math.sin(bd.ph*.3)*1.5,1.5,dt)}
   for(const o of f.birds){if(o===bd)continue;const rx=bd.x-o.x,ry=bd.y-o.y,d2=rx*rx+ry*ry;if(d2<1.4&&d2>1e-4){ax+=rx/d2*1.2;ay+=ry/d2*1.2}}
   bd.vx+=ax*dt*2.2;bd.vy+=ay*dt*2.2;const s=Math.hypot(bd.vx,bd.vy),mx=landing?9:9.5,mn=landing?0:3.5;if(s>mx){bd.vx*=mx/s;bd.vy*=mx/s}else if(s<mn&&s>0){bd.vx*=mn/s;bd.vy*=mn/s}
   bd.x+=bd.vx*dt;bd.y+=bd.vy*dt;if(s>.3)bd.h=Math.atan2(bd.vy,bd.vx);bd.ph+=dt*(landing&&s<3?10:16)}
  if(landed===n||f.t>f.dur+20)landAll(f)}}
function landAll(f){const d=f.dst||f.home;f.st='ground';f.t=0;f.cur={x:d.x,y:d.y,alt:d.alt,b:d.b};for(const bd of f.birds){if(!bd.land){const o=landOff(f.cur);bd.x=o.x;bd.y=o.y;bd.ox=o.x-d.x;bd.oy=o.y-d.y}bd.land=false;bd.alt=d.alt;bd.vx=bd.vy=0;bd.tx=null}}

/* ---------- tegning ---------- */
function drawShadow(c,x,y,rx,ry){c.fillStyle='rgba(0,0,0,.26)';c.beginPath();c.ellipse(x+.08,y+.1,rx,ry,0,0,TAU);c.fill()}
function limb(c,x0,y0,x1,y1){c.moveTo(x0,y0);c.lineTo(x1,y1)}
function drawHead(c,lk,x){c.fillStyle=lk.skin;c.beginPath();c.arc(x,0,.115,0,TAU);c.fill();
 if(lk.hat){c.fillStyle=lk.hat;c.beginPath();c.arc(x-.01,0,.125,0,TAU);c.fill();c.fillStyle='rgba(255,255,255,.75)';c.beginPath();c.arc(x-.02,0,.04,0,TAU);c.fill();return}
 c.fillStyle=lk.hc;if(lk.hair===2){c.strokeStyle=lk.hc;c.lineWidth=.045;c.beginPath();c.arc(x,0,.095,Math.PI*.55,Math.PI*1.45);c.stroke();return}
 c.beginPath();c.ellipse(x-.025,0,.1,.118,0,0,TAU);c.fill();
 if(lk.hair===1){c.beginPath();c.ellipse(x-.12,0,.07,.12,0,0,TAU);c.fill()}else if(lk.hair===3){c.beginPath();c.arc(x-.16,0,.045,0,TAU);c.fill()}}
function drawUpright(c,p,lk){const st=p.st,sw=Math.sin(p.ph)*Math.min(1.2,p.mv),run=p.mv>1.4;const top=lk.top,arm=lk._arm||(lk._arm=W.shade(top,.78));
 c.lineCap='round';
 if(st==='sit'){c.strokeStyle=lk.pants;c.lineWidth=.13;c.beginPath();limb(c,.02,-.09,.32,-.09);limb(c,.02,.09,.32,.09);c.stroke();c.fillStyle=lk.shoe;c.beginPath();c.arc(.35,-.09,.05,0,TAU);c.arc(.35,.09,.05,0,TAU);c.fill()}
 else{const L1=sw*(run?.34:.24);c.strokeStyle=lk.pants;c.lineWidth=.13;c.beginPath();limb(c,0,-.09,L1,-.09);limb(c,0,.09,-L1,.09);c.stroke();
  if(Math.abs(L1)>.04){c.fillStyle=lk.shoe;c.beginPath();c.arc(L1+.04*Math.sign(L1),-.09,.05,0,TAU);c.arc(-L1-.04*Math.sign(L1),.09,.05,0,TAU);c.fill()}}
 // armer
 const gun=st==='sit'||st==='swim'?null:p.player?(W.wep&&W.wep.heldId?W.wep.heldId():null):p.gun;
 if(gun&&gun!=='neve'&&gun!=='granat'&&gun!=='molotov'){gunArms(c,p,lk,gun,arm);c.fillStyle=top;c.beginPath();c.ellipse(0,0,.15,.26,0,0,TAU);c.fill();c.strokeStyle='rgba(0,0,0,.42)';c.lineWidth=.035;c.stroke();
  if(gun==='flamme'){c.fillStyle='#8a2a1a';c.beginPath();c.ellipse(-.2,0,.09,.17,0,0,TAU);c.fill();c.fillStyle='#c8c0b0';c.fillRect(-.25,-.03,.1,.06)}
  if(lk.cop)copBadge(c);drawHead(c,lk,.03);return}
 c.strokeStyle=arm;c.lineWidth=.095;c.beginPath();let h1x,h1y,h2x,h2y;
 if(p.punchT>0||st==='fight'&&(p.punchCd||1)<.25){const k=p.punchT>0?1:.5;h1x=.12;h1y=-.24;h2x=.22+.26*k;h2y=.08}
 else if(st==='fight'){h1x=.22;h1y=-.16;h2x=.24;h2y=.14}
 else if(st==='burn'){const w=Math.sin(W.t*20)*.1;h1x=.1+w;h1y=-.34;h2x=.1-w;h2y=.34}
 else if(st==='angry'){const w=Math.sin(W.t*18)*.06;h1x=.3+w;h1y=-.2;h2x=.3-w;h2y=.2}
 else if(st==='call'){h1x=-sw*.18;h1y=-.28;h2x=.1;h2y=.1}
 else if(st==='flee'||st==='goto'&&p.goRun){h1x=-sw*.3;h1y=-.27;h2x=sw*.3;h2y=.27}
 else if(st==='sit'){h1x=.16;h1y=-.2;h2x=.16;h2y=.2}
 else if(p.econHold||p.waitTaxi){const w=Math.sin(W.t*9)*.08;h1x=-sw*.2;h1y=-.28;h2x=.3;h2y=.3+w}
 else{h1x=-sw*.2;h1y=-.28;h2x=sw*.2;h2y=.28;if(p.carry==='kopp'){h2x=.16;h2y=.17}}
 limb(c,0,-.23,h1x,h1y);limb(c,0,.23,h2x,h2y);c.stroke();
 c.fillStyle=lk.skin;c.beginPath();c.arc(h1x,h1y,.045,0,TAU);c.arc(h2x,h2y,.045,0,TAU);c.fill();
 if(p.carry==='pose'){c.fillStyle='#f4f0e6';c.fillRect(h2x-.09,h2y+.02,.18,.12);c.fillStyle='#2e8a4e';c.fillRect(h2x-.09,h2y+.06,.18,.03)}
 else if(p.carry==='kopp'){c.fillStyle='#fff';c.beginPath();c.arc(h2x+.03,h2y,.045,0,TAU);c.fill();c.fillStyle='#6a4028';c.beginPath();c.arc(h2x+.03,h2y,.028,0,TAU);c.fill()}
 if(st==='call'){c.fillStyle='#222';c.fillRect(.06,.04,.08,.12)}
 // kropp
 c.fillStyle=top;c.beginPath();c.ellipse(0,0,.15,.26,0,0,TAU);c.fill();c.strokeStyle='rgba(0,0,0,.42)';c.lineWidth=.035;c.stroke();
 if(lk.cop)copBadge(c);drawHead(c,lk,.03)}
function copBadge(c){c.fillStyle='#e8c84a';c.beginPath();c.arc(.06,-.09,.035,0,TAU);c.fill();c.fillStyle='rgba(255,255,255,.55)';c.fillRect(-.12,-.2,.05,.4)}
const GLEN={pistol:.2,mp:.3,hagle:.52,gevar:.56,rakett:.8,flamme:.46};
function gunArms(c,p,lk,g,arm){const L2=GLEN[g]||.24,two=g!=='pistol',rec=(p.player&&W.wep&&W.wep.firing||p.aimT>0&&rnd()<.3)?-.03:0;c.lineCap='round';
 c.strokeStyle=arm;c.lineWidth=.095;c.beginPath();
 if(g==='rakett'){limb(c,0,-.23,.16,-.13);limb(c,0,.23,.3,.0);c.stroke();c.fillStyle=lk.skin;c.beginPath();c.arc(.16,-.13,.045,0,TAU);c.arc(.3,0,.045,0,TAU);c.fill();
  c.fillStyle='#4a5a3a';c.fillRect(-.42,-.2,1.12,.14);c.fillStyle='#2e3a24';c.fillRect(.62,-.22,.08,.18);c.fillRect(-.45,-.22,.07,.18);return}
 if(two){limb(c,0,-.23,.34+rec,-.03);limb(c,0,.23,.18+rec,.04)}else{limb(c,0,-.23,.3+rec,-.02);limb(c,0,.23,.3+rec,.02)}c.stroke();
 c.fillStyle='#18181a';const gx=(two?.16:.27)+rec;c.fillRect(gx,-.035,L2,.07);if(g==='mp')c.fillRect(gx+.08,.03,.05,.08);if(g==='gevar'){c.fillRect(gx+.18,.03,.05,.1);c.fillStyle='#5a3a22';c.fillRect(gx-.06,-.04,.12,.08)}if(g==='hagle'){c.fillStyle='#6a4428';c.fillRect(gx-.04,-.045,.16,.09)}
 if(g==='flamme'){c.fillStyle='#ff9a3a';c.beginPath();c.arc(gx+L2+.02,0,.035+rnd()*.02,0,TAU);c.fill()}
 c.fillStyle=lk.skin;c.beginPath();c.arc(two?.34+rec:.3+rec,-.03,.045,0,TAU);c.arc(two?.18+rec:.3+rec,.04,.045,0,TAU);c.fill()}
function drawSwim(c,p,lk,s){const sw=Math.sin(p.ph*1.6);c.strokeStyle='rgba(210,235,255,.55)';c.lineWidth=.05;const rp=(W.t*1.3+p.id*.3)%1;c.beginPath();c.arc(0,0,(.35+rp*.5)*s,0,TAU);c.globalAlpha=1-rp;c.stroke();c.globalAlpha=1;
 c.rotate(p.h);c.scale(s,s);c.fillStyle='rgba(20,60,90,.35)';c.beginPath();c.ellipse(-.1,0,.3,.22,0,0,TAU);c.fill();
 c.strokeStyle=lk._arm||lk.top;c.lineWidth=.09;c.lineCap='round';c.beginPath();limb(c,0,-.2,.18+sw*.2,-.32);limb(c,0,.2,.18-sw*.2,.32);c.stroke();c.fillStyle=lk.skin;c.beginPath();c.arc(.18+sw*.2,-.32,.045,0,TAU);c.arc(.18-sw*.2,.32,.045,0,TAU);c.fill();
 c.fillStyle=lk.top;c.beginPath();c.ellipse(0,0,.1,.19,0,0,TAU);c.fill();drawHead(c,lk,.05)}
function drawLying(c,p,lk){const top=lk.top;c.lineCap='round';const cr=p.inj&&p.inj.crawl>0&&p.st==='injured'?Math.sin(p.crawlPh||0):0,dd=p.dead?.08:0;
 c.strokeStyle=lk.pants;c.lineWidth=.13;c.beginPath();limb(c,-.12,-.08,-.62,-.14-cr*.08-dd);limb(c,-.12,.08,-.6,.17+cr*.08+dd);c.stroke();c.fillStyle=lk.shoe;c.beginPath();c.arc(-.65,-.14-cr*.08-dd,.05,0,TAU);c.arc(-.63,.17+cr*.08+dd,.05,0,TAU);c.fill();
 const a1x=cr?.38+cr*.1:p.dead?.05:.32,a1y=cr?-.3:p.dead?-.46:-.4,a2x=cr?.38-cr*.1:p.dead?.3:-.04,a2y=cr?.3:p.dead?.4:.42;
 c.strokeStyle=lk._arm||top;c.lineWidth=.095;c.beginPath();limb(c,.14,-.15,a1x,a1y);limb(c,.12,.16,a2x,a2y);c.stroke();c.fillStyle=lk.skin;c.beginPath();c.arc(a1x,a1y,.045,0,TAU);c.arc(a2x,a2y,.045,0,TAU);c.fill();
 c.fillStyle=top;c.beginPath();c.ellipse(0,0,.27,.16,0,0,TAU);c.fill();c.strokeStyle='rgba(0,0,0,.42)';c.lineWidth=.035;c.stroke();drawHead(c,lk,.37)}
function charLook(p){if(!p._clk){const l=p.look;p._clk=Object.assign({},l,{skin:'#2e2622',top:'#1e1a18',pants:'#181412',hc:'#111',hat:null,shoe:'#111',_arm:'#2a2420',cop:false})}return p._clk}
function drawPerson(c,p,big){let lk=p.look;if(!lk)return;if(p.charred)lk=charLook(p);const s=lk.sc*big,st=p.st,lying=st==='injured'||st==='down'||st==='dead'||(st==='dodge'&&p.stT<.22);
 c.save();c.translate(p.x,p.y);
 if(p.inWater&&!lying){if(p.player){c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=.07*big;c.beginPath();c.arc(0,0,.58*big,0,TAU);c.stroke()}drawSwim(c,p,lk,s);c.restore();return}
 if(p.inWater&&lying){c.fillStyle='rgba(20,60,90,.4)';c.beginPath();c.ellipse(0,0,.7*s,.45*s,p.lieA,0,TAU);c.fill()}
 if(p.player){c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=.07*big;c.beginPath();c.arc(0,0,.58*big,0,TAU);c.stroke();c.fillStyle='rgba(255,210,60,.9)';const hh=p.h;c.beginPath();c.moveTo(Math.cos(hh)*.85*big,Math.sin(hh)*.85*big);c.lineTo(Math.cos(hh+.35)*.62*big,Math.sin(hh+.35)*.62*big);c.lineTo(Math.cos(hh-.35)*.62*big,Math.sin(hh-.35)*.62*big);c.closePath();c.fill()}
 if(lying){c.rotate(p.lieA);c.scale(s,s);drawShadow(c,0,0,.62,.3);drawLying(c,p,lk)}
 else{drawShadow(c,0,0,.3*s,.3*s);c.rotate(p.h);c.scale(s,s);drawUpright(c,p,lk)}
 c.restore()}
function drawDog(c,a){const s=(a.sc||1)*(a.vs||1),mv=Math.min(1.3,a.mv),sw=Math.sin(a.ph)*mv*.07;c.save();c.translate(a.x,a.y);drawShadow(c,0,0,.36*s,.2*s);c.rotate(a.st==='hurt'||a.dead?a.h+Math.PI/2:a.h);c.scale(s,s);
 c.fillStyle=a.col2;c.beginPath();c.arc(.18+sw,-.11,.045,0,TAU);c.arc(.18-sw,.11,.045,0,TAU);c.arc(-.18-sw,-.11,.045,0,TAU);c.arc(-.18+sw,.11,.045,0,TAU);c.fill();
 c.strokeStyle=a.col;c.lineWidth=.06;c.lineCap='round';const wag=Math.sin(W.t*(a.st==='idle'?14:9))*.12;c.beginPath();c.moveTo(-.28,0);c.quadraticCurveTo(-.4,wag*.5,-.46,wag);c.stroke();
 c.fillStyle=a.col;c.beginPath();c.ellipse(0,0,.3,.13,0,0,TAU);c.fill();c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=.025;c.stroke();
 const hb=a.barkT>0?.03:0;c.beginPath();c.arc(.31+hb,0,.1,0,TAU);c.fill();c.fillStyle=a.col2;c.beginPath();c.ellipse(.42+hb,0,.06,.045,0,0,TAU);c.fill();c.beginPath();c.ellipse(.27,-.09,.06,.035,.5,0,TAU);c.ellipse(.27,.09,.06,.035,-.5,0,TAU);c.fill();
 c.fillStyle='#111';c.beginPath();c.arc(.47+hb,0,.02,0,TAU);c.fill();if(a.owner){c.strokeStyle='#d8302a';c.lineWidth=.03;c.beginPath();c.arc(.22,0,.085,0,TAU);c.stroke()}
 c.restore()}
function drawCat(c,a){const s=(a.sc||1)*(a.vs||1),sit=a.st==='sit'||a.st==='tre',sw=Math.sin(a.ph)*Math.min(1.3,a.mv)*.04;c.save();c.translate(a.x,a.y);if(a.st!=='tre')drawShadow(c,0,0,.2*s,.12*s);c.rotate(a.h);c.scale(s,s);
 c.strokeStyle=a.col;c.lineWidth=.035;c.lineCap='round';const tw=Math.sin(W.t*3+a.id)*.08;c.beginPath();c.moveTo(-.12,0);c.quadraticCurveTo(-.25,tw,sit?-.12:-.32,sit?.16:tw*1.5);c.stroke();
 c.fillStyle=a.col;c.beginPath();c.ellipse(sit?-.02:0,0,sit?.12:.16,sit?.1:.07,0,0,TAU);c.fill();c.beginPath();c.arc(.15+sw,0,.065,0,TAU);c.fill();
 c.beginPath();c.moveTo(.13,-.04);c.lineTo(.16,-.1);c.lineTo(.19,-.04);c.moveTo(.13,.04);c.lineTo(.16,.1);c.lineTo(.19,.04);c.fill();c.fillStyle='#e8d040';c.beginPath();c.arc(.2,-.025,.012,0,TAU);c.arc(.2,.025,.012,0,TAU);c.fill();c.restore()}
function drawCow(c,a){c.save();c.translate(a.x,a.y);drawShadow(c,0,0,1.05,.45);c.rotate(a.h);const graze=a.st==='idle'?Math.sin(W.t*2+a.id)*.04:0,sw=Math.sin(a.ph)*Math.min(1,a.mv)*.08;
 c.fillStyle='#3a3230';c.beginPath();for(const [lx,ly,ss] of[[.6,-.3,1],[.6,.3,-1],[-.6,-.3,-1],[-.6,.3,1]]){c.moveTo(lx+sw*ss+.07,ly);c.arc(lx+sw*ss,ly,.07,0,TAU)}c.fill();
 c.strokeStyle=a.col2;c.lineWidth=.05;c.beginPath();c.moveTo(-.9,0);c.lineTo(-1.15,Math.sin(W.t*2.5+a.id)*.12);c.stroke();
 c.fillStyle=a.col;c.beginPath();c.ellipse(0,0,.95,.4,0,0,TAU);c.fill();c.strokeStyle='rgba(0,0,0,.3)';c.lineWidth=.04;c.stroke();
 c.fillStyle=a.col2;const S=a.spots;c.beginPath();c.ellipse(S[0],S[1]*.8,.22,.15,S[2],0,TAU);c.ellipse(S[3]*1.2,S[4]*.4,.16,.12,0,0,TAU);c.ellipse(S[5]*1.5,.18,.18,.12,0,0,TAU);c.fill();
 c.fillStyle=a.col;c.beginPath();c.ellipse(1.02+graze,0,.24,.19,0,0,TAU);c.fill();c.fillStyle='#e8b0a8';c.beginPath();c.ellipse(1.22+graze,0,.08,.13,0,0,TAU);c.fill();
 c.strokeStyle='#e8e0c8';c.lineWidth=.05;c.beginPath();c.moveTo(.95+graze,-.16);c.lineTo(.9+graze,-.3);c.moveTo(.95+graze,.16);c.lineTo(.9+graze,.3);c.stroke();c.restore()}
function drawElg(c,a){c.save();c.translate(a.x,a.y);c.scale(1.25,1.25);drawShadow(c,0,0,1.2,.5);c.rotate(a.h);const sw=Math.sin(a.ph)*Math.min(1,a.mv)*.1;
 c.fillStyle='#2a1e16';c.beginPath();for(const [lx,ly,ss] of[[.7,-.28,1],[.7,.28,-1],[-.7,-.28,-1],[-.7,.28,1]]){c.moveTo(lx+sw*ss+.07,ly);c.arc(lx+sw*ss,ly,.07,0,TAU)}c.fill();
 c.fillStyle='#4a3424';c.beginPath();c.ellipse(0,0,1.08,.38,0,0,TAU);c.fill();c.fillStyle='#5e4430';c.beginPath();c.ellipse(.45,0,.42,.36,0,0,TAU);c.fill();
 c.fillStyle='#3e2c1e';c.beginPath();c.ellipse(1.22,0,.32,.15,0,0,TAU);c.fill();c.fillStyle='#2a1e14';c.beginPath();c.ellipse(1.48,0,.1,.11,0,0,TAU);c.fill();
 if(a.male){c.fillStyle='#c8b08a';for(const sg of[-1,1]){c.beginPath();c.moveTo(1.05,sg*.06);c.quadraticCurveTo(.95,sg*.45,1.1,sg*.62);c.lineTo(1.25,sg*.5);c.lineTo(1.18,sg*.38);c.lineTo(1.32,sg*.32);c.lineTo(1.12,sg*.08);c.closePath();c.fill()}}
 c.restore()}
function drawBird(c,bd,K,x,y,fly){const sz=K.sz*L.bvs;c.save();c.translate(x,y);c.rotate(bd.h);c.scale(sz,sz);
 if(fly){const fl=Math.sin(bd.ph)*.22;c.strokeStyle=K.col;c.lineWidth=.07;c.lineCap='round';c.beginPath();c.moveTo(-.05,-.05-.2-fl);c.quadraticCurveTo(-.02,-.1,0,0);c.quadraticCurveTo(-.02,.1,-.05,.25+fl);c.stroke();c.fillStyle=K.col2;c.beginPath();c.ellipse(0,0,.12,.045,0,0,TAU);c.fill()}
 else{const pk=bd.peck<.3?.04:0;c.fillStyle=K.col;c.beginPath();c.ellipse(0,0,.1,.065,0,0,TAU);c.fill();c.fillStyle=K.col2;c.beginPath();c.arc(.09+pk,0,.045,0,TAU);c.fill();c.beginPath();c.moveTo(-.08,-.03);c.lineTo(-.17,0);c.lineTo(-.08,.03);c.fill()}
 c.restore()}
function drawBubble(c,x,y,kind,z){const s=1/z,r=7.5*s,bx=x+5*s,by=y-14*s;let bg='#ffffff',fg='#222';if(kind==='!'||kind==='sint')bg=kind==='sint'?'#e8402a':'#ffe14a';if(kind==='hjelp'){bg='#ffffff'}
 c.globalAlpha=.94;c.fillStyle=bg;c.beginPath();c.arc(bx,by,r,0,TAU);c.fill();c.beginPath();c.moveTo(bx-r*.5,by+r*.6);c.lineTo(x+1*s,y-4*s);c.lineTo(bx+r*.1,by+r*.85);c.fill();c.globalAlpha=1;c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=1*s;c.beginPath();c.arc(bx,by,r,0,TAU);c.stroke();
 const fs=11*s;c.textAlign='center';c.textBaseline='middle';
 if(kind==='!'){c.font='900 '+fs+'px sans-serif';c.fillStyle='#c8202a';c.fillText('!',bx,by+.5*s)}
 else if(kind==='sint'){c.font='900 '+fs+'px sans-serif';c.fillStyle='#fff';c.fillText('#!',bx,by+.5*s)}
 else if(kind==='?'){c.font='900 '+fs+'px sans-serif';c.fillStyle='#2a5aa8';c.fillText('?',bx,by+.5*s)}
 else if(kind==='prat'){c.fillStyle='#444';for(let i=-1;i<=1;i++){c.beginPath();c.arc(bx+i*3.2*s,by,1.3*s,0,TAU);c.fill()}}
 else if(kind==='zzz'){c.font='900 '+(fs*.8)+'px sans-serif';c.fillStyle='#3a5ac8';c.fillText('z',bx-2*s,by+2*s);c.font='900 '+fs+'px sans-serif';c.fillText('Z',bx+2.5*s,by-1.5*s)}
 else if(kind==='kurv'){c.fillStyle='#2e8a4e';c.beginPath();c.moveTo(bx-4.5*s,by-1*s);c.lineTo(bx+4.5*s,by-1*s);c.lineTo(bx+3*s,by+4*s);c.lineTo(bx-3*s,by+4*s);c.closePath();c.fill();c.strokeStyle='#2e8a4e';c.lineWidth=1.3*s;c.beginPath();c.arc(bx,by-1*s,3*s,Math.PI,0);c.stroke()}
 else if(kind==='kopp'){c.fillStyle='#8a5030';c.fillRect(bx-3.5*s,by-2*s,6*s,6*s);c.strokeStyle='#8a5030';c.lineWidth=1.2*s;c.beginPath();c.arc(bx+3*s,by+1*s,1.8*s,-1.4,1.4);c.stroke();c.strokeStyle='#aaa';c.lineWidth=.9*s;c.beginPath();c.moveTo(bx-1.5*s,by-3.5*s);c.quadraticCurveTo(bx-.5*s,by-5*s,bx-1.5*s,by-6*s);c.moveTo(bx+1.5*s,by-3.5*s);c.quadraticCurveTo(bx+2.5*s,by-5*s,bx+1.5*s,by-6*s);c.stroke()}
 else if(kind==='tlf'){c.fillStyle='#222';c.fillRect(bx-2.5*s,by-4.5*s,5*s,9*s);c.fillStyle='#7ad0ff';c.fillRect(bx-1.8*s,by-3.5*s,3.6*s,6*s)}
 else if(kind==='hjelp'){const pu=1+.15*Math.sin(W.t*8);c.fillStyle='#e02a2a';c.fillRect(bx-1.5*s*pu,by-4.5*s*pu,3*s*pu,9*s*pu);c.fillRect(bx-4.5*s*pu,by-1.5*s*pu,9*s*pu,3*s*pu)}
 else if(kind==='note'){c.font='900 '+fs+'px sans-serif';c.fillStyle='#7a3fa0';c.fillText('♪',bx,by)}}
function drawStars(c,x,y,z){const s=1/z;c.fillStyle='#ffe14a';for(let i=0;i<3;i++){const a=W.t*4+i*2.09;c.beginPath();c.arc(x+Math.cos(a)*7*s,y-9*s+Math.sin(a)*3*s,1.8*s,0,TAU);c.fill()}}
function iconOf(p){const st=p.st;if(p.dead||st==='cop'||st==='swim')return null;
 if(st==='injured')return 'hjelp';if(st==='fight')return 'sint';if(st==='angry')return 'sint';if(st==='flee'||st==='dodge')return '!';if(st==='call')return 'tlf';
 if(p.iconT>0&&p.icon)return p.icon;if(st==='chat')return null;
 if(st==='sit'&&(W.clock>23||W.clock<5))return 'zzz';if(st==='idle'&&p.kid&&p.act&&p.act.type==='park'&&((W.t+p.id)%9)<1.5)return 'note';return null}

/* ---------- info-kort ---------- */
const ACTN={hold:'venter',sleep:'sover hjemme',work:'på jobb',shop:'handler mat',cafe:'på kafé',home:'hjemme',visit:'på besøk',hospital:'på sykehuset',park:'i parken',bench:'sitter på en benk',stroll:'går en tur',dogwalk:'lufter hunden',break:'tar en pause',away:'borte en stund'};
const STN={dead:'død',fight:'slåss!',cop:'politibetjent på jobb',swim:'svømmer',burn:'brenner!',hit:'truffet!',wait:'venter på grønn mann',chat:'slår av en prat',flee:'flykter!',watch:'ser på det som skjer',goto:'går bort for å se',tocar:'går til bilen sin',dodge:'kaster seg unna!',down:'falt over ende',getup:'reiser seg',injured:'skadet – venter på ambulanse',angry:'rasende – bilen ble stjålet!',call:'ringer etter hjelp',sit:'sitter'};
function describeP(p){if(p.player)return 'deg';if(p.dead)return STN.dead;if(p.injured)return p.inj&&p.inj.bleed>0?'skutt – blør, trenger ambulanse':STN.injured;if(p.mat&&STN[p.st]&&p.st!=='sit')return STN[p.st];const a=p.act;if(!a)return 'tenker';
 const n=ACTN[a.type]||a.type;if(a.phase==='go'){return(a.type==='sleep'||a.type==='home'?'på vei hjem':a.type==='work'?'på vei til jobb':'på vei: '+n)+(p.hidden?' (kjører)':'')}return n+(a.b&&a.type!=='home'&&a.type!=='sleep'?' ('+a.b.name+')':'')}

/* ---------- offentlig API ---------- */
W.spawnPerson=function(x,y,opts){opts=opts||{};const p=new Person();p.x=x;p.y=y;
 if(opts.player){p.player=true;p.name='Deg';p.age=30;p.look=playerLook();p.st='idle';p.ws=2.8;p.runS=6.4;p.react=0;
  makeBody(p,.3,270,C.PERSON,M_ALL);p.body.setBullet&&p.body.setBullet(false);W.people.push(p);p.mat=true;return p}
 const R=E.seed((Math.random()*1e9)|0),male=R()<.5,age=opts.age||Math.round(20+R()*50);p.name=pick(male?MN:FN)+' '+pick(SUR);p.age=age;p.male=male;p.look=genLook(R,age,male);
 p.ws=rr(1.15,1.45);p.runS=rr(4.2,5.5);p.react=rr(.2,.45);p.curious=rnd();p.money=Math.round(rr(100,1500));p.transient=opts.keep?false:true;p.sleepH=23;p.wakeH=7;p.lastWalk=L.H;
 const hs=W.buildings.filter(b=>b.res>0&&!b.ruined);p.home=hs.length?pick(hs):W.buildings[0];
 L.cit.push(p);makeBody(p,.28,280,C.PERSON,M_ALL);W.people.push(p);p.mat=true;p.born=W.t;
 if(opts.name)p.name=opts.name;
 if(opts.ai===false||opts.still||opts.hold){p.act=A('hold',null,9999,{tx:x,ty:y});p.act.phase='do';p.act.until=L.H+1e6;p.st='idle';p.noAI=true;p.transient=!opts.keep}
 else{p.act=A('home',p.home,1);p.st='walk';routeTo(p,p.act.tx,p.act.ty)}
 if(opts.fromCar||opts.flee){const v=opts.fromCar;if(v&&v.x!=null){p.st='flee';p.fx=v.x;p.fy=v.y;p.stT=rr(1.5,2.5);p.fleeRun=true;p.after=null}}
 if(opts.angry){p.st='angry';p.stT=rr(5,7);setIcon(p,'sint',6)}
 if(opts.cop){p.cop=true;p.gun=opts.gun||'pistol';p.name='Betjent '+p.name.split(' ')[1];p.age=Math.max(24,Math.min(55,p.age));p.brave=true;p.transient=true;p.patrol=!!opts.patrol;
  p.look=Object.assign({},p.look,{top:'#1f2b4a',pants:'#161b28',hat:'#1a2440',hair:0,sc:1,shoe:'#111',cop:true,_arm:null});p.runS=rr(5,5.8);p.ws=1.5;p.react=.15;
  p.act=A('hold',null,9999,{tx:x,ty:y});p.act.phase='do';p.act.until=L.H+1e6;p.noAI=true;p.st='cop';p.route=null}
 return p};
W.canSwim=true;
W.peopleStats=function(){const st={},ac={};let inside=0,hidden=0,out=0,inj=0,work=0,sleep=0;for(const p of L.cit){if(p.inside)inside++;else if(p.hidden)hidden++;else out++;if(p.injured)inj++;const a=p.act;if(a){const k=a.type+(a.phase==='go'?'>':'');ac[k]=(ac[k]||0)+1;if(a.phase==='do'&&a.type==='work')work++;if(a.phase==='do'&&a.type==='sleep')sleep++}if(p.mat)st[p.st]=(st[p.st]||0)+1}
 return{pop:L.cit.length,bodies:W.people.length,mat:L.nb,inside,hidden,outside:out,injured:inj,working:work,sleeping:sleep,states:st,acts:ac,animals:W.animals.length,flocks:L.flocks.length,stats:L.stats,ms:+L.perf.toFixed(3)}};
W.workersAt=b=>b&&b.workersOn||0;
W.citizenNear=function(x,y,r,filter){let best=null,bd=r*r;for(const p of W.people){if(p.player||!p.mat||p.injured||p._dead)continue;if(filter&&!filter(p))continue;const d=dd2(p.x,p.y,x,y);if(d<bd){bd=d;best=p}}return best};

/* ---------- modul ---------- */
W.mods.push({name:'people',order:30,
 init(){L.cit.length=0;L.ani.length=0;L.drv.length=0;L.flocks.length=0;L.q.length=0;L.help.length=0;L.cars.length=0;L.H=W.clock;L.wild=0;L.card=null;L.fr=0;L.sfxT={};L.lodT=0;L.scanT=0;
  L.stats={injured:0,helps:0,pickups:0,dodges:0,chats:0,carjacks:0,takeoffs:0,wages:0,spent:0,hospital:0,killed:0,bodies:0};GIBS.length=0;GIBS_REST.length=0;NBURN=0;
  for(const k of W.blocks)k._bl=[];for(const b of W.buildings)if(b.blk&&b.blk._bl)b.blk._bl.push(b);
  L.cafes=W.buildings.filter(b=>b.type==='kafe');L.shops=W.buildings.filter(b=>b.type==='butikk'||b.type==='varehus');L.parks=W.blocks.filter(k=>k.d==='park');L.hosp=W.buildings.find(b=>b.type==='sykehus')||null;
  L.benches=W.propSpots.filter(s=>s.type==='benk');for(const s of L.benches){s.occ=0;s.blk=W.blockAt(s.x,s.y);s.park=!!(s.blk&&s.blk.d==='park')}
  L.trees=W.propSpots.filter(s=>s.type==='tre'&&s.small);
  const R=genCitizens();genAnimals(R);for(const a of L.ani)if(!a.owner)unstuck(a);genBirds(R);
  // startfordeling: alle våkner hjemme, noen er allerede ute
  for(const p of L.cit){p.inside=p.home;p.home.occ++;p.x=p.home.door.x;p.y=p.home.door.y;decide(p);
   if(p.lin&&rnd()<.75){p.lin.s=rnd()*p.lin.L*.85;updAbs(p,0,0)}
   if(p.act&&p.act.phase==='do'&&p.act.type!=='sleep'&&p.act.type!=='work')p.act.until=L.H+rnd()*(p.act.dur||1)}},
 update(dt){const t0=performance.now();L.fr++;L.rb=8;const dh=dt*24/W.dayLen;L.H+=dh;const P=W.player;
  if(L.autoPed&&P.mode==='debug'&&P.dbg&&!P.ped&&!P.veh){try{const pp=P.dbg.getPosition();P.ped=W.spawnPerson(pp.x,pp.y,{player:true});W.pl.destroyBody(P.dbg);P.dbg=null;P.mode='foot'}catch(e){}}
  while(L.q.length&&L.rb>0){const p=L.q.shift();if(!p.needRoute)continue;p.needRoute=false;if(!p.mat)continue;routeTo(p,p.rtx,p.rty);if(p.route&&p.st==='idle'&&p.act)p.st='walk'}
  const pr=L.prof,tm=()=>performance.now();let ta=tm();buildCars();processEvents();updWild(dt);updHelp();updDrivers();let tb=tm();pr.ev=E.lerp(pr.ev||0,tb-ta,.05);ta=tb;
  const f4=L.fr&3;for(let i=0;i<L.cit.length;i++){const p=L.cit[i];if((p.id&3)===f4)needsTick(p,dh*4);if(p.car&&p.carSt==='drive')continue;if(p.mat){if(!p.body){p.mat=false;listDel(W.people,p);continue}updMat(p,dt)}else if(p.inside&&!p.lin){if((p.id&3)===f4)updAbs(p,dt*4,dh*4)}else updAbs(p,dt,dh)}
  tb=tm();pr.cit=E.lerp(pr.cit||0,tb-ta,.05);ta=tb;
  for(const p of W.people)if(p.player&&!p._dead)updPlayerPed(p,dt);
  L.lodT-=dt;if(L.lodT<=0||L.fr<3){L.lodT=.2;lodTick()}
  L.scanT-=dt;if(L.scanT<=0){L.scanT=1;scanFires();
   // ryddig: transiente og W.people
   for(let i=L.cit.length-1;i>=0;i--){const p=L.cit[i];if(p.transient&&!p.mat&&!p.injured)L.cit.splice(i,1)}
   for(let i=W.people.length-1;i>=0;i--){const p=W.people[i];if(!p.body&&!p._dead)W.people.splice(i,1)}}
  updGibs(dt);if(L.fr%120===0){let nd=0;for(const p of W.people)if(p.dead)nd++;if(nd>16){let far=null,fd=0;for(const p of W.people){if(!p.dead||W.inView(p.x,p.y,3))continue;const d=dd2(p.x,p.y,P.x,P.y);if(d>fd){fd=d;far=p}}if(far)demat(far)}}
  tb=tm();pr.lod=E.lerp(pr.lod||0,tb-ta,.05);ta=tb;updAnimals(dt);tb=tm();pr.ani=E.lerp(pr.ani||0,tb-ta,.05);ta=tb;updBirds(dt);tb=tm();pr.bird=E.lerp(pr.bird||0,tb-ta,.05);
  if(L.card&&W.t-L.card.t>7)L.card=null;
  L.perf=E.lerp(L.perf,performance.now()-t0,.05)},
 contact(info){if(info.sensor)return;const A1=info.a,B1=info.b;
  if(A1&&A1.kind==='person')hitPerson(A1,B1,info);if(B1&&B1.kind==='person')hitPerson(B1,A1,info);
  if(A1&&A1.kind==='animal')hitAnimal(A1,B1,info);if(B1&&B1.kind==='animal')hitAnimal(B1,A1,info)},
 drawLow(c){const z=W.cam.z,big=z<9?Math.min(1.7,9/z):1;L.bvs=1.9*big;
  for(const f of L.flocks){if(f.st!=='ground'||f.cur.alt>0||!W.inView(f.cur.x,f.cur.y,6))continue;for(const bd of f.birds)drawBird(c,bd,f.K,bd.x,bd.y,false)}
  for(const a of W.animals){if(!W.inView(a.x,a.y,3)||a.st==='tre')continue;a.vs=a.sp==='hund'||a.sp==='katt'?VS*big*1.1:1;if(a.sp==='hund'){if(a.owner&&a.owner.mat){const o=a.owner,hx=o.x+Math.cos(o.h+1.4)*.3,hy=o.y+Math.sin(o.h+1.4)*.3;c.strokeStyle='rgba(30,20,15,.8)';c.lineWidth=.035;c.beginPath();c.moveTo(hx,hy);c.quadraticCurveTo((hx+a.x)/2,(hy+a.y)/2+.25,a.x+Math.cos(a.h)*.2,a.y+Math.sin(a.h)*.2);c.stroke()}drawDog(c,a)}
   else if(a.sp==='katt')drawCat(c,a);else if(a.sp==='ku')drawCow(c,a);else if(a.sp==='elg')drawElg(c,a)}
  L.gs=big*VS;if(GORE()){for(const g of GIBS_REST)if(W.inView(g.x,g.y,1))drawGib(c,g);for(const g of GIBS)if(W.inView(g.x,g.y,1))drawGib(c,g)}
  for(const p of W.people){if(p._dead||!p.dead||!W.inView(p.x,p.y,1.5))continue;drawPerson(c,p,big*VS)}
  for(const p of W.people){if(p._dead||p.dead||!W.inView(p.x,p.y,1.5))continue;drawPerson(c,p,p.player?Math.max(VS,big*1.1):big*VS)}},
 drawHigh(c){const z=W.cam.z;
  for(const a of W.animals)if(a.st==='tre'&&W.inView(a.x,a.y,4)){const q=W.persp(a.x,a.y,3.5);const sv={x:a.x,y:a.y};a.x=q.x;a.y=q.y;drawCat(c,a);a.x=sv.x;a.y=sv.y}
  for(const f of L.flocks){if(!W.inView(f.cur.x,f.cur.y,60)&&f.st!=='fly')continue;const fly=f.st==='fly';if(!fly&&f.cur.alt<=0)continue;
   for(const bd of f.birds){if(!W.inView(bd.x,bd.y,25))continue;const q=W.persp(bd.x,bd.y,bd.alt);if(fly&&bd.alt<35&&!bd.land){c.fillStyle='rgba(0,0,0,'+(.18*(1-bd.alt/35))+')';c.beginPath();c.arc(bd.x,bd.y,.14*f.K.sz,0,TAU);c.fill()}drawBird(c,bd,f.K,q.x,q.y,fly&&!bd.land)}}
  if(z>4.5)for(const p of W.people){if(p._dead||p.player||!W.inView(p.x,p.y,2))continue;if(p.st==='down'&&!p.injured){drawStars(c,p.x,p.y,z);continue}const ic=iconOf(p);if(ic)drawBubble(c,p.x,p.y,ic,z)}
  for(const a of W.animals){if(a.barkT>0&&W.inView(a.x,a.y,2)){const s=1/z;c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=1.4*s;for(let i=1;i<=2;i++){c.beginPath();c.arc(a.x+Math.cos(a.h)*.4,a.y+Math.sin(a.h)*.4,(3+i*3)*s,a.h-.6,a.h+.6);c.stroke()}}}
  const hn=W.clock%24;if(z>5.5&&(hn>22.5||hn<5.5)){const s=1/z;c.textAlign='center';c.textBaseline='middle';for(const b of W.buildings){if(!b.residents||!b.residents.length||!(b.occ>0)||b.ruined||!W.inView(b.x,b.y,b.w))continue;
    const q=W.persp(b.x+b.w*.2,b.y-b.h*.2,b.hgt),ph=(W.t*.6+b.id*.37)%3;c.globalAlpha=.55*Math.min(1,ph)*(1-ph/3);c.fillStyle='#bcd0ff';c.font='800 '+(10*s)+'px sans-serif';c.fillText('z',q.x+ph*.5,q.y-ph*1.2);c.font='800 '+(14*s)+'px sans-serif';c.fillText('Z',q.x+ph*.5+8*s,q.y-ph*1.2-9*s)}c.globalAlpha=1}
  if(L.card&&L.card.e&&L.card.e.mat){const e=L.card.e,s=1/z;c.strokeStyle='#ffd166';c.lineWidth=2*s;c.beginPath();c.arc(e.x,e.y,(e.kind==='animal'&&(e.sp==='ku'||e.sp==='elg')?1.4:.75),0,TAU);c.stroke()}},
 drawScreen(c){const cd=L.card;if(!cd)return;let top=E.H-150;try{const CR=W.ctrlRects();for(const k in CR)top=Math.min(top,CR[k].y-12)}catch(e){}const e=cd.e,a=Math.min(1,(7-(W.t-cd.t))*2);if(a<=0)return;let lines;
  if(e.kind==='person'){const n=e.needs,job=e.work?e.work.name:e.kid?'Barn/elev':e.old?'Pensjonist':'Arbeidsledig';
   lines=[[e.name+', '+e.age+' år','#ffd166',14,800],['Bor: '+(e.home?e.home.name:'–')+' · Jobb: '+job,'rgba(255,255,255,.85)',12,500],['Nå: '+describeP(e),'#9fe8ff',12,700],['Penger: '+Math.round(e.money)+' kr'+(e.dog?' · Hund: '+e.dog.name:''),'rgba(255,255,255,.8)',12,500],['bars']];
   E.ctx.save();const w=Math.min(300,E.W-30),h=24+4*19+26,x=(E.W-w)/2,y=Math.max(90,top-h);c.globalAlpha=a*.92;c.fillStyle='rgba(10,12,20,.88)';E.rr(c,x,y,w,h,12);c.fill();c.globalAlpha=1;
   lines.forEach((l,i)=>{if(l[0]==='bars'){const bx=x+14,by=y+18+i*19-4,bw=(w-28)/4-6;[['Mett',1-n.sult],['Energi',n.energi],['Sosialt',n.sosialt],['Moro',n.moro]].forEach(([t,v],j)=>{const xx=bx+j*(bw+6);E.txt(t,xx,by,10,'rgba(255,255,255,.7)','left',600,a);c.globalAlpha=a;c.fillStyle='rgba(255,255,255,.15)';c.fillRect(xx,by+8,bw,5);c.fillStyle=v>.5?'#7dffb0':v>.25?'#ffd166':'#ff6a5a';c.fillRect(xx,by+8,bw*cl(v,0,1),5);c.globalAlpha=1})}
    else E.txt(l[0],x+14,y+18+i*19,l[2],l[1],'left',l[3],a)});E.ctx.restore()}
  else{const nm={hund:'Hund',katt:'Katt',ku:'Ku',elg:'Elg'}[e.sp]||'Dyr',ds=e.owner?'Eier: '+e.owner.name:e.sp==='elg'?'Vandrer i skogen – pass deg på veien!':e.sp==='ku'?'Beiter på gården':'Streifer rundt i nabolaget';
   const w=Math.min(280,E.W-30),h=58,x=(E.W-w)/2,y=Math.max(90,top-h);c.globalAlpha=a*.92;c.fillStyle='rgba(10,12,20,.88)';E.rr(c,x,y,w,h,12);c.fill();c.globalAlpha=1;E.txt(nm+(e.name?' «'+e.name+'»':''),x+14,y+18,14,'#ffd166','left',800,a);E.txt(ds,x+14,y+38,12,'rgba(255,255,255,.85)','left',500,a)}},
 tap(sx,sy){const w=W.toWorld(sx,sy),r=Math.max(1.2,24/W.cam.z);let best=null,bd=r*r;
  for(const p of W.people){if(p.player||p._dead)continue;const d=dd2(p.x,p.y,w.x,w.y);if(d<bd){bd=d;best=p}}
  for(const a of W.animals){const d=dd2(a.x,a.y,w.x,w.y)*(a.sp==='ku'||a.sp==='elg'?.4:1);if(d<bd){bd=d;best=a}}
  if(best){L.card={e:best,t:W.t};if(best.kind==='person'&&best.mat&&upright(best)&&best.st!=='chat'){setIcon(best,best.injured?'hjelp':'?',1.5);best.face=Math.atan2(W.player.y-best.y,W.player.x-best.x)}if(best.sp==='hund')bark(best);if(best.sp==='ku')sfx('moo',best.x,best.y,1);return true}return false}
});
})();
