/* ===== SVING – BY: økonomi og infrastruktur (Agent ØKONOMI) =====
   Produksjonskjeder, lager, priser, lønn, husholdninger, strømnett, logistikk med lastebiler,
   drivstoff og pumper, nødetater (ambulanse/brann/politi), ettersøkt-nivå, spilleroppdrag og økonomi-UI.
   Alt er valgfritt mot de andre modulene: uten W.spawnVehicle simuleres transport og utrykning abstrakt. */
(function(){
const EC={ok:false};
const D2=(a,b,c,d)=>Math.hypot(c-a,d-b);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

/* ---------- varer ---------- */
const IT={
 korn:{u:'tonn',base:300,lot:16,min:5,dec:1,col:'#e8c860',kg:1000},
 mat:{u:'kasser',base:48,lot:160,min:30,dec:0,col:'#7fd27f',kg:12},
 malm:{u:'tonn',base:200,lot:18,min:6,dec:1,col:'#c49a72',kg:1000},
 'stål':{u:'tonn',base:4000,lot:8,min:2,dec:1,col:'#a9c1d9',kg:1000},
 varer:{u:'kolli',base:260,lot:50,min:12,dec:0,col:'#d79be0',kg:25},
 drivstoff:{u:'L',base:13,lot:6000,min:1500,dec:0,col:'#ffb347',kg:.85}
};
const ITEMS=Object.keys(IT);
const PERCAP={mat:.4,varer:.25,drivstoff:2};          // forbruk per innbygger per døgn
const TARIFF={home:1100,com:900,ind:300,pub:900};       // kr per MWh

/* ---------- bygningsroller ---------- */
const ROLE={
 gard:{cat:'ind',sched:'farm',wage:20,mw:.05,noP:.7,prod:{out:{korn:6.2}},st:{korn:{cap:70,sup:1}}},
 laave:{store:['gard'],add:{korn:80}},
 matfabrikk:{cat:'ind',sched:'cont',wage:30,mw:.5,prod:{in:{korn:8},out:{mat:120}},st:{korn:{cap:110,tgt:80},mat:{cap:900,sup:1}}},
 gruve:{cat:'ind',sched:'shift',wage:30,mw:.8,prod:{out:{malm:4.5}},st:{malm:{cap:120,sup:1}}},
 stalverk:{cat:'heavy',sched:'cont',wage:32,mw:6,prod:{in:{malm:3.6},out:{'stål':1.2}},st:{malm:{cap:100,tgt:70},'stål':{cap:40,sup:1}}},
 fabrikk:{cat:'ind',sched:'shift',wage:30,mw:.8,prod:{in:{'stål':.4},out:{varer:12}},st:{'stål':{cap:16,tgt:11},varer:{cap:300,sup:1}}},
 raffineri:{cat:'ind',sched:'cont',wage:32,mw:1,crude:3,prod:{out:{drivstoff:650}},st:{drivstoff:{cap:20000,sup:1}}},
 tank:{store:['raffineri','kraftverk'],add:{drivstoff:15000}},
 kraftverk:{cat:'plant',sched:'cont',wage:34,mw:0,plant:{mw:40,base:12,lpm:40},st:{drivstoff:{cap:15000,tgt:11000}}},
 lager:{cat:'ind',sched:'shift',wage:26,mw:.2,depot:1,st:{mat:{cap:500,tgt:240,buf:1},varer:{cap:250,tgt:120,buf:1}}},
 butikk:{cat:'com',sched:'shop',wage:22,mw:.08,st:{mat:{cap:100,tgt:70},varer:{cap:40,tgt:26}},sell:{mat:1.35,varer:1.3},w:{mat:1,varer:.5}},
 kafe:{cat:'com',sched:'shop',wage:22,mw:.05,st:{mat:{cap:50,tgt:34}},sell:{mat:2.2},w:{mat:.6}},
 varehus:{cat:'com',sched:'shop',wage:22,mw:.15,st:{varer:{cap:200,tgt:140}},sell:{varer:1.2},w:{varer:2}},
 bensin:{cat:'com',sched:'fuel',wage:22,mw:.05,st:{drivstoff:{cap:12000,tgt:8500}},sell:{drivstoff:1.5},w:{drivstoff:1}},
 sykehus:{cat:'crit',sched:'cont',wage:34,mw:.6,pub:1,backup:1,use:{mat:2},st:{mat:{cap:60,tgt:40}}},
 brann:{cat:'pub',sched:'cont',wage:30,mw:.08,pub:1},
 politi:{cat:'pub',sched:'cont',wage:30,mw:.12,pub:1},
 kontor:{cat:'com',sched:'office',wage:36,mw:.4,svc:1},
 vapen:{cat:'com',sched:'shop',wage:30,mw:.05,svc:1},
 bank:{cat:'com',sched:'office',wage:38,mw:.15,svc:1},
 hus:{cat:'res',home:1,mw:.02},blokk:{cat:'res',home:1,mw:.12},skur:{mw:0}
};
const SHED=['heavy','ind','com','res','pub'];  // rekkefølge for utkobling ved effektmangel
const FUELCAP={personbil:55,sportsbil:60,varebil:75,lastebil:300,tankbil:300,buss:250,ambulanse:80,brannbil:200,politibil:65,traktor:90};
const FUELUSE={personbil:1,sportsbil:1.5,varebil:1.2,lastebil:2.2,tankbil:2.2,buss:2,ambulanse:1.2,brannbil:2,politibil:1.1,traktor:1.4};
const STREET_H=['Fjellgata','Storgata','Kirkegata','Jernbanegata','Torggata','Elvegata','Verksgata','Havnegata','Smeltergata','Strandveien'];
const STREET_V=['Bjørkveien','Skolegata','Parkveien','Granveien','Rådhusgata','Sjøgata','Industriveien','Valsegata','Ovnsveien','Malmveien'];
const MAXSHIP=12,MAXAMB=2,MAXFIRE=2,MAXPOL=9,MAXCOP=9,PUMP_R=3.2,LOADT=6;

/* ---------- små hjelpere ---------- */
const fmt=n=>{n=Math.round(n);const s=Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g,' ');return(n<0?'−':'')+s};
const fq=(it,q)=>{const I=IT[it];return(I.dec&&q<100?(Math.round(q*10)/10).toString().replace('.',','):fmt(q))+' '+I.u};
const alive=b=>!!b&&!b.ruined&&!(b.hp<=0);
const hpF=b=>{if(!alive(b))return 0;const r=b.hp/(b.hpMax||b.maxhp||1);let f=r<.25?0:r<.6?.55:1;if((b.burning||0)>.15)f*=.35;return f};
const spd=v=>{if(!v)return 0;if(v.body){const l=v.body.getLinearVelocity();return Math.hypot(l.x,l.y)}return typeof v.speed==='function'?Math.abs(v.speed()):0};
const vGone=v=>!v||v._dead||v.wrecked||(v.maxHp&&v.hp!=null&&v.hp<=0);
const cname=b=>b?(b.name+(b.addr?' i '+b.addr:'')):'?';
const sname=b=>b?(b.ec&&b.ec.short||b.name):'?';
function schedF(s,h){switch(s){case 'farm':return h>=6&&h<21?.9:0;case 'shift':return h>=6&&h<22?.9:.25;case 'cont':return h>=7&&h<19?.9:.65;
 case 'shop':return h>=8&&h<20?.65:0;case 'fuel':return h>=6&&h<23?.6:.2;case 'office':return h>=8&&h<17?.9:.05;default:return 0}}
const resProfile=h=>h<6?.45:h<9?1:h<16?.6:h<23?1.25:.7;
const capOf=(b,it)=>{const ec=b.ec;let c=ec.cap0[it]||0;for(const a of ec.adds)if(alive(a))c+=(a.ec.role.add[it]||0);return c};
const inv=(b,it)=>b.inv[it]||0;
const payFrom=(b,amt)=>{if(b.ec.role.pub)EC.K.cash-=amt;else b.ec.cash-=amt};
const curb=(x,y)=>{const nr=W.nearestRoad(x,y);if(nr.axis==='ns')return{x:nr.x+Math.sign(x-nr.x||1)*3.3,y:clamp(y,2,W.SIZE-2)};return{x:clamp(x,2,W.SIZE-2),y:nr.y+Math.sign(y-nr.y||1)*3.3}};
function nearestOf(list,x,y,f){let best=null,bd=1e18;for(const b of list){if(f&&!f(b))continue;const d=Math.abs(b.x-x)+Math.abs(b.y-y);if(d<bd){bd=d;best=b}}return best}
function routeLen(ax,ay,bx,by){try{const r=W.roadRoute(ax,ay,bx,by);let L=0;for(let i=1;i<r.pts.length;i++)L+=D2(r.pts[i-1].x,r.pts[i-1].y,r.pts[i].x,r.pts[i].y);return{L,pts:r.pts}}catch(e){return{L:Math.abs(bx-ax)+Math.abs(by-ay),pts:[{x:ax,y:ay},{x:bx,y:by}]}}}

/* ---------- oppsett ---------- */
function init(){
 for(const k of Object.keys(EC))delete EC[k];
 Object.assign(EC,{ok:true,acc:0,orderT:2,ships:[],amb:[],fire:[],pol:[],offers:[],mis:null,panel:null,rows:[],heat:0,seenT:-99,arrestT:0,lastWork:-1e9,buyers:{},
  evSeen:new WeakSet(),hitSeen:new WeakMap(),cops:[],rb:null,rbT:20,patT:0,hearse:[],dead:[],shotT:-9,idN:1,fireSpots:[],victims:[],blackT:0,agg:false,blackout:false,offerT:1,emT:0,polT:0,lowFuelWarn:false,fill:null,ramT:0,msg:null,polGone:0,
  H:{cash:0,inc:0,spend:0},K:{cash:60000},bl:[],prodB:[],cons:{},sup:{},outlets:{},pumps:[],shedList:[],rot:0,rotT:0,pop:0,jobs:0});
 for(const it of ITEMS){EC.cons[it]=[];EC.sup[it]=[];EC.outlets[it]=[]}
 const st=EC.st={prodH:{},consH:{},soldH:{},shortH:{},stock:{},price:{},transit:{},delivered:0,lost:0,lostQ:0,trips:0,exportH:{},importH:{},patients:0,fires:0,arrests:0,missions:0,earned:0,
  power:{dem:0,sup:0,del:0,shed:0,ok:true},unemp:0,employed:0,labor:0,trucks:0,tankers:0,H:0,K:0,money:0,prodAcc:{},consAcc:{},soldAcc:{},shortAcc:{},expAcc:{},impAcc:{},day:0};
 for(const it of ITEMS){st.prodH[it]=0;st.consH[it]=0;st.soldH[it]=0;st.shortH[it]=0;st.exportH[it]=0;st.importH[it]=0;st.prodAcc[it]=0;st.consAcc[it]=0;st.soldAcc[it]=0;st.shortAcc[it]=0;st.expAcc[it]=0;st.impAcc[it]=0}
 const rng=E.seed(4711);
 const dup={};
 for(const b of W.buildings){const R=ROLE[b.type]||{};
  const ec=b.ec={role:R,cash:0,cap0:{},tgt:{},res:{},inb:{},price:{},rate:{},pres:new Map(),staff:0,emp:1,wage:R.wage||0,pd:0,adds:[],parent:null,lastPay:0};
  if(R.st)for(const it in R.st){ec.cap0[it]=R.st[it].cap;if(R.st[it].tgt)ec.tgt[it]=R.st[it].tgt}
  if(R.sched&&!R.pub)ec.cash=3000+b.work*250;
  b.power=true;EC.pop+=b.res||0;EC.jobs+=b.work||0;
  // adresse: gate langs veien der bygningen har innkjøring
  const d=b.dock;if(d){if(b.face==='n'||b.face==='s'){const j=Math.round(d.y/W.B);b.addr=STREET_H[clamp(j,0,9)]+' '+(1+Math.round(d.x/6))}else{const i=Math.round(d.x/W.B);b.addr=STREET_V[clamp(i,0,9)]+' '+(1+Math.round(d.y/6))}}
  if(R.sched||R.home)EC.bl.push(b);if(R.prod||R.use)EC.prodB.push(b)}
 for(const b of W.buildings){const R=b.ec.role;if(!R.store)continue;const p=W.buildings.find(o=>o.blk===b.blk&&R.store.includes(o.type));if(p){b.ec.parent=p;p.ec.adds.push(b)}}
 for(const b of W.buildings){const R=b.ec.role;
  if(R.st)for(const it in R.st){const s=R.st[it],cap=capOf(b,it);b.inv[it]=cap*(s.sup?.35+rng()*.3:.5+rng()*.3);
   if(s.sup||s.buf)EC.sup[it].push(b);if(s.tgt){b.ec.tgt[it]=s.tgt*(cap/s.cap);EC.cons[it].push(b)}}
  if(R.sell)for(const it in R.sell)EC.outlets[it].push(b);
  if(R.sched&&R.st){dup[b.type]=(dup[b.type]||0)+1}
  b.ec.short=b.name}
 const tc={};for(const b of W.buildings)tc[b.type]=(tc[b.type]||0)+1;for(const b of W.buildings)if(tc[b.type]>1&&b.addr)b.ec.short=b.name+' i '+b.addr.replace(/ \d+$/,'')
 EC.depots=W.buildings.filter(b=>b.type==='lager');
 EC.hosp=W.buildings.find(b=>b.type==='sykehus');EC.fireSt=W.buildings.find(b=>b.type==='brann');EC.polSt=W.buildings.find(b=>b.type==='politi');
 const spot=t=>W.propSpots.find(s=>s.type===t);EC.ambSpot=spot('ambulanseplass');
 const gar=W.propSpots.filter(s=>s.type==='garasje');EC.fireSpot=EC.fireSt&&nearestOf(gar,EC.fireSt.x,EC.fireSt.y);EC.polSpot=EC.polSt&&nearestOf(gar,EC.polSt.x,EC.polSt.y);
 for(const s of W.propSpots)if(s.type==='pumpe'){const stn=nearestOf(W.buildings.filter(b=>b.type==='bensin'),s.x,s.y);if(stn&&D2(s.x,s.y,stn.x,stn.y)<60)EC.pumps.push({x:s.x,y:s.y,st:stn,spot:s})}
 EC.H.cash=EC.pop*120;EC.labor=EC.pop*.47;
 for(const b of W.buildings)for(const it in b.inv)if(IT[it])b.ec.price[it]=askTarget(b,it);
 EC.M0=moneyTotal();
 grid(0);for(let i=0;i<3;i++)prices(1);
 for(let i=0;i<6;i++)tick(.25);
 W.econ.stats=st;W.econ.jobs=EC.offers;W.econ.ships=EC.ships;W.wanted={level:0,heat:0};
 EC.mmS=0}
function moneyTotal(){let m=EC.H.cash+EC.K.cash;for(const b of EC.bl)m+=b.ec.cash;return m}

/* ---------- priser ---------- */
function askTarget(b,it){const R=b.ec.role,cap=capOf(b,it)||1,fill=inv(b,it)/cap,mk=R.sell&&R.sell[it]?R.sell[it]:(R.st&&R.st[it]&&R.st[it].sup?.85:1);
 let p=IT[it].base*mk*clamp(1.55-1.1*fill,.6,1.7);if(b.ec.cash<0&&!R.pub)p*=1.08;return p}
function prices(dh){const k=1-Math.exp(-dh*1.2);for(const b of EC.bl){if(!b.ec.role.st)continue;for(const it in b.ec.role.st){const t=askTarget(b,it),p=b.ec.price[it]||t;b.ec.price[it]=p+(t-p)*k}}}
function priceOf(b,it){if(!b||!b.ec)return 0;return b.ec.price[it]||askTarget(b,it)}

/* ---------- økonomi-tikk (dh = spilltimer) ---------- */
function tick(dh){if(dh<=0)return;const h=W.clock,st=EC.st,peopleOn=(W.t-EC.lastWork)<W.dayLen/12;
 // 1) bemanning
 let jobsAlive=0;for(const b of EC.bl)if(b.work&&alive(b))jobsAlive+=b.work;EC.laborScale=jobsAlive>0?Math.min(1,EC.labor/jobsAlive):1;
 let employed=0;EC.popK=EC.simPop>50?clamp(EC.pop/EC.simPop,1,3):1;
 for(const b of EC.bl){if(!b.work)continue;const ec=b.ec,R=ec.role;
  if(!alive(b)){ec.staff=0;ec.pres.clear();continue}
  let pres=0;if(ec.pres.size){for(const [p,u] of ec.pres){if(u<W.t||(p&&p._dead))ec.pres.delete(p);else pres++}}
  pres=Math.max(pres,b.workersOn||0);const fb=b.work*schedF(R.sched,h)*ec.emp*EC.laborScale;ec.presN=pres;
  ec.staff=Math.min(b.work,peopleOn?Math.max(pres*EC.popK,fb*.5):fb);employed+=b.work*ec.emp*EC.laborScale}
 st.labor=EC.labor;st.employed=Math.min(EC.labor,employed);st.unemp=EC.labor>0?Math.max(0,1-st.employed/EC.labor):0;
 // 2) strømnett
 grid(dh);
 // 3) produksjon
 for(const b of EC.prodB){const ec=b.ec,R=ec.role;ec.eff=0;
  if(R.use){if(!alive(b))continue;for(const it in R.use){const q=Math.min(inv(b,it),R.use[it]*dh*(b.work?ec.staff/b.work:1)/.9);b.inv[it]-=q;st.consAcc[it]+=q}}
  if(!R.prod)continue;
  let eff=b.work?ec.staff/b.work/.9:1;eff=Math.min(1,eff)*hpF(b);if(!b.power)eff*=(R.noP||0);if(eff<=0){for(const it in R.prod.out)ec.rate[it]=(ec.rate[it]||0)*Math.exp(-dh);continue}
  let k=eff*dh;
  if(R.prod.in)for(const it in R.prod.in)k=Math.min(k,inv(b,it)/R.prod.in[it]);
  for(const it in R.prod.out)k=Math.min(k,Math.max(0,capOf(b,it)-inv(b,it))/R.prod.out[it]);
  k=Math.max(0,k);ec.eff=k/dh;
  if(R.prod.in)for(const it in R.prod.in){const q=R.prod.in[it]*k;b.inv[it]=Math.max(0,inv(b,it)-q);st.consAcc[it]+=q}
  for(const it in R.prod.out){const q=R.prod.out[it]*k;b.inv[it]=inv(b,it)+q;st.prodAcc[it]+=q;ec.rate[it]=(ec.rate[it]||0)+(q/dh-(ec.rate[it]||0))*(1-Math.exp(-dh*.8));
   if(R.crude){ec.cash-=q*R.crude}}}
 // 4) lønn (abstrakt del – personer som melder seg via work() får lønn der)
 let wages=0;
 for(const b of EC.bl){if(!b.work)continue;const ec=b.ec,abs=Math.max(0,ec.staff-(ec.presN||0)),w=abs*ec.wage*dh;if(w<=0)continue;payFrom(b,w);wages+=w}
 EC.H.cash+=wages*.75;EC.K.cash+=wages*.25;EC.H.inc+=(wages*.75/dh-EC.H.inc)*(1-Math.exp(-dh*.3));
 // 5) strømregning
 const plants=W.buildings.filter(b=>b.type==='kraftverk'&&alive(b)&&b.ec.out>0);
 let bill=0;
 for(const b of EC.bl){if(!b.power||!b.ec.pd)continue;const R=b.ec.role,cat=R.home?'home':R.pub||R.cat==='crit'?'pub':(R.cat==='ind'||R.cat==='heavy')?'ind':'com',c=b.ec.pd*dh*TARIFF[cat];
  if(R.home)EC.H.cash-=c;else payFrom(b,c);bill+=c}
 if(plants.length){const tot=plants.reduce((a,p)=>a+p.ec.out,0);for(const p of plants)p.ec.cash+=bill*p.ec.out/tot}else EC.K.cash+=bill;
 // 6) husholdningenes forbruk
 consume(dh);
 // 7) priser, eksport/import, finans
 prices(dh);trade(dh);finance(dh);
 // 8) statistikk
 const a=1-Math.exp(-dh*.5);
 for(const it of ITEMS){st.prodH[it]+=(st.prodAcc[it]/dh-st.prodH[it])*a;st.consH[it]+=(st.consAcc[it]/dh-st.consH[it])*a;st.soldH[it]+=(st.soldAcc[it]/dh-st.soldH[it])*a;st.shortH[it]+=(st.shortAcc[it]/dh-st.shortH[it])*a;
  st.exportH[it]+=(st.expAcc[it]/dh-st.exportH[it])*a;st.importH[it]+=(st.impAcc[it]/dh-st.importH[it])*a;
  st.prodAcc[it]=st.consAcc[it]=st.soldAcc[it]=st.shortAcc[it]=st.expAcc[it]=st.impAcc[it]=0;
  let s=0,ps=0,pn=0;for(const b of W.buildings){if(b.inv[it]){s+=b.inv[it]}}st.stock[it]=s;
  const L=EC.outlets[it].length?EC.outlets[it]:EC.sup[it];for(const b of L)if(alive(b)){ps+=priceOf(b,it);pn++}st.price[it]=pn?ps/pn:IT[it].base;st.transit[it]=0}
 for(const s of EC.ships)if(!s.done)st.transit[s.it]+=s.loaded||0;
 if(EC.mis&&EC.mis.kind==='lev'&&EC.mis.loaded)st.transit[EC.mis.it]+=EC.mis.loaded;
 st.H=EC.H.cash;st.K=EC.K.cash;st.money=moneyTotal();
 for(const it in EC.buyers)for(const [p,t] of EC.buyers[it])if(W.t-t>W.dayLen||(p&&p._dead))EC.buyers[it].delete(p);
 // vedlikehold: skadede (ikke ødelagte, ikke brennende) bygninger repareres sakte
 for(const b of W.buildings){if(!alive(b)||(b.burning||0)>0)continue;const m=b.hpMax||b.maxhp;if(b.hp<m){const r=Math.min(m-b.hp,m*.015*dh);b.hp+=r;if(b.ec.role.sched&&!b.ec.role.pub)b.ec.cash-=r*.5}}}

function grid(dh){const h=W.clock,st=EC.st;let dem=0;
 for(const b of W.buildings){const ec=b.ec,R=ec.role;if(!alive(b)||!R.mw){ec.pd=0;continue}
  let d=R.mw;if(R.home)d*=resProfile(h);else if(b.work)d*=.25+.75*Math.min(1,ec.staff/b.work);ec.pd=d;if(!R.backup)dem+=d}
 let sup=0,base=0;const plants=W.buildings.filter(b=>b.type==='kraftverk');
 for(const p of plants){const P=p.ec.role.plant,f=hpF(p)*(0.6+0.4*Math.min(1,p.work?p.ec.staff/p.work/.9:1)),fuel=inv(p,'drivstoff')>5;p.ec.cap=(P.base+(fuel?P.mw-P.base:0))*f;p.ec.base=P.base*f;sup+=p.ec.cap;base+=p.ec.base}
 if(sup<dem*.3){EC.blackT+=dh}else EC.blackT=Math.max(0,EC.blackT-dh*2);
 EC.agg=EC.blackT>2;if(EC.agg)sup+=8;
 // utkobling
 for(const b of W.buildings)b.power=true;let shed=0;
 if(sup<dem){EC.rotT+=dh;if(EC.rotT>2){EC.rotT=0;EC.rot++}
  if(!EC.shedList.length)EC.shedList=EC.bl.filter(b=>b.ec.role.mw&&!b.ec.role.backup);
  const L=EC.shedList,nb=W.blocks.length;
  const order=L.slice().sort((a,b)=>{const ca=SHED.indexOf(a.ec.role.cat),cb=SHED.indexOf(b.ec.role.cat);if(ca!==cb)return ca-cb;if(a.ec.role.cat==='res')return((a.blk.idx+EC.rot*7)%nb)-((b.blk.idx+EC.rot*7)%nb);return 0});
  let rem=dem;for(const b of order){if(rem<=sup)break;if(!b.ec.pd)continue;b.power=false;rem-=b.ec.pd;shed++}
  dem=Math.max(0,dem);}
 let del=0;for(const b of W.buildings){const R=b.ec.role;if(!R.mw){const p=b.ec.parent;b.power=p?p.power:sup>0.5;if(b.type==='kraftverk')b.power=alive(b)}if(b.power&&b.ec.pd&&!R.backup)del+=b.ec.pd;if(!alive(b))b.power=false}
 if(EC.hosp&&alive(EC.hosp)){EC.hosp.power=true;EC.hosp.ec.backup=sup<dem}
 // fordel levert effekt på kraftverkene; drivstoff brukes for produksjon over grunnlasten (vannkraft)
 let capT=0;for(const p of plants)capT+=p.ec.cap;const delP=Math.min(del,capT);
 for(const p of plants){p.ec.out=capT>0?delP*p.ec.cap/capT:0;if(dh>0){const q=Math.min(inv(p,'drivstoff'),Math.max(0,p.ec.out-p.ec.base)*p.ec.role.plant.lpm*dh);p.inv.drivstoff=inv(p,'drivstoff')-q;st.consAcc.drivstoff+=q}}
 // per kvartal: har gatelysene strøm?
 EC.blkPow=EC.blkPow||[];for(const k of W.blocks){EC.blkPow[k.idx]=0}const cnt=[];
 for(const b of W.buildings){const i=b.blk.idx;cnt[i]=(cnt[i]||0)+1;if(b.power)EC.blkPow[i]++}
 for(const k of W.blocks)EC.blkPow[k.idx]=cnt[k.idx]?EC.blkPow[k.idx]/cnt[k.idx]>=.5:sup>0.5;
 const P=st.power;P.dem=dem;P.sup=sup;P.del=del;P.shed=shed;P.agg=EC.agg;
 const black=sup<dem*.3;P.ok=shed===0;P.black=black;
 if(dh>0){if(black&&!EC.blackout){W.toast('STRØMBRUDD i byen!','#ff6a5a');W.sfx.play('alarm',W.player.x,W.player.y)}
  else if(!black&&EC.blackout)W.toast(EC.agg?'Nødaggregat gir delvis strøm':'Strømmen er tilbake','#9fe0ff');
  if(shed&&!EC.shedMsg&&!black){W.toast('Effektmangel – utkobling av '+shed+' bygg','#ffd166')}EC.shedMsg=shed>0}
 EC.blackout=black}

function consume(dh){const h=W.clock,st=EC.st,w=(h>=8&&h<20)?1:.15,frac=w/13.8*dh;
 const eq=Math.max(1,EC.H.inc/.08),el=clamp(Math.sqrt(Math.max(0,EC.H.cash)/eq),.5,1.3);
 const budget=Math.max(0,EC.H.cash)*.08*dh;let spent=0;
 if(W.peopleStats&&(EC.psT==null||W.t-EC.psT>20)){EC.psT=W.t;try{EC.simPop=+W.peopleStats().pop||0}catch(e){EC.simPop=0}}
 for(const it in PERCAP){const bm=EC.buyers[it],popAbs=Math.max(0,EC.pop-(bm&&bm.size>=20?Math.max(EC.simPop||0,bm.size*1.2):0));let q=PERCAP[it]*popAbs*frac*el;if(q<=0)continue;
  for(let pass=0;pass<2&&q>1e-6;pass++){let W2=0;const L=[];
   for(const b of EC.outlets[it]){if(!alive(b)||b.ec.staff<.05||inv(b,it)<=.01)continue;if(it==='drivstoff'&&!b.power)continue;const wt=b.ec.role.w[it]*(b.power?1:.5);L.push([b,wt]);W2+=wt}
   if(!W2)break;let left=0;
   for(const [b,wt] of L){const want=q*wt/W2,got=Math.min(want,inv(b,it));left+=want-got;b.inv[it]-=got;const kr=got*priceOf(b,it);b.ec.cash+=kr;spent+=kr;st.soldAcc[it]+=got;st.consAcc[it]+=got}
   q=left}
  if(q>1e-6&&w>=1)st.shortAcc[it]+=q}
 EC.H.cash-=spent;
 // resten av budsjettet går til tjenester (kontor, bank, kafé, butikk)
 const svc=Math.max(0,budget-spent);if(svc>0){let tw=0;const L=[];for(const b of EC.bl){const R=b.ec.role;if(!(R.svc||R.sell)||!alive(b)||b.ec.staff<.05)continue;const wt=b.work*(R.svc?1:.35);L.push([b,wt]);tw+=wt}
  if(tw>0){for(const [b,wt] of L)b.ec.cash+=svc*wt/tw;EC.H.cash-=svc;spent+=svc}}
 EC.H.spend+=(spent/dh-EC.H.spend)*(1-Math.exp(-dh*.3))}

function trade(dh){const st=EC.st;
 for(const it of ITEMS){let avail=0;for(const b of EC.sup[it])if(alive(b)&&!b.ec.role.st[it].buf)avail+=Math.max(0,inv(b,it)-(b.ec.res[it]||0));
  for(const b of EC.sup[it]){if(!alive(b)||b.ec.role.st[it].buf)continue;const cap=capOf(b,it);if(inv(b,it)>cap*.8){const q=cap*.1*dh;b.inv[it]-=q;b.ec.cash+=q*IT[it].base*.7;st.expAcc[it]+=q}}
  if(avail<IT[it].min*2)for(const b of EC.cons[it]){if(!alive(b)||b.ec.role.st[it].buf)continue;const cap=capOf(b,it);if(inv(b,it)+(b.ec.inb[it]||0)<cap*.12){const q=cap*.04*dh;b.inv[it]+=q;payFrom(b,q*IT[it].base*1.5);st.impAcc[it]+=q}}}
 // lager kan ikke inneholde mer enn kapasiteten (ødelagte tanker = tapt drivstoff)
 for(const b of W.buildings){for(const it in b.inv){if(!IT[it])continue;if(b.inv[it]<0)b.inv[it]=0;const c=b.ec.cap0?capOf(b,it):1e9;if(b.inv[it]>c)b.inv[it]=c}}}

function finance(dh){const K=EC.K;
 for(const b of EC.bl){const ec=b.ec,R=ec.role;if(R.pub||R.home||!R.sched)continue;let iv=0;if(R.st)for(const it in R.st)iv+=capOf(b,it)*IT[it].base*.5;const cap=4000+b.work*300+iv*.05,lim=2000+b.work*500+iv*.5;
  if(ec.cash>cap){const d=(ec.cash-cap)*Math.min(1,.25*dh);ec.cash-=d;EC.H.cash+=d}
  if(ec.cash<-lim){ec.emp=Math.max(.5,ec.emp-.1*dh)}else if(ec.cash>0)ec.emp=Math.min(1,ec.emp+.05*dh)}
 if(K.cash>200000){const d=(K.cash-200000)*Math.min(1,.2*dh);K.cash-=d;EC.H.cash+=d}
 const M=moneyTotal();if(M<EC.M0*.75)K.cash+=(EC.M0*.75-M)*Math.min(1,.15*dh);else if(M>EC.M0*1.4){const d=(M-EC.M0*1.4)*Math.min(1,.15*dh),h=Math.min(EC.H.cash,d);EC.H.cash-=h;if(K.cash>0)K.cash-=Math.min(K.cash,d-h)}
 if(EC.H.cash<0){K.cash+=EC.H.cash;EC.H.cash=0}}

/* ---------- logistikk ---------- */
function bufSurplus(it){for(const b of EC.sup[it])if(alive(b)&&!b.ec.role.st[it].buf&&inv(b,it)>capOf(b,it)*.55)return true;return false}
function availOf(b,it){return Math.max(0,inv(b,it)-(b.ec.res[it]||0))}
function needList(){const out=[];
 for(const it of ITEMS)for(const b of EC.cons[it]){if(!alive(b))continue;const s=b.ec.role.st[it],have=inv(b,it)+(b.ec.inb[it]||0),tgt=b.ec.tgt[it],need=tgt-have;
  if(need<IT[it].min)continue;if(s.buf&&!bufSurplus(it))continue;out.push({b,it,need,urg:(1-have/tgt)*(s.buf?.5:1)})}
 out.sort((a,b)=>b.urg-a.urg);return out}
function bestSupplier(it,to,minQ){let best=null,bs=1e18;const tb=to.ec.role.st[it].buf;
 for(const b of EC.sup[it]){if(b===to||!alive(b))continue;const fb=b.ec.role.st[it].buf;if(fb&&tb)continue;const av=availOf(b,it)-(fb?b.ec.tgt[it]*.3:0);if(av<(minQ||IT[it].min))continue;
  const sc=Math.abs(b.x-to.x)+Math.abs(b.y-to.y)-av/IT[it].lot*20;if(sc<bs){bs=sc;best=b}}return best}
function scanOrders(){const act=EC.ships.filter(s=>!s.done).length;if(act>=MAXSHIP)return;let n=act;
 for(const c of needList()){if(n>=MAXSHIP)break;const f=bestSupplier(c.it,c.b);if(!f)continue;const q=Math.min(IT[c.it].lot,c.need,availOf(f,c.it));if(q<IT[c.it].min)continue;newShip(c.it,f,c.b,q);n++}}
function newShip(it,from,to,qty){const dep=nearestOf(EC.depots,from.x,from.y,alive)||from;
 const s={id:EC.idN++,it,qty,from,to,dep,st:'spawn',t:0,T:W.t,loaded:0,veh:null,abs:false,stuck:0,chk:0,lastD:1e9,hold:0,opts:{econ:'truck',speed:12.5}};
 from.ec.res[it]=(from.ec.res[it]||0)+qty;to.ec.inb[it]=(to.ec.inb[it]||0)+qty;EC.ships.push(s);EC.st.trips++;
 if(!W.spawnVehicle)toAbstract(s);return s}
function toAbstract(s){s.abs=true;if(s.veh&&!vGone(s.veh)&&s.veh.driver!=='player')kill(s.veh);
 const v=s.veh,sx=v?v.x:s.dep.dock.x,sy=v?v.y:s.dep.dock.y;s.veh=null;
 if(s.st==='spawn'||s.st==='go_pick'){const r1=routeLen(sx,sy,s.from.dock.x,s.from.dock.y),r2=routeLen(s.from.dock.x,s.from.dock.y,s.to.dock.x,s.to.dock.y);s.legs=[r1,r2];s.st='go_pick'}
 else if(s.st==='go_drop'){s.legs=[null,routeLen(sx,sy,s.to.dock.x,s.to.dock.y)]}
 else s.legs=s.legs||[null,null];s.t=0}
function giveUp(s){const v=s.veh;if(!W.inView(v.x,v.y,20)){toAbstract(s);return}if(s.stuck<140)return;
 v.abandoned=true;v.driver=null;v.ai=null;if(v.ctrl){v.ctrl.throttle=0;v.ctrl.hand=true}if(v.cargo&&!v.cargo.mission)v.cargo=null;s.veh=null;toAbstractFrom(s,v)}
function toAbstractFrom(s,v){s.abs=true;const sx=v.x,sy=v.y;if(s.st==='go_pick'){s.legs=[routeLen(sx,sy,s.from.dock.x,s.from.dock.y),routeLen(s.from.dock.x,s.from.dock.y,s.to.dock.x,s.to.dock.y)]}else{s.st='go_drop';s.legs=[null,routeLen(sx,sy,s.to.dock.x,s.to.dock.y)]}s.t=0}
function kill(v){if(!v||v._dead)return;if(v.driver!=='player')W.remove(v)}
function spawnV(type,x,y,a,opts){if(!W.spawnVehicle)return null;if(W.near(x,y,5.5,['car']).length)return null;
 for(const s of EC.spawnedNow||[])if(D2(s.x,s.y,x,y)<6)return null;
 let v=null;try{v=W.spawnVehicle(type,x,y,a,Object.assign({ai:true},opts||{}))}catch(e){console.warn('økonomi: spawnVehicle feilet',e);v=null}
 if(!v)return null;if(v.driver==null)v.driver='ai';v.econ=opts&&opts.econ||true;v.persistent=true;v.noDespawn=true;v.keep=true;if(!v.mapCol)v.mapCol=opts&&opts.mapCol||null;ensureFuel(v);
 (EC.spawnedNow=EC.spawnedNow||[]).push({x,y});return v}
function drive(v,x,y,opts){if(v&&typeof v.goTo==='function'){try{v.goTo(x,y,opts||{})}catch(e){console.warn('økonomi: goTo feilet',e)}}}
function halt(v){if(v&&typeof v.stop==='function'){try{v.stop()}catch(e){}}else if(v&&v.ctrl){v.ctrl.throttle=0;v.ctrl.brake=1}}
function teleport(v,x,y,a){if(!v||!v.body)return false;if(W.near(x,y,4.5,['car']).some(o=>o!==v))return false;try{v.body.setTransform(PL.Vec2(x,y),a==null?v.body.getAngle():a);v.body.setLinearVelocity(PL.Vec2(0,0));v.body.setAngularVelocity(0);v.x=x;v.y=y;return true}catch(e){return false}}
/* felles navigasjon med «sitter fast»-håndtering. Returnerer true ved ankomst. */
function nav(u,x,y,r,dt,a){const v=u.veh;if(u.tx!==x||u.ty!==y){u.tx=x;u.ty=y;drive(v,x,y,u.opts);u.stuck=0;u.chk=0;u.lastD=1e9}
 const d=D2(v.x,v.y,x,y);if(d<r&&spd(v)<2.5)return true;
 u.chk+=dt;if(u.chk>=4){u.chk=0;if(d>u.lastD-2.5)u.stuck+=4;else u.stuck=Math.max(0,u.stuck-4);u.lastD=d;
  if(u.stuck>=16&&u.stuck<28)drive(v,x,y,u.opts);
  else if(u.stuck>=(u.stuckTp||28)&&!W.inView(v.x,v.y,15)&&!W.inView(x,y,15)){if(teleport(v,x,y,a)){u.stuck=0;u.lastD=1e9;drive(v,x,y,u.opts)}}}
 return false}
function lostNear(s){return D2(W.player.x,W.player.y,s.veh?s.veh.x:s.from.x,s.veh?s.veh.y:s.from.y)<160}
function failShip(s,why){if(s.done)return;s.done=true;const f=s.from.ec,t=s.to.ec;
 if(!s.loaded)f.res[s.it]=Math.max(0,(f.res[s.it]||0)-s.qty);t.inb[s.it]=Math.max(0,(t.inb[s.it]||0)-s.qty);
 if(s.loaded&&why==='wreck'){EC.st.lost++;EC.st.lostQ++;if(lostNear(s))W.toast((s.it==='drivstoff'?'Tankbil':'Lastebil')+' ødelagt – '+fq(s.it,s.loaded)+' '+s.it+' gikk tapt','#ff9a7a')}
 if(why==='hijack'&&s.veh){s.veh.cargo=s.loaded?cargoObj(s.veh,s.it,s.loaded,{stolen:true}):null}}
function deliver(s){const it=s.it,q=s.loaded,to=s.to;const c=capOf(to,it);to.inv[it]=Math.min(c,inv(to,it)+q);to.ec.inb[it]=Math.max(0,(to.ec.inb[it]||0)-s.qty);
 const kr=q*priceOf(s.from,it)*(s.from.ec.role.st[it].buf?1:1);payFrom(to,kr);s.from.ec.cash+=kr;
 const fee=40+D2(s.from.x,s.from.y,to.x,to.y)*.25+q*IT[it].base*.02;payFrom(to,fee);if(s.dep&&s.dep.ec)s.dep.ec.cash+=fee;
 EC.st.delivered++;}
function takeGoods(s){const f=s.from,it=s.it;f.ec.res[it]=Math.max(0,(f.ec.res[it]||0)-s.qty);const q=Math.min(s.qty,inv(f,it));f.inv[it]=inv(f,it)-q;s.loaded=q;
 if(q<=0){failShip(s,'empty');return false}return true}
const CK={'stål':220,malm:180,korn:60,mat:40,varer:45,drivstoff:85};
function cargoObj(v,it,q,extra){const base=v&&v.spec&&v.spec.mass||1500,kg=Math.min(base*1.5,q*IT[it].kg);return Object.assign({item:it,qty:Math.round(kg/(CK[it]||50)*10)/10,amount:q,unit:IT[it].u,kg},extra||{})}
function setMass(v,it,q){if(v&&v.spec)return;if(!v||!v.body)return;try{const md={mass:0,center:PL.Vec2(0,0),I:0};v.body.getMassData(md);if(v._m0==null){v._m0=md.mass;v._I0=md.I}
 const add=Math.min(v._m0*1.5,q*IT[it].kg*.5),m=v._m0+add;v.body.setMassData({mass:m,center:md.center,I:v._I0*m/v._m0})}catch(e){}}
function resetMass(v){if(!v||!v.body||v._m0==null||v.spec)return;try{const md={mass:0,center:PL.Vec2(0,0),I:0};v.body.getMassData(md);v.body.setMassData({mass:v._m0,center:md.center,I:v._I0})}catch(e){}}
function laneA(b){return{n:0,s:Math.PI,w:-Math.PI/2,e:Math.PI/2}[b.face]||0}
function shipReturn(s,dt){const v=s.veh,P=W.player;if(vGone(v)||v.driver==='player'){s.veh=null;return}
 const far=!W.inView(v.x,v.y,12)&&D2(v.x,v.y,P.x,P.y)>70,d=s.dep.dock;if(far||s.t>90||nav(s,d.x,d.y,10,dt,laneA(s.dep))){kill(v);s.veh=null}}
function updShips(dt){
 for(const s of EC.ships){s.t+=dt;
  if(s.done){if(s.veh)shipReturn(s,dt);continue}
  if(!alive(s.to)||(!alive(s.from)&&!s.loaded)){failShip(s,'dead');s.t=0;s.tx=null;continue}
  if(s.abs){const L=s.legs;
   if(s.st==='go_pick'){if(s.t>=(L[0]?L[0].L:0)/11){s.st='load';s.t=0}}
   else if(s.st==='load'){if(s.t>=LOADT){if(!takeGoods(s))continue;s.st='go_drop';s.t=0;if(!L[1])L[1]=routeLen(s.from.dock.x,s.from.dock.y,s.to.dock.x,s.to.dock.y)}}
   else if(s.st==='go_drop'){if(s.t>=L[1].L/11){s.st='unload';s.t=0}}
   else if(s.st==='unload'){if(s.t>=LOADT){deliver(s);s.done=true}}
   else s.done=true;continue}
  const v=s.veh;
  if(s.st==='spawn'){const d=s.dep.dock,nv=spawnV(s.it==='drivstoff'?'tankbil':'lastebil',d.x,d.y,laneA(s.dep),{econ:'truck',mapCol:'#d9b36c'});
   if(nv){s.veh=nv;nv.cargo=null;s.st='go_pick';s.t=0}else if(s.t>8)toAbstract(s);continue}
  if(vGone(v)){failShip(s,'wreck');s.veh=null;continue}
  if(v.driver==='player'){failShip(s,'hijack');s.veh=null;continue}
  if(!v.driver){s.nod=(s.nod||0)+dt;if(s.nod>3){failShip(s,'hijack');s.veh=null;continue}}else s.nod=0;
  if(s.st==='go_pick'){if(nav(s,s.from.dock.x,s.from.dock.y,7,dt,laneA(s.from))){halt(v);s.st='load';s.hold=0}else if(s.stuck>=80)giveUp(s)}
  else if(s.st==='load'){halt(v);s.hold+=dt;if(s.hold>=LOADT+s.qty/IT[s.it].lot*3){if(!takeGoods(s))continue;v.cargo=cargoObj(v,s.it,s.loaded);setMass(v,s.it,s.loaded);s.st='go_drop';s.tx=null}}
  else if(s.st==='go_drop'){if(nav(s,s.to.dock.x,s.to.dock.y,7,dt,laneA(s.to))){halt(v);s.st='unload';s.hold=0}else if(s.stuck>=80)giveUp(s)}
  else if(s.st==='unload'){halt(v);s.hold+=dt;if(s.hold>=LOADT+s.loaded/IT[s.it].lot*3){deliver(s);v.cargo=null;resetMass(v);s.done=true;s.st='return';s.t=0;s.tx=null}}}
 for(let i=EC.ships.length-1;i>=0;i--){const s=EC.ships[i];if(s.done&&!s.veh)EC.ships.splice(i,1)}
 let tr=0,tk=0;for(const s of EC.ships)if(s.veh||(s.abs&&!s.done)){tr++;if(s.it==='drivstoff')tk++}EC.st.trucks=tr;EC.st.tankers=tk}
function absPos(s){if(!s.abs||!s.legs)return null;let leg,dist;if(s.st==='go_pick'){leg=s.legs[0];dist=s.t*11}else if(s.st==='go_drop'){leg=s.legs[1];dist=s.t*11}else if(s.st==='load'){return{x:s.from.dock.x,y:s.from.dock.y,a:laneA(s.from)}}else if(s.st==='unload'){return{x:s.to.dock.x,y:s.to.dock.y,a:laneA(s.to)}}else return null;
 if(!leg)return null;const p=leg.pts;for(let i=1;i<p.length;i++){const l=D2(p[i-1].x,p[i-1].y,p[i].x,p[i].y);if(dist<=l||i===p.length-1){const u=l?Math.min(1,dist/l):1;return{x:p[i-1].x+(p[i].x-p[i-1].x)*u,y:p[i-1].y+(p[i].y-p[i-1].y)*u,a:Math.atan2(p[i].y-p[i-1].y,p[i].x-p[i-1].x)}}dist-=l}return null}

/* ---------- drivstoff ---------- */
function ensureFuel(v){if(!v)return;if(typeof v.maxFuel!=='number'||!(v.maxFuel>0))v.maxFuel=FUELCAP[v.type]||60;if(typeof v.fuel!=='number'||isNaN(v.fuel)){v.fuel=v.maxFuel*(v===W.player.veh&&!EC.startFuel?.62:(.35+Math.random()*.55));if(v===W.player.veh)EC.startFuel=true}}
function updFuel(dt){const P=W.player,v=P.mode==='car'?P.veh:null;if(!v)return;ensureFuel(v);
 if(!W.vehFuel&&!v.fuelManaged&&!v.spec){const c=v.ctrl||{},thr=Math.max(0,c.throttle||0),sp=spd(v),r=(.0025+.12*thr*(.35+.65*Math.min(1,sp/30)))*(FUELUSE[v.type]||1)*(v.maxFuel/60)*(60/(FUELCAP[v.type]||60));v.fuel=Math.max(0,v.fuel-r*dt)}
 const fr=v.fuel/v.maxFuel;if(fr<.15&&!EC.lowFuelWarn){EC.lowFuelWarn=true;W.toast('Lite drivstoff – finn en bensinstasjon','#ffb347')}if(fr>.3)EC.lowFuelWarn=false;
 if(v.fuel<=0&&!EC.emptyWarn){EC.emptyWarn=true;W.toast('Tom tank!','#ff6a5a')}if(v.fuel>1)EC.emptyWarn=false}
function pumpBroken(p){const L=W.near(p.x,p.y,1.6,['prop']);for(const o of L){if((o.type||'').indexOf('pump')>=0&&(o.broken||o.destroyed||o.exploded||o.dead))return true}return false}
function finishFill(){const F=EC.fill,P=W.player;if(F&&F.l>.2){W.toast('Fylte '+F.l.toFixed(1).replace('.',',')+' L for '+fmt(F.kr)+' kr','#7dffb0');W.sfx.play('cash',P.x,P.y)}EC.fill=null}
function updPumps(dt){const P=W.player,v=curVeh();let at=null;
 if(v)for(const p of EC.pumps)if(D2(v.x,v.y,p.x,p.y)<PUMP_R){at=p;break}
 let why=null;
 if(!at||spd(v)>.8)why='-';else if(v.fuel>=v.maxFuel-.05)why='Tanken er full';
 else{const stn=at.st;if(!alive(stn))why='Stasjonen er ødelagt';else if(!stn.power)why='Pumpene er strømløse';else if(inv(stn,'drivstoff')<1)why='Stasjonen er tom for drivstoff';else if(pumpBroken(at))why='Pumpa er ødelagt';else if(P.money<1)why='Du har ikke penger'}
 if(why){finishFill();if(why!=='-')EC.pumpMsg={t:W.t,s:why};return}
 const stn=at.st,pr=priceOf(stn,'drivstoff');let l=Math.max(0,Math.min(7*dt,v.maxFuel-v.fuel,inv(stn,'drivstoff'),P.money/pr));
 v.fuel+=l;stn.inv.drivstoff-=l;const kr=l*pr;P.money-=kr;stn.ec.cash+=kr;EC.st.soldAcc.drivstoff+=l;
 if(!EC.fill)EC.fill={l:0,kr:0,st:stn,pr,ct:0};const F=EC.fill;F.l+=l;F.kr+=kr;F.pr=pr;F.ct+=dt;if(F.ct>.3){F.ct=0;W.sfx.play('click',v.x,v.y)}EC.pumpMsg=null}

/* ---------- ettersøkt-nivå og politi ---------- */
const lvl=()=>EC.heat<1?0:Math.min(5,Math.floor(EC.heat));
function isPlayerEnt(e){const P=W.player;return !!e&&(e==='player'||e===P.veh||e===P.ped||e.driver==='player'||e.player===true)}
function witnessed(x,y){for(const u of EC.pol)if(u.veh&&!vGone(u.veh)&&D2(u.veh.x,u.veh.y,x,y)<80)return true;
 if(W.spawnPerson){const L=W.near(x,y,35,['person']);for(const p of L)if(!p.player&&!p.injured&&p!==W.player.ped)return true;return false}
 return Math.random()<.6}
function addHeat(a,why,x,y,needWit){if(x==null){x=W.player.x;y=W.player.y}if(needWit&&!witnessed(x,y))return false;const L0=lvl();EC.heat=Math.min(5.99,EC.heat+a);EC.crimeT=W.t;EC.lastSeenX=W.player.x;EC.lastSeenY=W.player.y;EC.seenT=W.t;
 const L1=lvl();if(L1>L0){W.toast('Ettersøkt '+'★'.repeat(L1)+(why?' – '+why:''),'#ff7a7a');W.sfx.play('alarm',x,y);EC.starFlash=1}W.wanted.level=L1;W.wanted.heat=EC.heat;return true}
function crimeHit(victim,x,y,why){if(victim){const t=EC.hitSeen.get(victim);if(t!=null&&W.t-t<4)return;EC.hitSeen.set(victim,W.t)}const lab={skutt:'skyting',brann:'brannstiftelse',eksplosjon:'eksplosjon','slått ned':'vold'}[why]||'påkjørsel';addHeat(lvl()>=1?.7:1.05,lab,x,y,true)}
function los(ax,ay,bx,by){const d=D2(ax,ay,bx,by),n=Math.ceil(d/6);for(let i=1;i<n;i++){const u=i/n;if(W.buildingAt(ax+(bx-ax)*u,ay+(by-ay)*u,0))return false}return true}
function roadPointRing(cx,cy,r0,r1,toward){for(let tries=0;tries<16;tries++){const n=W.nodes[Math.floor(Math.random()*W.nodes.length)],d=D2(n.x,n.y,cx,cy);if(d<r0||d>r1)continue;let nb=W.nodes[W.pick(n.nb)];if(toward){for(const id of n.nb){const o=W.nodes[id];if(D2(o.x,o.y,cx,cy)<D2(nb.x,nb.y,cx,cy))nb=o}}const dx=nb.x-n.x,dy=nb.y-n.y,l=Math.hypot(dx,dy),ux=dx/l,uy=dy/l,x=n.x+ux*24-uy*W.LANE,y=n.y+uy*24+ux*W.LANE;if(W.inView(x,y,12))continue;return{x,y,a:Math.atan2(uy,ux)}}return null}
function updPolice(dt){const P=W.player;if(P.downT!=null&&EC.heat>0){EC.heat=0;EC.arrestT=0}const L=lvl();W.wanted.level=L;W.wanted.heat=EC.heat;
 // sett av spillere?
 EC.polT-=dt;if(EC.polT<=0){EC.polT=.5;let seen=false;for(const u of EC.pol){const v=u.veh;if(!v||vGone(v))continue;const d=D2(v.x,v.y,P.x,P.y);if(d<70&&(d<18||los(v.x,v.y,P.x,P.y))){seen=true;break}}
  EC.seen=seen;if(seen){EC.seenT=W.t;EC.lastSeenX=P.x;EC.lastSeenY=P.y}}
 if(L>0||EC.heat>0){const unseen=W.t-EC.seenT;if(!EC.seen&&unseen>12)EC.heat=Math.max(0,EC.heat-dt*(unseen>30?.06:.04))}
 if(L===0&&EC.heat<1&&EC.heat>0&&!EC.seen)EC.heat=Math.max(0,EC.heat-dt*.05);
 if(EC.starFlash>0)EC.starFlash=Math.max(0,EC.starFlash-dt);
 // patruljer
 const want=[0,1,2,4,6,8][L];let active=EC.pol.filter(u=>u.st!=='home').length;
 EC.polSpawnT=(EC.polSpawnT||0)-dt;
 if(W.spawnVehicle&&active<want&&EC.polSpawnT<=0&&EC.pol.length<MAXPOL+2){EC.polSpawnT=1.6;let pt=null;
  if(!pt)pt=roadPointRing(P.x,P.y,70,140,true);
  if(pt){const v=spawnV('politibil',pt.x,pt.y,pt.a,{econ:'police',mapCol:'#5a8cff'});if(v){v.siren=true;EC.pol.push({veh:v,role:EC.pol.length%4,st:'chase',t:0,rt:0,opts:{econ:'police',chase:true,siren:true,keepSiren:true,urgent:true,speed:30,tol:4}})}}}
 let excess=active-want;
 for(let i=EC.pol.length-1;i>=0;i--){const u=EC.pol[i],v=u.veh;u.t+=dt;
  if(vGone(v)||v.driver==='player'||!v.driver&&u.t>2){if(v&&!vGone(v)&&v.driver!=='player'){}EC.pol.splice(i,1);continue}
  if(u.st!=='home'&&excess>0){u.st='home';excess--;u.tx=null;u.direct=false}
  if(u.st==='home'){v.siren=false;const far=!W.inView(v.x,v.y,12)&&D2(v.x,v.y,P.x,P.y)>45;const hd=EC.polSt?EC.polSt.dock:null;
   if(far||u.t>70||!hd||nav(u,hd.x,hd.y,10,dt,laneA(EC.polSt))){kill(v);EC.pol.splice(i,1)}continue}
  if(u.st==='drop'){halt(v);if(L<2||W.t-u.dropT>40||D2(v.x,v.y,P.x,P.y)>70||P.mode==='car'&&D2(v.x,v.y,P.x,P.y)>30){u.st='chase';u.gx=null;u.coolT=W.t+25}continue}
  if(L>=2&&u.st==='chase'&&!(u.coolT>W.t)&&W.spawnPerson&&P.mode==='foot'&&EC.cops.length<MAXCOP){const dd=D2(v.x,v.y,P.x,P.y);if(dd<20+spd(v)*1.3||dd<30&&los(v.x,v.y,P.x,P.y)){halt(v);u.st='drop';u.dropT=W.t;u.direct=false;dropCops(v,L>=3?2:1,L);continue}}
  if(L>=3&&u.st==='chase')carShoot(u,dt);
  if(L>=2&&P.mode==='foot'&&u.st==='chase'&&D2(v.x,v.y,P.x,P.y)<16+spd(v)*1.3){halt(v);u.direct=false;continue}
  if(u.direct){if(pursue(u,dt))continue}
  u.rt-=dt;if(u.rt>0)continue;u.rt=.7+Math.random()*.3;
  {const dd=D2(v.x,v.y,P.x,P.y);if(EC.seen&&dd<75&&los(v.x,v.y,P.x,P.y)){u.direct=true;u.losT=0;v.ai=null;continue}}
  const un=W.t-EC.seenT,kk=EC.seen||un<3?1:Math.min(1,(un-3)/18),tx0=EC.lastSeenX+(P.x-EC.lastSeenX)*kk,ty0=EC.lastSeenY+(P.y-EC.lastSeenY)*kk,d=D2(v.x,v.y,P.x,P.y);let tx=tx0,ty=ty0;
  if(d>26){// innestenging: kjør til krysset i hver ende av gatestrekningen der spilleren er (fri sikt nedover gata)
   const ahead=EC.seen&&Math.hypot(P.vx,P.vy)>6?3:0,nr=W.nearestRoad(tx0+P.vx*ahead,ty0+P.vy*ahead),ea=nr.a,eb=nr.b,da=D2(v.x,v.y,ea.x,ea.y),db=D2(v.x,v.y,eb.x,eb.y);
   const near=da<db?ea:eb,far=da<db?eb:ea,n=(u.role===1||u.role===2)?far:near;tx=n.x;ty=n.y}
  tx=clamp(tx,0,W.SIZE);ty=clamp(ty,0,W.SIZE);
  if(u.forceT>W.t){tx=P.x;ty=P.y}
  else if(D2(tx,ty,v.x,v.y)<9&&d>15){u.waitT=(u.waitT||0)+.85;if(u.waitT>3){u.waitT=0;u.forceT=W.t+10;tx=P.x;ty=P.y}else{halt(v);u.gx=null;continue}}
  const moved=u.gx==null?1e9:D2(tx,ty,u.gx,u.gy),age=W.t-(u.gT||-99),close=d<35;
  if(moved>(close?5:18)||(close&&age>1.5)||age>12||!v.ai||v.ai.arrived){u.gx=tx;u.gy=ty;u.gT=W.t;drive(v,tx,ty,u.opts)}}
 // arrestasjon
 const near=L>0&&L<=2&&EC.pol.some(u=>u.veh&&!vGone(u.veh)&&u.st!=='home'&&D2(u.veh.x,u.veh.y,P.x,P.y)<17&&spd(u.veh)<4&&los(u.veh.x,u.veh.y,P.x,P.y));
 const still=Math.hypot(P.vx,P.vy)<1.2;
 if(near&&still&&P.downT==null){EC.arrestT+=dt;if(EC.arrestT>=3)arrest()}else EC.arrestT=Math.max(0,EC.arrestT-dt*2)}
/* ---------- politi til fots, skyting fra bil, veisperringer og væpnede patruljer ---------- */
function copGun(L){return L>=5?(Math.random()<.5?'gevar':'mp'):L>=4?(Math.random()<.6?'mp':'hagle'):'pistol'}
function addCop(x,y,L,o){if(!W.spawnPerson||EC.cops.length>=MAXCOP)return null;let p=null;try{p=W.spawnPerson(x,y,Object.assign({cop:true,gun:copGun(L)},o||{}))}catch(e){p=null}if(p){EC.cops.push(p);EC.st.cops=(EC.st.cops||0)+1}return p}
function dropCops(v,n,L){const a=v.body?v.body.getAngle():v.a||0;for(let i=0;i<n;i++){const sd=i?1:-1,x=v.x+Math.cos(a+sd*Math.PI/2)*(v.wid/2+.7)+Math.cos(a)*(i?-.6:.6),y=v.y+Math.sin(a+sd*Math.PI/2)*(v.wid/2+.7)+Math.sin(a)*(i?-.6:.6);addCop(x,y,L)}
 try{W.sfx.play('door',v.x,v.y)}catch(e){}}
function carShoot(u,dt){const v=u.veh,P=W.player;if(!W.wep||!W.wep.npcFire)return;const d=D2(v.x,v.y,P.x,P.y);if(d>30||d>12&&!W.inView(v.x,v.y,-2)){u.shT=Math.max(u.shT||0,.3);return}
 u.shT=(u.shT||0)-dt;if(u.shT>0)return;if(!los(v.x,v.y,P.x,P.y)){u.shT=.5;return}
 if((u.burst||0)>0){u.burst--;u.shT=.13;const a=Math.atan2(P.y-v.y,P.x-v.x),va=v.body?v.body.getAngle():0,sd=E.angDiff(va,a)>0?1:-1,sx=v.x+Math.cos(va+sd*Math.PI/2)*(v.wid/2+.3),sy=v.y+Math.sin(va+sd*Math.PI/2)*(v.wid/2+.3);
  W.wep.npcFire({x:sx,y:sy,body:v.body,cop:true,kind:'car'},P.x+P.vx*.12,P.y+P.vy*.12,'mp',{inacc:.1})}else{u.burst=3+(Math.random()*3|0);u.shT=1+Math.random()*1.2}}
function updCops(dt){const P=W.player,L=lvl();
 for(let i=EC.cops.length-1;i>=0;i--){const p=EC.cops[i];if(!p||p._dead||!p.body||p.gone||p.dead&&!W.inView(p.x,p.y,4)){EC.cops.splice(i,1);continue}
  if(!p.dead&&D2(p.x,p.y,P.x,P.y)>110&&!W.inView(p.x,p.y,6)){W.remove(p);EC.cops.splice(i,1)}}
 // veisperring
 EC.rbT-=dt;const rb=EC.rb;
 if(rb){rb.t+=dt;const far=D2(rb.x,rb.y,P.x,P.y);if(L<2||rb.t>70||(rb.t>8&&far>150&&!W.inView(rb.x,rb.y,15))){for(const v of rb.cars)if(v&&!v._dead&&v.driver!=='player'&&!W.inView(v.x,v.y,6))W.remove(v);for(const p of rb.cops)if(p&&!p._dead&&!p.dead&&!W.inView(p.x,p.y,4))W.remove(p);EC.rb=null;EC.rbT=18}}
 else if(L>=3&&EC.rbT<=0&&W.spawnVehicle){EC.rbT=6;makeRoadblock(L)}
 // væpnede patruljer
 if(L>=4){EC.patT-=dt;const want=L>=5?4:2,have=EC.cops.filter(p=>p.patrol&&!p.dead).length;if(have<want&&EC.patT<=0){EC.patT=4;for(let t=0;t<8;t++){const a=Math.random()*Math.PI*2,r=45+Math.random()*25,pt=W.projSidewalk(P.x+Math.cos(a)*r,P.y+Math.sin(a)*r);if(!pt||W.inView(pt.x,pt.y,6)||W.buildingAt(pt.x,pt.y,.5))continue;addCop(pt.x,pt.y,L,{patrol:true});if(Math.random()<.6)addCop(pt.x+1.2,pt.y+.6,L,{patrol:true});break}}}}
function makeRoadblock(L){const P=W.player,sp=Math.hypot(P.vx,P.vy);let ux,uy;if(sp>9){ux=P.vx/sp;uy=P.vy/sp}else if(P.mode==='car'){EC.rbWhy='slow';return}else{const u=EC.pol.find(u=>u.veh&&!vGone(u.veh));if(!u)return;ux=P.x-u.veh.x;uy=P.y-u.veh.y;const l=Math.hypot(ux,uy)||1;ux/=l;uy/=l}
 EC.rbWhy='node';let best=null,bd=1e9;for(const n of W.nodes){const dx=n.x-P.x,dy=n.y-P.y,d=Math.hypot(dx,dy);if(d<70||d>150)continue;if((dx*ux+dy*uy)/d<.82)continue;if(d<bd){bd=d;best=n}}if(!best)return;
 const ax=Math.abs(ux)>Math.abs(uy),sx=ax?Math.sign(ux):0,sy=ax?0:Math.sign(uy),o=W.RW/2+5,cx=best.x-sx*o,cy=best.y-sy*o;EC.rbWhy='view';if(W.inView(cx,cy,12))return;EC.rbWhy='cars';if(W.near(cx,cy,6,['car']).some(c=>c.type!=='politibil'||c.econ!=='roadblock')){for(const c of W.near(cx,cy,7,['car']))if(c.driver!=='player'&&!c.econ&&!W.inView(c.x,c.y,4))W.remove(c);return}EC.rbWhy='spawn';
 const cars=[],cops=[],a=ax?Math.PI/2:0;for(const k of[-1,1]){const x=cx+(ax?0:k*2.4),y=cy+(ax?k*2.4:0);let v=null;try{v=W.spawnVehicle('politibil',x,y,a+(k>0?Math.PI:0),{})}catch(e){v=null}if(v){v.siren=true;v.persistent=true;v.noDespawn=true;v.keep=true;v.econ='roadblock';v.mapCol='#5a8cff';v.ctrl={throttle:0,brake:0,steer:0,hand:true};cars.push(v)}}
 if(!cars.length)return;for(const k of[-1,1]){const p=addCop(cx+sx*2.6+(ax?0:k*2.2),cy+sy*2.6+(ax?k*2.2:0),L);if(p)cops.push(p)}
 EC.rb={x:cx,y:cy,cars,cops,t:0};EC.st.roadblocks=(EC.st.roadblocks||0)+1}
/* likbil: henter døde (svart varebil fra sykehuset) */
function queueDead(p){if(!p||p._deadQ||p.gone||p._picked||p.player)return;p._deadQ=true;EC.dead.push(p)}
function updHearse(dt){EC.hsT=(EC.hsT||0)-dt;if(EC.hsT<=0){EC.hsT=1.5;for(const p of W.people)if(p.dead&&!p.gone&&!p._deadQ)queueDead(p);EC.dead=EC.dead.filter(p=>p.dead&&!p.gone&&!p._picked&&!p._dead)}
 if(!EC.hearse.length&&EC.dead.length&&EC.hosp&&alive(EC.hosp)){const p=EC.dead.find(q=>W.t-(q.deadT||0)>12)||null;if(p){EC.hearse.push({kind:'hearse',victim:p,st:'spawn',t:0,n:0,opts:{econ:'hearse',speed:14,tol:4}});p._hU=true}}
 for(let i=EC.hearse.length-1;i>=0;i--)if(runHearse(EC.hearse[i],dt)){const u=EC.hearse[i];if(u.veh)kill(u.veh);EC.hearse.splice(i,1)}}
function deadOk(p){return p&&p.dead&&!p.gone&&!p._picked&&!p._dead}
function runHearse(u,dt){const H=EC.hosp;u.t+=dt;let p=u.victim;
 if(u.st==='spawn'){if(!deadOk(p))return true;if(!W.spawnVehicle){u.abs=true;u.st='go';u.dur=D2(H.x,H.y,p.x,p.y)/12+10;return false}
  const v=lodSpawn(u,'varebil',H,EC.ambSpot,p.x,p.y,'#6a6a70');if(v){u.veh=v;v.color='#1c1c20';v.hearse=true;u.st='go'}else if(u.t>(u.lod||0)+10){u.abs=true;u.st='go';u.dur=D2(H.x,H.y,p.x,p.y)/12+10}return false}
 if(u.abs){if(!deadOk(p))return true;if(u.t>=u.dur){pickupDead(p);return true}return false}
 const v=u.veh;if(vGone(v)||v.driver==='player')return true;
 if(u.st==='go'){if(!deadOk(p)){const nx=nextDead(v);if(nx){u.victim=nx;u.tx=null;return false}u.st='back';u.tx=null;return false}
  const c=curb(p.x,p.y);if(nav(u,c.x,c.y,7,dt)||D2(v.x,v.y,p.x,p.y)<6.5&&spd(v)<2){halt(v);u.st='load';u.hold=0}return false}
 if(u.st==='load'){halt(v);u.hold+=dt;if(!deadOk(p)){u.st='go';u.tx=null;return false}if(u.hold>3){pickupDead(p);u.n++;const nx=u.n<4?nextDead(v):null;if(nx){u.victim=nx;u.st='go';u.tx=null}else{u.st='back';u.tx=null}}return false}
 if(u.st==='back'){const d=H.dock;if(!alive(H))return true;if(nav(u,d.x,d.y,9,dt,laneA(H))||u.t>200||(!W.inView(v.x,v.y,12)&&D2(v.x,v.y,W.player.x,W.player.y)>90))return true}return false}
function nextDead(v){let best=null,bd=90;for(const p of EC.dead){if(!deadOk(p))continue;const d=D2(p.x,p.y,v.x,v.y);if(d<bd){bd=d;best=p}}return best}
function pickupDead(p){p._picked=true;let ok=false;if(typeof p.pickup==='function'){try{p.pickup();ok=true}catch(e){}}if(!ok&&!p._dead)W.remove(p);EC.st.bodies=(EC.st.bodies||0)+1}
/* nærkamp: politiet styrer rett mot spilleren (kjøretøymodulens rute-AI er for forsiktig til å stenge inne) */
function pursue(u,dt){const v=u.veh,P=W.player,d=D2(v.x,v.y,P.x,P.y);
 if(!los(v.x,v.y,P.x,P.y))u.losT+=dt;else u.losT=0;
 if(d>90||u.losT>1.2||u.st==="home"){u.direct=false;u.gx=null;return false}
 v.ai=null;const a=v.body?v.body.getAngle():v.a,lead=Math.min(1,d/25),tx=P.x+P.vx*.5*lead,ty=P.y+P.vy*.5*lead,diff=E.angDiff(a,Math.atan2(ty-v.y,tx-v.x)),sp=spd(v),psp=Math.hypot(P.vx,P.vy),c=v.ctrl||(v.ctrl={});
 c.steer=clamp(diff*2.4,-1,1);c.hand=false;
 if(P.mode==='foot'&&lvl()>=2&&d<17+sp*1.3){c.throttle=0;c.brake=1;c.hand=sp<1;return true}
 if(u.revT>0){u.revT-=dt;c.throttle=0;c.brake=1;c.steer=u.revSteer;return true}   // rygg løs
 if(sp<.8&&!(psp<1.5&&d<11)){u.slowT=(u.slowT||0)+dt;if(u.slowT>1.3){u.slowT=0;u.revT=1.3;u.revSteer=diff>0?-1:1;return true}}else u.slowT=0;
 if(psp<1.5&&d<11){c.throttle=0;c.brake=1;c.hand=sp<1}       // stopp ved siden av for arrestasjon
 else if(Math.abs(diff)>2.2&&sp<5){c.throttle=.55;c.brake=0}   // snu
 else if(d<9.5){c.throttle=0;c.brake=sp>psp*.7+.5?.8:0}   // tett på: ikke skyv, men hold ham inne
 else{c.throttle=Math.abs(diff)<1?1:.6;c.brake=Math.abs(diff)>1.4&&sp>14?.6:0;if(d<16&&psp<6&&sp>psp+4){c.throttle=0;c.brake=.6}}
 return true}
function arrest(){const P=W.player,L=Math.max(1,lvl()),fine=Math.min(Math.max(0,Math.round(P.money)),150*L+Math.round(Math.max(0,P.money)*.1));P.money-=fine;EC.K.cash+=fine;EC.heat=0;EC.arrestT=0;EC.st.arrests++;
 W.toast('Arrestert! Bot '+fmt(fine)+' kr','#9fc4ff');E.flash('#3d6bff',.25);E.shake(.2);W.sfx.play('alarm',P.x,P.y);W.wanted.level=0;W.wanted.heat=0;
 for(const u of EC.pol){u.st='home';u.tx=null;u.direct=false}
 if(EC.mis)endMission(false,'Oppdraget ble avbrutt av arrestasjonen')}

/* ---------- nødetater ---------- */
function queueVictim(p){if(!p||p._dead||p.player||p===W.player.ped||p._ecoQ)return;p._ecoQ=true;EC.victims.push(p)}
function updEmergency(dt){const P=W.player;EC.emT-=dt;
 if(EC.emT<=0){EC.emT=1;
  for(const p of W.people)if(p.injured&&!p.player&&p!==W.player.ped&&!p._ecoQ)queueVictim(p);
  EC.victims=EC.victims.filter(p=>{const k=!p._dead&&p.injured&&!p._picked;if(!k)p._ecoQ=false;return k});
  // ambulanser
  for(const p of EC.victims){if(p._ambU||p._misU)continue;if(EC.amb.length>=MAXAMB)break;if(!EC.hosp||!alive(EC.hosp))break;
   const u={kind:'amb',victim:p,st:'spawn',t:0,opts:{econ:'ambulance',siren:true,keepSiren:true,urgent:true,speed:20,tol:4}};p._ambU=u;EC.amb.push(u)}
  // brann
  for(const b of W.buildings){if(!alive(b)||!((b.burning||0)>.03)||b._fireU)continue;if(EC.fire.length>=MAXFIRE)break;if(!EC.fireSt||!alive(EC.fireSt))break;if(EC.mis&&EC.mis.kind==='brann'&&EC.mis.target===b)continue;
   const u={kind:'fire',target:b,st:'spawn',t:0,opts:{econ:'fire',siren:true,keepSiren:true,urgent:true,speed:17,tol:5}};b._fireU=u;EC.fire.push(u);EC.st.fires++}
  for(const f of EC.fireSpots){if(f.u||W.t-f.t<4)continue;const e=f.ent;const still=e?(e.kind==='building'?false:!!e.burning&&!e._dead&&!e.wrecked):W.t-f.t<20;
   if(!still){f.dead=true;continue}if(EC.fire.length>=MAXFIRE||!EC.fireSt||!alive(EC.fireSt))break;const u={kind:'fire',spot:f,st:'spawn',t:0,opts:{econ:'fire',siren:true,keepSiren:true,urgent:true,speed:17,tol:5}};f.u=u;EC.fire.push(u)}
  EC.fireSpots=EC.fireSpots.filter(f=>!f.dead&&W.t-f.t<60)}
 for(let i=EC.amb.length-1;i>=0;i--)if(runAmb(EC.amb[i],dt)){const u=EC.amb[i];if(u.victim&&u.victim._ambU===u)u.victim._ambU=null;if(u.veh)kill(u.veh);EC.amb.splice(i,1)}
 for(let i=EC.fire.length-1;i>=0;i--)if(runFire(EC.fire[i],dt)){const u=EC.fire[i];if(u.target&&u.target._fireU===u)u.target._fireU=null;if(u.veh)kill(u.veh);EC.fire.splice(i,1)}
}
function pickupVictim(p){p._picked=true;let ok=false;if(typeof p.pickup==='function'){try{p.pickup();ok=true}catch(e){console.warn('økonomi: pickup feilet',e)}}if(!ok&&!p._dead)W.remove(p);EC.st.patients++}
function homeOut(u,spot,b){// kjør ut fra stasjonen
 const s=spot||b.dock;const nr=W.nearestRoad(s.x,s.y);return{x:s.x,y:s.y,a:spot?Math.atan2(nr.y-s.y,nr.x-s.x):laneA(b)}}
/* LOD: er stasjonen langt unna og utenfor skjermen, ventes den abstrakte kjøretiden og bilen dukker opp på en vei nær hendelsen (utenfor synsfeltet) */
function lodSpawn(u,type,st,spot,tx,ty,col){if(u.lod==null){const d=D2(st.x,st.y,tx,ty);u.lod=d>140&&!W.inView(st.x,st.y,20)&&!W.inView((spot||st).x,(spot||st).y,10)?Math.max(2,(d-80)/15):0}
 if(u.t<u.lod)return null;let o=null;if(u.lod>0){const p=roadPointRing(tx,ty,40,110,true);if(p)o=p}if(!o)o=homeOut(u,spot,st);
 const v=spawnV(type,o.x,o.y,o.a,{econ:u.opts.econ,mapCol:col});if(v)u.stuckTp=12;return v}
function runAmb(u,dt){const p=u.victim,H=EC.hosp;u.t+=dt;
 if(u.st==='spawn'){if(!p||p._dead||!p.injured||p._picked)return true;
  if(!W.spawnVehicle){u.abs=true;u.st='go';u.dur=D2(H.x,H.y,p.x,p.y)/14+6;return false}
  const v=lodSpawn(u,'ambulanse',H,EC.ambSpot,p.x,p.y,'#ffffff');if(v){u.veh=v;v.siren=true;u.st='go'}else if(u.t>(u.lod||0)+10){u.abs=true;u.st='go';u.dur=D2(H.x,H.y,p.x,p.y)/14+6}return false}
 if(u.abs){if(u.st==='go'){if(!p||p._dead||!p.injured||p._picked)return true;if(u.t>=u.dur){pickupVictim(p);return true}}return false}
 const v=u.veh;if(vGone(v)||v.driver==='player')return true;
 if(u.st==='go'){if(!p||p._dead||!p.injured||p._picked){u.st='back';u.tx=null;v.siren=false;return false}
  const c=curb(p.x,p.y);if(nav(u,c.x,c.y,7,dt)||D2(v.x,v.y,p.x,p.y)<6&&spd(v)<2){halt(v);u.st='treat';u.hold=0}return false}
 if(u.st==='treat'){halt(v);u.hold+=dt;if(!p||p._dead||!p.injured||p._picked){u.st='back';u.tx=null;return false}if(u.hold>3.5){pickupVictim(p);u.st='back';u.tx=null;v.siren=true}return false}
 if(u.st==='back'){const d=H.dock;if(!alive(H))return true;if(nav(u,d.x,d.y,9,dt,laneA(H))||u.t>150||(!W.inView(v.x,v.y,12)&&D2(v.x,v.y,W.player.x,W.player.y)>90&&u.hold>0))return true}return false}
function fireTarget(u){if(u.target)return{x:u.target.x,y:u.target.y,r:Math.max(u.target.w,u.target.h)/2+4,dock:u.target.dock,live:alive(u.target)&&(u.target.burning||0)>.01};const f=u.spot,e=f.ent;
 return{x:e&&!e._dead?e.x:f.x,y:e&&!e._dead?e.y:f.y,r:5,dock:null,live:e?(!!e.burning&&!e._dead&&!e.wrecked):W.t-f.t<20&&!(f.sprayT>6)}}
function spray(u,T,dt,fromX,fromY){u.sp=(u.sp||0)-dt;if(u.sp>0)return;u.sp=.35;
 if(W.extinguish){try{W.extinguish(T.x,T.y,T.r)}catch(e){console.warn('økonomi: extinguish feilet',e)}}
 else if(u.target){u.target.burning=Math.max(0,(u.target.burning||0)-.04)}
 if(u.spot)u.spot.sprayT=(u.spot.sprayT||0)+.35;
 const dx=T.x-fromX,dy=T.y-fromY,l=Math.hypot(dx,dy)||1;try{W.fx.water(fromX,fromY,dx/l*14,dy/l*14,1)}catch(e){}}
function runFire(u,dt){const F=EC.fireSt;u.t+=dt;const T=fireTarget(u);
 if(u.st==='spawn'){if(!T.live)return true;if(!W.spawnVehicle){u.abs=true;u.st='go';u.dur=D2(F.x,F.y,T.x,T.y)/14+8;return false}
  const v=lodSpawn(u,'brannbil',F,EC.fireSpot,T.x,T.y,'#ff5040');if(v){u.veh=v;v.siren=true;u.st='go'}else if(u.t>(u.lod||0)+10){u.abs=true;u.st='go';u.dur=D2(F.x,F.y,T.x,T.y)/14+8}return false}
 if(u.abs){if(!T.live)return true;if(u.t>=u.dur){spray(u,T,dt,T.x,T.y);if(u.t>u.dur+60)return true}return false}
 const v=u.veh;if(vGone(v)||v.driver==='player')return true;
 if(u.st==='go'){if(!T.live){u.st='back';u.tx=null;return false}const g=T.dock||curb(T.x,T.y);if(nav(u,g.x,g.y,8,dt,T.dock?laneA(u.target):null)||D2(v.x,v.y,T.x,T.y)<T.r+14&&spd(v)<2){halt(v);u.st='spray';u.hold=0}return false}
 if(u.st==='spray'){halt(v);u.hold+=dt;if(!T.live||u.hold>45){u.st='back';u.tx=null;v.siren=false;return false}spray(u,T,dt,v.x,v.y);return false}
 if(u.st==='back'){const d=F.dock;if(!alive(F))return true;if(nav(u,d.x,d.y,9,dt,laneA(F))||u.t>160||(!W.inView(v.x,v.y,12)&&D2(v.x,v.y,W.player.x,W.player.y)>90))return true}return false}

/* ---------- hendelser og kontakter ---------- */
function updEvents(){const P=W.player;for(const e of W.events){if(EC.evSeen.has(e))continue;EC.evSeen.add(e);
 switch(e.type){
  case 'injured':case 'help':if(e.victim&&e.victim.kind==='person')queueVictim(e.victim);break;
  case 'hit_person':if(isPlayerEnt(e.by)){crimeHit(e.victim,e.x,e.y,e.why);if(e.victim&&e.victim.cop)addHeat(.8,'skadet en politibetjent',e.x,e.y,false)}break;
  case 'carjack':if(D2(e.x,e.y,P.x,P.y)<10){const v=P.veh;addHeat(v&&v.type==='politibil'?2:1,v&&v.type==='politibil'?'stjal politibil':'biltyveri',e.x,e.y,true)}break;
  case 'explosion':if(D2(e.x,e.y,P.x,P.y)<45)addHeat(1.6,'eksplosjon',e.x,e.y,true);break;
  case 'gunshot':if(e.player&&W.t-EC.shotT>1.2){if(addHeat(lvl()>=2?.15:.32,'skyting',e.x,e.y,true))EC.shotT=W.t}break;
  case 'killed':{const v=e.victim;if(isPlayerEnt(e.by)||e.by==='player'){addHeat(v&&v.cop?2:.8,v&&v.cop?'drepte en politibetjent':'drap',e.x,e.y,!(v&&v.cop));EC.st.kills=(EC.st.kills||0)+1}if(v)queueDead(v);break}
  case 'crime':if(e.by==='player'||isPlayerEnt(e.by)){const k=e.why||'x',ct=EC.crimeTs||(EC.crimeTs={});if(ct[k]!=null&&W.t-ct[k]<1.5)break;if(addHeat(e.heat||.3,e.why||'kriminalitet',e.x,e.y,!!e.wit))ct[k]=W.t}break;
  case 'fire':EC.fireSpots.push({x:e.x,y:e.y,ent:e.ent,t:W.t});if(EC.fireSpots.length>20)EC.fireSpots.shift();break}}}
function contact(c){if(c.sensor||!EC.ok)return;const P=W.player,pv=P.veh;if(!pv)return;let o=null;if(c.a===pv)o=c.b;else if(c.b===pv)o=c.a;else return;
 if(!o)o={kind:'building'};
 if(o.kind==='car'&&o.type==='politibil'&&c.imp>900&&W.t-EC.ramT>2&&spd(pv)>spd(o)+1.5){EC.ramT=W.t;addHeat(lvl()>=1?.5:1,'kjørte på politiet',c.x,c.y,false)}
 if(o.kind==='person'&&c.imp>150&&!o.player)crimeHit(o,c.x,c.y);
 const m=EC.mis;if(m&&m.veh===pv&&(m.st==='drop'||m.st==='ride'||m.st==='unload')&&c.imp>1800){const dmg=Math.min(.25,c.imp/45000);m.cond=Math.max(0,m.cond-dmg);if(W.t-(m.dmgT||0)>1.2){m.dmgT=W.t;W.toast(m.kind==='taxi'?'Passasjeren klager! (−'+Math.round(dmg*100)+' %)':m.kind==='amb'?'Pasienten ristes! (−'+Math.round(dmg*100)+' %)':'Lasten ble skadet (−'+Math.round(dmg*100)+' %)','#ffb08a')}}}

/* ---------- spilleroppdrag ---------- */
function vehCap(v,it){const P=W.player;if(!v){return P.mode==='debug'?Math.round(IT[it].lot*.5):0}const t=v.type,lot=IT[it].lot;
 if(it==='drivstoff')return t==='tankbil'?lot:(t==='lastebil'||t==='varebil')?600:0;
 const f={lastebil:1,varebil:.45,traktor:.3,buss:.2,personbil:.12,sportsbil:.06,tankbil:0,ambulanse:0,brannbil:0,politibil:.08}[t];return Math.floor(lot*(f==null?.1:f)*(IT[it].dec?10:1))/(IT[it].dec?10:1)}
function curVeh(){const P=W.player;return P.mode==='car'&&P.veh&&!vGone(P.veh)?P.veh:null}
function playerSpeed(){const P=W.player;return Math.hypot(P.vx,P.vy)}
function mkOffer(o){o.id=EC.idN++;o.born=W.t;return o}
function genOffers(){const P=W.player,v=curVeh();
 EC.offers=EC.offers.filter(o=>W.t-o.born<120&&offerValid(o));
 // nødoppdrag først når spilleren sitter i riktig kjøretøy
 if(v&&v.type==='ambulanse'&&!EC.offers.some(o=>o.kind==='amb')){let best=null,bd=1e9;for(const p of W.people){if(!p.injured||p.player||p._dead||p._misU)continue;const d=D2(p.x,p.y,P.x,P.y);if(d<bd){bd=d;best=p}}
  if(best)EC.offers.unshift(mkOffer({kind:'amb',victim:best,title:'Skadd person – kjør til sykehuset',sub:Math.round(bd)+' m unna · hastetur',pay:Math.round(180+bd*.5),dl:60+bd/8}));
  else{const k=W.pick(W.blocks.filter(b=>b.d==='res'||b.d==='downtown')),pt=W.projSidewalk(k.x0+(k.x1-k.x0)*Math.random(),k.y0+(k.y1-k.y0)*Math.random()),d=D2(pt.x,pt.y,P.x,P.y);
   EC.offers.unshift(mkOffer({kind:'amb',syn:{x:pt.x,y:pt.y},title:'Pasienttransport til sykehuset',sub:Math.round(d)+' m unna · syk person venter',pay:Math.round(140+d*.45),dl:70+d/8}))}}
 if(v&&v.type==='brannbil'&&!EC.offers.some(o=>o.kind==='brann')){let best=null,bd=1e9;for(const b of W.buildings){if(!alive(b)||!((b.burning||0)>.03))continue;const d=D2(b.x,b.y,P.x,P.y);if(d<bd){bd=d;best=b}}
  if(best)EC.offers.unshift(mkOffer({kind:'brann',target:best,title:'Brann: '+best.name+' i '+best.addr,sub:Math.round(bd)+' m unna · slukk brannen',pay:Math.round(300+best.w*best.h*.4),dl:80+bd/8}))}
 // leveranser fra ekte behov i byen
 let nLev=EC.offers.filter(o=>o.kind==='lev').length,nTaxi=EC.offers.filter(o=>o.kind==='taxi').length;
 if(nLev<3){const L=needList();for(const c of L){if(nLev>=3)break;if(EC.offers.some(o=>o.kind==='lev'&&o.to===c.b&&o.it===c.it))continue;const f=bestSupplier(c.it,c.b);if(!f)continue;
  const q=Math.min(IT[c.it].lot,c.need,availOf(f,c.it));if(q<IT[c.it].min*.5)continue;const d=Math.abs(f.x-c.b.x)+Math.abs(f.y-c.b.y);
  EC.offers.push(mkOffer({kind:'lev',it:c.it,from:f,to:c.b,qty:q,dist:d,title:'Hent '+c.it+' ved '+sname(f)+' → '+sname(c.b),sub:'Opptil '+fq(c.it,q)+' · '+Math.round(d)+' m'+(c.it==='drivstoff'?' · tankbil':' · lastebil/varebil'),pay:Math.round(90+d*.9+q*IT[c.it].base*.025),dl:50+d/8}));nLev++}}
 if(nTaxi<2){for(let tries=0;tries<6&&nTaxi<2;tries++){const k=W.pick(W.blocks.filter(b=>b.d!=='farm'&&b.d!=='forest'));const cx=(k.x0+k.x1)/2,cy=(k.y0+k.y1)/2,d0=D2(cx,cy,P.x,P.y);if(d0<40||d0>260)continue;
  const pt=W.projSidewalk(k.x0+(k.x1-k.x0)*Math.random(),k.y0+(k.y1-k.y0)*Math.random());const dests=W.buildings.filter(b=>alive(b)&&b.dock&&b.type!=='skur'&&b.type!=='tank'&&D2(b.x,b.y,pt.x,pt.y)>150&&D2(b.x,b.y,pt.x,pt.y)<480);if(!dests.length)continue;
  const to=W.pick(dests),d=Math.abs(to.x-pt.x)+Math.abs(to.y-pt.y);EC.offers.push(mkOffer({kind:'taxi',pick:{x:pt.x,y:pt.y},to,dist:d,title:'Taxi til '+to.name+', '+to.addr,sub:'Kunde venter '+Math.round(D2(pt.x,pt.y,P.x,P.y))+' m unna · tur '+Math.round(d)+' m',pay:Math.round(50+d*.75),dl:35+d/8}));nTaxi++}}
 if(EC.offers.length>6)EC.offers.length=6;W.econ.jobs=EC.offers}
function offerValid(o){const v=curVeh();if(o.kind==='lev')return alive(o.from)&&alive(o.to)&&availOf(o.from,o.it)>=IT[o.it].min*.5;if(o.kind==='amb')return !!(v&&v.type==='ambulanse')&&(o.syn||(o.victim&&o.victim.injured&&!o.victim._dead&&!o.victim._picked));
 if(o.kind==='brann')return !!(v&&v.type==='brannbil')&&alive(o.target)&&(o.target.burning||0)>.01;if(o.kind==='taxi')return alive(o.to);return true}
function accept(o){if(EC.mis){W.toast('Du har allerede et oppdrag','#ffd166');return}if(!offerValid(o)){W.toast('Oppdraget er ikke lenger tilgjengelig','#ffb08a');return}
 const m=Object.assign({},o,{st:'pick',t:0,cond:1,hold:0,loaded:0});EC.offers=EC.offers.filter(x=>x!==o);W.econ.jobs=EC.offers;
 if(m.kind==='lev'){m.qty=Math.min(m.qty,availOf(m.from,m.it));m.from.ec.res[m.it]=(m.from.ec.res[m.it]||0)+m.qty;m.to.ec.inb[m.it]=(m.to.ec.inb[m.it]||0)+m.qty;m.target={x:m.from.dock.x,y:m.from.dock.y}}
 if(m.kind==='taxi'){m.st='wait';m.patience=100;if(W.spawnPerson){try{const p=W.spawnPerson(m.pick.x,m.pick.y,{econ:'taxi',hold:true,name:'Kunde'});if(p){p.econHold=true;p.hold=true;p.waitTaxi=true;m.person=p}}catch(e){console.warn('økonomi: spawnPerson feilet',e)}}}
 if(m.kind==='amb'){if(m.victim){m.victim._misU=m;if(m.victim._ambU){const u=m.victim._ambU;u.victim=null}}}
 if(m.kind==='brann'&&m.target)m.btarget=m.target;
 m.veh=null;EC.mis=m;EC.panel=null;W.sfx.play('click',W.player.x,W.player.y);W.toast('Oppdrag startet','#ffd166');
 const v=curVeh();if(v&&(m.kind==='amb'||m.kind==='brann')){v.siren=true;}}
function endMission(ok,msg,pay){const m=EC.mis;if(!m)return;EC.mis=null;
 if(m.kind==='lev'&&!m.loaded){m.from.ec.res[m.it]=Math.max(0,(m.from.ec.res[m.it]||0)-m.qty)}
 if(m.kind==='lev'&&!m.delivered)m.to.ec.inb[m.it]=Math.max(0,(m.to.ec.inb[m.it]||0)-m.qty);
 if(m.kind==='lev'&&m.veh&&m.veh.cargo&&m.veh.cargo.mission){m.veh.cargo=null;resetMass(m.veh)}
 if(m.person&&!m.person._dead){m.person.econHold=false;m.person.hold=false;m.person.waitTaxi=false}
 if(m.victim)m.victim._misU=null;
 const v=curVeh();if(v&&(m.kind==='amb'||m.kind==='brann')){v.siren=false;}
 if(ok){W.player.money+=pay;EC.st.missions++;EC.st.earned+=pay;W.sfx.play('cash',W.player.x,W.player.y);E.flash('#7dffb0',.08);W.toast('+'+fmt(pay)+' kr · '+msg,'#7dffb0')}
 else W.toast(msg||'Oppdraget mislyktes','#ff9a7a')}
function missionTarget(m){if(!m)return null;
 if(m.kind==='lev')return m.st==='pick'||m.st==='load'?{x:m.from.dock.x,y:m.from.dock.y,r:5,c:'#ffd166'}:{x:m.to.dock.x,y:m.to.dock.y,r:5,c:'#7dffb0'};
 if(m.kind==='taxi'){if(m.st==='wait'||m.st==='board'){const p=m.person;return{x:p&&!p._dead?p.x:m.pick.x,y:p&&!p._dead?p.y:m.pick.y,r:3,c:'#5ad8ff'}}return{x:m.to.dock.x,y:m.to.dock.y,r:5,c:'#7dffb0'}}
 if(m.kind==='amb'){if(m.st==='pick'||m.st==='load'){const p=m.victim;return{x:p&&!p._dead?p.x:m.syn.x,y:p&&!p._dead?p.y:m.syn.y,r:3,c:'#ff6a6a'}}const H=EC.hosp;return{x:H.dock.x,y:H.dock.y,r:6,c:'#7dffb0'}}
 if(m.kind==='brann'){const b=m.btarget;return{x:b.x,y:b.y,r:Math.max(b.w,b.h)/2+2,c:'#ff7a3a',dock:b.dock}}return null}
function updMission(dt){const m=EC.mis,P=W.player;if(!m)return;m.t+=dt;const v=curVeh(),sp=playerSpeed(),dbg=P.mode==='debug';const veh=v||(dbg?{x:P.x,y:P.y,type:'varebil',_dbg:true}:null);
 if(m.kind!=='taxi'||m.st!=='wait'){if(m.t>m.dl*2.2){endMission(false,'For sent – oppdraget gikk tapt');return}}
 if(m.kind==='lev'){
  if(!alive(m.to)){endMission(false,'Mottakeren er ødelagt');return}
  if(m.st==='pick'||m.st==='load'){if(!alive(m.from)){endMission(false,'Leverandøren er ødelagt');return}
   const d=m.from.dock;const at=veh&&D2(veh.x,veh.y,d.x,d.y)<6&&sp<1.5;
   if(at){const cap=vehCap(v,m.it);if(cap<=0){if(W.t-(m.capMsg||-9)>3){m.capMsg=W.t;W.toast(m.it==='drivstoff'?'Du trenger en tankbil (eller varebil/lastebil for fat)':'Dette kjøretøyet kan ikke ta last','#ffb08a')}return}
    m.st='load';m.hold+=dt;if(m.hold>=3){const q=Math.min(m.qty,cap,inv(m.from,m.it));m.from.ec.res[m.it]=Math.max(0,(m.from.ec.res[m.it]||0)-m.qty);m.from.inv[m.it]=inv(m.from,m.it)-q;m.loaded=q;
     m.payQ=m.pay*Math.max(.25,q/m.qty);m.veh=v;if(v){v.cargo=cargoObj(v,m.it,q,{mission:true});setMass(v,m.it,q)}m.st='drop';m.hold=0;m.t=Math.min(m.t,m.dl*.3);W.sfx.play('metal',d.x,d.y);W.toast('Lastet '+fq(m.it,q)+' '+m.it,'#ffd166')}}
   else{m.hold=Math.max(0,m.hold-dt*2);if(m.st==='load')m.st='pick'}return}
  if(m.st==='drop'||m.st==='unload'){if(m.veh&&!m.veh._dbg&&vGone(m.veh)){EC.st.lost++;endMission(false,'Kjøretøyet ble ødelagt – lasten gikk tapt');return}
   const d=m.to.dock;const at=(dbg||v===m.veh)&&veh&&D2(veh.x,veh.y,d.x,d.y)<6&&sp<1.5;
   if(at){m.st='unload';m.hold+=dt;if(m.hold>=3){const it=m.it,q=m.loaded;m.to.inv[it]=Math.min(capOf(m.to,it),inv(m.to,it)+q*m.cond);m.to.ec.inb[it]=Math.max(0,(m.to.ec.inb[it]||0)-m.qty);m.delivered=true;
     const kr=q*priceOf(m.from,it);payFrom(m.to,kr);m.from.ec.cash+=kr;const late=m.t>m.dl;let pay=Math.round(m.payQ*m.cond*(late?.5:1)*(m.t<m.dl*.6?1.15:1));payFrom(m.to,pay);
     if(m.veh&&m.veh.cargo){m.veh.cargo=null;resetMass(m.veh)}EC.st.delivered++;endMission(true,(late?'Levert for sent':'Levert')+(m.cond<.98?' · '+Math.round((1-m.cond)*100)+' % skadet':''),pay)}}
   else{m.hold=Math.max(0,m.hold-dt*2);if(m.st==='unload')m.st='drop'}}return}
 if(m.kind==='taxi'){const p=m.person;
  if(m.st==='wait'||m.st==='board'){m.patience-=dt;if(m.patience<=0){endMission(false,'Kunden ga opp å vente');return}if(p&&(p._dead||p.injured)){endMission(false,p.injured?'Kunden ble skadet!':'Kunden forsvant');return}
   if(p&&p.ctrl){p.ctrl.mx=0;p.ctrl.my=0;p.ctrl.run=false}
   const px=p?p.x:m.pick.x,py=p?p.y:m.pick.y;const at=veh&&D2(veh.x,veh.y,px,py)<6.5&&sp<1.5;
   if(at){m.st='board';m.hold+=dt;if(m.hold>=1.2){if(p&&!p._dead){W.remove(p);m.person=null}W.sfx.play('door',px,py);m.st='ride';m.hold=0;m.t=0;m.veh=v;W.toast('Kunden er om bord','#5ad8ff')}}else{m.hold=0;m.st='wait'}return}
  if(m.st==='ride'||m.st==='unload'){if(m.veh&&vGone(m.veh)){endMission(false,'Bilen ble ødelagt – kunden gikk');return}
   const d=m.to.dock;const at=(dbg||v===m.veh)&&veh&&D2(veh.x,veh.y,d.x,d.y)<7&&sp<1.5;
   if(at){m.st='unload';m.hold+=dt;if(m.hold>=1){const late=m.t>m.dl,tip=!late&&m.t<m.dl*.6?Math.round(m.pay*.25*m.cond):0,pay=Math.round(m.pay*(late?.5:1)*(.4+.6*m.cond))+tip;EC.H.cash-=pay;
     if(W.spawnPerson){try{W.spawnPerson(m.to.door.x,m.to.door.y,{})}catch(e){}}W.sfx.play('door',d.x,d.y);endMission(true,'Taxitur'+(tip?' · tips '+tip+' kr':late?' · for sent':''),pay)}}else{m.hold=0;if(m.st==='unload')m.st='ride'}}return}
 if(m.kind==='amb'){const p=m.victim;
  if(m.st==='pick'||m.st==='load'){if(p&&(p._dead||!p.injured||p._picked)){endMission(false,'Pasienten er ikke lenger der');return}
   const px=p?p.x:m.syn.x,py=p?p.y:m.syn.y,at=v&&v.type==='ambulanse'&&D2(v.x,v.y,px,py)<7&&sp<1.5;
   if(at){m.st='load';m.hold+=dt;if(m.hold>=2.5){if(p)pickupVictim(p);m.victim=null;m.st='drop';m.hold=0;m.t=0;m.veh=v;W.sfx.play('door',px,py);W.toast('Pasienten er om bord – kjør til sykehuset!','#ff9a9a')}}else{m.hold=Math.max(0,m.hold-dt*2);m.st='pick'}return}
  if(m.st==='drop'||m.st==='unload'){if(vGone(m.veh)){endMission(false,'Ambulansen ble ødelagt');return}const d=EC.hosp.dock,at=v===m.veh&&D2(v.x,v.y,d.x,d.y)<8&&sp<1.5;
   if(at){m.st='unload';m.hold+=dt;if(m.hold>=1.5){const late=m.t>m.dl,pay=Math.round(m.pay*(late?.5:1)*(.5+.5*m.cond));EC.K.cash-=pay;endMission(true,'Pasient levert'+(late?' (sent)':''),pay)}}else{m.hold=0;if(m.st==='unload')m.st='drop'}}return}
 if(m.kind==='brann'){const b=m.btarget;if(!alive(b)){endMission(false,'Bygningen brant ned');return}
  if(!((b.burning||0)>.01)){const pay=Math.round(m.pay*(.4+.6*(b.hp/(b.hpMax||1))));EC.K.cash-=pay;EC.st.fires++;endMission(true,'Brannen er slukket',pay);return}
  const near=v&&v.type==='brannbil'&&D2(v.x,v.y,b.x,b.y)<Math.max(b.w,b.h)/2+24&&sp<3;m.st=near?'spray':'pick';
  if(near){const T={x:b.x,y:b.y,r:Math.max(b.w,b.h)/2+4};spray(m,T,dt,v.x,v.y)}}}

/* ---------- last uten oppdrag (stjålet lastebil, trafikkbil med last) kan selges ved en mottaker ---------- */
function updFence(dt){const v=curVeh();EC.fence=null;if(!v||EC.mis||!v.cargo||v.cargo.mission)return;const c=v.cargo,it=c.item;if(!IT[it])return;
 const amt=Math.min(IT[it].lot,c.amount!=null?c.amount:(+c.qty||0));if(!(amt>0))return;let best=null,bd=1e9;
 for(const b of EC.cons[it]){if(!alive(b))continue;const d=D2(v.x,v.y,b.dock.x,b.dock.y);if(d<bd){bd=d;best=b}}if(!best)return;
 EC.fence={b:best,d:bd,amt,it};if(bd<6&&spd(v)<1.5){EC.fenceT=(EC.fenceT||0)+dt;if(EC.fenceT>=3){EC.fenceT=0;const q=Math.min(amt,Math.max(0,capOf(best,it)-inv(best,it)));if(q<=0){W.toast(sname(best)+' har ikke plass','#ffb08a');return}
  const pay=Math.round(q*priceOf(best,it)*.6);best.inv[it]=inv(best,it)+q;payFrom(best,pay);W.player.money+=pay;v.cargo=null;W.sfx.play('cash',v.x,v.y);W.toast('Solgte '+fq(it,q)+' '+it+' · +'+fmt(pay)+' kr','#7dffb0');if(c.stolen)addHeat(.6,'heleri',v.x,v.y,true)}}else EC.fenceT=0}

/* ---------- markører og lys ---------- */
function updMarkers(){const M=W.markers;M.length=0;const P=W.player,m=EC.mis;
 const t=missionTarget(m);if(t)M.push({x:t.x,y:t.y,c:t.c});if(EC.fence)M.push({x:EC.fence.b.dock.x,y:EC.fence.b.dock.y,c:IT[EC.fence.it].col});
 const v=curVeh();if(v&&v.fuel!=null&&v.fuel/v.maxFuel<.25){for(const b of W.buildings)if(b.type==='bensin'&&alive(b))M.push({x:b.x,y:b.y,c:'#ffb347'})}
 if(v&&v.type==='ambulanse'&&!m)for(const p of EC.victims)if(!p._dead&&p.injured)M.push({x:p.x,y:p.y,c:'#ff6a6a'});
 if(v&&v.type==='brannbil'&&!m)for(const b of W.buildings)if(alive(b)&&(b.burning||0)>.03)M.push({x:b.x,y:b.y,c:'#ff7a3a'});
 if(!EC.shopB)EC.shopB=W.buildings.find(b=>b.type==='vapen')||0;if(EC.shopB&&alive(EC.shopB))M.push({x:EC.shopB.door.x,y:EC.shopB.door.y,c:'#ff8a3a'});
 if(M.length>24)M.length=24}

/* ---------- offentlig API ---------- */
function buy(b,it,qty,buyer){qty=qty==null?1:+qty;if(!(qty>0))return{ok:false,price:0,reason:'ugyldig'};if(!b||!b.ec||!alive(b))return{ok:false,price:0,reason:'stengt'};
 const R=b.ec.role;if(!R.sell||!R.sell[it])return{ok:false,price:0,reason:'selger ikke '+it};if(it==='drivstoff'&&!b.power)return{ok:false,price:0,reason:'strømløs'};
 const unit=priceOf(b,it),price=Math.round(unit*qty);if(inv(b,it)<qty)return{ok:false,price,reason:'utsolgt'};
 if(buyer&&typeof buyer.money==='number'){if(buyer.money<price)return{ok:false,price,reason:'for lite penger'};buyer.money-=price}else EC.H.cash-=price;
 b.inv[it]-=qty;b.ec.cash+=price;EC.st.soldAcc[it]+=qty;EC.st.consAcc[it]+=qty;if(buyer&&buyer!==W.player&&typeof buyer==='object')(EC.buyers[it]=EC.buyers[it]||new Map()).set(buyer,W.t);return{ok:true,price,paid:true}}
function work(b,person,hours){if(!b||!b.ec||!alive(b)||!b.work)return 0;hours=Math.max(0,+hours||0);EC.lastWork=W.t;const key=person||b;
 b.ec.pres.set(key,W.t+Math.max(hours,.25)*W.dayLen/24);const wage=Math.round(b.ec.wage*hours*100)/100;payFrom(b,wage);
 if(person&&typeof person.money==='number')person.money+=wage;return wage}
function info(b){if(!b||!b.ec)return[];const ec=b.ec,R=ec.role,L=[];if(b.addr)L.push(b.addr);
 if(b.ruined){L.push('Ødelagt – ingen drift');return L}
 if(b.type==='vapen')L.push('Våpen og ammunisjon – gå til døra (oransje ring)');
 if(R.home){L.push('Beboere '+b.res+' · strøm '+(b.power?'på':EC.st.power.black?'BRUDD':'koblet ut'));}
 if(R.store&&ec.parent){const p=ec.parent;for(const it in R.add)L.push('Tank for '+p.name+' · '+it+' '+fq(it,inv(p,it))+' totalt')}
 if(R.plant){L.push('Leverer '+(ec.out||0).toFixed(1).replace('.',',')+' / '+(ec.cap||0).toFixed(0)+' MW'+(inv(b,'drivstoff')<5?' · uten brensel':''))}
 if(R.prod){const ins=R.prod.in?Object.keys(R.prod.in).join('+'):'',outs=Object.keys(R.prod.out);L.push('Produserer '+outs.map(it=>fq(it,ec.rate[it]||0)+' '+it+'/time').join(', ')+(ins?' av '+ins:''))}
 if(b.work)L.push('Ansatte '+Math.round(ec.staff)+'/'+b.work+' · lønn '+ec.wage+' kr/time'+(ec.emp<.95?' · permitteringer':''));
 if(R.st){let i=0;for(const it in R.st){L.push((i++?'          ':'Lager: ')+it+' '+fq(it,inv(b,it)).replace(' '+IT[it].u,'')+' / '+fmt(capOf(b,it))+' '+IT[it].u+((ec.inb[it]||0)>0?' (+'+fmt(ec.inb[it])+' på vei)':''))}}
 if(R.sell){L.push('Pris: '+Object.keys(R.sell).map(it=>it+' '+(it==='drivstoff'?priceOf(b,it).toFixed(2).replace('.',',')+' kr/L':fmt(priceOf(b,it))+' kr')).join(' · '))}
 else if(R.st){const s=Object.keys(R.st).filter(it=>R.st[it].sup);if(s.length)L.push('Salgspris: '+s.map(it=>it+' '+(it==='drivstoff'?priceOf(b,it).toFixed(2).replace('.',','):fmt(priceOf(b,it)))+' kr/'+(IT[it].u==='kasser'?'kasse':IT[it].u)).join(' · '))}
 if(!R.home&&R.mw)L.push('Strøm: '+(R.backup&&ec.backup?'nødstrøm (aggregat)':b.power?'på':EC.st.power.black?'BRUDD':'koblet ut (effektmangel)')+' · '+(ec.pd||0).toFixed(2).replace('.',',')+' MW');
 if(R.sched&&!R.pub)L.push((ec.cash>=0?'Kasse ':'Gjeld ')+fmt(Math.abs(ec.cash))+' kr');
 const tr=EC.ships.filter(s=>!s.done&&(s.from===b||s.to===b)).length;if(tr)L.push(tr+' lastebil'+(tr>1?'er':'')+' på vei');
 const hm=b.hpMax||b.maxhp||1;if(b.hp<hm*.99||(b.burning||0)>0)L.push('Skade '+Math.round((1-b.hp/hm)*100)+' %'+((b.burning||0)>.01?' · BRENNER':''));
 return L.slice(0,9)}
Object.assign(W.econ,{buy,work,price:priceOf,stock:(b,it)=>b&&b.inv?inv(b,it):0,buildingInfo:info,jobs:[],stats:{},
 powerAt(x,y){const k=W.blockAt(x,y);return !k||!EC.blkPow?true:!!EC.blkPow[k.idx]},addHeat:(a,why,x,y)=>addHeat(a,why,x,y,false),wanted:()=>lvl(),
 items:IT,tick:dh=>tick(dh),
 /* hurtigspoling for test: simulerer timer med økonomi, ordre og abstrakt transport (uten fysikk) */
 _fast(hours){const n=Math.round(hours*4);for(let i=0;i<n;i++){const dt=W.dayLen/96;W.t+=dt;W.clock=(W.clock+.25)%24;tick(.25);scanOrders();for(let k=0;k<3;k++)updShips(dt/3)}},accept:i=>{const o=EC.offers[i];if(o)accept(o)},offers:()=>{genOffers();return EC.offers},_s:EC});

/* ---------- UI ---------- */
const FNT=(w,s)=>w+' '+s+'px '+(typeof FONT!=='undefined'?FONT:'system-ui,sans-serif');
function fit(c,s,maxW,size,w){c.font=FNT(w||600,size);if(c.measureText(s).width<=maxW)return s;while(s.length>3&&c.measureText(s+'…').width>maxW)s=s.slice(0,-1);return s+'…'}
function mmRect(){const s=Math.min(118,E.W*.3);return{x:E.W-s-14,y:48,w:s+8,h:s+8}}
function ctrlBox(){const R=W.ctrlRects();let x0=1e9,y0=1e9;for(const k in R){x0=Math.min(x0,R[k].x);y0=Math.min(y0,R[k].y)}return{x0,y0}}
function cardY(){return E.W>E.H?140:ctrlBox().y0-52}
function btnRects(){return{opp:{x:16,y:106,w:80,h:28},by:{x:102,y:106,w:44,h:28}}}
function panelRect(){const mm=mmRect(),cb=ctrlBox();if(E.W>E.H*1.1){const x1=Math.min(mm.x,cb.x0)-10;return{x:160,y:10,w:Math.max(220,x1-160),h:E.H-20}}const y=mm.y+mm.h+8;return{x:10,y,w:E.W-20,h:Math.max(200,Math.min(cb.y0-10,E.H-160)-y)}}
function star(c,x,y,r,fill,col){c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r;c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}c.closePath();if(fill){c.fillStyle=col;c.fill()}else{c.strokeStyle=col;c.lineWidth=1.2;c.stroke()}}
function pill(c,r,label,on,col){c.fillStyle=on?'rgba(255,209,102,.92)':'rgba(10,12,20,.62)';E.rr(c,r.x,r.y,r.w,r.h,r.h/2);c.fill();c.strokeStyle=col||'rgba(255,255,255,.35)';c.lineWidth=1;c.stroke();E.txt(label,r.x+r.w/2,r.y+r.h/2+.5,12,on?'#141414':'#fff','center',800)}
function drawScreen(c){if(!EC.ok)return;const P=W.player,mm=mmRect();c.save();
 // drivstoffmåler ved siden av helsebaren
 const v=curVeh();if(v&&v.maxFuel){const fr=clamp(v.fuel/v.maxFuel,0,1),blink=fr<.15&&Math.floor(W.t*3)%2;E.txt('DRIVSTOFF',112,79,8,'rgba(255,255,255,.6)','left',800);c.fillStyle='rgba(255,255,255,.15)';E.rr(c,112,88,46,6,3);c.fill();c.fillStyle=blink?'#ff5a5a':fr<.25?'#ffb347':'#ffd98a';E.rr(c,112,88,46*fr,6,3);c.fill()}
 // ettersøkt-stjerner
 const L=lvl();if(L>0||EC.heat>.05){const left=150,right=mm.x-8,cx=(left+right)/2,cy=24,flash=EC.seen&&Math.floor(W.t*4)%2;
  for(let i=0;i<5;i++){const x=cx+(i-2)*19;star(c,x,cy,8,i<L,i<L?(flash?'#5a8cff':'#ff4a4a'):'rgba(255,255,255,.35)')}
  const frac=EC.heat-Math.floor(EC.heat);if(L<5){c.fillStyle='rgba(255,255,255,.12)';c.fillRect(cx-46,cy+13,92,2.5);c.fillStyle='#ff8a8a';c.fillRect(cx-46,cy+13,92*frac,2.5)}
  if(EC.arrestT>0){const a=EC.arrestT/3;c.fillStyle='rgba(10,12,20,.7)';E.rr(c,cx-55,cy+20,110,20,8);c.fill();c.fillStyle='#5a8cff';E.rr(c,cx-53,cy+33,106*a,4,2);c.fill();E.txt('STOPPET AV POLITIET',cx,cy+27,9,'#fff','center',800)}}
 // knapper
 const B=btnRects();pill(c,B.opp,EC.mis?'Oppdrag •':'Oppdrag',EC.panel==='oppdrag');pill(c,B.by,'By',EC.panel==='by',EC.st.power.black?'#ff6a5a':null);
 // aktiv oppdragsstatus
 const m=EC.mis,cy0=cardY();if(m){const w=E.W>E.H?Math.min(250,mm.x-26):Math.min(340,E.W-32),x=E.W>E.H?16:(E.W-w)/2,y=cy0,h=42;c.fillStyle='rgba(10,12,20,.72)';E.rr(c,x,y,w,h,10);c.fill();
  const t=missionTarget(m),d=t?Math.round(D2(P.x,P.y,t.x,t.y)):0,left=Math.max(0,(m.st==='wait'?m.patience:m.dl-m.t));
  let l1='',l2='';if(m.kind==='lev'){l1=(m.st==='pick'||m.st==='load'?'Hent '+m.it+' ved ':'Lever '+fq(m.it,m.loaded)+' '+m.it+' til ')+sname(m.st==='pick'||m.st==='load'?m.from:m.to)}
  else if(m.kind==='taxi')l1=m.st==='wait'||m.st==='board'?'Hent kunden (blå ring)':'Kjør kunden til '+sname(m.to);
  else if(m.kind==='amb')l1=m.st==='pick'||m.st==='load'?'Hent pasienten (rød ring)':'Kjør til sykehuset!';else if(m.kind==='brann')l1='Slukk brannen: '+m.btarget.name;
  const mmss=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
  l2=d+' m · '+(m.t>m.dl&&m.st!=='wait'?'FOR SENT':mmss(left))+' · '+fmt(m.payQ||m.pay)+' kr'+(m.cond<.995?' · last '+Math.round(m.cond*100)+' %':'');
  E.txt(fit(c,l1,w-16,12,800),x+8,y+13,12,t?t.c:'#fff','left',800);E.txt(l2,x+8,y+30,11,m.t>m.dl?'#ff9a7a':'rgba(255,255,255,.8)','left',600);
  if(m.hold>0&&(m.st==='load'||m.st==='unload'||m.st==='board')){const need=m.kind==='taxi'?(m.st==='board'?1.2:1):m.kind==='amb'?(m.st==='load'?2.5:1.5):3;c.fillStyle='#ffd166';c.fillRect(x+8,y+h-5,(w-16)*Math.min(1,m.hold/need),2.5)}
  // pil mot målet når det er utenfor skjermen
  if(t){const s=W.toScreen(t.x,t.y),cb=ctrlBox(),land=E.W>E.H,x0=26,x1=land?cb.x0-24:E.W-26,top=120,bot=land?E.H-40:cardY()-24;if(s.x<x0||s.x>x1||s.y<top||s.y>bot){const cx=(x0+x1)/2,cy=(top+bot)/2,dx=s.x-cx,dy=s.y-cy,k=Math.min(Math.abs(((x1-x0)/2)/(dx||1e-6)),Math.abs(((bot-top)/2)/(dy||1e-6))),ax=cx+dx*k,ay=cy+dy*k,a=Math.atan2(dy,dx);
   c.save();c.translate(ax,ay);c.rotate(a);c.fillStyle=t.c;c.globalAlpha=.9;c.beginPath();c.moveTo(12,0);c.lineTo(-8,-9);c.lineTo(-4,0);c.lineTo(-8,9);c.closePath();c.fill();c.restore();E.txt(d+' m',ax-Math.cos(a)*22,ay-Math.sin(a)*18,10,'#fff','center',800,.9)}}}
 // pumpe
 const F=EC.fill,py=E.W>E.H?(m?190:146):(m?cy0-30:cy0+18);if(F){c.fillStyle='rgba(10,12,20,.72)';E.rr(c,16,py,190,24,8);c.fill();E.txt('Fyller '+F.l.toFixed(1).replace('.',',')+' L · '+fmt(F.kr)+' kr ('+F.pr.toFixed(2).replace('.',',')+'/L)',24,py+12,11,'#ffd98a','left',700)}
 else if(EC.pumpMsg&&W.t-EC.pumpMsg.t<.6){c.fillStyle='rgba(10,12,20,.72)';E.rr(c,16,py,190,24,8);c.fill();E.txt(EC.pumpMsg.s,24,py+12,11,'#ffb08a','left',700)}
 else if(v&&!m&&EC.pumps.some(p=>D2(v.x,v.y,p.x,p.y)<14)){c.fillStyle='rgba(10,12,20,.6)';E.rr(c,16,py,190,24,8);c.fill();E.txt('Stopp ved en pumpe for å fylle',24,py+12,11,'rgba(255,255,255,.8)','left',600)}
 if(EC.fence&&!m){const y=E.W>E.H?190:cy0+46-24;c.fillStyle='rgba(10,12,20,.72)';E.rr(c,16,y-2,Math.min(300,E.W-32),22,8);c.fill();E.txt(fit(c,'Last: '+fq(EC.fence.it,EC.fence.amt)+' '+EC.fence.it+' – selg ved '+sname(EC.fence.b)+' ('+Math.round(EC.fence.d)+' m)',Math.min(300,E.W-32)-16,11,700),24,y+9,11,IT[EC.fence.it].col,'left',700)}
 if(EC.st.power.black||EC.st.power.shed){const s=EC.st.power.black?(EC.agg?'Strømbrudd · nødaggregat':'STRØMBRUDD'):'Utkobling: '+EC.st.power.shed+' bygg';E.txt(s,152,120,10,EC.st.power.black?'#ff8a7a':'#ffd166','left',800,.9)}
 if(EC.panel)drawPanel(c);
 c.restore()}
function drawPanel(c){const R=panelRect();EC.rows=[];EC.pr=R;c.fillStyle='rgba(8,10,18,.92)';E.rr(c,R.x,R.y,R.w,R.h,14);c.fill();c.strokeStyle='rgba(255,209,102,.35)';c.lineWidth=1;c.stroke();
 const close={x:R.x+R.w-40,y:R.y+6,w:34,h:30};E.txt('✕',close.x+17,close.y+15,16,'#fff','center',800,.8);EC.rows.push({r:close,a:'close'});
 if(EC.panel==='oppdrag')panelMissions(c,R);else panelCity(c,R)}
function panelMissions(c,R){E.txt('OPPDRAGSTAVLE',R.x+14,R.y+21,14,'#ffd166','left',900,1,1);let y=R.y+44;const P=W.player;
 const m=EC.mis;if(m){c.fillStyle='rgba(255,209,102,.12)';E.rr(c,R.x+8,y,R.w-16,48,10);c.fill();E.txt(fit(c,'Aktivt: '+m.title,R.w-120,12,800),R.x+16,y+15,12,'#ffd166','left',800);E.txt(fit(c,m.sub||'',R.w-120,11,500),R.x+16,y+33,11,'rgba(255,255,255,.7)','left',500);
  const b={x:R.x+R.w-92,y:y+9,w:80,h:30};pill(c,b,'AVBRYT',false,'#ff8a7a');EC.rows.push({r:b,a:'cancel'});y+=56}
 const v=curVeh();E.txt(v?'Du kjører: '+v.type+(v.type==='ambulanse'||v.type==='brannbil'?' – nødoppdrag tilgjengelig':''):P.mode==='foot'?'Du går til fots – finn en bil':'',R.x+14,y+8,11,'rgba(255,255,255,.55)','left',600);y+=20;
 const rowH=52;let i=0;for(const o of EC.offers){if(y+rowH>R.y+R.h-8)break;const col=o.kind==='lev'?IT[o.it].col:o.kind==='taxi'?'#5ad8ff':o.kind==='amb'?'#ff6a6a':'#ff7a3a';
  c.fillStyle='rgba(255,255,255,.05)';E.rr(c,R.x+8,y,R.w-16,rowH-6,10);c.fill();c.fillStyle=col;E.rr(c,R.x+8,y,4,rowH-6,2);c.fill();
  E.txt(fit(c,(i+1)+'. '+o.title,R.w-120,12,800),R.x+18,y+14,12,'#fff','left',800);E.txt(fit(c,o.sub,R.w-120,10,500),R.x+18,y+31,10,'rgba(255,255,255,.65)','left',500);
  const b={x:R.x+R.w-96,y:y+8,w:84,h:30};pill(c,b,fmt(o.pay)+' kr',false,col);EC.rows.push({r:b,a:'take',o});y+=rowH;i++}
 if(!EC.offers.length)E.txt('Ingen oppdrag akkurat nå',R.x+14,y+14,12,'rgba(255,255,255,.6)','left',600);
 E.txt('Stopp ved ringen for å laste/levere. Krasj skader lasten.',R.x+14,R.y+R.h-12,10,'rgba(255,255,255,.45)','left',500)}
function panelCity(c,R){const S=EC.st,P=S.power;E.txt('BYRAPPORT · '+W.fmtTime(W.clock),R.x+14,R.y+21,14,'#ffd166','left',900,1,1);let y=R.y+46;const x=R.x+14,lh=17;
 const line=(s,col,sz,w)=>{E.txt(fit(c,s,R.w-28,sz||11,w||600),x,y,sz||11,col||'rgba(255,255,255,.85)','left',w||600);y+=lh};
 const f1=v=>v.toFixed(1).replace('.',',');line('Strøm: behov '+f1(P.dem)+' MW · levert '+f1(P.del)+' MW · kapasitet '+f1(P.sup)+' MW',P.black?'#ff8a7a':P.shed?'#ffd166':'#9fe0ff',11,700);
 line(P.black?(EC.agg?'Strømbrudd! Nødaggregat gir 8 MW':'STRØMBRUDD – kraftverket leverer ikke'):P.shed?'Effektmangel: '+P.shed+' bygg koblet ut (rullerende)':'Nettet er stabilt – alle bygg har strøm',P.black?'#ff8a7a':P.shed?'#ffd166':'rgba(255,255,255,.65)');
 line('Arbeid: '+fmt(S.employed)+' i jobb · ledighet '+(S.unemp*100).toFixed(1).replace('.',',')+' % · '+fmt(EC.pop)+' innbyggere');
 line('Husholdninger '+fmt(EC.H.cash)+' kr · forbruk '+fmt(EC.H.spend)+' kr/time');line('Kommunekassa '+fmt(EC.K.cash)+' kr · bedrifter i minus: '+EC.bl.filter(b=>b.ec.cash<0&&b.ec.role.sched&&!b.ec.role.pub).length);
 y+=4;const cols=[0,.2,.4,.58,.78].map(f=>x+f*(R.w-28));const hd=['Vare','Per time','Lager','Pris','På vei'];hd.forEach((h,i)=>E.txt(h,cols[i],y,10,'rgba(255,209,102,.8)','left',800));y+=lh;
 for(const it of ITEMS){const I=IT[it],pr=S.price[it];c.fillStyle=I.col;c.fillRect(x-6,y-5,3,10);
  E.txt(it,cols[0],y,11,'#fff','left',700);E.txt(S.prodH[it]<10&&S.prodH[it]>0?S.prodH[it].toFixed(1).replace('.',','):fmt(S.prodH[it]),cols[1],y,11,'rgba(255,255,255,.85)','left',500);E.txt(fmt(S.stock[it])+' '+(I.u==='kasser'?'ks':I.u==='tonn'?'t':I.u),cols[2],y,11,'rgba(255,255,255,.85)','left',500);
  E.txt((it==='drivstoff'?pr.toFixed(1).replace('.',','):fmt(pr))+' kr',cols[3],y,11,pr>I.base*1.5?'#ff9a7a':pr<I.base*.95?'#9fe0a0':'rgba(255,255,255,.85)','left',500);E.txt(S.transit[it]>0?fmt(S.transit[it]):'–',cols[4],y,11,'rgba(255,255,255,.85)','left',500);y+=lh}
 {const k=W.buildings.find(b=>b.type==='kraftverk'),bs=W.buildings.filter(b=>b.type==='bensin'&&alive(b));line('Kraftverket: '+(alive(k)?fmt(inv(k,'drivstoff'))+' L brensel':'ØDELAGT')+' · bensinstasjoner '+(bs.length?Math.round(bs.reduce((a,b)=>a+inv(b,'drivstoff')/capOf(b,'drivstoff'),0)/bs.length*100):0)+' % fulle')}
 y+=4;line('Lastebiler i trafikk: '+S.trucks+' ('+S.tankers+' tankbiler) · leveranser '+S.delivered+' · tapt '+S.lost);
 const warn=[];for(const it of ITEMS){if(S.shortH[it]>PERCAP[it]*EC.pop/14.65*.15)warn.push('Mangel på '+it+' i butikkene');}
 const dead=W.buildings.filter(b=>b.ec.role.sched&&!alive(b)).length;if(dead)warn.push(dead+' arbeidsplasser er ødelagt');
 for(const it of ITEMS)if(S.importH[it]>.01)warn.push('Importerer '+it+' (dyrt)');
 line('Utrykning: '+EC.amb.length+' ambulanse · '+EC.fire.length+' brannbil · '+EC.pol.filter(u=>u.st!=='home').length+' politi · '+S.patients+' pasienter');
 for(const w of warn.slice(0,3))line('⚠ '+w,'#ffb08a');
 if(y<R.y+R.h-14)E.txt('Oppdrag tjent: '+fmt(S.earned)+' kr ('+S.missions+') · arrestasjoner '+S.arrests,x,R.y+R.h-12,10,'rgba(255,255,255,.45)','left',500)}
function tap(x,y){if(!EC.ok)return false;const B=btnRects();
 if(E.inR(B.opp,x,y)){EC.panel=EC.panel==='oppdrag'?null:'oppdrag';if(EC.panel)genOffers();W.sfx.play('click');return true}
 if(E.inR(B.by,x,y)){EC.panel=EC.panel==='by'?null:'by';W.sfx.play('click');return true}
 if(EC.panel){for(const r of EC.rows){if(E.inR(r.r,x,y)){if(r.a==='close')EC.panel=null;else if(r.a==='cancel'){endMission(false,'Oppdraget ble avbrutt')}else if(r.a==='take')accept(r.o);W.sfx.play('click');return true}}
  const R=EC.pr||panelRect();if(!E.inR(R,x,y))EC.panel=null;return true}
 return false}
if(typeof window!=='undefined'&&!window.__ecoKeys){window.__ecoKeys=true;addEventListener('keydown',e=>{if(!EC.ok||E.mode!=='play')return;
 if(e.code==='KeyO'){EC.panel=EC.panel==='oppdrag'?null:'oppdrag';if(EC.panel)genOffers()}else if(e.code==='KeyB'){EC.panel=EC.panel==='by'?null:'by'}else if(e.code==='Escape')EC.panel=null;
 else if(EC.panel==='oppdrag'&&/^Digit[1-6]$/.test(e.code)){const o=EC.offers[+e.code.slice(5)-1];if(o)accept(o)}})}

/* ---------- tegning i verden ---------- */
function ring(c,x,y,r,col,t){const pul=1+Math.sin(W.t*5)*.08;c.save();c.globalAlpha=.85;c.strokeStyle=col;c.lineWidth=.45;c.setLineDash([1.2,.8]);c.lineDashOffset=-W.t*2;c.beginPath();c.arc(x,y,r*pul,0,7);c.stroke();c.setLineDash([]);c.globalAlpha=.18;c.fillStyle=col;c.beginPath();c.arc(x,y,r*pul,0,7);c.fill();
 c.globalAlpha=.5;const top=W.persp(x,y,14);const g=c.createLinearGradient(x,y,top.x,top.y);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');c.strokeStyle=g;c.lineWidth=1.2;c.beginPath();c.moveTo(x,y);c.lineTo(top.x,top.y);c.stroke();
 if(t!=null&&t>0){c.globalAlpha=1;c.strokeStyle='#fff';c.lineWidth=.35;c.beginPath();c.arc(x,y,r*.7,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,t));c.stroke()}c.restore()}
function figure(c,x,y,col,lying){c.save();c.translate(x,y);c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.ellipse(.15,.2,.5,.35,0,0,7);c.fill();c.fillStyle=col;if(lying){c.fillRect(-.7,-.22,1.2,.44)}else{c.beginPath();c.arc(0,0,.32,0,7);c.fill()}c.fillStyle='#f2c9a0';c.beginPath();c.arc(lying?.65:0,lying?0:-.05,.17,0,7);c.fill();
 if(!lying){const a=Math.sin(W.t*8)*.4;c.strokeStyle=col;c.lineWidth=.14;c.beginPath();c.moveTo(.2,-.1);c.lineTo(.2+Math.cos(-1.2+a)*.5,-.1+Math.sin(-1.2+a)*.5);c.stroke()}c.restore()}
function drawMid(c){if(!EC.ok)return;// abstrakte lastebiler (uten kjøretøymodul)
 for(const s of EC.ships){if(!s.abs||s.done)continue;const p=absPos(s);if(!p||!W.inView(p.x,p.y,6))continue;c.save();c.translate(p.x,p.y);c.rotate(p.a||0);c.fillStyle='rgba(0,0,0,.3)';c.fillRect(-3.4,-1.0,7.2,2.3);c.fillStyle=s.it==='drivstoff'?'#d8dde2':'#c9a36b';c.fillRect(-3.6,-1.15,5.2,2.3);c.fillStyle='#3a6ea8';c.fillRect(1.8,-1.1,1.8,2.2);c.restore()}}
function drawHigh(c){if(!EC.ok)return;const m=EC.mis,P=W.player;
 if(m){const t=missionTarget(m);if(t){const need=m.kind==='taxi'?(m.st==='board'?1.2:1):m.kind==='amb'?(m.st==='load'?2.5:1.5):3;
   if(m.kind==='brann'){ring(c,t.dock.x,t.dock.y,4,t.c,null);c.save();c.globalAlpha=.25+.15*Math.sin(W.t*6);c.strokeStyle=t.c;c.lineWidth=.5;c.strokeRect(m.btarget.x0-1,m.btarget.y0-1,m.btarget.w+2,m.btarget.h+2);c.restore()}
   else ring(c,t.x,t.y,t.r,t.c,m.hold>0?m.hold/need:null);
   if(m.kind==='taxi'&&(m.st==='wait'||m.st==='board')&&!m.person)figure(c,m.pick.x,m.pick.y,'#5ad8ff',false);
   if(m.kind==='amb'&&(m.st==='pick'||m.st==='load')&&!m.victim&&m.syn)figure(c,m.syn.x,m.syn.y,'#e05050',true);
   // liten pil ved spilleren
   const d=D2(P.x,P.y,t.x,t.y);if(d>14){const a=Math.atan2(t.y-P.y,t.x-P.x),r=4.2,ax=P.x+Math.cos(a)*r,ay=P.y+Math.sin(a)*r;c.save();c.translate(ax,ay);c.rotate(a);c.globalAlpha=.85;c.fillStyle=t.c;c.beginPath();c.moveTo(1,0);c.lineTo(-.6,-.7);c.lineTo(-.3,0);c.lineTo(-.6,.7);c.closePath();c.fill();c.restore()}}}
 if(EC.fence){const d=EC.fence.b.dock;ring(c,d.x,d.y,5,IT[EC.fence.it].col,EC.fenceT>0?EC.fenceT/3:null)}
 // pumper når spilleren er i nærheten
 const v=curVeh();if(v){for(const p of EC.pumps){const d=D2(v.x,v.y,p.x,p.y);if(d>30||!W.inView(p.x,p.y,4))continue;const ok=alive(p.st)&&p.st.power&&inv(p.st,'drivstoff')>=1;c.save();c.globalAlpha=d<PUMP_R?.9:.45;c.strokeStyle=ok?'#7dffb0':'#ff6a5a';c.lineWidth=.25;c.beginPath();c.arc(p.x,p.y,PUMP_R*.8,0,7);c.stroke();c.restore()}}
 // skadde personer markeres når spilleren kjører ambulanse
 if(v&&v.type==='ambulanse')for(const p of EC.victims){if(p._dead||!p.injured||!W.inView(p.x,p.y,3))continue;c.save();c.globalAlpha=.6+.3*Math.sin(W.t*6);c.strokeStyle='#ff6a6a';c.lineWidth=.3;c.beginPath();c.arc(p.x,p.y,1.6,0,7);c.stroke();c.restore()}}

/* ---------- modulregistrering ---------- */
W.mods.push({name:'economy_fuel',order:15,update(){if(!EC.ok)return;const P=W.player,v=P.mode==='car'?P.veh:null;if(!v)return;ensureFuel(v);if(v.fuel<=0&&v.ctrl){v.ctrl.throttle=0}}});
W.mods.push({name:'economy',order:40,init,contact,drawMid,drawHigh,drawScreen,tap,
 update(dt){if(!EC.ok)return;EC.spawnedNow=null;
  EC.acc+=dt;if(EC.acc>=.5){tick(EC.acc*24/W.dayLen);EC.acc=0}
  updEvents();updFuel(dt);updPumps(dt);
  EC.orderT-=dt;if(EC.orderT<=0){EC.orderT=2.5;scanOrders()}
  updShips(dt);updEmergency(dt);updPolice(dt);updCops(dt);updHearse(dt);
  EC.offerT-=dt;if(EC.offerT<=0){EC.offerT=2;genOffers()}
  updMission(dt);updFence(dt);updMarkers()}});
})();
