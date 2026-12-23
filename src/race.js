/* ===== SVING – GATEKAMP: løp, baner, karriere, garasje, menyer og HUD (agent LØP) =====
   Bygger baner av byens veinett, styrer løpet (nedtelling, runder, sjekkpunkter, plassering), resultater og lagring.
   Alle andre moduler er valgfrie: reserveløsninger finnes for biler, AI, nitro, lyd og effekter. */
(function(){
'use strict';
const TAU=Math.PI*2,hyp=Math.hypot,cl=E.clamp,lerp=E.lerp,{sin,cos,abs,min,max,floor,ceil,round,atan2,sqrt}=Math;
const R={};W.raceUI=R;

/* ---------------- baner (nodeløkker i veinettet: [i,j]) ---------------- */
// Baner: punkter i meter [x,y,r] (r = hjørneradius) – eller nodeløkker [i,j] i veinettet (nodes).
// FIKS2-LØP: lange gater gjennom byen + Ringveien rundt byen (senterlinje 45 m utenfor: x/y = −45 og 693) med store svinger.
// FIKS3-LØP (P2-H): Elvekaia starter tidlig på rettstrekningen (startAt) (første sving ~675 m etter start, før ~405 m).
// Bykryss tåler r ≈ 20 (bygningene står ≥ 10 m fra krysset), tilkoblingene til ringen r ≈ 40, ringhjørnene r 80.
const G=72,RA=-45,RB=693;
const TRACKS=[
 {id:'kaia',name:'Elvekaia',area:'Havna og elva',type:'bane',laps:3,time:'skumring',pts:[[RA-36,144,35],[RB+36,144,35],[RB+36,216,35],[RA-36,216,35]],col:'#3dd6ff',startAt:.16,chic:1,
  desc:'Motorveien langs elva: to kaier på 700 m, to brosvinger og over 200 km/t.'},
 {id:'sentrum',name:'Sentrumsringen',area:'Sentrum',type:'bane',laps:3,time:'dag',pts:[[RA,4*G,71],[RB,4*G,71],[RB,6*G,71],[RA,6*G,71]],col:'#ffd166',chic:1,
  desc:'Tvers gjennom sentrum på de lengste gatene, med vide svinger ute på ringen.'},
 {id:'ring',name:'Ringveien',area:'Motorveien rundt byen',type:'bane',laps:2,time:'natt',pts:[[RA,RA,80],[RB,RA,80],[RB,RB,80],[RA,RB,80]],col:'#ff5fa8',chic:2,
  desc:'Fire lange strekk og fire vide svinger. Gass i bånn hele veien.'},
 {id:'broer',name:'Broløkka',area:'Elva og broene',type:'bane',laps:3,time:'natt',pts:[[3*G,RA,40],[7*G,RA,40],[7*G,RB,40],[3*G,RB,40]],col:'#6ec8ff',
  desc:'Nord–sør tvers over byen: to bybroer per runde, lange strekk i nattmørket.'},
 {id:'femBroer',name:'Fem broer',area:'Elva og broene',type:'sprint',laps:1,time:'skumring',pts:[[RA,620,0],[RA,RA,80],[3*G,RA,40],[3*G,6*G,20],[6*G,6*G,20],[6*G,RA,40],[RB,RA,80],[RB,6*G,40],[8*G,6*G,20],[8*G,20,0]],col:'#ff9a5a',
  desc:'Sprint over fem broer med lange strekk mellom svingene.'},
 {id:'villa',name:'Villaveien',area:'Boligstrøket',type:'bane',laps:3,time:'skumring',pts:[[RA,7*G,40],[RB,7*G,40],[RB,RB,80],[RA,RB,80]],col:'#9dff8a',
  desc:'Hekker og postkasser: én lang gate tvers over byen, og ringveien tilbake.'},
 {id:'stal',name:'Stålverksløkka',area:'Industrien',type:'bane',laps:3,time:'natt',pts:[[3*G,5*G,20],[RB,5*G,40],[RB,RB,80],[3*G,RB,40]],col:'#ff6a3d',
  desc:'Rundt stålverket og ut på ringveien i full fart.'},
 {id:'skog',name:'Skogsrally',area:'Skogen',type:'bane',laps:3,time:'dag',pts:[[RA,5*G,40],[3*G,5*G,20],[3*G,RB,40],[RA,RB,80]],col:'#5fd17a',
  desc:'Langs skogkanten, en hoppbakke og en vid sving i sørvest.'},
 {id:'gard',name:'Gårdstunet',area:'Gården',type:'drift',laps:2,time:'dag',nodes:[[0,0],[4,0],[4,1],[2,1],[2,2],[0,2]],col:'#e9d66b',
  desc:'Drift-prøve på bygdeveien. Vinkel × fart × varighet.'},
 {id:'storby',name:'Storbyløypa',area:'Hele byen',type:'bane',laps:2,time:'natt',pts:[[RA,RA,80],[RB,RA,80],[RB,5*G,40],[RA,5*G,40]],col:'#c58aff',
  desc:'Den lange: ringveien i nord og tvers gjennom hele byen.'}];
const CDL=.8; // sekunder per nedtellingslys (3 lys → KJØR etter 2,4 s)
const TIMES={dag:13.2,skumring:18.55,natt:23.4};
const TYPES={bane:'Bane',sprint:'Sprint',drift:'Drift-prøve',tid:'Tidskjøring',utslag:'Utslagsløp'};
const TYPEDESC={bane:'Rundbane mot motstandere',sprint:'Fra A til B, først i mål vinner',drift:'Samle driftpoeng med kombo',tid:'Alene mot klokka og spøkelsesbilen',utslag:'Sistemann ute etter hver runde'};

/* ---------------- biler (reserve hvis BIL ikke har levert W.CARS) ---------------- */
const CARS_FB=[
 {id:'hatch',name:'Vepsen GTi',cls:'C',price:0,type:'personbil',desc:'Kvikk hot hatch. Lett og lekende.',stats:{fart:.45,aks:.5,grep:.62,vekt:.3},cols:['#e8402a','#f2f2f2','#2f6db5','#ffd166']},
 {id:'muskel',name:'Bøffel V8',cls:'C',price:9000,type:'sportsbil',desc:'Stort brøl, lite grep.',stats:{fart:.6,aks:.62,grep:.42,vekt:.65},cols:['#1d1d22','#c8302a','#e8b23a']},
 {id:'rally',name:'Grus-Elg R4',cls:'B',price:22000,type:'personbil',desc:'Firehjulsdrift og stålkontroll.',stats:{fart:.62,aks:.7,grep:.75,vekt:.45},cols:['#2a5fd0','#f2f2f2','#3c8a4a']},
 {id:'drift',name:'Sidelengs S-15',cls:'B',price:26000,type:'sportsbil',desc:'Bygd for å gå på tvers.',stats:{fart:.66,aks:.66,grep:.5,vekt:.4},cols:['#ff5fa8','#7a40ff','#f2f2f2']},
 {id:'super',name:'Nordlys GT',cls:'A',price:60000,type:'sportsbil',desc:'Superbil med kort lunte.',stats:{fart:.86,aks:.85,grep:.78,vekt:.4},cols:['#f2a51a','#12c2a0','#e8402a']},
 {id:'hyper',name:'Fjordlyn X',cls:'S',price:140000,type:'sportsbil',desc:'Det raskeste i byen.',stats:{fart:1,aks:.95,grep:.85,vekt:.35},cols:['#f2f2f2','#111','#3dd6ff']},
 {id:'lastebil',name:'Gamle-Tor',cls:'C',price:4000,type:'lastebil',desc:'Gammel lastebil. For moro skyld.',stats:{fart:.3,aks:.25,grep:.55,vekt:1},cols:['#b5452f','#3c6a8a']}];
const CLASSES=[{id:'C',name:'Klasse C',sub:'Gatekjørere'},{id:'B',name:'Klasse B',sub:'Sport'},{id:'A',name:'Klasse A',sub:'Super'},{id:'S',name:'Klasse S',sub:'Mesterskapet'}];
const CLSV={C:0,B:1,A:2,S:3};
const CLS_OF={spire:'C',trofast:'C',bolt:'C',kaze:'C',hammer:'B',sabel:'B',nordlys:'A',falk:'S'};
let _cl=null,_clSrc=null;
function carList(){const C=W.CARS;if(_cl&&_clSrc===C)return _cl;_clSrc=C;let L=null;if(Array.isArray(C))L=C;else if(C&&typeof C==='object')L=Object.keys(C).map(k=>Object.assign({id:k},C[k]));
 if(!L||!L.length){_cl=CARS_FB.slice();return _cl}
 _cl=L.map(c=>{const pr=c.price!=null?c.price:c.pris||0;const cls=c.cls||CLS_OF[c.id]||(pr<23000?'C':pr<40000?'B':pr<70000?'A':'S');
  return{id:c.id,name:c.name||c.navn||c.id,cls,kind:c.klasse||'',price:pr,desc:c.desc||c.beskr||'',cols:c.cols||c.farger||['#e8402a'],type:c.type||'sportsbil',stats:c.stats,bil:true}});
 _cl.sort((a,b)=>(CLSV[a.cls]-CLSV[b.cls])||(a.price-b.price));return _cl}
function carStats(car,up){if(car.bil&&W.carStats){try{const s=W.carStats(car.id,up||{});return{fart:s.toppfart/10,aks:s.akselerasjon/10,grep:s.grep/10,vekt:s.vekt/10,drift:s.drift/10}}catch(e){}}const st=car.stats||{};return{fart:st.fart||.5,aks:st.aks||.5,grep:st.grep||.5,vekt:st.vekt||.5,drift:st.drift||.4}}
function uLv(lv){return{motor:lv,turbo:lv,nitro:lv,dekk:lv,fjaering:lv,vekt:max(0,lv-1)}}
function perfIdx(car,up){const st=carStats(car,up||{});return st.fart*.35+st.aks*.4+st.grep*.25}
function carById(id){return carList().find(c=>c.id===id)||carList()[0]}
const UPG=[{id:'motor',n:'Motor'},{id:'turbo',n:'Turbo'},{id:'nitro',n:'Nitro'},{id:'dekk',n:'Dekk'},{id:'fjaering',n:'Fjæring'},{id:'vekt',n:'Vekt'}];
const upCost=(car,lv,k)=>{if(car.bil&&W.upgradeCost&&k){const c=W.upgradeCost(k,lv+1);if(c)return c}return round((800+(car.price||5000)*.12)*[1,1.8,3.2][lv]/50)*50};
const PAINTS=['#e8402a','#ff7a1a','#ffd166','#9dff8a','#2fbf71','#12c2a0','#3dd6ff','#2f6db5','#7a40ff','#ff5fa8','#f2f2f2','#9aa0aa','#3a3d44','#111216','#b08a4a','#6e2a24'];

/* ---------------- førere ---------------- */
const DRIVERS=[
 {name:'Tor «Turbo» Haugen',style:'aggressiv',skill:.92,col:'#ff4a3a'},{name:'Sunniva Lid',style:'forsiktig',skill:.86,col:'#3dd6ff'},
 {name:'Mikkel Sideveis',style:'driftkonge',skill:.88,col:'#ff5fa8'},{name:'Aisha Berg',style:'balansert',skill:.95,col:'#ffd166'},
 {name:'Jonas Kvam',style:'aggressiv',skill:.84,col:'#9dff8a'},{name:'Ingrid Rønning',style:'balansert',skill:.9,col:'#c58aff'},
 {name:'Kåre Sletta',style:'forsiktig',skill:.8,col:'#f2a51a'},{name:'Lin Strand',style:'driftkonge',skill:.87,col:'#12c2a0'}];

/* ---------------- karriere ---------------- */
// FIKS2-LØP: Elvekaia først (åpen fra start), raske baner tidlig. Neste løp åpnes ved topp 5 (drift/tid: kjørt én gang); de to første er alltid åpne.
const CAREER={
 C:[{t:'kaia',type:'bane',laps:2,prize:3500,opp:5},{t:'sentrum',type:'bane',laps:2,prize:4000,opp:5},{t:'villa',type:'bane',laps:2,prize:4000,opp:5},{t:'gard',type:'drift',laps:2,prize:3600,opp:0,goal:null},{t:'femBroer',type:'sprint',prize:4800,opp:5},{t:'broer',type:'utslag',laps:4,prize:7000,opp:4,final:true}],
 B:[{t:'stal',type:'bane',laps:3,prize:7000,opp:6},{t:'skog',type:'tid',laps:3,prize:6000,opp:0,goal:'gull'},{t:'ring',type:'bane',laps:2,prize:7500,opp:6},{t:'villa',type:'sprint',prize:7500,opp:6},{t:'gard',type:'drift',laps:3,prize:7000,opp:0,goal:null},{t:'storby',type:'bane',laps:2,prize:12000,opp:6,final:true}],
 A:[{t:'broer',type:'bane',laps:3,prize:13000,opp:7},{t:'kaia',type:'utslag',laps:5,prize:15000,opp:5},{t:'femBroer',type:'sprint',prize:15000,opp:7},{t:'stal',type:'tid',laps:3,prize:13000,opp:0,goal:'gull'},{t:'storby',type:'bane',laps:3,prize:24000,opp:7,final:true}],
 S:[{t:'skog',type:'bane',laps:4,prize:28000,opp:7},{t:'storby',type:'utslag',laps:4,prize:32000,opp:4},{t:'ring',type:'bane',laps:3,prize:32000,opp:7},{t:'sentrum',type:'bane',laps:5,prize:50000,opp:7,final:true}]};
const CLASS_BONUS=[8000,15000,25000]; // mesterskapsbonus når neste klasse låses opp

/* ---------------- lagring ---------------- */
const starter=()=>{const L=carList(),c=L.find(q=>!q.price)||L[0];return c};
const SAVE_DEF=()=>{const c=starter();return{money:3000,car:c.id,owned:{[c.id]:{up:{},col:c.cols[0]}},career:{},records:{},unlocked:{C:true},stats:{races:0,wins:0,podiums:0}}};
R.save=null;
function load(){let s=E.get('save',null);if(!s||typeof s!=='object')s=SAVE_DEF();const d=SAVE_DEF();for(const k in d)if(s[k]==null)s[k]=d[k];const ids=new Set(carList().map(c=>c.id));for(const k in s.owned)if(!ids.has(k))delete s.owned[k];if(!Object.keys(s.owned).length){const c=starter();s.owned[c.id]={up:{},col:c.cols[0]}}if(!s.owned[s.car])s.car=Object.keys(s.owned)[0];R.save=s}
function save(){E.set('save',R.save)}
const SET=()=>W.settings;
function setDefaults(){const S=W.settings;if(S.assist==null)S.assist=true;if(S.music==null)S.music=.7;if(S.sfx==null)S.sfx=.9;if(!S.quality)S.quality='auto';S.rain=false;
 // KAMERA (runde 7): ratt er ny standard styring (én gang, også for lagrede innstillinger), følgekamera standard
 if(S.steerV!==2){S.steerV=2;S.steer='ratt';W.saveSettings&&W.saveSettings()}if(S.cam!=='følg'&&S.cam!=='nord')S.cam='følg';W.camFollow=S.cam!=='nord'}

/* ---------------- banebygging ---------------- */
const B=()=>W.B;
function nodeXY(n){return{x:n[0]*W.B,y:n[1]*W.B}}
function trackPts(def){return def.pts?def.pts.map(q=>({x:q[0],y:q[1],r:q[2]==null?20:q[2]})):def.nodes.map(n=>({x:n[0]*W.B,y:n[1]*W.B,r:14}))}
const offCity=(x,y)=>x<-5||x>W.SIZE+5||y<-5||y>W.SIZE+5;
function buildLine(P,closed){ // avrundede hjørner (sirkelbue, radius per hjørne) og jevn sampling (~3 m)
 const n=P.length,raw=[];
 for(let k=0;k<n;k++){const p=P[k],pr=P[(k-1+n)%n],nx=P[(k+1)%n];
  if(!closed&&(k===0||k===n-1)){raw.push({x:p.x,y:p.y});continue}
  const ax=p.x-pr.x,ay=p.y-pr.y,al=hyp(ax,ay)||1,bx=nx.x-p.x,by=nx.y-p.y,bl=hyp(bx,by)||1,dot=(ax*bx+ay*by)/(al*bl);
  if(dot>.98||!(p.r>0)){raw.push({x:p.x,y:p.y});continue}
  const r=min(p.r,al/2-1,bl/2-1),s0={x:p.x-ax/al*r,y:p.y-ay/al*r},s1={x:p.x+bx/bl*r,y:p.y+by/bl*r};
  // sirkelbue tangent til begge gatene (jevn krumning – en bezier har krappere topp)
  const ux=ax/al,uy=ay/al,vx=bx/bl,vy=by/bl,cr=ux*vy-uy*vx,sg=cr>0?1:-1,th=Math.acos(cl(dot,-1,1)),Rr=r/Math.tan(th/2),cx=s0.x-uy*sg*Rr,cy=s0.y+ux*sg*Rr,f0=atan2(s0.y-cy,s0.x-cx),nq=max(4,Math.ceil(th*Rr/1.5));
  for(let q=0;q<=nq;q++){const f=f0+sg*th*q/nq;raw.push({x:cx+cos(f)*Rr,y:cy+sin(f)*Rr})}}
 if(closed)raw.push({x:raw[0].x,y:raw[0].y});
 // sampling
 const out=[];let acc=0;const step=3;out.push({x:raw[0].x,y:raw[0].y});let carry=0;
 for(let k=1;k<raw.length;k++){const a=raw[k-1],b=raw[k],l=hyp(b.x-a.x,b.y-a.y);if(l<1e-6)continue;let d=step-carry;while(d<=l){out.push({x:a.x+(b.x-a.x)*d/l,y:a.y+(b.y-a.y)*d/l});d+=step}carry=l-(d-step)}
 if(closed){const f=out[0],L=out[out.length-1];if(hyp(f.x-L.x,f.y-L.y)<1.5)out.pop()}else{const e=raw[raw.length-1],L=out[out.length-1];if(hyp(e.x-L.x,e.y-L.y)>1)out.push({x:e.x,y:e.y})}
 let s=0;for(let k=0;k<out.length;k++){if(k)s+=hyp(out[k].x-out[k-1].x,out[k].y-out[k-1].y);out[k].s=s;out[k].w=W.RW}
 const M=out.length;for(let k=0;k<M;k++){const a=out[closed?(k-1+M)%M:max(0,k-1)],b=out[closed?(k+1)%M:min(M-1,k+1)];out[k].a=atan2(b.y-a.y,b.x-a.x)}
 const length=closed?s+hyp(out[0].x-out[M-1].x,out[0].y-out[M-1].y):s;
 // krumning
 for(let k=0;k<M;k++){const a=out[closed?(k-3+M)%M:max(0,k-3)],b=out[closed?(k+3)%M:min(M-1,k+3)];out[k].k=abs(E.angDiff(a.a,b.a))/18}
 // bredere i svingene: ideallinja kan kutte over fortauskanten (murer og bygninger står ≥ 8,4 m fra krysset)
 for(let k=0;k<M;k++){let km=0;for(let d=-4;d<=4;d++){const j=closed?(k+d+M)%M:cl(k+d,0,M-1);km=max(km,out[j].k)}const o=out[k];o.off=offCity(o.x,o.y);o.hw=!!(W.onHighway&&W.onHighway(o.x,o.y));o.w=o.off?(km>.012?14:12):W.RW+1*cl(km*14,0,1)}
 return{line:out,length}}
// FIKS3-LØP: s, retning og krumning på nytt etter at linja er flyttet (chikaner); gir ny lengde
function lineFix(out,closed){const M=out.length;let s=0;for(let k=0;k<M;k++){if(k)s+=hyp(out[k].x-out[k-1].x,out[k].y-out[k-1].y);out[k].s=s}
 for(let k=0;k<M;k++){const a=out[closed?(k-1+M)%M:max(0,k-1)],b=out[closed?(k+1)%M:min(M-1,k+1)];out[k].a=atan2(b.y-a.y,b.x-a.x)}
 for(let k=0;k<M;k++){const a=out[closed?(k-3+M)%M:max(0,k-3)],b=out[closed?(k+3)%M:min(M-1,k+3)];out[k].k=abs(E.angDiff(a.a,b.a))/18}
 return closed?s+hyp(out[0].x-out[M-1].x,out[0].y-out[M-1].y):s}
// Chikane = slak S innenfor veibredden: linja flyttes ±A sideveis (glatt: 2·sin³·cos, null helning i endene) og banebredden smalner til ~5,2 m
// ved toppene; dekkstabler markerer den sperrede delen. Toppene ligger ~60 m (by) / 70 m (motorvei) fra hverandre → r ≈ 170–250 m, ≈ 150–190 km/t.
function addChicanes(line,closed,n,atStart){const M=line.length,runs=[];let cur=null;
 for(let q=0;q<(closed?M*2:M);q++){const k=q%M,st=line[k].k<.004;if(st){if(!cur){cur={a:q,b:q};runs.push(cur)}else cur.b=q;if(cur.b-cur.a>=M-1)break}else cur=null}
 const C=[];for(const r of runs){if(closed&&r.a>=M)continue;const len=(r.b-r.a)*3;if(len<420)continue;
  const has0=closed?(r.a<=0&&r.b>=0)||(r.a<=M&&r.b>=M)||r.a===0:r.a<=20;const atEnd=!closed&&r.b>=M-2;if(has0||atEnd)continue;C.push(r)}
 if(closed){const r0=runs.find(r=>r.a===0);if(r0){/* start midt i en rettstrekning som også går over linjeslutt */const tail=runs.filter(r=>r.b>=M-1&&r!==r0);for(const t of tail){const i=C.indexOf(t);if(i>=0)C.splice(i,1)}}}
 const pick=C.length<=n?C:n===1?[C.slice().sort((p,q)=>(q.b-q.a)-(p.b-p.a))[0]]:[C[0],C[C.length-1]].concat(C.slice(1,n-1));
 if(atStart&&closed){const r0=runs.find(r=>r.a===0);if(r0&&(r0.b-r0.a)*3>520)pick.unshift({a:0,b:r0.b,mid:round(r0.b*atStart)})} // chikane på startstrekningen (andel fra startstreken til svingen)
 const out=[];pick.forEach((r,ci)=>{const mid=r.mid!=null?r.mid:round((r.a+r.b)/2)%M,W0=line[mid].w||W.RW,hwy=W0>10.5,Lt=hwy?210:180,np=round(Lt/3),i0=mid-floor(np/2),wmin=5.2,A=W0/2-wmin/2-.15,side=ci%2?-1:1;
  const ch={pts:[],side,W0,i0:((i0%M)+M)%M,np};
  for(let q=0;q<=np;q++){const k=((i0+q)%M+M)%M,p=line[k],u=q/np,f=2*Math.pow(sin(Math.PI*u),3)*cos(Math.PI*u)/.6495,o=A*f*side,g=Math.pow(abs(f),1.2),nx=-sin(p.a),ny=cos(p.a);
   ch.pts.push({k,rx:p.x,ry:p.y,a:p.a,o,w:W0-(W0-wmin)*g});p.x+=nx*o;p.y+=ny*o;p.w=W0-(W0-wmin)*g;p.chic=true}
  out.push(ch)});
 return out}
function idealLine(line,closed){const M=line.length,o=[];
 for(let k=0;k<M;k++){let sx=0,sy=0,n=0;for(let d=-7;d<=7;d++){let j=k+d;if(closed)j=(j+M)%M;else j=cl(j,0,M-1);const w=1-abs(d)/8;sx+=line[j].x*w;sy+=line[j].y*w;n+=w}
  let x=sx/n,y=sy/n;const L=line[k],dx=x-L.x,dy=y-L.y,dm=hyp(dx,dy),lim=L.w/2-1.8;if(dm>lim){x=L.x+dx/dm*lim;y=L.y+dy/dm*lim}o.push({x,y})}
 return o}

function nearestIdx(T,x,y,hint,win){const L=T.line,M=L.length;let bi=-1,bd=1e18;
 if(hint!=null&&hint>=0){for(let d=-win;d<=win;d++){let j=hint+d;if(T.closed)j=(j+M)%M;else if(j<0||j>=M)continue;const p=L[j],dd=(p.x-x)**2+(p.y-y)**2;if(dd<bd){bd=dd;bi=j}}if(bd<14*14)return{i:bi,d:sqrt(bd)}}
 for(let j=0;j<M;j++){const p=L[j],dd=(p.x-x)**2+(p.y-y)**2;if(dd<bd){bd=dd;bi=j}}return{i:bi,d:sqrt(bd)}}
function sAt(T,i,x,y){const L=T.line,p=L[i];return p.s+(x-p.x)*cos(p.a)+(y-p.y)*sin(p.a)}
function ptAtS(T,s){const L=T.line,M=L.length;if(T.closed)s=((s%T.length)+T.length)%T.length;else s=cl(s,0,L[M-1].s);
 let lo=0,hi=M-1;while(lo<hi){const m=(lo+hi+1)>>1;if(L[m].s<=s)lo=m;else hi=m-1}const p=L[lo],d=s-p.s;return{x:p.x+cos(p.a)*d,y:p.y+sin(p.a)*d,a:p.a,i:lo,w:p.w}}
R.ptAtS=ptAtS;

function makeTrack(def,type,laps){
 const closed=type!=='sprint'&&def.type!=='sprint';const tp=type||def.type;let {line,length}=buildLine(trackPts(def),closed);
 let startI;
 if(closed){ // start på midten av den lengste rettstrekningen
  const M=line.length;let best=0,bl=0,cur=0,cs=0;for(let q=0;q<M*2;q++){const k=q%M;if(line[k].k<.004){if(!cur)cs=q;cur++;if(cur>bl&&cur<M&&(!def.startXY||hyp(line[cs%M].x-def.startXY[0],line[cs%M].y-def.startXY[1])<120)){bl=cur;best=cs}}else cur=0}
  startI=(best+floor(bl*(def.startAt!=null?def.startAt:.45)))%M;line=line.slice(startI).concat(line.slice(0,startI));let s=0;for(let k=0;k<M;k++){if(k)s+=hyp(line[k].x-line[k-1].x,line[k].y-line[k-1].y);line[k].s=s}startI=0}
 else startI=14;
 // FIKS3-LØP: chikaner (slak S) midt på de lengste rettstrekningene (ikke startstrekningen) – rytme uten at snittfarten faller
 if(def.hairW)for(const p of line)if(p.off&&p.w>=14)p.w=def.hairW;
 const chics=def.chic&&tp!=='drift'?addChicanes(line,closed,def.chic,def.chicStart):[];
 if(chics.length){length=lineFix(line,closed)}
 const T={id:def.id,name:def.name,area:def.area,type:tp,laps:tp==='sprint'?1:(laps||def.laps),time:def.time,clock:TIMES[def.time],col:def.col,closed,line,length,def,
  barriers:[],props:[],ramps:[],crowd:[],stands:[],banners:[],checkpoints:[],grid:[],shortcuts:[],signs:[],chics,runout:0};
 T.ideal=idealLine(line,closed);
 const M=line.length,L=line;
 const sp=L[startI];T.start={i:startI,x:sp.x,y:sp.y,a:sp.a,w:sp.w,s:sp.s};
 // FIKS3-LØP (P1-A): sprintmålet ligger ≥ 110 m (helst 300 m) før enden av linja – utkjøringssone der bilene bremser mykt ned etter målgang
 let runPts=0;if(!closed){let k=M-1;while(k>startI+40&&L[k].k<.004)k--;runPts=round(cl((L[M-1].s-L[k].s)-80,110,380)/3)}T.runout=runPts*3;
 const finI=closed?0:max(startI+60,M-1-runPts);T.finish={i:finI,x:L[finI].x,y:L[finI].y,a:L[finI].a,w:L[finI].w,s:L[finI].s};
 if(!closed){T.length=T.finish.s}
 // snarvei
 let skipA=-1,skipB=-1;
 if(def.shortcut&&closed){const a=nodeXY(def.shortcut[0]),b=nodeXY(def.shortcut[1]);const ia=nearestIdx(T,a.x,a.y).i,ib=nearestIdx(T,b.x,b.y).i;skipA=L[ia].s;skipB=L[ib].s;T.shortcuts.push({ax:a.x,ay:a.y,bx:b.x,by:b.y,sa:skipA,sb:skipB,from:ia,to:ib});
  T.signs.push({x:a.x+(b.x-a.x)*.25,y:a.y+(b.y-a.y)*.25,a:atan2(b.y-a.y,b.x-a.x),txt:'SNARVEI'})}
 // sjekkpunkter
 const ncp=closed?max(4,round(T.length/260)):max(4,round(T.length/240));
 for(let q=1;q<=ncp;q++){let s=closed?T.length*q/(ncp+ (closed?0:0)):T.start.s+(T.finish.s-T.start.s)*q/ncp;if(closed&&q===ncp)s=0;
  if(skipA>=0&&s>skipA-10&&s<skipB+10)s=skipB+14;const p=ptAtS(T,s);T.checkpoints.push({i:p.i,x:p.x,y:p.y,a:p.a,w:p.w,s:closed&&q===ncp?T.length:s,last:q===ncp})}
 // startrutenett
 for(let r=0;r<8;r++){const back=7+floor(r/2)*9+(r%2)*4.5,p=ptAtS(T,T.start.s-back),side=(r%2?1:-1)*2.5;/* FIKS3-LØP (P2-H): lengre og mer forskjøvet rutenett */T.grid.push({x:p.x-sin(p.a)*side,y:p.y+cos(p.a)*side,a:p.a})}
 // sperringer for sidegater + publikum bak dem – geometrisk: alle kryss banelinja går gjennom, tilkoblinger og Ringveien
 const nearLine=(x,y,r)=>{const r2=r*r;for(let k=0;k<M;k++){const p=L[k],dx=p.x-x,dy=p.y-y;if(dx*dx+dy*dy<r2)return true}return false};
 const lineDist=(x,y)=>{let b=1e18;for(let k=0;k<M;k++){const p=L[k],d=(p.x-x)**2+(p.y-y)**2;if(d<b)b=d}return sqrt(b)};
 const dist=W.districtOf,H=W.highway;
 const addBar=(x,y,a,len,kind,crowd,cdx,cdy)=>{T.barriers.push({x,y,a,len,kind,dx:cdx||0,dy:cdy||0});
  if(crowd){const cx=x+cdx*4.2,cy=y+cdy*4.2,g=W.groundAt(cx,cy);if(g!=='water'&&g!=='bridge'&&!(W.buildingAt&&W.buildingAt(cx,cy,1)))T.crowd.push({x:cx,y:cy,a:atan2(-cdy,-cdx),w:W.RW+1,d:5,n:22+floor(W.rng()*10),seed:floor(W.rng()*1e6)})}};
 for(const n of W.nodes){if(!nearLine(n.x,n.y,13))continue;const dirs=[];for(const nb of n.nb){const m=W.nodes[nb];dirs.push([Math.sign(m.x-n.x),Math.sign(m.y-n.y)])}
  if(H){if(n.i===0&&n.j>0&&n.j<W.N)dirs.push([-1,0]);if(n.i===W.N&&n.j>0&&n.j<W.N)dirs.push([1,0]);if(n.j===0&&n.i>0&&n.i<W.N)dirs.push([0,-1]);if(n.j===W.N&&n.i>0&&n.i<W.N)dirs.push([0,1])}
  for(const [dx,dy] of dirs){if(nearLine(n.x+dx*16,n.y+dy*16,5))continue;const o0=W.RW/2+2.2,hl=(W.RW+W.SW*2+1.2)/2,bx0=n.x+dx*o0-dy*hl,by0=n.y+dy*o0+dx*hl,bx1=n.x+dx*o0+dy*hl,by1=n.y+dy*o0-dx*hl;let hitL=false;for(let k=0;k<M&&!hitL;k++)if(E.segDist(L[k].x,L[k].y,bx0,by0,bx1,by1)<(L[k].w||10)/2+.8)hitL=true;if(hitL)continue;
   const bx=floor((n.x+dx*20+(dx===0?6:0))/W.B),by=floor((n.y+dy*20+(dy===0?6:0))/W.B),out=bx<0||by<0||bx>=W.N||by>=W.N,d=out?'res':dist(cl(bx,0,W.N-1),cl(by,0,W.N-1));
   const kind=out?'gjerde':d==='industry'||d==='downtown'?'betong':d==='forest'||d==='farm'?'dekk':d==='river'?'betong':'gjerde';
   const off=W.RW/2+2.2;addBar(n.x+dx*off,n.y+dy*off,atan2(dy,dx)+Math.PI/2,W.RW+W.SW*2+1.2,kind,true,dx,dy)}}
 if(H){ // tilkoblinger som banen passerer ute på ringen, og der banen forlater ringen
  for(const c of H.con){let ox,oy,ix=0,iy=0;if(c.y0===H.a){ox=c.x0;oy=c.y0;iy=1}else if(c.y1===H.b){ox=c.x1;oy=c.y1;iy=-1}else if(c.x0===H.a){ox=c.x0;oy=c.y0;ix=1}else{ox=c.x1;oy=c.y1;ix=-1}
   if(!nearLine(ox,oy,9)||nearLine((c.x0+c.x1)/2,(c.y0+c.y1)/2,5))continue;const o=H.w/2+2.4;addBar(ox+ix*o,oy+iy*o,atan2(iy,ix)+Math.PI/2,W.RW+1.5,'dekk',true,ix,iy)}
  const rp=[];for(const sg of H.segs){const l=hyp(sg.x1-sg.x0,sg.y1-sg.y0),n=ceil(l/2),a=atan2(sg.y1-sg.y0,sg.x1-sg.x0);for(let q=0;q<n;q++)rp.push({x:sg.x0+(sg.x1-sg.x0)*q/n,y:sg.y0+(sg.y1-sg.y0)*q/n,a})}
  // ringen i rekkefølge: segmentene og buene ligger ikke i rekkefølge, så avgjør nabopunkt med avstand
  for(const ar of H.arcs){const n=ceil(ar.r*(ar.a1-ar.a0)/2);for(let q=0;q<n;q++){const f=ar.a0+(ar.a1-ar.a0)*q/n;rp.push({x:ar.cx+cos(f)*ar.r,y:ar.cy+sin(f)*ar.r,a:f+Math.PI/2})}}
  for(const q of rp)q.d=lineDist(q.x,q.y);const lim=H.w/2+7+1.5;
  for(const q of rp){if(q.d<lim||q.d>lim+2.2)continue; // første punkt utenfor dekningen, ved siden av et dekket punkt
   let adj=null;for(const o of rp){if(o.d<lim&&hyp(o.x-q.x,o.y-q.y)<2.6){adj=o;break}}if(!adj)continue;
   if(T.barriers.some(b=>hyp(b.x-q.x,b.y-q.y)<6))continue;addBar(q.x,q.y,q.a+Math.PI/2,H.w+1.4,'dekk',false)}}
 // rekkverk der banen går over elva utenfor byen (egne brobiter) og på innsiden av motorveibroene
 {const Rv=W.river;let last=null;for(let k=0;k<M;k++){const p=L[k];const wet=p.off&&Rv&&p.y>Rv.y0-8&&p.y<Rv.y1+8;if(!wet){last=null;continue}
   if(last&&k-last.k<2)continue;const nx=-sin(p.a),ny=cos(p.a),o=p.w/2+1.1;
   if(last){for(const sd of[-1,1]){const ax=last.x+last.nx*o*sd,ay=last.y+last.ny*o*sd,bx2=p.x+nx*o*sd,by2=p.y+ny*o*sd;
     if(H&&(abs(ax-(H.a-H.w/2-1))<2.5||abs(ax-(H.b+H.w/2+1))<2.5))continue;const mx=(ax+bx2)/2,my=(ay+by2)/2,len=hyp(bx2-ax,by2-ay)+.3;
     T.barriers.push({x:mx,y:my,a:atan2(by2-ay,bx2-ax),len,kind:'gjerde',rail:true})}}
   last={k,x:p.x,y:p.y,nx,ny}}}
 // sprint: sperring bak start og etter mål
 // FIKS3-LØP: enden av utkjøringssonen er en dekkvegg (myk), ikke betong – bilene er uansett stoppet ~25 m før
 if(!closed){for(const [i,dir] of[[0,-1],[M-1,1]]){const p=L[i],ax=cos(p.a)*dir,ay=sin(p.a)*dir;T.barriers.push({x:p.x+ax*3,y:p.y+ay*3,a:p.a+Math.PI/2,len:(p.w||W.RW)+W.SW*2+1.2,kind:dir>0?'dekk':'betong',dx:ax,dy:ay})}}
 // chikaner: kjegler langs kanten av den sperrede delen, øya regnes som gress (W.trackIsland), chevron-skilt på øya
 T.chev=[];T.islandCells=new Set();let ci2=0;for(const ch of T.chics){ch.isl=[];let run=null;
  for(const q of ch.pts){const lo=q.o-q.w/2,hi=q.o+q.w/2,bl=q.o>0?lo+ch.W0/2:ch.W0/2-hi,sd=q.o>0?-1:1;// sd: siden som er sperret
   if(bl>1.1){const e=(sd<0?lo-.3:hi+.3),nx=-sin(q.a),ny=cos(q.a);if((ci2++)%2===0)T.props.push({type:'kjegle',x:q.rx+nx*e,y:q.ry+ny*e,a:0,chic:true});
    // øya er «gress» for fysikken (W.offRoad → lavt grep og rullemotstand hos BIL): å kutte koster fart, men gir ingen krasj
    for(let o2=min(e,sd*ch.W0/2);o2<=max(e,sd*ch.W0/2);o2+=1)for(let t2=-1.5;t2<=1.5;t2+=1)T.islandCells.add(floor((q.rx+nx*o2+cos(q.a)*t2)/1.5)*8192+floor((q.ry+ny*o2+sin(q.a)*t2)/1.5));
    if(!run||run.sd!==sd){run={sd,p:[]};ch.isl.push(run)}run.p.push({x:q.rx,y:q.ry,a:q.a,e,edge:sd*ch.W0/2})}else run=null}
  for(const r of ch.isl){const m=r.p[floor(r.p.length/2)];if(!m)continue;const nx=-sin(m.a),ny=cos(m.a),o=(m.e+m.edge)/2;T.chev.push({x:m.x+nx*o,y:m.y+ny*o,a:m.a,dir:-r.sd,big:false,chic:true})}}
 // tribuner langs startrettstrekningen
 for(const side of[-1,1]){const p=ptAtS(T,T.start.s+4),o=W.RW/2+W.SW*.55;T.stands.push({x:p.x-sin(p.a)*o*side,y:p.y+cos(p.a)*o*side,a:p.a,len:34,d:2.4,side,seed:side>0?11:29})}
 // kjegler og dekkstabler i svingene
 const R2=E.seed(def.id.length*977+7);
 for(let k=0;k<M;k+=2){const p=L[k],pk=L[closed?(k+3)%M:min(M-1,k+3)],turn=E.angDiff(p.a,pk.a);if(abs(turn)<.25)continue;
  const sgn=turn>0?1:-1,inX=-sin(p.a)*sgn,inY=cos(p.a)*sgn; // innsiden av svingen
  if(R2()<.55)T.props.push({type:'kjegle',x:p.x+inX*(p.w/2-.6),y:p.y+inY*(p.w/2-.6),a:0});
  if(R2()<.25)T.props.push({type:'dekk',x:p.x-inX*(p.w/2+1.6),y:p.y-inY*(p.w/2+1.6),a:0});k+=2}
 // ramper på lange rettstrekninger
 let run=0,lastR=-999;for(let k=0;k<M;k++){if(L[k].k<.003)run++;else run=0;if(run===16&&!L.slice(max(0,k-30),k+30).some(q=>q.chic)&&L[k].s-lastR>300&&abs(L[k].s-T.start.s)>60&&(!closed||L[k].s<T.length-50)&&(skipA<0||L[k].s<skipA-20||L[k].s>skipB+20)){
   const p=ptAtS(T,L[k].s-12),side=T.ramps.length%2?1:-1,o=2.4;T.ramps.push({x:p.x-sin(p.a)*o*side,y:p.y+cos(p.a)*o*side,a:p.a,len:5.5,w:3.6,h:1.1});lastR=L[k].s;if(T.ramps.length>=2)break}}
 // bannere over banen
 const BTXT=['SVING · GATEKAMP','STUDIO.GRANE','NORDLYS ENERGI','BRÅKMAKER DEKK','TURBO-TORES VERKSTED','RANA RACING'];
 T.checkpoints.forEach((c,q)=>{if(!c.last)T.banners.push({x:c.x,y:c.y,a:c.a,w:c.w+W.SW*2,txt:BTXT[q%BTXT.length],cp:q})});
 for(const b of T.barriers){const ca=cos(b.a)*b.len/2,sa=sin(b.a)*b.len/2;b.x0=b.x-ca;b.y0=b.y-sa;b.x1=b.x+ca;b.y1=b.y+sa}
 // asfalt og bro utenfor byen: celler (3 m) som W.trackRoad/W.groundAt regner som vei (bro over elva)
 T.offCells=new Set();for(const p of L){if(!p.off)continue;const r=p.w/2+1.2;for(let x=floor((p.x-r)/3);x<=floor((p.x+r)/3);x++)for(let y=floor((p.y-r)/3);y<=floor((p.y+r)/3);y++){if(hyp((x+.5)*3-p.x,(y+.5)*3-p.y)<r+1.2)T.offCells.add(x*4096+y)}}
 {const runs=[];let cur=null;for(let k=0;k<=M;k++){const p=L[closed?k%M:min(k,M-1)],on=p.off&&!p.hw&&(closed||k<M);if(on){if(!cur){cur=[];runs.push(cur);if(k>0)cur.push(L[k-1])}cur.push(p)}else if(cur){cur.push(p);cur=null}}T.offRuns=runs}
 // svinger (for svingvarsel og chevron-skilt): sammenhengende krumning, sammenslått når de ligger tett
 {const cs=[];let a=-1;const thr=.006;for(let k=0;k<=M;k++){const p=L[k<M?k:M-1],on=k<M&&p.k>thr;if(on&&a<0)a=k;if((!on||k===M)&&a>=0){const b=k-1;let ang=0;for(let q=a;q<b;q++)ang+=E.angDiff(L[q].a,L[q+1].a);cs.push({i0:a,i1:b,s0:L[a].s,s1:L[b].s,ang});a=-1}}
  const mg=[];for(const c of cs){const l=mg[mg.length-1];if(l&&c.s0-l.s1<20&&Math.sign(c.ang)===Math.sign(l.ang)){l.i1=c.i1;l.s1=c.s1;l.ang+=c.ang}else mg.push(Object.assign({},c))}
  if(closed&&mg.length>1){const f=mg[0],l=mg[mg.length-1];if(f.s0<6&&T.length-l.s1<6&&Math.sign(f.ang)===Math.sign(l.ang)){f.s0=l.s0-T.length;f.i0=l.i0;f.ang+=l.ang;mg.pop()}}
  T.corners=mg.filter(c=>abs(c.ang)>.35).map(c=>({s0:c.s0,s1:c.s1,s:(c.s0+c.s1)/2,dir:c.ang>0?1:-1,ang:abs(c.ang),r:max(4,(c.s1-c.s0)/abs(c.ang)),i0:c.i0,i1:c.i1}));
  // dekkvegger på yttersiden av svingene utenfor byen: overkjøring gir et dytt tilbake, ikke en lang tur ut på gresset/ringen
  T.walls=0;for(const c of T.corners){const mid=ptAtS(T,c.s);if(!offCity(mid.x,mid.y))continue;let prev=null;
   for(let s2=c.s0-12;s2<=c.s1+14;s2+=5){const pp=ptAtS(T,s2),o=(pp.w||12)/2+2.6,nx=-sin(pp.a)*-c.dir,ny=cos(pp.a)*-c.dir,x=pp.x+nx*o,y=pp.y+ny*o;
    let ok=!offCity(x,y)?false:true;if(ok){const R0=W.river;if(R0&&y>R0.y0-9&&y<R0.y1+9)ok=false}
    if(ok){for(let k=0;k<M;k+=2){const q=L[k];if((q.x-x)**2+(q.y-y)**2<((q.w||12)/2+1.6)**2){ok=false;break}}}
    if(ok&&prev){const mx=(prev.x+x)/2,my=(prev.y+y)/2;T.barriers.push({x:mx,y:my,a:atan2(y-prev.y,x-prev.x),len:hyp(x-prev.x,y-prev.y)+.2,kind:'dekk',wall:true});T.walls++}
    prev=ok?{x,y}:null}}
  for(const b of T.barriers)if(b.wall){const ca=cos(b.a)*b.len/2,sa=sin(b.a)*b.len/2;b.x0=b.x-ca;b.y0=b.y-sa;b.x1=b.x+ca;b.y1=b.y+sa}
  // chevron-skilt på yttersiden av svingene (vendt mot bilene som kommer)
  T.chev=T.chev||[];for(const c of T.corners){const n=cl(round((c.s1-c.s0)/10),2,7);for(let q=0;q<n;q++){const pp=ptAtS(T,c.s0+(c.s1-c.s0)*(q+.5)/n),o=(pp.w||10)/2+(offCity(pp.x,pp.y)?4.4:1.7),nx=-sin(pp.a)*-c.dir,ny=cos(pp.a)*-c.dir,x=pp.x+nx*o,y=pp.y+ny*o;
    const g=W.groundAt(x,y);if(g==='water'||(W.buildingAt&&W.buildingAt(x,y,.8)))continue;if(T.barriers.some(b=>E.segDist&&E.segDist(x,y,b.x0!=null?b.x0:b.x,b.y0!=null?b.y0:b.y,b.x1!=null?b.x1:b.x,b.y1!=null?b.y1:b.y)<1.2))continue;T.chev.push({x,y,a:pp.a,dir:c.dir,big:c.r<45})}}}
 line.closed=closed;T.ideal.closed=closed;
 T.warnL=T.corners.concat(T.chics.map(ch=>{const s0=L[ch.i0].s;return{s0,s1:s0+ch.np*3,s:s0+ch.np*1.5,dir:ch.side,ang:.3,r:200,chic:true}})); // svingvarsel også for chikaner
 return T}
R.makeTrack=makeTrack;R.TRACKS=TRACKS;R.CAREER=CAREER;R.TYPES=TYPES;

/* ---------------- løpstilstand ---------------- */
const RS={state:'menu',T:null,racers:[],t:0,ev:null};W.race=RS;
const VK=()=>W.VK||null;
function cityOff(){ // ingen trafikk, folk eller parkerte biler i løp
 if(typeof W.trafficOff==='function'){try{W.trafficOff(true)}catch(e){}}else W.trafficOff=true;
 const K=VK();if(K){K.trafficTarget=0;if(K.parkSpots)for(const s of K.parkSpots){s.gone=true;if(s.veh){W.remove(s.veh);s.veh=null}}}
 for(const v of W.vehicles)if(!v._lr)W.remove(v);
 if(W.people)for(const p of W.people)W.remove(p);if(W.animals)for(const a of W.animals)W.remove(a);W.flushKills();
 if(RS.T)defuse(RS.T)}
/* P1-1: ingen eksplosjonsløkker. Eksplosive rekvisitter nær banelinja fjernes, resten avvæpnes; drivstofftanker kan ikke smelle.
   Faste rekvisitter som står inni kjørebanen (hydranter og søppelbøtter på avskårne hjørner o.l.) fjernes også. */
function defuse(T){W.raceNoExplode=true;const K=VK(),L=(K&&K.props)||W.props||[],line=T.line,n=line.length;let gone=0,dis=0;
 const near=(x,y,lim)=>{for(let k=0;k<n;k+=2){const p=line[k],dx=p.x-x,dy=p.y-y;if(dx*dx+dy*dy<(lim+(p.w||W.RW)/2)**2)return true}return false};
 for(const p of L){if(!p||p.state==='gone')continue;const ex=p.explosive||p.type==='tonne'||p.type==='pumpe'||p.type==='trafo';
  if(ex&&near(p.x,p.y,26)||(!ex&&p.type!=='lykt'&&p.type!=='signal'&&near(p.x,p.y,.6))){p.state='gone';if(p.body&&!p._dead)W.remove(p);gone++;continue}
  if(ex){p.explosive=false;p.flammable=false;p.boomT=0;dis++}}
 for(const b of W.buildings)if(b.type==='tank')b.blown=true;
 RS.defused={gone,dis}}
R.cityOff=cityOff;

function barrierBodies(T){const CAT=W.CAT;if(W.addRaceProp){T.bilBuilds=true;return}
 for(const b of T.barriers){const body=W.pl.createBody({type:'static',position:PL.Vec2(b.x,b.y),angle:b.a});const ud={kind:'barrier',mat:b.kind==='dekk'?'rubber':b.kind==='gjerde'?'metal':'concrete',x:b.x,y:b.y,a:b.a,b};
  const seg=b.kind==='betong'?2.05:b.kind==='dekk'?1.0:2.6,n=max(1,round(b.len/seg));
  for(let q=0;q<n;q++){const off=-b.len/2+(q+.5)*b.len/n;body.createFixture(PL.Box(b.len/n/2-.04,b.kind==='gjerde'?.12:b.kind==='dekk'?.5:.42,PL.Vec2(off,0),0),{friction:.6,restitution:b.kind==='dekk'?.45:.15,filterCategoryBits:CAT.STATIC})}
  body.setUserData(ud);b.body=body;b.ud=ud}
 for(const p of T.props){p.ent=null;if(W.spawnTrackProp){try{p.ent=W.spawnTrackProp(p.type,p.x,p.y,p.a)}catch(e){p.ent=null}}
  if(!p.ent){const r=p.type==='kjegle'?.28:.5,m=p.type==='kjegle'?4:70;const body=W.pl.createBody({type:'dynamic',position:PL.Vec2(p.x,p.y),linearDamping:p.type==='kjegle'?1.6:3.5,angularDamping:3});
   body.createFixture(PL.Circle(r),{density:m/(Math.PI*r*r),friction:.4,restitution:.3,filterCategoryBits:CAT.DEBRIS,filterMaskBits:CAT.CAR|CAT.STATIC|CAT.DEBRIS});
   p.ent={kind:'barrier',loose:true,type:p.type,x:p.x,y:p.y,a:0,body,mat:p.type==='kjegle'?'plastic':'rubber',r};body.setUserData(p.ent)}}}
function trackPropsSync(T){for(const p of T.props){const e=p.ent;if(e&&e.loose&&e.body){const q=e.body.getPosition();e.x=q.x;e.y=q.y;e.a=e.body.getAngle();const v=e.body.getLinearVelocity();e.sp=hyp(v.x,v.y)}}}

function spawnCar(car,x,y,a,o){let v=null;const up=o.up||{};
 if(W.spawnRacer&&W.CAR&&W.CAR[car.id]){try{v=W.spawnRacer(car.id,x,y,a,{ai:!!o.ai,player:!o.ai,upgrades:up,color:o.color,name:o.name,skill:cl(o.skill==null?.8:o.skill,0,1),style:o.style==='jevn'?'balansert':o.style})}catch(e){console.error(e);v=null}}
 if(!v&&W.spawnVehicle){v=W.spawnVehicle(car.type||'sportsbil',x,y,a,{color:o.color});v._fb=true}
 if(!v)return null;
 if(o.ai){if(!v.raceLine||v._fb){v.driver='racer';v.ai=null;v._myAI=true}}else{v.driver='player';if(W.player){W.player.veh=v;W.player.mode='car'}}
 if(v.nitro==null){v._fbNitro=true;v.nitro=1;v.nitroOn=false}
 v.lights=true;v.traffic=false;v.parked=false;v.playerUsed=!o.ai;return v}

function setHold(v,b){if(!v)return;v.raceHold=b;v.hold=b}
function newRacer(i,car,slot,o){const g=RS.T.grid[slot];const v=spawnCar(car,g.x,g.y,g.a,o);if(!v)return null;
 const r={id:i,veh:v,car,name:o.name,style:o.style||'jevn',skill:o.skill||.9,col:o.color,player:!o.ai,k:0,s:0,prevS:0,idx:-1,prog:-10,lap:0,cp:0,lapStart:0,laps:[],best:null,finished:false,time:null,out:false,pos:slot+1,
  lane:(slot%2?1:-1)*1.2,stuckT:0,waterT:0,wrongT:0,up:o.up||{},nmT:{},lastHit:-9,place:0,startSlot:slot};
 v._lr=r;RS.racers.push(r);return r}

R.startRace=function(ev){
 RS.ev=ev;RS.preUnl=ev.career?CAREER[ev.career.cls].filter((e,i)=>eventUnlocked(ev.career.cls,i)).length:0;W.racerEvents={overtake:false};const def=TRACKS.find(t=>t.id===ev.t)||TRACKS[0];
 W.raceMode=true;setDefaults();const as=!!W.settings.assist,dr=ev.type==='drift'||(!ev.type&&def.type==='drift');
 // drift: stabilitetshjelpen kveler sladden → av i drift-løp (egen drift-assist hos BIL via W.driftAssist); bremsehjelpen beholdes
 W.assist={abs:as,antispinn:as&&!dr,stabilitet:as&&!dr,bremsehjelp:as};W.driftAssist=dr&&as;
 W.reset();for(const v of W.vehicles)W.remove(v);W.flushKills();W.player.veh=null;
 const T=makeTrack(def,ev.type,ev.laps);if(ev.time&&TIMES[ev.time]){T.time=ev.time;T.clock=TIMES[ev.time]}W.track=T;RS.T=T;W.trackRoad=(x,y)=>T.offCells.has(floor(x/3)*4096+floor(y/3));W.trackIsland=T.islandCells&&T.islandCells.size?(x,y)=>T.islandCells.has(floor(x/1.5)*8192+floor(y/1.5)):null;RS.racers=[];RS.t=0;RS.raceT=0;RS.state='intro';RS.stT=0;RS.finOrder=[];RS.outOrder=[];RS.msgs=[];RS.drift={score:0,combo:0,mult:1,chainT:0,gapT:9,ang:0};RS.result=null;RS.paused=false;RS.photoDone=false;
 W.clock=T.clock;W.dayLen=1e9;if(W.weather){W.weather.auto=false;W.weather.target=0;W.weather.rain=0;W.weather.wet=0}
 barrierBodies(T);cityOff();W.setSigns&&W.setSigns(true);if(W.render)W.render.bloomMul=1;
 const S=R.save,pc=carById(S.car),own=S.owned[pc.id]||{up:{},col:pc.cols[0]};
 const solo=T.type==='drift'||T.type==='tid',nOpp=solo?0:cl(ev.opp==null?5:ev.opp,0,7);
 const cls=CLSV[ev.cls||pc.cls]||0,pool=carList().filter(c=>c.id!=='lastebil');
 const slots=[];for(let q=0;q<=nOpp;q++)slots.push(q);
 const pslot=solo?0:nOpp; // spilleren starter bakerst
 const drv=DRIVERS.slice().sort(()=>Math.random()-.5);
 // FIKS3-LØP (P2-A/B): feltet trimmes etter målt tempo (W.carPace fra BIL, lavere = raskere) – perfIdx bommet (Bolt bare 8 % over Spire).
 // Hver AI får en bil fra spillerens klasse eller lavere som kan trimmes til et tempo i båndet 0,965–1,045 × spillerens (spredt over feltet),
 // og like biler straffes hardt (B-klassen var 6 × Hammer). Startplassene stokkes etterpå; den raskeste AI-bilen står aldri på første rad.
 const cands=pool.filter(c=>(CLSV[c.cls]||0)<=cls&&(CLSV[c.cls]||0)>=cls-1&&!(c.id==='bolt'&&ev.career&&ev.career.cls==='C'&&ev.career.i<=1)&&(c.id!=='trofast'||pc.id==='trofast')),used={}; // Trofast (moro-bilen) bare når spilleren kjører den: oppjustert av utjevningen vant den 4 av 9 hurtigløp
 const paceOf=(car,lv)=>{if(W.carPace&&W.CAR&&W.CAR[car.id]){try{return W.carPace(car.id,uLv(lv))}catch(e){}}return 1/max(.05,perfIdx(car,uLv(lv)))};
 const P0=W.carPace&&W.CAR&&W.CAR[pc.id]?W.carPace(pc.id,own.up||{}):1/max(.05,perfIdx(pc,own.up));
 const nA=nOpp,aiCars=[];
 for(let q=0;q<nA;q++){const tgt=P0*(.965+.08*((q+.5)/max(1,nA)))/(ev.diff||1);let best=null;
  for(const car of cands){for(let lv=0;lv<=3;lv++){const pc2=paceOf(car,lv),e=abs(pc2/tgt-1),cost=e+(used[car.id]||0)*.05+(CLSV[car.cls]<cls?.012:0)+(car.id===pc.id?.006:0);if(e>.06)continue;if(!best||cost<best.cost)best={car,lv,cost,pace:pc2}}}
  if(!best){for(const car of cands)for(let lv=0;lv<=3;lv++){const pc2=paceOf(car,lv),e=abs(pc2/tgt-1)+(used[car.id]||0)*.05;if(!best||e<best.cost)best={car,lv,cost:e,pace:pc2}}}
  if(!best)best={car:pc,lv:0,pace:P0};used[best.car.id]=(used[best.car.id]||0)+1;aiCars.push(best)}
 // stokk rutenettet (spilleren bakerst som før); raskeste AI (lavest tempo-tall) flyttes bakover hvis den havnet på første rad
 const order=aiCars.map((a,i)=>i);for(let i=order.length-1;i>0;i--){const j=floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
 if(order.length>3){const fast=aiCars.reduce((b,a,i)=>a.pace<aiCars[b].pace?i:b,0),at=order.indexOf(fast);if(at<2){const to=2+floor(Math.random()*(order.length-2));[order[at],order[to]]=[order[to],order[at]]}}
 RS.fieldInfo=[];let q2=0;
 for(let q=0;q<=nOpp;q++){if(q===pslot)continue;const a=aiCars[order[q2]],d=drv[q2%drv.length];q2++;RS.fieldInfo.push({slot:q,car:a.car.id,lv:a.lv,pace:+a.pace.toFixed(3)});
  newRacer(q,a.car,q,{ai:true,name:d.name,style:d.style,skill:d.skill*(ev.diff||1),color:d.col,up:uLv(a.lv)})}
 const pr=newRacer(99,pc,pslot,{ai:false,name:'Du',color:own.col,up:own.up});RS.player=pr;W.player.veh=pr.veh;W.player.mode='car';W.player.x=pr.veh.x;W.player.y=pr.veh.y;
 for(const r of RS.racers)setHold(r.veh,true);
 // spøkelse
 RS.ghost=null;RS.ghostRec=[];if(T.type==='tid'){const g=E.get('ghost_'+T.id,null);if(g&&g.p&&g.p.length>10)RS.ghost=g}
 RS.bestLapRec=(S.records[T.id+'_lap']||null);
 const cd=W.camDirector;cd.active=true;const front=ptAtS(T,T.start.s+40);cd.reset(front.x,front.y);
 cd.cinematic('start',{from:{x:front.x,y:front.y},to:{x:pr.veh.x+cos(pr.veh.a)*8,y:pr.veh.y+sin(pr.veh.a)*8},dur:1.9,z0:.55,z1:1.0});
 W.input.locked=true;R.go('race');
 if(W.sfx.music&&W.sfx.music.play){try{W.sfx.music.play(T.time==='natt'?'natt':T.type==='drift'?'drift':'race');W.sfx.music.setIntensity&&W.sfx.music.setIntensity(.25)}catch(e){}}
 if(W.sfx.crowd)try{W.sfx.crowd(.6)}catch(e){}
 W.event('track_loaded',T.start.x,T.start.y,10,{track:T});
 S.stats.races++;save()};

function msg(txt,col,dur,size){RS.msgs.push({txt,col:col||'#fff',t:0,dur:dur||1.6,size:size||34})}
R.msg=msg;
const fmt=t=>{if(t==null||!isFinite(t))return'–:––.–';const m=floor(t/60),s=t-m*60;return m+':'+(s<10?'0':'')+s.toFixed(2)};
const fmtD=d=>(d<0?'−':'+')+abs(d).toFixed(2);
R.fmt=fmt;

function resetRacer(r,fresh){const T=RS.T,v=r.veh;let s=r.s-8;
 // FIKS3-LØP: andre tilbakestilling på samme sted innen 12 s (rusk/vrak i veien) → sett bilen 14 m foran i stedet for 8 m bak
 if(r.rsS!=null&&abs(r.s-r.rsS)<16&&RS.raceT-r.rsT<12){s=r.s+14;if(!T.closed)s=min(s,T.finish.s-5)}r.rsS=r.s;r.rsT=RS.raceT;
 if(!T.closed)s=max(T.start.s-8,s);const p=ptAtS(T,s);
 if(W.resetRacer&&v&&v.body&&!v._dead&&!v._fb&&(fresh||v.inWater||v.wrecked)){W.resetRacer(v,p.x,p.y,p.a,true);v.inWater=false;v.sinkT=0;v.sunk=false;v.surfDrag=0}
 else if(fresh||!v.body||v._dead||v.inWater||v.wrecked){const car=r.car,nv=spawnCar(car,p.x,p.y,p.a,{ai:!r.player,color:r.col,name:r.name,skill:r.skill,style:r.style,up:r.up});if(v&&!v._dead)W.remove(v);if(!nv)return;nv._lr=r;r.veh=nv;setHold(nv,false);
  if(r.player){W.player.veh=nv;W.player.mode='car'}}
 else if(W.resetRacer&&!v._fb){W.resetRacer(v,p.x,p.y,p.a,false)}
 else{v.body.setTransform(PL.Vec2(p.x,p.y),p.a);v.body.setLinearVelocity(PL.Vec2(0,0));v.body.setAngularVelocity(0);v.x=p.x;v.y=p.y;v.a=p.a}
 r.stuckT=0;r.waterT=0;r.wrongT=0;r.ghostT=1.2;r.idx=-1;W.event('reset',p.x,p.y,8,{veh:r.veh});if(r.player){msg('TILBAKESTILT','#9cc9ff',1.2,26);if(W.sfx.ui)try{W.sfx.ui('back')}catch(e){}}}
R.resetPlayer=()=>{if(RS.player&&RS.state==='race')resetRacer(RS.player)};

/* --- reserve-AI: følger ideallinja, bremser for svinger, kjører forbi og gjør små feil --- */
function aiDrive(r,dt){const v=r.veh,T=RS.T,c=v.ctrl||(v.ctrl={});if(!v.body)return;
 const lv=v.body.getLinearVelocity(),sp=hyp(lv.x,lv.y),hold=v.raceHold||r.out||(RS.state!=='race'&&RS.state!=='finish');
 if(hold){c.throttle=r.out?0:(RS.state==='countdown'?.25+.2*sin(W.t*7+r.id):0);c.brake=1;c.hand=true;c.steer=0;c.nitro=false;return}
 const sk=cl(r.skill*(r.rubber||1),.6,1.25),la=5+sp*.42,tp=ptAtS(T,r.s+la),id=T.ideal[tp.i];
 // forbikjøring/unnvikelse
 let laneT=r.lane,brakeFor=0;for(const o of RS.racers){if(o===r||!o.veh.body)continue;const ov=o.veh,dx=ov.x-v.x,dy=ov.y-v.y,fw=dx*cos(v.a)+dy*sin(v.a),lat=-dx*sin(v.a)+dy*cos(v.a);
  if(fw>0&&fw<14&&abs(lat)<2.6){const ovs=ov.speed?ov.speed():0;if(ovs<sp-1){laneT=lat>0?-2.6:2.6;if(fw<7&&r.style!=='aggressiv')brakeFor=max(brakeFor,.25)}}}
 r.laneS=E.damp(r.laneS||0,laneT,1.5,dt);const nx=-sin(tp.a),ny=cos(tp.a),lane=cl(r.laneS,-(tp.w/2-1.6),tp.w/2-1.6);
 const tx=id.x+nx*lane*.6,ty=id.y+ny*lane*.6;let st=E.angDiff(v.a,atan2(ty-v.y,tx-v.x))*2.3+(r.noise||0);
 if(Math.random()<dt*.5)r.noise=(Math.random()-.5)*(r.style==='forsiktig'?.06:.14)*(1.3-sk);c.steer=cl(st,-1,1);
 // målfart ut fra krumning framover
 const mu=(.98+.12*(r.up.dekk||0)/3)*sk*(r.style==='forsiktig'?.94:r.style==='aggressiv'?1.03:1),dec=8.5*sk;let vt=70,straight=true;
 for(let d=4;d<20+sp*sp/(2*dec)+10;d+=4){const p=ptAtS(T,r.s+d),k=T.line[p.i].k;if(k>.0035){straight=false;const vm=sqrt(mu*9.81/k)*1.08,va=sqrt(vm*vm+2*dec*max(0,d-6));if(va<vt)vt=va}}
 if(RS.player&&!r.player&&RS.state==='race'){const gap=r.prog-RS.player.prog;r.rubber=gap<-40?1.07:gap>70?.94:1}
 c.throttle=sp<vt-1.5?1:sp<vt?.45:0;c.brake=sp>vt+1.5?cl((sp-vt)/5,.2,1):brakeFor;if(c.brake>.1)c.throttle=0;
 const wantDrift=r.style==='driftkonge'&&!straight&&sp>16&&abs(E.angDiff(v.a,tp.a))>.35;c.hand=wantDrift&&Math.random()<.5;
 c.nitro=straight&&sp>14&&v.nitro>.15&&RS.state==='race'&&(r.nitroCd=(r.nitroCd||0)-dt)<0;if(!straight)r.nitroCd=1+Math.random()*2}

/* --- reserve-nitro (hvis BIL ikke har nitro) --- */
function fbNitro(r,dt){const v=r.veh;if(!v._fbNitro||!v.body)return;const c=v.ctrl||{},on=!!c.nitro&&v.nitro>0&&!v.raceHold&&(c.throttle||0)>.2;
 if(on){const m=v.body.getMass(),f=m*(7+(r.up.nitro||0)*1.5);v.body.applyForceToCenter(PL.Vec2(cos(v.a)*f,sin(v.a)*f),true);v.nitro=max(0,v.nitro-dt/(3.2+(r.up.nitro||0)*.6));
  if(W.inView(v.x,v.y,8)){const bx=v.x-cos(v.a)*(v.len/2+.3),by=v.y-sin(v.a)*(v.len/2+.3);if(W.fx.nitro)W.fx.nitro(v);else E.emit({x:bx,y:by,a:v.a+Math.PI,spread:.35,s:14,n:3,life:.18,size:.45,c:Math.random()<.5?'#6ecbff':'#c9f0ff',drag:6})}}
 else v.nitro=min(1,v.nitro+dt*.018);
 if(on&&!v.nitroOn){v.nitroOn=true;W.event('nitro_on',v.x,v.y,10,{veh:v});if(r.player&&W.sfx.play)try{W.sfx.play('pop',v.x,v.y)}catch(e){}}else if(!on&&v.nitroOn){v.nitroOn=false;W.event('nitro_off',v.x,v.y,10,{veh:v})}}

/* --- progresjon, runder, sjekkpunkter --- */
function innerCps(T){return T._inner||(T._inner=T.checkpoints.filter(c=>!c.last))}
function updProgress(r,dt){const T=RS.T,v=r.veh;if(!v.body)return;
 let n=nearestIdx(T,v.x,v.y,r.idx,14),s=sAt(T,n.i,v.x,v.y);
 // snarvei: kartlegg til hovedlinja
 for(const sc of T.shortcuts){const d=E.segDist(v.x,v.y,sc.ax,sc.ay,sc.bx,sc.by);if(d<7&&n.d>8){const dx=sc.bx-sc.ax,dy=sc.by-sc.ay,l2=dx*dx+dy*dy,t=cl(((v.x-sc.ax)*dx+(v.y-sc.ay)*dy)/l2,0,1);s=lerp(sc.sa,sc.sb,t);n={i:ptAtS(T,s).i,d}}}
 r.idx=n.i;r.offD=n.d;
 if(T.closed){const L=T.length;if(s<0)s+=L;if(s>=L)s-=L;
  if(r.prevS>L*.7&&s<L*.3){r.k++;onCross(r)}else if(r.prevS<L*.3&&s>L*.7&&r.k>0){r.k--;r.cp=innerCps(T).length}
  r.s=s;r.prevS=s;r.prog=(r.k-1)*L+s}
 else{r.s=s;r.prevS=s;r.prog=s-T.start.s;if(!r.finished&&s>=T.finish.s&&r.cp>=innerCps(T).length)finishRacer(r)}
 // sjekkpunkter
 const C=innerCps(T);if((r.k>=1||!T.closed)&&r.cp<C.length){const c=C[r.cp];if(s>=c.s&&s-c.s<60){r.cp++;W.event('checkpoint',c.x,c.y,10,{veh:v,i:r.cp});
   if(r.player){const split=RS.raceT-r.lapStart;r.splits=r.splits||[];r.splits[r.cp-1]=split;const bs=RS.bestSplits&&RS.bestSplits[r.cp-1];if(bs!=null)RS.delta={d:split-bs,t:0};if(W.sfx.ui)try{W.sfx.ui('click')}catch(e){}}}}}
function onCross(r){const T=RS.T;if(r.k===1){r.lapStart=RS.raceT;r.cp=0;return}
 if(r.cp<innerCps(T).length){if(r.player)msg('SJEKKPUNKT MANGLER','#ff8a6a',1.6,24);r.k--;return}
 const lt=RS.raceT-r.lapStart;r.laps.push(lt);r.lap++;r.cp=0;r.lapStart=RS.raceT;const wasBest=r.best==null||lt<r.best;if(wasBest)r.best=lt;
 W.event('lap',r.veh.x,r.veh.y,10,{veh:r.veh,n:r.lap,time:lt,best:r.best});
 if(r.player){const rec=R.save.records[T.id+'_lap'];const isRec=rec==null||lt<rec;
  if(isRec){R.save.records[T.id+'_lap']=lt;save();RS.bestSplits=(r.splits||[]).slice()}else if(!RS.bestSplits&&wasBest)RS.bestSplits=(r.splits||[]).slice();
  if(T.type==='tid'&&RS.ghostRec.length>10){const g=RS.ghost;if(!g||lt<g.t){RS.ghost={t:lt,p:RS.ghostRec.slice()};E.set('ghost_'+T.id,RS.ghost);msg('NYTT SPØKELSE','#c9f0ff',1.4,22)}}
  RS.ghostRec=[];RS.lapFlash={t:0,lt,best:isRec};
  if(r.lap<T.laps){msg(r.lap===T.laps-1?'SISTE RUNDE':'RUNDE '+(r.lap+1)+'/'+T.laps,r.lap===T.laps-1?'#ffd166':'#ffffff',1.6,30);if(W.sfx.ui)try{W.sfx.ui(isRec?'best':r.lap===T.laps-1?'lastlap':'lap')}catch(e){}}}
 if(T.type==='utslag'&&!r.out){const act=RS.racers.filter(o=>!o.out);if(act.length>1&&r===act.slice().sort((a,b)=>b.prog-a.prog)[0]&&r.lap<T.laps){
   const last=act.slice().sort((a,b)=>a.prog-b.prog)[0];if(last!==r)knockOut(last)}}
 if(r.lap>=T.laps)finishRacer(r)}
function knockOut(r){r.out=true;r.outAt=RS.raceT;if(!r.player){const v=r.veh;setTimeout(()=>{if(v&&!v._dead&&r.out&&RS.racers.includes(r)){W.fx.smoke(v.x,v.y,1.2,'#888');W.remove(v)}},1500)}RS.outOrder.push(r);if(r.veh)setHold(r.veh,true);msg((r.player?'DU':r.name.toUpperCase())+' ER UTE!','#ff6a5a',2,r.player?36:24);W.event('knockout',r.veh.x,r.veh.y,10,{veh:r.veh});
 if(r.player){RS.state='finish';RS.finT=0;W.camDirector.cinematic('finish',{ent:r.veh,dur:3});endSoon(2.6)}}
function finishRacer(r){if(r.finished)return;r.finished=true;startCool(r);r.time=RS.raceT;RS.finOrder.push(r);r.place=RS.finOrder.length;W.event('finish',r.veh.x,r.veh.y,12,{veh:r.veh,pos:r.place,time:r.time});
 if(RS.T.type==='utslag'){for(const o of RS.racers)if(!o.out&&!o.finished&&o!==r){/* resten fortsetter */}}
 // fotofinish
 if(!RS.photoDone){const pl=RS.player;if(pl){const other=r===pl?RS.racers.find(o=>o!==pl&&!o.finished&&abs(o.prog-pl.prog)<5&&!o.out):(!pl.finished&&abs(r.prog-pl.prog)<5?pl:null)||(r===pl&&RS.finOrder.length>1&&RS.raceT-RS.finOrder[RS.finOrder.length-2].time<.25?RS.finOrder[RS.finOrder.length-2]:null);
  if(other&&(r===pl||other===pl)){RS.photoDone=true;W.event('photo_finish',r.veh.x,r.veh.y,12,{veh:r.veh,other:other.veh});msg('FOTOFINISH!','#ffd166',1.6,32)}}}
 if(r.player){RS.state='finish';RS.finT=0;W.input.locked=false;const P=r.place,solo=RS.T.type==='drift'||RS.T.type==='tid';
  // sterk målgang: stor plassering, sakte film, blink, publikumsjubel, konfetti og fyrverkeri over mållinja
  RS.finBanner={t:0,place:P,time:r.time,solo};E.flash(P===1?'#fff4c2':'#ffffff',P===1?.45:.28);
  W.camDirector.cinematic('finish',{ent:r.veh,dur:3.4,a0:r.veh.a+Math.PI*.6});W.camDirector.slowmo(P<=3?.22:.4,P<=3?1.7:1.1);W.camDirector.shake(P===1?.35:.18);
  const k=P===1?1:P<=3?.75:.4;W.event('cheer',r.veh.x,r.veh.y,30,{veh:r.veh,pos:P,k});if(W.sfx.cheer)try{W.sfx.cheer(k,r.veh.x,r.veh.y)}catch(e){}
  if(P<=3&&W.fx.confetti)try{W.fx.confetti(P===1?260:140)}catch(e){}
  const f=RS.T.finish,nf=P===1?9:P<=3?6:3;for(let q=0;q<nf;q++)setTimeout(()=>{if(RS.state!=='finish'&&RS.state!=='done')return;if(W.fx.fireworks)W.fx.fireworks(f.x+(Math.random()-.5)*26,f.y+(Math.random()-.5)*26);else fbFirework(f.x+(Math.random()-.5)*24,f.y+(Math.random()-.5)*24)},150+q*260);
  if(W.sfx.crowd)try{W.sfx.crowd(1)}catch(e){}if(W.sfx.sting)try{W.sfx.sting(P===1?'win':P<=3?'finish':'lose')}catch(e){}else if(W.sfx.ui)try{W.sfx.ui('finish')}catch(e){}
  if(r.veh._fb)r.veh._myAI=true;else{r.veh.driver='ai';if(r.veh.racer)r.veh.racer.aiOn=true}r.autoT=0;endSoon(solo?2.6:3.6)}}
/* FIKS3-LØP (P1-A): etter målgang bremser alle biler mykt ned av seg selv (AI og spiller). De blir «spøkelser» for andre biler
   (ingen kjedekollisjon i utkjøringen) og tar ikke skade. Sprint: stopp før enden av utkjøringssonen, forskjøvet etter plassering.
   Rundbane: ned til ~60 km/t og videre rundt i rolig tempo. race.js oppdateres etter racers.js, så styringen her overstyrer AI-ens gass/brems. */
function startCool(r){const v=r.veh;if(!v||!v.body)return;r.cool={t:0,v0:max(8,v.speed()),place:RS.finOrder.length};v.invulnT=1e5;finGhost(v)}
function finGhost(v){const CAR=W.CAT&&W.CAT.CAR;if(!CAR||!v.body)return;for(let f=v.body.getFixtureList();f;f=f.getNext()){const m=f.getFilterMaskBits();if(m&CAR)f.setFilterData({categoryBits:f.getFilterCategoryBits(),maskBits:m&~CAR,groupIndex:f.getFilterGroupIndex()})}}
function coolDown(r,dt){const v=r.veh,C=r.cool,T=RS.T;if(!v||!v.body||v._dead||!C||v.raceHold||RS.state==='podium')return;const c=v.ctrl||(v.ctrl={});C.t+=dt;const sp=v.speed();
 if(v.invulnT<1e4)v.invulnT=1e5;if((C.t*10|0)%5===0)finGhost(v);if(v.racer){v.racer.nitroWant=false;v.racer.nitroCool=99}
 let vt,rem=1e9;if(T.closed)vt=max(17,C.v0-4.5*C.t);
 else{const gap=cl(((T.runout||150)-70)/8,4,9);rem=T.line[T.line.length-1].s-24-gap*(C.place-1)-r.s;const a=cl(C.v0*C.v0/(2*max(30,(T.runout||150)-24-gap*(C.place-1))),5,9.5);vt=min(max(0,C.v0-a*C.t),sqrt(2*a*max(0,rem)))}
 if(sp>vt+.4){c.throttle=0;c.brake=cl((sp-vt)*.2,.15,.75)}else if(vt<.5){c.throttle=0;c.brake=.7}else{c.brake=0;if(sp>vt-1.5)c.throttle=0;else c.throttle=min(c.throttle==null?.4:c.throttle,.45)}
 c.nitro=false;c.hand=false;
 if(!T.closed&&sp<1.5&&(rem<40||C.t>2))setHold(v,true)} // stopp = hold (ellers tror AI-en at den sitter fast og rygger/settes tilbake)
function fbFirework(x,y){const cs=['#ffd166','#ff5fa8','#6ecbff','#9dff8a','#ff7a3a'],c=cs[floor(Math.random()*cs.length)];E.emit({x,y,n:40,s:22,life:1.2,size:.5,c,drag:2.2,g:0});E.emit({x,y,n:12,s:8,life:.6,size:.9,c:'#ffffff',drag:3})}
function endSoon(t){RS.endAt=RS.t+t}

/* --- drift-poeng --- */
const DRIFT_MIN=.10; // rad (≈6°); var 0,22 – forhjulstrekkeren nådde aldri over 0,06 med kjørehjelp
function updDrift(r,dt){const v=r.veh,D=RS.drift;if(!v.body)return;const lv=v.body.getLinearVelocity(),sp=hyp(lv.x,lv.y);
 let ang=0;if(sp>7)ang=abs(E.angDiff(v.a,atan2(lv.y,lv.x)));if(ang>Math.PI/2)ang=0;D.ang=ang;
 if(ang>DRIFT_MIN&&RS.state==='race'){D.gapT=0;D.chainT+=dt;D.mult=min(6,1+floor(D.chainT/1.6));D.combo+=min(ang,.9)*sp*dt*90*D.mult;D.active=true;if(v._fbNitro)v.nitro=min(1,v.nitro+dt*.08)}
 else{D.gapT+=dt;if(D.active&&D.gapT>.9){D.score+=round(D.combo);if(D.combo>2000)msg('+'+round(D.combo),'#ff9ae0',1.2,28);if(D.combo>1500)W.event('drift_combo',v.x,v.y,10,{veh:v,score:D.combo});D.combo=0;D.chainT=0;D.mult=1;D.active=false}}}
function driftCrash(){const D=RS.drift;if(D.active&&D.combo>400){msg('KOMBO TAPT','#ff6a5a',1.2,26);D.combo=0;D.chainT=0;D.mult=1;D.active=false}}

/* --- hovedoppdatering i løp --- */
function updRace(dt,rdt){const T=RS.T;RS.t+=rdt;RS.stT+=rdt;
 if(RS.state==='intro'&&(RS.stT>.5||RS.skip)){RS.state='countdown';RS.stT=0;RS.cdN=4;if(RS.skip){const cd=W.camDirector;if(cd.cin&&cd.cin.name==='start')cd.cin.t=cd.cin.dur}}
 if(RS.state==='countdown'){if(RS.skip&&RS.stT<2*CDL){RS.stT=2*CDL;RS.cdN=2}RS.skip=false;const n=3-floor(RS.stT/CDL);if(n!==RS.cdN&&n>=1){RS.cdN=n;W.event('race_countdown',T.start.x,T.start.y,10,{n});if(W.sfx.countdown)try{W.sfx.countdown(n)}catch(e){}else E.tone({f:440,d:.25,v:.25,type:'square',lp:2000})}
  if(RS.stT>=3*CDL){RS.state='race';RS.stT=0;W.input.locked=false;for(const r of RS.racers)setHold(r.veh,false);W.event('race_start',T.start.x,T.start.y,10,{});
   if(W.sfx.countdown)try{W.sfx.countdown(0)}catch(e){}else E.tone({f:880,d:.5,v:.3,type:'square',lp:2500});E.flash('#ffffff',.18);if(W.sfx.crowd)try{W.sfx.crowd(.9)}catch(e){}if(W.sfx.music&&W.sfx.music.setIntensity)try{W.sfx.music.setIntensity(.6)}catch(e){}}}
 if(RS.state==='race'||RS.state==='finish')RS.raceT+=dt;
 const pl=RS.player;
 for(const r of RS.racers){const v=r.veh;if(!v||!v.body){if(v&&v._dead&&RS.state==='race'&&!r.out)resetRacer(r,true);continue}
  if(v._myAI||(!r.player&&!v.raceLine))aiDrive(r,dt);
  fbNitro(r,dt);updProgress(r,dt);if(r.ghostT>0)r.ghostT-=dt;if(r.finished&&r.cool)coolDown(r,dt);
  if(RS.state==='race'&&!r.finished&&!r.out){const sp=v.speed();
   // vann eller vrak → ny bil
   const wet=v.inWater||W.groundAt(v.x,v.y)==='water';r.waterT=wet?r.waterT+dt:0;if(r.waterT>(r.player?1.1:.6)||v.wrecked||v._dead){resetRacer(r,true);continue}
   // fast
   const tryMove=r.player?(v.ctrl&&(v.ctrl.throttle>.3||v.ctrl.brake>.3)):true;if(sp<1.4&&tryMove&&RS.raceT>2)r.stuckT+=dt;else r.stuckT=max(0,r.stuckT-dt*2);
   if(r.stuckT>(r.player?3:2.2)||(r.offD>28&&!r.player)){resetRacer(r);continue}
   // feil vei
   const la=T.line[r.idx]?T.line[r.idx].a:0,fw=cos(v.a-la);if(r.player){if(fw<-.4&&sp>3)r.wrongT+=dt;else r.wrongT=0;if(r.wrongT>1.2&&!RS.wrongShown){RS.wrongShown=true;W.event('wrong_way',v.x,v.y,10,{veh:v})}if(r.wrongT===0)RS.wrongShown=false}}}
 // plasseringer
 const act=RS.racers.filter(r=>!r.finished&&!r.out).sort((a,b)=>b.prog-a.prog);const ord=RS.finOrder.concat(act,RS.outOrder.slice().reverse());
 const oldPos=pl?pl.pos:0;ord.forEach((r,i)=>r.pos=i+1);
 if(pl&&RS.state==='race'&&RS.raceT>1){if(pl.pos<oldPos){const other=ord[pl.pos];if(other)W.event('overtake',pl.veh.x,pl.veh.y,10,{veh:pl.veh,other:other.veh})}}
 RS.order=ord;
 // nesten-kollisjon (spiller)
 if(pl&&pl.veh.body&&RS.state==='race'&&!W.spawnRacer){const v=pl.veh,lv=v.body.getLinearVelocity();for(const o of RS.racers){if(o===pl||!o.veh.body)continue;const ov=o.veh,d=hyp(ov.x-v.x,ov.y-v.y);
   if(d<3.6&&d>2.1){const ol=ov.body.getLinearVelocity(),rv=hyp(lv.x-ol.x,lv.y-ol.y);if(rv>9&&W.t-pl.lastHit>.8&&W.t-(pl.nmT[o.id]||-9)>2.5){pl.nmT[o.id]=W.t;W.event('near_miss',v.x,v.y,10,{veh:v,other:ov});msg('NESTEN!','#9cffd0',.9,22);if(v._fbNitro)v.nitro=min(1,v.nitro+.12)}}}}
 // drift og spøkelse
 if(pl&&(T.type==='drift'||RS.drift.active||true))updDrift(pl,dt);
 if(pl&&T.type==='tid'&&RS.state==='race'&&pl.k>=1){RS.recT=(RS.recT||0)+dt;if(RS.recT>=.1){RS.recT-=.1;RS.ghostRec.push(round(pl.veh.x*10)/10,round(pl.veh.y*10)/10,round(pl.veh.a*100)/100)}}
 // hendelser → kollisjon for spilleren
 for(const e of W.events){if(e._race)continue;e._race=1;if(e.type==='crash'&&pl&&(e.ent===pl.veh||e.other===pl.veh)){pl.lastHit=W.t;if((e.imp||0)/((pl.veh.mass)||1400)>4)driftCrash()}
  if(e.type==='near_miss'&&pl&&e.veh===pl.veh&&W.spawnRacer)msg('NESTEN!','#9cffd0',.9,22);
  if(e.type==='perfect_start'&&pl&&e.veh===pl.veh)msg('PERFEKT START!','#9cffc0',1.3,30);if(e.type==='bad_start'&&pl&&e.veh===pl.veh)msg('HJULSPINN!','#ff9a7a',1,24);
  if(e.type==='cone'&&pl&&e.veh===pl.veh&&RS.T.type==='drift'){RS.drift.score=max(0,RS.drift.score-300)}}
 // musikkintensitet
 if(W.sfx.music&&W.sfx.music.setIntensity&&pl&&RS.state==='race'){const close=RS.racers.some(o=>o!==pl&&abs(o.prog-pl.prog)<25);const last=pl.lap>=T.laps-1&&T.closed;try{W.sfx.music.setIntensity(cl(.45+(close?.25:0)+(last?.2:0)+(pl.veh.nitroOn?.1:0),0,1))}catch(e){}}
 // automatisk målgang for resten
 if(RS.state==='finish'&&RS.endAt&&RS.t>RS.endAt){RS.endAt=0;buildResult();R.go('results')}
 trackPropsSync(T);
 if(RS.state==='podium'&&RS.podium)for(const b of RS.podium.blocks){const v=b.veh;if(v&&v.body&&!v._dead){v.z=b.h;v.vz=0;v.air=false}} // bilene står oppå blokkene
 for(const m of RS.msgs)m.t+=rdt;RS.msgs=RS.msgs.filter(m=>m.t<m.dur);if(RS.delta)RS.delta.t+=rdt;if(RS.lapFlash)RS.lapFlash.t+=rdt}

/* ---------------- resultater, premier og karriere ---------------- */
// rundetid for en jevn pek-og-kjør-runde med Spire GTi (målt med tools/t_fikslop_calib.py etter fartsøkningen)
const PAR={kaia:46.6,sentrum:44.4,ring:66.9,broer:53.9,villa:40.4,stal:43.2,skog:40.8,storby:60.6,gard:35.3}; // FIKS2-LØP 23.12: nye baner – anslått fra fartsmålingen (pek-bot, Spire): rundetid ≈ lengde / snittfart × 0,95;
function medalTimes(T){const sp=carById('spire'),pc=carById(R.save.car),own=R.save.owned[pc.id]||{up:{}};let k=1;try{k=Math.pow(perfIdx(sp,{})/max(1,perfIdx(pc,own.up)),.35)}catch(e){}
 const par=(PAR[T.id]||T.length/34)*k;return[par*.97,par*1.05,par*1.15]} // gull, sølv, bronse (rundetid), skalert etter bilens ytelse
function driftGoals(T,ev){if(ev&&Array.isArray(ev.goal))return ev.goal;const cs=(T.corners||[]).reduce((a,c)=>a+(c.s1-c.s0)+20,0)||T.length*.4,L=cs*T.laps;return[round(L*11/100)*100,round(L*27/100)*100,round(L*56/100)*100]} // FIKS2-LØP: målet følger svingene (meter i sving + 20 m per sving), ikke banelengden – Gårdstunet ≈ som før (8 300 / 20 000 / 41 000 på 2 runder), andre baner kan nå vinnes
function buildResult(){const T=RS.T,ev=RS.ev,pl=RS.player;const rows=[];
 const ord=RS.order||RS.racers;const avg=r=>{const sp=r.veh&&r.veh.body?max(8,r.veh.speed()):20;return sp};
 for(const r of ord){let time=r.time;if(!r.finished){const rem=T.closed?(T.laps*T.length-r.prog):(T.length-r.prog);time=r.out?null:RS.raceT+max(0,rem)/max(18,avg(r)*.9)}
  rows.push({pos:r.pos,name:r.name,car:r.car.name,time,best:r.best,player:r.player,out:r.out,est:!r.finished&&!r.out,col:r.col})}
 rows.sort((a,b)=>a.pos-b.pos);
 let medal=0,score=null,place=pl?pl.pos:rows.length;const prize0=ev.prize||round((900+T.length*1.1*(T.closed?T.laps:1.3))/50)*50;
 if(T.type==='drift'){const D=RS.drift;D.score+=round(D.combo);D.combo=0;score=D.score;const g=driftGoals(T,ev);medal=score>=g[2]?1:score>=g[1]?2:score>=g[0]?3:0;place=medal||4;
  const rk='drift_'+T.id;if(!R.save.records[rk]||score>R.save.records[rk]){R.save.records[rk]=score}}
 else if(T.type==='tid'){const b=pl.best,m=medalTimes(T);medal=b==null?0:b<=m[0]?1:b<=m[1]?2:b<=m[2]?3:0;place=medal||4}
 const share=T.type==='drift'||T.type==='tid'?[0,1,.7,.45,.15][medal||4]:[1,.68,.5,.34,.25,.19,.15,.12][min(7,place-1)];
 let prize=round(prize0*share/10)*10;if(pl&&pl.out)prize=round(prize*.5/10)*10;
 const res={rows,place,medal,score,prize,type:T.type,track:T,ev,best:pl?pl.best:null,unlock:[]};
 R.save.money+=prize;if(place===1)R.save.stats.wins++;if(place<=3)R.save.stats.podiums++;
 if(ev.career){const key=ev.career.cls+ev.career.i,old=R.save.career[key];if(!old||place<old)R.save.career[key]=place;
  const list=CAREER[ev.career.cls];const ci=CLASSES.findIndex(c=>c.id===ev.career.cls);
  if((ev.final&&place<=3||classDone(ev.career.cls))&&CLASSES[ci+1]&&!R.save.unlocked[CLASSES[ci+1].id]){R.save.unlocked[CLASSES[ci+1].id]=true;res.unlock.push(CLASSES[ci+1].name+' er låst opp!');const bonus=CLASS_BONUS[ci]||5000;R.save.money+=bonus;res.unlock.push('Mesterskapsbonus: '+bonus+' kr')}
  const nu=list.filter((e,i)=>eventUnlocked(ev.career.cls,i)).length;if(nu>(RS.preUnl||0))res.unlock.push(nu-(RS.preUnl||0)>1?'Nye løp er låst opp':'Neste løp er låst opp')}
 save();RS.result=res;RS.state='done';W.input.locked=true;
 if(W.sfx.music&&W.sfx.music.setIntensity)try{W.sfx.music.setIntensity(.2)}catch(e){}return res}
function evDone(cls,i){const e=CAREER[cls][i],p=R.save.career[cls+i];if(p==null||!e)return false;return e.type==='drift'||e.type==='tid'||p<=5}
// karrieren stopper aldri: de to første løpene er åpne, og et løp åpnes når ett av de to før det er kjørt med topp 5 (drift/tid: kjørt én gang)
function eventUnlocked(cls,i){if(!R.save.unlocked[cls])return false;if(i<=1)return true;return evDone(cls,i-1)||evDone(cls,i-2)}
function classDone(cls){return CAREER[cls].every((e,i)=>evDone(cls,i))}

/* ---------------- menyer: enkel umiddelbar-modus-UI ---------------- */
R.scr='title';R.scrT=0;R.hits=[];R.prevHits=[];R.sel={track:0,type:'bane',laps:3,opp:5,time:'dag',cls:'C',garTab:'biler',garIdx:0};
R.go=function(s){if(W.setSigns){if(s==='pause'||s==='results'||s==='podium')W.setSigns(false);else if(s==='race')W.setSigns(true)}if(s!=='pause')R.quitArm=null;if(s==='pause'&&R.scr!=='pause'){sfxCall('pause',true);W.event('pause',0,0,1,{on:true})}else if(R.scr==='pause'&&s!=='pause'&&!R.needReset){sfxCall('pause',false);W.event('pause',0,0,1,{on:false})}if(R.scr!==s&&W.sfx.ui&&R.scr!=='title')try{W.sfx.ui(s==='main'&&R.scr!=='results'&&R.scr!=='podium'?'back':'click')}catch(e){}R.scr=s;R.scrT=0;R.scroll=0;
 const mt=s==='garage'?'garasje':s==='podium'?'pall':(s==='main'||s==='career'||s==='quick'||s==='settings')?'meny':null;if(mt&&W.sfx.music&&W.sfx.music.play){try{const th=W.sfx.music.theme;if(th!==mt&&!(mt==='meny'&&th==='meny'))W.sfx.music.play(mt)}catch(e){}}
 if(s==='main'||s==='career'||s==='quick'||s==='settings'){menuWorld()}if(s==='garage')garageWorld()};
function hit(x,y,w,h,fn,o){R.hits.push({x,y,w,h,fn,o})}
const FONTS="'Outfit',system-ui,sans-serif";
function rrect(c,x,y,w,h,r){E.rr(c,x,y,w,h,r)}
// Bufrede HUD-biter: statiske former rasteriseres én gang i full oppløsning og tegnes 1:1 (AA-stier og skygger er dyre i programvare-raster)
const SPC=new Map();try{document.fonts&&document.fonts.addEventListener('loadingdone',()=>SPC.clear())}catch(e){}
function cached(c,key,x,y,w,h,pad,fn){const T=c.getTransform();if(T.b||T.c||Math.abs(T.a-T.d)>1e-6||!(T.a>0)){fn(c,x,y);return}const s=T.a;key+='|'+s.toFixed(3);let e=SPC.get(key);
 if(!e){if(SPC.size>240)SPC.clear();const cv=document.createElement('canvas');cv.width=Math.max(1,Math.ceil((w+2*pad)*s));cv.height=Math.max(1,Math.ceil((h+2*pad)*s));const g=cv.getContext('2d');g.setTransform(s,0,0,s,pad*s,pad*s);fn(g,0,0);e={cv,pad};SPC.set(key,e)}
 c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(e.cv,Math.round(T.a*(x-pad)+T.e),Math.round(T.d*(y-pad)+T.f));c.restore()}
function card(c,x,y,w,h,o){o=o||{};const key='card|'+w.toFixed(1)+'|'+h.toFixed(1)+'|'+(o.r||16)+'|'+(o.bg||'')+'|'+(o.glow||'')+'|'+(o.stroke===false?0:o.stroke||'')+'|'+(o.lw||'');
 c.save();c.globalAlpha=o.a==null?1:o.a;cached(c,key,x,y,w,h,o.glow?24:2,(g,X,Y)=>card0(g,X,Y,w,h,Object.assign({},o,{a:1})));c.restore()}
function card0(c,x,y,w,h,o){o=o||{};c.save();c.globalAlpha=o.a==null?1:o.a;if(o.glow){c.shadowColor=o.glow;c.shadowBlur=18}c.fillStyle=o.bg||'rgba(14,16,26,.82)';rrect(c,x,y,w,h,o.r||16);c.fill();c.shadowBlur=0;
 if(o.stroke!==false){c.strokeStyle=o.stroke||'rgba(255,255,255,.12)';c.lineWidth=o.lw||1.2;c.stroke()}c.restore()}
function btn(c,x,y,w,h,label,fn,o){o=o||{};const dis=!!o.dis,pr=o.primary;const pressed=R.press&&R.press.x>=x&&R.press.x<=x+w&&R.press.y>=y&&R.press.y<=y+h&&E.rt-R.press.t<.15;
 c.save();const sc=pressed?.96:1;c.translate(x+w/2,y+h/2);c.scale(sc,sc);c.translate(-x-w/2,-y-h/2);
 if(pr&&!dis){const g=c.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,o.col||'#ffb83d');g.addColorStop(1,o.col2||'#ff5a2a');c.fillStyle=g;c.shadowColor=o.col2||'#ff5a2a';c.shadowBlur=20;rrect(c,x,y,w,h,o.r||16);c.fill();c.shadowBlur=0}
 else{c.fillStyle=o.on?'rgba(255,209,102,.22)':dis?'rgba(255,255,255,.04)':'rgba(255,255,255,.08)';rrect(c,x,y,w,h,o.r||16);c.fill();c.strokeStyle=o.on?'#ffd166':dis?'rgba(255,255,255,.08)':'rgba(255,255,255,.2)';c.lineWidth=o.on?2:1.2;c.stroke()}
 const tc=pr?'#1a0e05':dis?'rgba(255,255,255,.3)':'#ffffff';
 if(o.sub){E.txt(label,x+(o.left?18:w/2),y+h/2-9,o.size||17,tc,o.left?'left':'center',800,1,1);E.txt(o.sub,x+(o.left?18:w/2),y+h/2+12,12,pr?'rgba(26,14,5,.75)':'rgba(255,255,255,.55)',o.left?'left':'center',500)}
 else E.txt(label,x+(o.left?18:w/2),y+h/2+1,o.size||17,tc,o.left?'left':'center',800,1,o.ls==null?1:o.ls);
 if(o.right)E.txt(o.right,x+w-16,y+h/2+1,14,pr?'#1a0e05':'#ffd166','right',800);
 c.restore();if(!dis&&fn)hit(x,y,w,h,fn)}
function chip(c,x,y,w,h,label,on,fn){btn(c,x,y,w,h,label,fn,{on,size:14,r:12})}
function header(c,title,back){const W2=E.W;E.txt(title,W2/2,46,24,'#ffffff','center',900,1,3);if(back)btn(c,14,24,46,44,'‹',()=>{R.go(back)},{size:28,r:14,ls:0});
 const mt=R.save.money.toLocaleString('nb-NO')+' kr';c.font='800 13px '+FONTS;const mw=c.measureText(mt).width+22;c.fillStyle='rgba(255,209,102,.14)';rrect(c,W2/2-mw/2,64,mw,22,11);c.fill();E.txt(mt,W2/2,75.5,13,'#ffd166','center',800)}
function cw(){return min(E.W-28,520)}
const land=()=>E.W>E.H*1.15;

function menuWorld(){ // byen som bakgrunn i menyene (med trafikk)
 W.trafficOff=false;if(R.needReset||W.raceMode||!W.pl){R.needReset=false;W.raceMode=false;W.track=null;RS.T=null;W.trackRoad=null;W.trackIsland=null;RS.racers=[];RS.state='menu';W.dayLen=720;W.reset();menuNoCar()}W.setSigns&&W.setSigns(false);
 W.input.locked=true;const cd=W.camDirector;cd.active=true;if(!cd.cin||cd.cin.name!=='menu'){cd.reset(W.SIZE/2,W.SIZE/2);cd.cinematic('menu',{cx:W.SIZE*.5,cy:W.SIZE*.5,r:170,z:.62,a0:Math.random()*6})}
 if(W.clock<17||W.clock>21)W.clock=18.6;const K=VK();if(K&&R.scr!=='garage')K.trafficTarget=null}
function garageWorld(){menuWorld();garageWorld2()}
function menuNoCar(){const v=W.player.veh;if(v&&!v._lr&&v!==R.showVeh){W.remove(v);W.player.veh=null}W.player.mode='meny'} // 'meny': ingen spillerbil (vehicles.js gyter ellers en ny personbil)

/* ---------------- tegning i verden ---------------- */
const SKIN=['#f1c9a5','#e0ac7e','#c68c5e','#8d5a3b','#f5d6bd'],SHIRT=['#e8402a','#2f6db5','#ffd166','#f2f2f2','#3c8a4a','#ff5fa8','#7a40ff','#1d1d22','#ff8a2a','#12c2a0'];
function crowdPeople(cr){if(cr.P)return cr.P;const rg=E.seed(cr.seed||1),P=[];for(let q=0;q<cr.n;q++){const row=floor(rg()*3);P.push({u:(rg()-.5)*cr.w,v:row*1.3+rg()*.5,skin:SKIN[floor(rg()*SKIN.length)],shirt:SHIRT[floor(rg()*SHIRT.length)],flag:rg()<.18?SHIRT[floor(rg()*SHIRT.length)]:null,ph:rg()*6,amp:.5+rg()})}P.sort((a,b)=>b.v-a.v);cr.P=P;return P}
function excite(x,y){const pl=RS.player;let e=RS.state==='race'?.35:RS.state==='countdown'?.6:RS.state==='finish'||RS.state==='done'?1:.2;
 for(const r of RS.racers){if(!r.veh)continue;const d=hyp(r.veh.x-x,r.veh.y-y);if(d<30)e=max(e,1-d/40)}return e}
function drawPerson(c,x,y,p,ex,t){const j=ex>.5?abs(sin(t*8*p.amp+p.ph))*.25*ex:0,arm=ex>.45?sin(t*10+p.ph)*.5:0,h=1.2+j*4,pp=W.persp(x,y,h);
 c.fillStyle='rgba(0,0,0,.25)';c.beginPath();c.arc(x+.15,y+.2,.32,0,TAU);c.fill();
 c.fillStyle=p.shirt;c.beginPath();c.ellipse((x+pp.x)/2,(y+pp.y)/2,.34,.27,0,0,TAU);c.fill();
 if(ex>.45){c.strokeStyle=p.skin;c.lineWidth=.12;c.beginPath();c.moveTo(pp.x-.28,pp.y);c.lineTo(pp.x-.45,pp.y-.45-arm*.2);c.moveTo(pp.x+.28,pp.y);c.lineTo(pp.x+.45,pp.y-.45+arm*.2);c.stroke()}
 c.fillStyle=p.skin;c.beginPath();c.arc(pp.x,pp.y,.2,0,TAU);c.fill();
 if(p.flag){const fx=pp.x+.42,fy=pp.y-.9;c.strokeStyle='#ddd';c.lineWidth=.06;c.beginPath();c.moveTo(pp.x+.35,pp.y);c.lineTo(fx,fy);c.stroke();c.fillStyle=p.flag;c.beginPath();c.moveTo(fx,fy);const w=sin(t*6+p.ph)*.15;c.quadraticCurveTo(fx+.4,fy+w,fx+.8,fy+w*.5);c.lineTo(fx+.8,fy+.45+w*.5);c.quadraticCurveTo(fx+.4,fy+.45+w,fx,fy+.45);c.fill()};return pp}
// Publikum bufres per blokk/tribune i et eget lerret (enhetsoppløsning) og tegnes på nytt hvert 3. bilde (forskjøvet mellom blokkene)
// eller ved zoomendring. Perspektivforskyvningen mellom to oppdateringer er < 0,5 px, animasjonen går i 20 Hz.
// Sparer ~400 små stier per bilde (hver AA-sti koster ~4 µs i programvare-raster).
let crowdFrame=0;
function crowdCache(c,o,key,ix,draw){const d=E.dpr,z=W.cam.z,s=z*d;let C=o._cc;
 if(!C){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;draw((x,y)=>{if(x<x0)x0=x;if(y<y0)y0=y;if(x>x1)x1=x;if(y>y1)y1=y},true);const m=3.2;C=o._cc={x0:x0-m,y0:y0-m,x1:x1+m,y1:y1+m,cv:document.createElement('canvas'),s:0,f:-99,tm:E.tiles(24)}}
 const old=C.s===0||Math.abs(s/C.s-1)>.08||crowdFrame-C.f>=3&&(crowdFrame+ix)%3===0||crowdFrame-C.f>6;
 if(old){const w=Math.max(1,Math.ceil((C.x1-C.x0)*s)),h=Math.max(1,Math.ceil((C.y1-C.y0)*s));if(w*h>4e6){draw(null,false,c,()=>{});return}
  if(C.cv.width!==w||C.cv.height!==h){C.cv.width=w;C.cv.height=h}const g=C.cv.getContext('2d');g.setTransform(1,0,0,1,0,0);C.tm.reset(w,h);C.tm.clearPrev(g);g.setTransform(s,0,0,s,-C.x0*s,-C.y0*s);
  // fliser med innhold merkes per person (fot, hode og flagg), så bare de blittes
  const tm=C.tm,mk=(x,y,px,py)=>{const a=Math.min(x,px)-1.3,b=Math.min(y,py)-1.9,e=Math.max(x,px)+1.3,f=Math.max(y,py)+1.3;tm.mark((a-C.x0)*s,(b-C.y0)*s,(e-C.x0)*s,(f-C.y0)*s)};
  draw(null,false,g,mk);C.s=s;C.f=crowdFrame}
 const f=(C.x1-C.x0)/C.cv.width,fy=(C.y1-C.y0)/C.cv.height,cv=C.cv;C.tm.runs((sx,sy,sw,sh)=>c.drawImage(cv,sx,sy,sw,sh,C.x0+sx*f,C.y0+sy*fy,sw*f,sh*fy))}
function drawCrowd(c,T){const t=W.t;crowdFrame++;let ix=0;
 for(const cr of T.crowd){if(!W.inView(cr.x,cr.y,12))continue;const P=crowdPeople(cr),ca=cos(cr.a),sa=sin(cr.a);
  crowdCache(c,cr,'cr',ix++,(bb,only,g,mk)=>{const ex=only?0:excite(cr.x,cr.y);for(const p of P){const back=-p.v-.6;const x=cr.x+(-sa)*p.u+ca*back,y=cr.y+ca*p.u+sa*back;if(bb)bb(x,y);else{const pp=drawPerson(g,x,y,p,ex,t);mk(x,y,pp.x,pp.y)}}})}
 for(const st of T.stands){if(!W.inView(st.x,st.y,22))continue;const ca=cos(st.a),sa=sin(st.a),nx=-sa*st.side,ny=ca*st.side;
  const P=st.P||(st.P=crowdPeople({n:42,w:st.len-1,seed:st.seed}));
  crowdCache(c,st,'st',ix++,(bb,only,g,mk)=>{
   for(let row=0;row<3;row++){const o=row*.8,h=row*.7+.4,x0=st.x+nx*o-ca*st.len/2,y0=st.y+ny*o-sa*st.len/2,x1=st.x+nx*o+ca*st.len/2,y1=st.y+ny*o+sa*st.len/2;if(bb){bb(x0,y0);bb(x1,y1);continue}const p0=W.persp(x0,y0,h),p1=W.persp(x1,y1,h);
    g.strokeStyle=row%2?'#5d6270':'#727888';g.lineWidth=.75;g.beginPath();g.moveTo(p0.x,p0.y);g.lineTo(p1.x,p1.y);g.stroke();const n=Math.ceil(st.len/2);for(let k=0;k<=n;k++){const u=k/n,X=lerp(p0.x,p1.x,u),Y=lerp(p0.y,p1.y,u);mk(X,Y,X,Y)}}
   const ex=only?0:excite(st.x,st.y);for(const p of P){const row=min(2,floor(p.v/1.3)),o=row*.8,x=st.x+ca*p.u+nx*o,y=st.y+sa*p.u+ny*o;if(bb)bb(x,y);else{const pp=drawPerson(g,x,y,p,ex,t);mk(x,y,pp.x,pp.y)}}})}}
function drawBarriers(c,T){if(T.bilBuilds)return;for(const b of T.barriers){if(!W.inView(b.x,b.y,b.len))continue;const ca=cos(b.a),sa=sin(b.a);
  if(b.kind==='dekk'){const n=round(b.len/1.0);for(let q=0;q<n;q++){const o=-b.len/2+(q+.5)*b.len/n,x=b.x+ca*o,y=b.y+sa*o;for(let l=0;l<3;l++){const p=W.persp(x,y,l*.3);c.fillStyle=l===2?(q%3===0?'#e8e8e8':q%3===1?'#d8402a':'#2a2a2e'):'#151518';c.beginPath();c.arc(p.x,p.y,.48,0,TAU);c.fill()}const p=W.persp(x,y,.9);c.fillStyle='#08080a';c.beginPath();c.arc(p.x,p.y,.22,0,TAU);c.fill()}continue}
  const h=b.kind==='gjerde'?1.6:.85,th=b.kind==='gjerde'?.12:.42,seg=b.kind==='betong'?2.05:2.6,n=max(1,round(b.len/seg));
  for(let q=0;q<n;q++){const o=-b.len/2+(q+.5)*b.len/n,x=b.x+ca*o,y=b.y+sa*o,hw=b.len/n/2-.05;
   const cs=[[-hw,-th],[hw,-th],[hw,th],[-hw,th]].map(([u,v])=>({x:x+ca*u-sa*v,y:y+sa*u+ca*v}));const tp=cs.map(p=>W.persp(p.x,p.y,h));
   c.fillStyle=b.kind==='gjerde'?'rgba(40,44,52,.9)':'#8a877f';c.beginPath();for(let k=0;k<4;k++){c.moveTo(cs[k].x,cs[k].y);c.lineTo(cs[(k+1)%4].x,cs[(k+1)%4].y);c.lineTo(tp[(k+1)%4].x,tp[(k+1)%4].y);c.lineTo(tp[k].x,tp[k].y)}c.fill();
   if(b.kind==='gjerde'){const g=T.col;c.fillStyle=q%2?g:'#f2f2f2';c.beginPath();tp.forEach((p,k)=>k?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.fill();
    const m0=W.persp(x,y,h*.55);c.save();c.translate(m0.x,m0.y);c.rotate(b.a+(Math.cos(b.a+(W.cam.r||0))<0?Math.PI:0));c.fillStyle=q%2?'#f2f2f2':'#222';c.fillRect(-hw,-.45,hw*2,.9);c.fillStyle=q%2?'#222':'#fff';c.font='900 .6px '+FONTS;c.textAlign='center';c.textBaseline='middle';c.fillText(q%2?'SVING':'GATEKAMP',0,.02);c.restore()}
   else{c.fillStyle=(q%2)?'#d6d2c8':'#c8442e';c.beginPath();tp.forEach((p,k)=>k?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.fill();c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=.06;c.stroke()}}}}
function drawProps(c,T){if(T.bilBuilds)return;for(const p of T.props){const e=p.ent;if(!e||!e.loose)continue;if(!W.inView(e.x,e.y,3))continue;
  if(e.type==='kjegle'){const tp=W.persp(e.x,e.y,.75);c.fillStyle='rgba(0,0,0,.25)';c.beginPath();c.arc(e.x+.1,e.y+.12,.32,0,TAU);c.fill();c.fillStyle='#ff6a1a';c.beginPath();c.arc(e.x,e.y,.3,0,TAU);c.fill();c.strokeStyle='#ff6a1a';c.lineWidth=.3;c.beginPath();c.moveTo(e.x,e.y);c.lineTo(tp.x,tp.y);c.stroke();c.fillStyle='#fff';c.beginPath();c.arc((e.x+tp.x)/2,(e.y+tp.y)/2,.16,0,TAU);c.fill();c.fillStyle='#ff8a3a';c.beginPath();c.arc(tp.x,tp.y,.08,0,TAU);c.fill()}
  else{for(let l=0;l<4;l++){const q=W.persp(e.x,e.y,l*.28);c.fillStyle=l===3?'#d8402a':'#151518';c.beginPath();c.arc(q.x,q.y,.5,0,TAU);c.fill()}const q=W.persp(e.x,e.y,1.1);c.fillStyle='#050506';c.beginPath();c.arc(q.x,q.y,.22,0,TAU);c.fill()}}}
function gate(c,x,y,a,w,h,txt,o){o=o||{};const nx=-sin(a),ny=cos(a),ax=x+nx*w/2,ay=y+ny*w/2,bx=x-nx*w/2,by=y-ny*w/2,ta=W.persp(ax,ay,h),tb=W.persp(bx,by,h);
 c.strokeStyle=o.pole||'#30333b';c.lineWidth=.5;c.lineCap='round';c.beginPath();c.moveTo(ax,ay);c.lineTo(ta.x,ta.y);c.moveTo(bx,by);c.lineTo(tb.x,tb.y);c.stroke();c.lineCap='butt';
 const bh=o.bh||1.2,ta2=W.persp(ax,ay,h-bh),tb2=W.persp(bx,by,h-bh);c.fillStyle=o.bg||'#101218';c.beginPath();c.moveTo(ta.x,ta.y);c.lineTo(tb.x,tb.y);c.lineTo(tb2.x,tb2.y);c.lineTo(ta2.x,ta2.y);c.closePath();c.fill();
 const mx=(ta.x+tb.x+ta2.x+tb2.x)/4,my=(ta.y+tb.y+ta2.y+tb2.y)/4,len=hyp(tb.x-ta.x,tb.y-ta.y),ang=atan2(tb.y-ta.y,tb.x-ta.x);
 c.save();c.translate(mx,my);c.rotate(ang+(Math.cos(ang+(W.cam.r||0))<0?Math.PI:0));
 if(o.checker){const n=16,cw2=len/n;for(let k=0;k<n;k++)for(let r=0;r<2;r++){c.fillStyle=(k+r)%2?'#fff':'#111';c.fillRect(-len/2+k*cw2,-bh/2+r*bh/2,cw2,bh/2)}c.fillStyle='rgba(0,0,0,.6)';c.fillRect(-len*.3,-bh*.42,len*.6,bh*.84)}
 c.fillStyle=o.tc||'#ffffff';c.font='900 '+(bh*.62)+'px '+FONTS;c.textAlign='center';c.textBaseline='middle';c.fillText(txt,0,.04);
 if(o.lights){for(let k=0;k<5;k++){const lx=-len*.42+k*len*.84/4;const on=o.lights(k);c.fillStyle=on||'#222';c.beginPath();c.arc(lx,-bh*.85,.32,0,TAU);c.fill();if(on){c.globalCompositeOperation='lighter';E.drawGlow(c,lx,-bh*.85,1.4,on,.8);c.globalCompositeOperation='source-over'}}}
 c.restore();if(o.light&&1-W.daylight()>.2){W.light(mx,my,12,o.light,.6)}}
function startLights(k){if(RS.state==='intro')return null;if(RS.state==='countdown'){const lit=floor(RS.stT*5/(3*CDL));return k<lit?'#ff2a1a':null}if(RS.state==='race'&&RS.raceT<2.5)return '#3dff6a';return null}
function drawOffRoad(c,T){const v=W.cam.view,Rv=W.river;if(!T.offRuns||!T.offRuns.length)return;if(v.x0>-6&&v.x1<W.SIZE+6&&v.y0>-6&&v.y1<W.SIZE+6)return;
 const vis=run=>{if(!run._bb){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of run){x0=min(x0,p.x);y0=min(y0,p.y);x1=max(x1,p.x);y1=max(y1,p.y)}run._bb=[x0-10,y0-10,x1+10,y1+10]}const b=run._bb;return b[2]>v.x0&&b[0]<v.x1&&b[3]>v.y0&&b[1]<v.y1};
 const stroke=(w,col,dash)=>{c.strokeStyle=col;c.lineWidth=w;c.setLineDash(dash||[]);c.beginPath();for(const run of T.offRuns){if(!vis(run))continue;run.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y))}c.stroke();c.setLineDash([]);
   if(T.wide&&w>1)for(const run of T.wide){if(!vis(run))continue;c.strokeStyle=col;c.lineWidth=w+run.dw;c.beginPath();run.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.stroke()}};
 // FIKS3-LØP: bredere biter (hairW) tegnes som ekstra strøk over de vanlige 14 m
 if(T.wide===undefined){T.wide=[];let cur=null;for(const run of T.offRuns)for(const p of run){if(p.w>14.5){if(!cur){cur=[];cur.dw=p.w-14;T.wide.push(cur)}cur.push(p)}else cur=null}if(!T.wide.length)T.wide=null}
 c.lineJoin='round';c.lineCap='butt';const w=14;stroke(w+3,'#565b52');
 // brobiter over elva: lysere kant og mørkere dekke
 if(Rv&&v.y1>Rv.y0&&v.y0<Rv.y1){c.save();c.beginPath();c.rect(v.x0-5,Rv.y0-1,v.x1-v.x0+10,Rv.y1-Rv.y0+2);c.clip();stroke(w+2.4,'#8d8b86');c.restore()}
 stroke(w,'#34373d');
 c.save();c.lineWidth=.2;c.strokeStyle='rgba(235,235,235,.7)';for(const sd of[-1,1]){c.beginPath();for(const run of T.offRuns){if(!vis(run))continue;run.forEach((p,i)=>{const o=(max(w,p.w||w)/2-.5)*sd,x=p.x-sin(p.a)*o,y=p.y+cos(p.a)*o;i?c.lineTo(x,y):c.moveTo(x,y)})}c.stroke()}c.restore();
 stroke(.18,'rgba(240,220,120,.75)',[3,3]);c.lineJoin='miter'}
// chikane-øyer: skravert felt mellom veikanten og dekkstablene (sees godt i fart)
function drawChicanes(c,T){if(!T.chics)return;for(const ch of T.chics)for(const r of ch.isl){if(!r.bb){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of r.p){x0=min(x0,p.x);y0=min(y0,p.y);x1=max(x1,p.x);y1=max(y1,p.y)}r.bb=[x0-8,y0-8,x1+8,y1+8]}
  const v=W.cam.view,b=r.bb;if(b[2]<v.x0||b[0]>v.x1||b[3]<v.y0||b[1]>v.y1)continue;
  const P=(p,o)=>[p.x-sin(p.a)*o,p.y+cos(p.a)*o];c.beginPath();r.p.forEach((p,i)=>{const q=P(p,p.edge);i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])});for(let i=r.p.length-1;i>=0;i--){const p=r.p[i],q=P(p,p.e-r.sd*.5);c.lineTo(q[0],q[1])}c.closePath();
  c.fillStyle='rgba(230,200,60,.28)';c.fill();c.save();c.clip();c.strokeStyle='rgba(255,226,90,.75)';c.lineWidth=.55;c.beginPath();for(let i=0;i<r.p.length;i+=1){const p=r.p[i],q0=P(p,p.edge),q1=P(p,p.e);const ca=cos(p.a),sa=sin(p.a);c.moveTo(q0[0]-ca*2,q0[1]-sa*2);c.lineTo(q1[0]+ca*2,q1[1]+sa*2)}c.stroke();c.restore()}}
function drawChevrons(c,T){if(!T.chev)return;const t=W.t,night=1-W.daylight();for(const h of T.chev){if(!W.inView(h.x,h.y,4))continue;
  const ca=cos(h.a),sa=sin(h.a),hw=h.big?2.1:1.7,hh=h.big?2.2:1.8,ax=h.x-ca*hw,ay=h.y-sa*hw,bx=h.x+ca*hw,by=h.y+sa*hw,ta=W.persp(ax,ay,hh),tb=W.persp(bx,by,hh),pa=W.persp(ax,ay,.25),pb=W.persp(bx,by,.25);
  c.fillStyle='rgba(0,0,0,.28)';c.fillRect(h.x-.15,h.y-.15,.3,.3);c.strokeStyle='#2a2a2a';c.lineWidth=.14;c.beginPath();c.moveTo(h.x,h.y);const tm=W.persp(h.x,h.y,.3);c.lineTo(tm.x,tm.y);c.stroke();
  c.fillStyle='#d8261c';c.beginPath();c.moveTo(pa.x,pa.y);c.lineTo(pb.x,pb.y);c.lineTo(tb.x,tb.y);c.lineTo(ta.x,ta.y);c.closePath();c.fill();
  // hvite chevroner som peker i svingretningen (langs fartsretningen)
  c.fillStyle='#ffffff';const mx=(pa.x+pb.x+ta.x+tb.x)/4,my=(pa.y+pb.y+ta.y+tb.y)/4,ux=(pb.x-pa.x)/2,uy=(pb.y-pa.y)/2,vx=(ta.x-pa.x)/2,vy=(ta.y-pa.y)/2;
  for(const off of[-.45,.15]){const P=(u,w2)=>[mx+ux*(u+off)+vx*w2,my+uy*(u+off)+vy*w2];const q=[P(0,-.72),P(.32,0),P(0,.72),P(-.18,.72),P(.14,0),P(-.18,-.72)];c.beginPath();q.forEach((z,i)=>i?c.lineTo(z[0],z[1]):c.moveTo(z[0],z[1]));c.closePath();c.fill()}
  if(night>.3){const bl=.5+.5*sin(t*6+h.x);W.light(h.x,h.y,4,'#ff5a3a',.35*night*bl)}}}
function drawGround(c){const T=RS.T;if(!T)return;
 drawOffRoad(c,T);drawChicanes(c,T);
 // ramper
 if(!(W.render&&W.render.drawsRamps)&&!W.spawnRacer)for(const r of T.ramps){if(!W.inView(r.x,r.y,8))continue;c.save();c.translate(r.x,r.y);c.rotate(r.a);const g=c.createLinearGradient(-r.len/2,0,r.len/2,0);g.addColorStop(0,'#4a4e56');g.addColorStop(1,'#a8adb6');c.fillStyle=g;c.fillRect(-r.len/2,-r.w/2,r.len,r.w);
  c.fillStyle='#ffd23d';for(let k=0;k<4;k++){c.beginPath();const x0=-r.len/2+.6+k*1.2;c.moveTo(x0,-r.w/2+.3);c.lineTo(x0+.6,0);c.lineTo(x0,r.w/2-.3);c.lineTo(x0-.25,r.w/2-.3);c.lineTo(x0+.35,0);c.lineTo(x0-.25,-r.w/2+.3);c.fill()}
  c.fillStyle='rgba(0,0,0,.35)';c.fillRect(r.len/2,-r.w/2,.9,r.w);c.restore()}
 // start/mål-linje og rutenett
 const lineAt=(p,chk)=>{c.save();c.translate(p.x,p.y);c.rotate(p.a);const w=p.w+.4,n=10,s=w/n;for(let k=0;k<n;k++)for(let r=0;r<2;r++){c.fillStyle=(k+r)%2?'#f4f4f4':'#141414';c.fillRect(-.6+r*.6,-w/2+k*s,.6,s)}c.restore()};
 lineAt(T.start);if(!T.closed)lineAt(T.finish);
 c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=.16;for(const g of T.grid){c.save();c.translate(g.x,g.y);c.rotate(g.a);c.beginPath();c.moveTo(2.6,-1.3);c.lineTo(2.6,1.3);c.moveTo(2.6,-1.3);c.lineTo(1.2,-1.3);c.moveTo(2.6,1.3);c.lineTo(1.2,1.3);c.stroke();c.restore()}
 // sjekkpunkter
 const pl=RS.player,C=innerCps(T);C.forEach((cp,q)=>{if(!W.inView(cp.x,cp.y,8))return;const next=pl&&q===pl.cp&&RS.state==='race';c.save();c.translate(cp.x,cp.y);c.rotate(cp.a);c.fillStyle=next?'rgba(255,209,102,'+(.35+.25*sin(W.t*6))+')':'rgba(255,255,255,.12)';for(let k=-cp.w/2;k<cp.w/2;k+=1.2)c.fillRect(-.25,k,.5,.7);c.restore()});
 // snarvei-skilt
 for(const s of T.signs){if(!W.inView(s.x,s.y,6))continue;c.save();c.translate(s.x,s.y);c.rotate(s.a);c.fillStyle='rgba(255,209,102,.85)';for(let k=0;k<3;k++){c.beginPath();c.moveTo(-3+k*2.2,-1.2);c.lineTo(-1.8+k*2.2,0);c.lineTo(-3+k*2.2,1.2);c.lineTo(-3.6+k*2.2,1.2);c.lineTo(-2.4+k*2.2,0);c.lineTo(-3.6+k*2.2,-1.2);c.fill()}c.restore()}
 // pall
 if(R.scr==='podium'&&RS.podium){c.fillStyle='rgba(10,10,14,.55)';c.fillRect(RS.podium.blocks[0].x-9,RS.podium.blocks[0].y-4.4,18,9.6);for(const p of RS.podium.blocks){const hw=2.5,hh=3.2,t0=W.persp(p.x-hw,p.y+hh,p.h),t1=W.persp(p.x+hw,p.y+hh,p.h);
  c.fillStyle=W.shade(p.col,.62);c.beginPath();c.moveTo(p.x-hw,p.y+hh);c.lineTo(p.x+hw,p.y+hh);c.lineTo(t1.x,t1.y);c.lineTo(t0.x,t0.y);c.fill();
  const q=W.persp(p.x,p.y,p.h);c.fillStyle=p.col;c.fillRect(q.x-hw,q.y-hh,hw*2,hh*2);c.fillStyle='rgba(255,255,255,.3)';c.fillRect(q.x-hw,q.y-hh,hw*2,.3);
  c.fillStyle='rgba(0,0,0,.55)';c.font='900 1.8px '+FONTS;c.textAlign='center';c.textBaseline='middle';c.fillText(String(p.n),(t0.x+t1.x)/2+.0,(p.y+hh+t0.y)/2+.1)}}}
function drawLow(c){if(R.scr==='garage'&&R.showcase&&R.showVeh&&!R.showVeh._dead){const s=R.showcase,t=W.t;c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.arc(s.x,s.y,4.4,0,TAU);c.fill();c.strokeStyle='#ffd166';c.lineWidth=.12;c.beginPath();c.arc(s.x,s.y,4.1,0,TAU);c.stroke();
  for(let k=0;k<12;k++){const a=t*.5+k*TAU/12;c.fillStyle=k%2?'rgba(255,209,102,.5)':'rgba(255,255,255,.15)';c.beginPath();c.arc(s.x+cos(a)*3.7,s.y+sin(a)*3.7,.12,0,TAU);c.fill()}
  if(1-W.daylight()>.2)W.light(s.x,s.y,14,'#fff2d8',.9)}}
function drawMid(c){const T=RS.T;if(!T)return;drawBarriers(c,T);drawProps(c,T);drawCrowd(c,T);
 // spøkelsesbil
 const g=RS.ghost,pl=RS.player;if(g&&pl&&RS.state==='race'&&pl.k>=1){const f=(RS.raceT-pl.lapStart)/.1,i=floor(f),P=g.p;if(i*3+5<P.length){const u=f-i,x=lerp(P[i*3],P[i*3+3],u),y=lerp(P[i*3+1],P[i*3+4],u),a=P[i*3+2]+E.angDiff(P[i*3+2],P[i*3+5])*u;
  c.save();c.translate(x,y);c.rotate(a);c.globalAlpha=.38;c.fillStyle='#9fe8ff';rrect(c,-2.2,-.95,4.4,1.9,.5);c.fill();c.globalAlpha=.6;c.strokeStyle='#e0faff';c.lineWidth=.12;c.stroke();c.fillStyle='rgba(20,40,60,.5)';c.fillRect(.2,-.75,1.1,1.5);c.restore();c.globalAlpha=1}}}
function drawHigh(c){const T=RS.T;if(!T)return;
 const night=1-W.daylight();if(night>.25){const L=T.line,v=W.cam.view;for(let k=0;k<L.length;k+=9){const p=L[k];if(p.hw&&W.hwLamps&&(p.x<-30||p.x>W.SIZE+30||p.y<-30||p.y>W.SIZE+30))continue;if(p.x<v.x0-20||p.x>v.x1+20||p.y<v.y0-20||p.y>v.y1+20)continue;const o=(k/9)%2?1:-1;W.light(p.x-sin(p.a)*o*6.5,p.y+cos(p.a)*o*6.5,15,'#ffd9a8',.5*night)}for(const cr of T.crowd)if(W.inView(cr.x,cr.y,20))W.light(cr.x,cr.y,12,'#fff0d0',.45*night)}
 gate(c,T.start.x,T.start.y,T.start.a,T.start.w+W.SW*2,6.2,T.closed?'START · MÅL':'START',{checker:true,lights:startLights,light:'#ffe6b0',bh:1.5});
 if(!T.closed)gate(c,T.finish.x,T.finish.y,T.finish.a,T.finish.w+W.SW*2,6.2,'MÅL',{checker:true,light:'#ffe6b0',bh:1.5});
 for(const b of T.banners){if(!W.inView(b.x,b.y,14))continue;gate(c,b.x,b.y,b.a,b.w,5,b.txt,{bg:'#14161d',tc:T.col,bh:1})}
 drawChevrons(c,T);
 // navnelapper: bare de 3 nærmeste (innen 60 m), små og gjennomsiktige – tones mer ut i høy fart
 const pl=RS.player;if((RS.state==='race'||RS.state==='countdown')&&pl&&pl.veh){const pv=pl.veh,psp=pv.body?pv.speed():0,near=[];
  for(const r of RS.racers){if(r.player||!r.veh||!r.veh.body||r.out||!W.inView(r.veh.x,r.veh.y,4))continue;const d=hyp(r.veh.x-pv.x,r.veh.y-pv.y);if(d<60)near.push([d,r])}
  // FIKS3-LØP (P2-C): navnelappene tones bort mellom 90 og 120 km/t (av over 120), og de tegnes ikke når de ville dekke en bil
  near.sort((a,b)=>a[0]-b[0]);const z=W.cam.z,kmh=psp*3.6,fa=RS.state==='countdown'?.7:cl(.62-(psp-20)*.008,.34,.62)*cl((120-kmh)/30,0,1);
  for(let q=0;q<min(3,near.length)&&fa>.02;q++){const [d,r]=near[q],v=r.veh,p=W.persp(v.x,v.y,2.6);
   {const hw=(r.name.split(' ')[0].length*6+20)/2/z+1.2,hh=7/z+1.2,C=W.cam,cxp=p.x-C.sr,cy=p.y-C.cr;let hitCar=false;for(const o of RS.racers){if(o===r||!o.veh||!o.veh.body)continue;const op=W.persp(o.veh.x,o.veh.y,.7),dx=op.x-cxp,dy=op.y-cy,u=C.cr*dx-C.sr*dy,w2=C.sr*dx+C.cr*dy;if(abs(u)<hw&&abs(w2)<hh){hitCar=true;break}}if(hitCar)continue}
   c.save();c.globalAlpha=fa*cl(1.4-d/50,.4,1);{const C=W.cam;c.translate(p.x-C.sr,p.y-C.cr);if(C.r)c.rotate(-C.r)}c.scale(1/z,1/z);
   const lab=r.pos+' '+r.name.split(' ')[0];c.font='700 10px '+FONTS;const w=c.measureText(lab).width+11;c.fillStyle='rgba(10,12,18,.6)';rrect(c,-w/2,-7,w,14,7);c.fill();c.fillStyle=r.col;c.fillRect(-w/2+4,-3.5,2,7);c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.fillText(lab,2.5,.5);c.restore()}}
 if(pl&&pl.veh&&RS.state==='race'&&!pl.finished){const v=pl.veh,tp=ptAtS(T,pl.s+34),a=atan2(tp.y-v.y,tp.x-v.x),d=5.5+min(2,v.speed()*.05),x=v.x+cos(a)*d,y=v.y+sin(a)*d,p=W.persp(x,y,1.5);
  c.save();c.translate(p.x,p.y);c.rotate(a);c.globalAlpha=.85;c.fillStyle=T.col;c.shadowColor=T.col;c.shadowBlur=8;c.beginPath();c.moveTo(1.3,0);c.lineTo(-.6,-.8);c.lineTo(-.25,0);c.lineTo(-.6,.8);c.closePath();c.fill();c.restore()}
 if(RS.podium&&R.scr==='podium'&&1-W.daylight()>.2)for(const p of RS.podium.blocks)W.light(p.x,p.y,10,'#fff0d0',.7)}

/* ---------------- HUD ---------------- */
function mmBox(){if(land()){const s=min(72,E.H*.19);return{x:8,y:64,s,land:true}}const s=min(88,E.W*.23,E.H*.22);return{x:E.W-s-8,y:62,s}} // stående: under lydknappen; liggende: oppe til venstre (knappene tar høyre side) // under motorens lydknapp (øverst til høyre)
function drawMinimap(c){const T=RS.T,b=mmBox();if(!T.mm){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of T.line){x0=min(x0,p.x);y0=min(y0,p.y);x1=max(x1,p.x);y1=max(y1,p.y)}T.mm={x0,y0,x1,y1}}
 const M=T.mm,pad=10,k=(b.s-pad*2)/max(M.x1-M.x0,M.y1-M.y0,60),ox=b.x+b.s/2-(M.x0+M.x1)/2*k,oy=b.y+b.s/2-(M.y0+M.y1)/2*k,X=x=>ox+x*k,Y=y=>oy+y*k;
 // statisk del (kort, bykart, banelinje, snarveier, start) bufres i full oppløsning og tegnes 1:1 – den lange banestreken er dyr å rasterisere hvert bilde
 const d=E.dpr,key=T.id+'|'+b.x+'|'+b.y+'|'+b.s+'|'+d;let mc=T._mmc;
 if(!mc||mc.key!==key){const ox0=Math.floor((b.x-24)*d),oy0=Math.floor((b.y-24)*d),cv=document.createElement('canvas');cv.width=Math.ceil((b.s+48)*d);cv.height=Math.ceil((b.s+48)*d);const g=cv.getContext('2d');g.setTransform(d,0,0,d,-ox0,-oy0);
  card(g,b.x-2,b.y-2,b.s+4,b.s+4,{r:14,bg:'rgba(8,10,16,.72)'});
  g.save();g.beginPath();rrect(g,b.x,b.y,b.s,b.s,12);g.clip();
  // bykart svakt i bakgrunnen
  g.globalAlpha=.25;g.fillStyle='#3a3d44';for(const bl of W.blocks){if(bl.x1<M.x0-80||bl.x0>M.x1+80||bl.y1<M.y0-80||bl.y0>M.y1+80)continue;g.fillRect(X(bl.x0),Y(bl.y0),(bl.x1-bl.x0)*k,(bl.y1-bl.y0)*k)}g.globalAlpha=1;
  g.lineJoin='round';g.lineCap='round';g.strokeStyle='rgba(255,255,255,.25)';g.lineWidth=7;g.beginPath();T.line.forEach((p,i)=>i?g.lineTo(X(p.x),Y(p.y)):g.moveTo(X(p.x),Y(p.y)));if(T.closed)g.closePath();g.stroke();
  g.strokeStyle=T.col;g.lineWidth=3;g.stroke();
  for(const sc of T.shortcuts){g.setLineDash([3,3]);g.strokeStyle='rgba(255,209,102,.8)';g.lineWidth=2;g.beginPath();g.moveTo(X(sc.ax),Y(sc.ay));g.lineTo(X(sc.bx),Y(sc.by));g.stroke();g.setLineDash([])}
  g.fillStyle='#fff';g.fillRect(X(T.start.x)-3,Y(T.start.y)-3,6,6);g.restore();
  mc=T._mmc={key,cv,ox0,oy0}}
 c.save();const B=c.getTransform();if(B.a===d&&B.b===0&&B.c===0&&B.d===d){c.setTransform(1,0,0,1,Math.round(B.e)+mc.ox0,Math.round(B.f)+mc.oy0);c.drawImage(mc.cv,0,0);c.setTransform(B)}else c.drawImage(mc.cv,mc.ox0/d,mc.oy0/d,mc.cv.width/d,mc.cv.height/d);
 const pl=RS.player;if(pl&&pl.cp<innerCps(T).length&&RS.state==='race'){const cp=innerCps(T)[pl.cp];c.strokeStyle='#ffd166';c.lineWidth=2;c.beginPath();c.arc(X(cp.x),Y(cp.y),4+sin(E.rt*6)*1.2,0,TAU);c.stroke()}
 for(const r of RS.racers){if(r.player||!r.veh)continue;c.fillStyle=r.out?'#555':r.col;c.beginPath();c.arc(X(r.veh.x),Y(r.veh.y),3.4,0,TAU);c.fill();c.strokeStyle='rgba(0,0,0,.6)';c.lineWidth=1;c.stroke()}
 if(pl&&pl.veh){const v=pl.veh;c.save();c.translate(X(v.x),Y(v.y));c.rotate(v.a);c.fillStyle='#fff';c.shadowColor='#fff';c.shadowBlur=6;c.beginPath();c.moveTo(6,0);c.lineTo(-4,-4);c.lineTo(-2,0);c.lineTo(-4,4);c.closePath();c.fill();c.restore()}
 c.restore()}
function drawSpeedo(c,x,y,r){const pl=RS.player,v=pl.veh;if(!v||!v.body)return;const sp=v.speed()*3.6,rpm=cl(v.rpm==null?sp/220:v.rpm,0,1),gear=v.gear==null?'-':(v.reverse||v.gear<0?'R':v.gear===0?'N':v.gear);
 c.save();const a0=Math.PI*.75,a1=Math.PI*2.25;
 // statisk bakgrunn (skive, spor, rødsone, nitrospor, etiketter) bufres
 cached(c,'speedo|'+r,x-r-14,y-r-14,r*2+28,r*2+48,2,(g,X,Y)=>{const cx=X+r+14,cy=Y+r+14;g.fillStyle='rgba(8,10,16,.72)';g.beginPath();g.arc(cx,cy,r+8,0,TAU);g.fill();g.strokeStyle='rgba(255,255,255,.12)';g.lineWidth=1.2;g.stroke();
  g.lineCap='round';g.lineWidth=7;g.strokeStyle='rgba(255,255,255,.1)';g.beginPath();g.arc(cx,cy,r,a0,a1);g.stroke();
  g.lineWidth=2;g.strokeStyle='rgba(255,80,60,.8)';g.beginPath();g.arc(cx,cy,r-7,a0+(a1-a0)*.88,a1);g.stroke();
  g.lineWidth=4;g.strokeStyle='rgba(110,203,255,.18)';g.beginPath();g.arc(cx,cy,r+4.5,Math.PI*.8,Math.PI*.2,true);g.stroke()});
 if(RS.state==='countdown'||RS.state==='intro'){const z=v.startZone||[.62,.82];c.lineWidth=11;c.strokeStyle='rgba(61,255,138,.4)';c.beginPath();c.arc(x,y,r,a0+(a1-a0)*z[0],a0+(a1-a0)*z[1]);c.stroke()}
 c.lineCap='round';c.lineWidth=7;
 const red=rpm>.88;let g=c._spdG;if(!g||c._spdK!==x+'|'+y+'|'+r){g=c.createLinearGradient(x-r,y,x+r,y);g.addColorStop(0,'#3dd6ff');g.addColorStop(.7,'#ffd166');g.addColorStop(1,'#ff3d2a');c._spdG=g;c._spdK=x+'|'+y+'|'+r}c.strokeStyle=red&&sin(E.rt*40)>0?'#ff3d2a':g;if(rpm>.005){c.beginPath();c.arc(x,y,r,a0,a0+(a1-a0)*rpm);c.stroke()}
 // nitro
 const n=cl(v.nitro==null?0:v.nitro,0,1);c.lineWidth=4;
 if(n>.005){c.strokeStyle=v.nitroOn?'#ffffff':'#6ecbff';c.shadowColor='#6ecbff';c.shadowBlur=v.nitroOn?12:0;c.beginPath();c.arc(x,y,r+4.5,Math.PI*.8,Math.PI*.8-Math.PI*.6*n,true);c.stroke();c.shadowBlur=0}
 E.txt(Math.round(sp),x,y-3,r*.62,'#ffffff','center',900,1,0);E.txt('KM/T',x,y+r*.32,10,'rgba(255,255,255,.55)','center',700,1,2);
 c.fillStyle=red?'#ff3d2a':'rgba(255,255,255,.12)';rrect(c,x-13,y+r*.5,26,20,6);c.fill();E.txt(String(gear),x,y+r*.5+10.5,14,'#ffffff','center',900);
 // skade
 const hp=cl((v.hp||1)/(v.maxHp||1),0,1);c.fillStyle='rgba(255,255,255,.12)';rrect(c,x-r,y+r+14,r*2,5,3);c.fill();c.fillStyle=hp>.55?'#7dffb0':hp>.25?'#ffd166':'#ff5a5a';rrect(c,x-r,y+r+14,r*2*hp,5,3);c.fill();
 E.txt('SKADE',x-r,y+r+26,9,'rgba(255,255,255,.45)','left',700,1,1);E.txt('NITRO',x+r,y+r+26,9,'rgba(110,203,255,.7)','right',700,1,1);c.restore()}
function drawSpeedoDigital(c,xr,yb){const v=RS.player.veh;if(!v||!v.body)return;const sp=v.speed()*3.6,rpm=cl(v.rpm==null?sp/220:v.rpm,0,1),gear=v.gear==null?'-':(v.reverse||v.gear<0?'R':v.gear===0?'N':v.gear),w=150,h=64,x=xr-w,y=yb-h;
 card(c,x,y,w,h,{bg:'rgba(8,10,16,.62)',r:14});E.txt(Math.round(sp),x+92,y+28,30,'#ffffff','right',900,1,0);E.txt('KM/T',x+96,y+33,9,'rgba(255,255,255,.55)','left',700,1,1);
 const red=rpm>.88;c.fillStyle=red?'#ff3d2a':'rgba(255,255,255,.14)';rrect(c,x+w-34,y+8,26,26,7);c.fill();E.txt(String(gear),x+w-21,y+22,15,'#fff','center',900);
 // turtall, nitro og skade som tynne streker
 c.fillStyle='rgba(255,255,255,.1)';rrect(c,x+10,y+42,w-20,5,3);c.fill();if(RS.state==='countdown'||RS.state==='intro'){const z=v.startZone||[.62,.82];c.fillStyle='rgba(61,255,138,.45)';c.fillRect(x+10+(w-20)*z[0],y+39,(w-20)*(z[1]-z[0]),11)}c.fillStyle=red&&sin(E.rt*40)>0?'#ff3d2a':rpm>.7?'#ffd166':'#3dd6ff';rrect(c,x+10,y+42,(w-20)*rpm,5,3);c.fill();
 const n=cl(v.nitro||0,0,1),hp=cl((v.hp||1)/(v.maxHp||1),0,1),hw=(w-26)/2;c.fillStyle='rgba(255,255,255,.1)';rrect(c,x+10,y+52,hw,4,2);c.fill();rrect(c,x+16+hw,y+52,hw,4,2);c.fill();
 c.fillStyle=v.nitroOn?'#ffffff':'#6ecbff';rrect(c,x+10,y+52,hw*n,4,2);c.fill();c.fillStyle=hp>.55?'#7dffb0':hp>.25?'#ffd166':'#ff5a5a';rrect(c,x+16+hw,y+52,hw*hp,4,2);c.fill()}
function drawRaceHUD(c){const T=RS.T,pl=RS.player;if(!T||!pl)return;const W2=E.W,H=E.H,L2=land();
 // P1-5: kompakt toppstripe (plassering · runde/tid · beste/delta · pause) + lite minikart; rivaler i én tynn linje under
 const solo=T.type==='drift'||T.type==='tid',mb=mmBox(),sx=8,sy=8,sw=W2-54-sx,sh=50;
 card(c,sx,sy,sw,sh,{bg:'rgba(8,10,16,.66)',r:14});
 let x=sx+12;
 if(T.type==='drift'){const D=RS.drift;E.txt('POENG',x,sy+17,9,'rgba(255,255,255,.55)','left',700,1,2);E.txt(D.score.toLocaleString('nb-NO'),x,sy+38,22,'#ff9ae0','left',900);x+=92}
 else if(!solo){E.txt(String(pl.pos),x,sy+27,32,'#ffffff','left',900);c.font='900 32px '+FONTS;const w=c.measureText(String(pl.pos)).width;E.txt('/'+RS.racers.length,x+w+2,sy+35,13,'rgba(255,255,255,.6)','left',800);x+=w+34}
 else{E.txt('TID',x,sy+30,13,'#9fe8ff','left',900,1,1);x+=38}
 c.fillStyle='rgba(255,255,255,.12)';c.fillRect(x-8,sy+10,1,sh-20);
 E.txt(pl.finished?'I MÅL':T.closed?'RUNDE '+min(T.laps,pl.lap+1)+'/'+T.laps:round(max(0,T.length-pl.prog))+' m IGJEN',x,sy+16,10,'rgba(255,255,255,.7)','left',800,1,1);
 E.txt(fmt(pl.finished?(T.closed&&pl.laps.length?pl.laps[pl.laps.length-1]:pl.time):RS.state==='race'||RS.state==='finish'?RS.raceT-(T.closed?pl.lapStart:0):0),x,sy+35,17,'#ffffff','left',800);
 const px=sx+sw-42;btnIcon(c,px,sy+6,36,38,'pause',()=>{if(RS.state==='race'||RS.state==='countdown'||RS.state==='intro'){RS.paused=true;R.go('pause')}});
 const rx=px-8,best=pl.best!=null?pl.best:R.save.records[T.id+'_lap'];
 if(rx-x>150){if(best!=null&&T.closed)E.txt('BESTE '+fmt(best),rx,sy+16,10,'rgba(255,255,255,.55)','right',700,1,1);
  if(RS.delta&&RS.delta.t<3){const d=RS.delta.d,a=min(1,(3-RS.delta.t)*2);card(c,rx-62,sy+25,62,20,{bg:d<0?'rgba(30,140,80,.85)':'rgba(170,40,40,.85)',r:8,a});E.txt(fmtD(d),rx-31,sy+35,12,'#ffffff','center',900,a)}}
 else if(RS.delta&&RS.delta.t<3){const d=RS.delta.d,a=min(1,(3-RS.delta.t)*2);card(c,sx,sy+sh+4,62,20,{bg:d<0?'rgba(30,140,80,.85)':'rgba(170,40,40,.85)',r:8,a});E.txt(fmtD(d),sx+31,sy+sh+14,12,'#ffffff','center',900,a)}
 // rivaler: den foran og den bak, etter første sjekkpunkt
 let topH=sy+sh;
 if(!solo&&RS.order&&RS.state==='race'&&(pl.cp>0||pl.k>1||!T.closed&&pl.prog>60)){const ord=RS.order,i=pl.pos-1,list=[];if(ord[i-1])list.push([ord[i-1],'▲']);if(ord[i+1])list.push([ord[i+1],'▼']);
  // FIKS3-LØP: liggende = rivalene inne i toppstripa (feltet for kameraet blir ~30 px høyere langs den korte aksen)
  const inl=L2&&rx-x>380;let yy=inl?sy+sh/2+1:sy+sh+(RS.delta&&RS.delta.t<3&&rx-x<=150?30:14),xx=inl?x+112:mb.land?mb.x+mb.s+50:sx;const sp=max(10,pl.veh.speed?pl.veh.speed():10);
  for(const [r,ic] of list){const gap=(r.prog-pl.prog)/sp,lab=ic+' '+(r.out?'ute':r.name.split(' ')[0])+(r.out?'':' '+abs(gap).toFixed(1)+'s');c.font='700 11px '+FONTS;const w=c.measureText(lab).width+16;if(inl&&xx+w>rx-140)break;
   c.fillStyle='rgba(8,10,16,.55)';rrect(c,xx,yy-9,w,18,9);c.fill();c.fillStyle=r.col||'#fff';c.fillRect(xx+4,yy-5,2,10);E.txt(lab,xx+9,yy,11,ic==='▲'?'#ff9a8a':'#9cffc0','left',700);xx+=w+6}if(!inl)topH=yy+10}
 drawMinimap(c);
 // zoom: små knapper under minikartet
 if(mb.land){btnIcon(c,mb.x+mb.s+8,mb.y,34,mb.s/2-3,'+',()=>W.setZoom((W.zoomMul||1)*1.2));btnIcon(c,mb.x+mb.s+8,mb.y+mb.s/2+3,34,mb.s/2-3,'−',()=>W.setZoom((W.zoomMul||1)/1.2))}
 else{const zb=(mb.s-6)/2;btnIcon(c,mb.x,mb.y+mb.s+6,zb,28,'−',()=>W.setZoom((W.zoomMul||1)/1.2));btnIcon(c,mb.x+zb+6,mb.y+mb.s+6,zb,28,'+',()=>W.setZoom((W.zoomMul||1)*1.2))}
 // fart: stående = kompakt digital måler over knappene til høyre (utenfor tommelfeltet), liggende = rund måler til venstre for knappene
 const Rr=W.ctrlRects(),btop=min(...Object.values(Rr).map(r=>r.y)),bleft=min(...Object.values(Rr).map(r=>r.x));
 if(L2){const sr=min(50,H*.13);drawSpeedo(c,bleft-sr-26,H-sr-34,sr)}else drawSpeedoDigital(c,W2-12,btop-12);
 // kameraet holder bilen i det frie feltet
 W.camDirector.safe=L2?{t:topH,b:14,l:0,r:W2-bleft+40,m:40}:{t:topH,b:H-btop+20,l:0,r:0,m:60,cx1:W2-12-150-16}; // cx1: følgekameraet skyver ikke bilen inn under fartsmåleren
 // svingvarsel: neste sving i løpet av ~2,6 s (minst 45 m) – skilt med chevroner i svingretningen, farge etter hvor krapp den er
 if(RS.state==='race'&&!pl.finished&&T.corners&&T.corners.length&&pl.veh&&pl.veh.body){const sp=max(8,pl.veh.speed()),ps=pl.s,Lt=T.length;let nc=null,nd=1e9;
  for(const cn of (T.warnL||T.corners)){let d=cn.s0-ps;if(T.closed)d=((d%Lt)+Lt)%Lt;if(d>=0&&d<nd){nd=d;nc=cn}}
  const lim=max(45,sp*2.6);if(nc&&nd<lim){const u=1-nd/lim,a=cl(u*3,0,1)*(nd<sp*.9?.75+.25*sin(E.rt*14):1),col=nc.r<30?'#ff4a3a':nc.r<60?'#ffa63a':'#ffe07a',bw=118,bh=38,bx=W2/2-bw/2,by=topH+6;
   card(c,bx,by,bw,bh,{bg:'rgba(8,10,16,.7)',r:12,a});c.save();c.globalAlpha=a;c.fillStyle=col;const n=nc.r<30?3:nc.r<60?2:1,dir=nc.dir;
   for(let q=0;q<n;q++){const cx=bx+30+(q-(n-1)/2)*15*dir,cy=by+bh/2;c.beginPath();c.moveTo(cx-5*dir,cy-11);c.lineTo(cx+6*dir,cy);c.lineTo(cx-5*dir,cy+11);c.lineTo(cx-10*dir,cy+11);c.lineTo(cx+1*dir,cy);c.lineTo(cx-10*dir,cy-11);c.closePath();c.fill()}
   c.restore();E.txt(round(nd/5)*5+' m',bx+bw-12,by+bh/2+1,15,'#ffffff','right',900,a)}}
 // drift-kombo
 const D=RS.drift;if(D.active&&D.combo>150){const s=1+min(.3,D.combo/150000);c.save();c.translate(W2/2,H*.26);c.scale(s,s);E.txt('×'+D.mult+'  '+round(D.combo),0,0,26,'#ff9ae0','center',900,1,1);E.txt('DRIFT '+round(D.ang*57)+'°',0,24,12,'#ffffff','center',800,.7,2);c.restore()}
 // nedtelling
 if(RS.state==='intro'||RS.state==='countdown'){const n=RS.state==='countdown'?3-floor(RS.stT/CDL):null;const bw=min(260,W2*.7),bx=W2/2-bw/2,by=H*.3-40;
  card(c,bx,by,bw,64,{bg:'rgba(6,8,12,.82)',r:20});for(let k=0;k<3;k++){const on=n!=null&&k<3-n+1&&n>=1;const lx=bx+bw/2+(k-1)*62;c.fillStyle=on?'#ff2a1a':'#2a1512';c.beginPath();c.arc(lx,by+32,20,0,TAU);c.fill();if(on){c.globalCompositeOperation='lighter';E.drawGlow(c,lx,by+32,46,'#ff3a1a',.6);c.globalCompositeOperation='source-over'}}
  if(RS.state==='intro'){E.txt(T.name.toUpperCase(),W2/2,H*.42,min(36,W2*.085),'#ffffff','center',900,min(1,RS.stT*3),3);E.txt(TYPES[T.type]+(T.closed?' · '+T.laps+(T.laps===1?' runde':' runder'):'')+' · '+T.area,W2/2,H*.42+34,14,T.col,'center',700,min(1,RS.stT*3))}
  if(n!=null&&n>=1){const u=(RS.stT%CDL)/CDL,s=1.6-E.outBack(min(1,u*3))*.6;c.save();c.translate(W2/2,H*.45);c.scale(s,s);E.txt(String(n),0,0,96,'#ffffff','center',900,1-u*.6);c.restore()}}
 if(RS.state==='race'&&RS.raceT<1.1){const u=RS.raceT/1.1,s=1+u*.4;c.save();c.translate(W2/2,H*.42);c.scale(s,s);E.txt('KJØR!',0,0,84,'#3dff6a','center',900,1-u);c.restore();
  const bw=min(260,W2*.7),bx=W2/2-bw/2,by=H*.3-40;card(c,bx,by,bw,64,{bg:'rgba(6,8,12,.82)',r:20,a:1-u});for(let k=0;k<3;k++){const lx=bx+bw/2+(k-1)*62;c.globalAlpha=1-u;c.fillStyle='#2bff5a';c.beginPath();c.arc(lx,by+32,20,0,TAU);c.fill();c.globalAlpha=1}}
 // feil vei
 if(pl.wrongT>1.2&&RS.state==='race'){const a=.6+.4*sin(E.rt*10);card(c,W2/2-110,H*.3-28,220,56,{bg:'rgba(200,30,30,.85)',r:18,a});E.txt('⟲ FEIL VEI',W2/2,H*.3,26,'#ffffff','center',900,a,2)}
 if(pl.stuckT>1.2&&RS.state==='race')E.txt('Sitter du fast? Tilbakestiller …',W2/2,H*.36,14,'#ffffff','center',700,.8);
 // meldinger
 let my=H*.46;for(const m of RS.msgs){const u=m.t/m.dur,a=min(1,(1-u)*4)*min(1,m.t*8),s=m.t<.15?E.outBack(m.t/.15):1;c.save();c.translate(W2/2,my);c.scale(s,s);c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=12;E.txt(m.txt,0,0,m.size,m.col,'center',900,a,2);c.restore();my+=m.size+10}
 if(RS.finBanner&&RS.state==='finish')drawFinBanner(c);
 if(RS.lapFlash&&RS.lapFlash.t<2.2){const L=RS.lapFlash,a=min(1,(2.2-L.t)*3);E.txt((L.best?'NY REKORD  ':'RUNDE  ')+fmt(L.lt),W2/2,H*.2,20,L.best?'#9cffc0':'#ffffff','center',900,a,2)}}
function drawFinBanner(c){const B=RS.finBanner,W2=E.W,H=E.H;B.t+=R.rdt||1/60;const t=B.t,a=min(1,t*5),P=B.place,T=RS.T;
 const gold=P===1,col=gold?'#ffd166':P<=3?'#e8eef8':'#ffffff',cy=H*.36,s=E.outBack(min(1,t*2.4));
 const bw=min(W2-30,420);c.save();c.globalAlpha=a*.9;const g=c.createLinearGradient(0,cy-70,0,cy+70);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.25,'rgba(6,8,14,.78)');g.addColorStop(.75,'rgba(6,8,14,.78)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,cy-70,W2,140);
 c.fillStyle=gold?'#ffd166':T.col;c.fillRect(W2/2-bw/2*s,cy-58,bw*s,3);c.fillRect(W2/2-bw/2*s,cy+56,bw*s,3);c.restore();
 c.save();c.translate(W2/2,cy-6);c.scale(s,s);if(gold){c.globalCompositeOperation='lighter';E.drawGlow(c,0,0,140,'#ffb83d',.35*a);c.globalCompositeOperation='source-over'}
 const big=B.solo?'MÅL':(P===1?'SEIER!':P+'. PLASS');E.txt(big,0,0,min(64,W2*.15),col,'center',900,a,3);c.restore();
 const sub=B.solo?(T.type==='drift'?RS.drift.score.toLocaleString('nb-NO')+' poeng':'Beste runde '+fmt(RS.player.best)):('Tid '+fmt(B.time)+' · '+T.name);E.txt(sub,W2/2,cy+38,15,'rgba(255,255,255,.85)','center',800,min(1,max(0,(t-.25)*4)),1)}
function btnIcon(c,x,y,w,h,icon,fn){cached(c,'bicon|'+w+'|'+h+'|'+icon,x,y,w,h,2,(g,X,Y)=>{g.fillStyle='rgba(8,10,16,.66)';rrect(g,X,Y,w,h,12);g.fill();g.strokeStyle='rgba(255,255,255,.14)';g.lineWidth=1;g.stroke();
 if(icon==='pause'){g.fillStyle='#fff';g.fillRect(X+w/2-7,Y+12,5,h-24);g.fillRect(X+w/2+2,Y+12,5,h-24)}else{g.font='800 22px '+FONT;g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(icon,X+w/2,Y+h/2+1)}});hit(x,y,w,h,fn)}
/* berøringskontroller i løp */
function drawRaceControls(c){const Rr=W.ctrlRects(),on=new Set(Object.values(W.ui.btn)),v=RS.player&&RS.player.veh;
 const st={gas:['#3dff8a','▲'],brems:['#ff5a4a','▼'],hand:['#ffd166','⊓'],nitro:['#6ecbff','N2O']};
 for(const k in Rr){const r=Rr[k],p=on.has(k),[col,ic]=st[k]||['#fff',''];c.save();
  cached(c,'rbtn|'+r.w+'|'+r.h+'|'+col+'|'+(p?1:0),r.x,r.y,r.w,r.h,3,(g,X,Y)=>{g.globalAlpha=p?.9:.55;g.fillStyle=p?col:'rgba(10,12,18,.55)';rrect(g,X,Y,r.w,r.h,18);g.fill();g.globalAlpha=p?1:.85;g.strokeStyle=col;g.lineWidth=2.2;g.stroke()});
  c.globalAlpha=p?1:.85;c.strokeStyle=col;c.lineWidth=2.2;
  if(k==='nitro'&&v){const n=cl(v.nitro||0,0,1);c.globalAlpha=.35;c.fillStyle=col;rrect(c,r.x+4,r.y+r.h-4-(r.h-8)*n,r.w-8,(r.h-8)*n,12);c.fill();if(v.nitroOn){c.globalAlpha=.6;c.shadowColor=col;c.shadowBlur=22;c.stroke();c.shadowBlur=0}}
  c.globalAlpha=1;E.txt(ic,r.x+r.w/2,r.y+r.h/2-8,k==='nitro'?17:20,p?'#0a0c12':col,'center',900);E.txt(r.l,r.x+r.w/2,r.y+r.h/2+14,11,p?'#0a0c12':'#ffffff','center',800,.9,1);c.restore()}
 const s=W.ui.stick;if(s){c.globalAlpha=.3;c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(s.ox,s.oy,55,0,TAU);c.stroke();const dx=s.x-s.ox,dy=s.y-s.oy,m=hyp(dx,dy),k=m>55?55/m:1;c.globalAlpha=.5;c.fillStyle='#fff';c.beginPath();c.arc(s.ox+dx*k,s.oy+dy*k,22,0,TAU);c.fill();c.globalAlpha=1}
 else if(W.drawSteerUI&&W.drawSteerUI(c)){}
 else{c.globalAlpha=.2;c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(84,E.H-110,48,0,TAU);c.stroke();E.txt(W.settings.steer==='retning'?'PEK DIT DU VIL':'◀ STYR ▶',84,E.H-110,10,'#fff','center',800,.6);c.globalAlpha=1}}

/* ---------------- menyskjermer ---------------- */
function bgShade(c,a){const g=c.createLinearGradient(0,0,0,E.H);g.addColorStop(0,'rgba(5,6,12,'+(a*.55)+')');g.addColorStop(.45,'rgba(5,6,12,'+(a*.35)+')');g.addColorStop(1,'rgba(5,6,12,'+(a*.92)+')');c.fillStyle=g;c.fillRect(0,0,E.W,E.H)}
function logo(c,x,y,s){const t=E.rt;c.save();c.translate(x,y);c.transform(1,0,-.18,1,0,0);
 c.globalCompositeOperation='lighter';E.drawGlow(c,0,0,s*2.6,'#ff6a2a',.22+.05*sin(t*2));c.globalCompositeOperation='source-over';
 c.font='900 '+s+'px '+FONTS;c.textAlign='center';c.textBaseline='middle';if('letterSpacing' in c)c.letterSpacing=(s*.06)+'px';
 const g=c.createLinearGradient(0,-s/2,0,s/2);g.addColorStop(0,'#fff4c2');g.addColorStop(.5,'#ffb83d');g.addColorStop(1,'#ff4a1a');c.fillStyle='rgba(0,0,0,.5)';c.fillText('SVING',4,5);c.fillStyle=g;c.fillText('SVING',0,0);
 if('letterSpacing' in c)c.letterSpacing=(s*.32)+'px';c.font='800 '+(s*.24)+'px '+FONTS;c.fillStyle='#ffffff';c.fillText('GATEKAMP',s*.12,s*.62);if('letterSpacing' in c)c.letterSpacing='0px';
 c.strokeStyle='#ff6a2a';c.lineWidth=3;c.beginPath();c.moveTo(-s*1.5,s*.38);c.lineTo(-s*.95,s*.38);c.moveTo(s*1.05,s*.38);c.lineTo(s*1.6,s*.38);c.stroke();c.restore()}
function scrMain(c){const W2=E.W,H=E.H;let w=cw(),x=(W2-w)/2;bgShade(c,1);
 const L2=land(),lx=L2?W2*.27:W2/2,S=R.save,car=carById(S.car);
 if(L2){E.txt('STUDIO.GRANE',lx,H*.14,11,'rgba(255,255,255,.5)','center',700,1,5);logo(c,lx,H*.4,min(88,H*.2,W2*.09));E.txt(S.money.toLocaleString('nb-NO')+' kr',lx,H*.68,16,'#ffd166','center',800);E.txt('Bil: '+car.name+' · Klasse '+car.cls,lx,H*.68+22,12,'rgba(255,255,255,.6)','center',600)}
 else{E.txt('STUDIO.GRANE',W2/2,H*.1,11,'rgba(255,255,255,.5)','center',700,1,5);logo(c,W2/2,H*.21,min(92,W2*.2));E.txt(S.money.toLocaleString('nb-NO')+' kr',W2/2,H*.33,16,'#ffd166','center',800);E.txt('Bil: '+car.name+' · Klasse '+car.cls,W2/2,H*.33+22,12,'rgba(255,255,255,.6)','center',600)}
 let y=L2?H*.14:H*.42;const bh=L2?min(62,H*.17):min(66,H*.085),g=L2?10:12;if(L2){w=min(W2*.44,460);x=W2*.52}
 btn(c,x,y,w,bh,'KARRIERE',()=>R.go('career'),{primary:true,sub:'Mesterskap i fire klasser',size:20});y+=bh+g;
 btn(c,x,y,w,bh,'HURTIGLØP',()=>R.go('quick'),{sub:'Velg bane, type og tid på døgnet',size:18});y+=bh+g;
 btn(c,x,y,(w-g)/2,bh,'GARASJE',()=>R.go('garage'),{sub:'Kjøp, trim, lakk',size:17});btn(c,x+(w+g)/2,y,(w-g)/2,bh,'INNSTILLINGER',()=>R.go('settings'),{sub:'Lyd, styring, grafikk',size:15});y+=bh+g;
 const st=S.stats;E.txt(st.races+' løp · '+st.wins+' seire · '+st.podiums+' pallplasser',x+w/2,min(H-30,y+18),12,'rgba(255,255,255,.45)','center',600);
 E.txt('© Studio.grane – alle rettigheter forbeholdt',W2/2,H-14,10,'rgba(255,255,255,.3)','center',500)}
function scrCareer(c){const W2=E.W,H=E.H,w=cw(),x=(W2-w)/2;bgShade(c,1.1);header(c,'KARRIERE','main');
 const S=R.save;let y=98;const tw=(w-3*8)/4;
 CLASSES.forEach((cl2,i)=>{const un=S.unlocked[cl2.id];btn(c,x+i*(tw+8),y,tw,52,(un?'':'🔒 ')+cl2.id,un?()=>{R.sel.cls=cl2.id}:()=>{msg2('Låses opp med topp 3 i finalen før')},{on:R.sel.cls===cl2.id,sub:cl2.sub,size:18,r:14,dis:!un})});
 y+=66;const cls=R.sel.cls,list=CAREER[cls],done=list.filter((e,i)=>evDone(cls,i)).length;
 E.txt(CLASSES.find(q=>q.id===cls).name+' – '+done+'/'+list.length+' fullført',x,y,14,'rgba(255,255,255,.75)','left',700);
 {const pc=carById(S.car);if((CLSV[pc.cls]||0)<(CLSV[cls]||0))E.txt(cls+'-bil anbefales',x+w,y,12,'#ffb36b','right',800)} // FIKS3-LØP (P2-B): tydelig at klassen er laget for en sterkere bil
 y+=18;
 const nc=land()?2:1,rows=Math.ceil(list.length/nc),bh=min(76,(H-y-20)/rows-8),y0c=y,x0c=x,w0=w,cwid=nc>1?(w0-10)/2:w0;
 list.forEach((ev,i)=>{const x=x0c+(nc>1?(i%2)*(cwid+10):0),w=cwid;y=y0c+(nc>1?floor(i/2):i)*(bh+8);const T=TRACKS.find(t=>t.id===ev.t),un=eventUnlocked(cls,i),res=S.career[cls+i];const solo=ev.type==='drift'||ev.type==='tid';
  const resTxt=res==null?'':solo?['','🥇 Gull','🥈 Sølv','🥉 Bronse','Ingen medalje'][res]:res+'. plass';
  card(c,x,y,w,bh,{bg:un?'rgba(14,16,26,.85)':'rgba(14,16,26,.5)',stroke:ev.final?'#ffd166':null,r:16});
  c.fillStyle=T.col;rrect(c,x,y,6,bh,3);c.fill();
  E.txt((ev.final?'FINALE · ':'')+T.name,x+18,y+bh*.32,16,un?'#ffffff':'rgba(255,255,255,.4)','left',800);
  E.txt((solo?'Valgfri · ':'')+TYPES[ev.type]+(ev.type!=='sprint'?' · '+(ev.laps||T.laps)+((ev.laps||T.laps)===1?' runde':' runder'):'')+' · '+({dag:'Dag',skumring:'Skumring',natt:'Natt'})[T.time]+(ev.opp?' · '+(ev.opp+1)+' biler':''),x+18,y+bh*.62,12,'rgba(255,255,255,.55)','left',600);
  E.txt(un?ev.prize.toLocaleString('nb-NO')+' kr':'🔒',x+w-16,y+bh*.32,14,'#ffd166','right',800);if(resTxt)E.txt(resTxt,x+w-16,y+bh*.64,12,res<=(solo?3:5)?'#9cffc0':'rgba(255,255,255,.5)','right',700);
  if(un)hit(x,y,w,bh,()=>tryStart(Object.assign({},ev,{cls,career:{cls,i}})));else hit(x,y,w,bh,()=>msg2('Topp 5 i ett av de to løpene før låser opp'));y+=bh+8})}
function msg2(t){R.note={t,time:E.rt}}
function tryStart(ev){const car=carById(R.save.car);if(ev.cls&&(CLSV[car.cls]||0)>(CLSV[ev.cls]||0)){msg2(car.name+' er for sterk for '+ev.cls+'-klassen. Velg en annen bil i garasjen.');return}
 if(W.sfx.ui)try{W.sfx.ui('click')}catch(e){}R.loading={ev,t:0}}
function scrQuick(c){const W2=E.W,H=E.H,L2=land();let w=cw(),x=(W2-w)/2;bgShade(c,1.1);header(c,'HURTIGLØP','main');const Sx=R.sel;let y=96;
 const T=TRACKS[Sx.track];let cx=x,cwid=w,mh=min(190,H*.26);if(L2){cx=14;cwid=W2*.46-14;mh=H-y-14}
 card(c,cx,y,cwid,mh,{r:18});
 const tr=R._qT&&R._qT.id===T.id?R._qT:(R._qT=makeTrack(T,T.type,T.laps));let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of tr.line){x0=min(x0,p.x);y0=min(y0,p.y);x1=max(x1,p.x);y1=max(y1,p.y)}
 const mapW=L2?cwid-90:cwid*.5,mapH=L2?mh-120:mh-36,k=min(mapW,mapH)/max(x1-x0,y1-y0),ox=(L2?cx+cwid/2:cx+cwid*.3)-(x0+x1)/2*k,oy=(L2?y+30+mapH/2:y+mh/2)-(y0+y1)/2*k;
 c.lineJoin='round';c.strokeStyle='rgba(255,255,255,.15)';c.lineWidth=9;c.beginPath();tr.line.forEach((p,i)=>i?c.lineTo(ox+p.x*k,oy+p.y*k):c.moveTo(ox+p.x*k,oy+p.y*k));if(tr.closed)c.closePath();c.stroke();c.strokeStyle=T.col;c.lineWidth=3.5;c.stroke();
 c.fillStyle='#fff';c.beginPath();c.arc(ox+tr.start.x*k,oy+tr.start.y*k,4,0,TAU);c.fill();
 const tx=L2?cx+20:cx+cwid*.58,ty=L2?y+mh-82:y+30,tmw=L2?cwid-40:cx+cwid-50-tx;c.font='900 19px '+FONTS;const nfs=max(13,min(19,19*tmw/max(1,c.measureText(T.name).width)));E.txt(T.name,tx,ty,nfs,'#ffffff','left',900);
 if(L2)E.txt(T.area+' · '+round(tr.length)+' m'+(tr.closed?' per runde':''),tx,ty+22,12,T.col,'left',700);else{E.txt(T.area,tx,ty+21,12,T.col,'left',700);E.txt(round(tr.length)+' m'+(tr.closed?' per runde':''),tx,ty+37,12,'rgba(255,255,255,.55)','left',700)}
 if(!L2){const words=T.desc.split(' '),maxW=cx+cwid-50-tx;c.font='500 12px '+FONTS;let line='',ly=y+92;for(const wd of words){const t2=line+wd;if(line&&c.measureText(t2).width>maxW){E.txt(line.trim(),tx,ly,12,'rgba(255,255,255,.7)','left',500);ly+=16;line='';if(ly>y+mh-10)break}line+=wd+' '}if(ly<=y+mh-10)E.txt(line.trim(),tx,ly,12,'rgba(255,255,255,.7)','left',500)}
 else E.txt(T.desc,tx,ty+44,12,'rgba(255,255,255,.7)','left',500);
 const ay=L2?y+30+mapH/2-22:y+mh/2-22;
 btn(c,cx+6,ay,36,44,'‹',()=>{Sx.track=(Sx.track+TRACKS.length-1)%TRACKS.length;Sx.type=TRACKS[Sx.track].type;Sx.time=TRACKS[Sx.track].time},{size:26,r:12,ls:0});
 btn(c,cx+cwid-42,ay,36,44,'›',()=>{Sx.track=(Sx.track+1)%TRACKS.length;Sx.type=TRACKS[Sx.track].type;Sx.time=TRACKS[Sx.track].time},{size:26,r:12,ls:0});
 if(L2){x=W2*.5;w=W2*.5-14;y=100}else y+=mh+14;
 E.txt('LØPSTYPE',x,y,11,'rgba(255,255,255,.5)','left',700,1,2);y+=12;
 const types=T.type==='sprint'?['sprint']:['bane','utslag','drift','tid','sprint'];const tw=(w-(types.length-1)*6)/types.length;
 types.forEach((t,i)=>chip(c,x+i*(tw+6),y,tw,38,TYPES[t].replace('Drift-prøve','Drift').replace('Tidskjøring','Tid').replace('Utslagsløp','Utslag'),Sx.type===t,()=>{Sx.type=t}));y+=46;
 {c.font='500 12px '+FONTS;const dw=c.measureText(TYPEDESC[Sx.type]).width+16;c.fillStyle='rgba(8,10,16,.7)';rrect(c,x-2,y-10,dw,20,10);c.fill();E.txt(TYPEDESC[Sx.type],x+6,y,12,'rgba(255,255,255,.75)','left',500)}y+=20;
 E.txt('TID PÅ DØGNET',x,y,11,'rgba(255,255,255,.5)','left',700,1,2);y+=12;const tm=['dag','skumring','natt'],tw2=(w-12)/3;tm.forEach((t,i)=>chip(c,x+i*(tw2+6),y,tw2,38,({dag:'☀ Dag',skumring:'Skumring',natt:'☾ Natt'})[t],Sx.time===t,()=>{Sx.time=t}));y+=(L2?46:50);
 const solo=Sx.type==='drift'||Sx.type==='tid';const half=(w-10)/2;
 if(Sx.type!=='sprint'){stepper(c,x,y,half,'RUNDER',Sx.laps,()=>{Sx.laps=max(1,Sx.laps-1)},()=>{Sx.laps=min(9,Sx.laps+1)})}
 if(!solo)stepper(c,x+half+10,y,half,'MOTSTANDERE',Sx.opp,()=>{Sx.opp=max(1,Sx.opp-1)},()=>{Sx.opp=min(7,Sx.opp+1)});y+=(L2?58:62);
 const bh=L2?min(54,H-y-10):min(62,H-y-24);btn(c,x,L2?y:max(y,H-bh-20),w,bh,'START LØPET',()=>{tryStart({t:T.id,type:Sx.type,laps:Sx.type==='utslag'?max(Sx.laps,Sx.opp):Sx.laps,opp:Sx.opp,time:Sx.time,quick:true})},{primary:true,size:20})}
function stepper(c,x,y,w,label,val,dec,inc){card(c,x,y,w,52,{r:14});E.txt(label,x+12,y+16,10,'rgba(255,255,255,.5)','left',700,1,2);E.txt(String(val),x+w/2,y+34,20,'#ffffff','center',900);
 btn(c,x+6,y+18,38,30,'−',dec,{size:20,r:10,ls:0});btn(c,x+w-44,y+18,38,30,'+',inc,{size:20,r:10,ls:0})}
function scrSettings(c){const W2=E.W,H=E.H,L2=land(),S=W.settings;let w=cw(),x=(W2-w)/2;bgShade(c,1.15);header(c,'INNSTILLINGER','main');let y=L2?100:104;
 // liggende: to kolonner, så alt (også NULLSTILL) får plass over skjermkanten
 if(L2){w=min(380,(W2-48)/2);x=W2/2-w-10}let half=(w-8)/2,nr=0;
 const row=(label,draw)=>{if(L2&&nr===3){x=W2/2+10;y=100}nr++;E.txt(label,x,y,11,'rgba(255,255,255,.5)','left',700,1,2);y+=12;draw();y+=L2?50:54};
 row('STYRING',()=>{const q=[['ratt','Ratt'],['knapper','Knapper'],['retning','Pek'],['vipp','Vipp']],tw=(w-24)/4;q.forEach(([k,l],i)=>chip(c,x+i*(tw+8),y,tw,40,l,S.steer===k,()=>{S.steer=k;W.saveSettings();if(k==='vipp'&&W.tiltEnable)W.tiltEnable()}))});
 row('KAMERA',()=>{chip(c,x,y,half,40,'Følger bilen',S.cam!=='nord',()=>{S.cam='følg';W.camFollow=true;W.saveSettings()});chip(c,x+half+8,y,half,40,'Nord opp',S.cam==='nord',()=>{S.cam='nord';W.camFollow=false;W.saveSettings()})});
 row('KJØREHJELP (ANTISPINN OG STYREHJELP)',()=>{chip(c,x,y,half,40,'På',!!S.assist,()=>{S.assist=true;W.saveSettings()});chip(c,x+half+8,y,half,40,'Av',!S.assist,()=>{S.assist=false;W.saveSettings()})});
 row('LYDEFFEKTER',()=>{slider(c,x,y,w,S.sfx,v=>{S.sfx=v;W.saveSettings();applyVolume()})});
 row('MUSIKK',()=>{slider(c,x,y,w,S.music,v=>{S.music=v;W.saveSettings();applyVolume()})});
 row('GRAFIKK',()=>{const q=['auto','høy','medium','lav'],tw=(w-24)/4;q.forEach((k,i)=>chip(c,x+i*(tw+8),y,tw,40,k[0].toUpperCase()+k.slice(1),S.quality===k,()=>{S.quality=k;W.saveSettings();applyQuality()}))});
 y+=6;E.txt('Tastatur: WASD/piler · Space håndbrekk · Shift/N nitro',x+w/2,y,11,'rgba(255,255,255,.5)','center',500);E.txt('R tilbakestill bilen · Esc pause · +/− zoom',x+w/2,y+16,11,'rgba(255,255,255,.5)','center',500);y+=L2?30:40;
 btn(c,x,y,w,44,R.confirmReset&&E.rt-R.confirmReset<3?'TRYKK IGJEN FOR Å SLETTE ALT':'NULLSTILL FREMGANG',()=>{if(R.confirmReset&&E.rt-R.confirmReset<3){R.save=SAVE_DEF();save();R.confirmReset=0;msg2('Fremgangen er nullstilt')}else R.confirmReset=E.rt},{size:13,col:'#ff5a4a'})}
function slider(c,x,y,w,val,set){card(c,x,y,w,40,{r:14});const k=x+14,kw=w-28;c.fillStyle='rgba(255,255,255,.15)';rrect(c,k,y+18,kw,5,3);c.fill();c.fillStyle='#ffd166';rrect(c,k,y+18,kw*val,5,3);c.fill();c.beginPath();c.arc(k+kw*val,y+20.5,9,0,TAU);c.fill();
 E.txt(round(val*100)+' %',x+w-14,y+8,10,'rgba(255,255,255,.5)','right',700);hit(x,y,w,40,(px)=>set(cl(round((px-k)/kw*10)/10,0,1)),{drag:true})}
function applyVolume(){const S=W.settings;if(!W.sfx.setVolume&&E.A.ok&&!E.muted)try{E.A.master.gain.setTargetAtTime(.8*S.sfx,E.A.ctx.currentTime,.03)}catch(e){}
 try{if(W.sfx.setVolume)W.sfx.setVolume(S.sfx,S.music);else if(W.sfx.music&&W.sfx.music.setVolume)W.sfx.music.setVolume(S.music)}catch(e){}}
function applyQuality(){if(W.render){try{if(W.render.setQuality)W.render.setQuality(W.settings.quality);else if(W.settings.quality!=='auto')W.render.quality=W.settings.quality}catch(e){}}}

/* --- garasje --- */
function showcaseSpot(){const k=W.blocks.find(b=>b.bx===1&&b.by===0)||W.blocks[0];return{x:(k.ix0+k.ix1)/2,y:(k.iy0+k.iy1)/2}}
function garageWorld2(){const sp=showcaseSpot();R.showcase=sp;const K=VK();if(K)K.trafficTarget=4;if(!W.drawCarPreview)placeShowcar();else R.showCar=null;W.camDirector.reset(sp.x,sp.y+14);W.camDirector.cinematic('podium',{at:{x:sp.x,y:sp.y+14},z:1.3})}
function placeShowcar(){const L=carList(),car=L[cl(R.sel.garIdx,0,L.length-1)],S=R.save,own=S.owned[car.id],sp=R.showcase||showcaseSpot();
 if(R.showVeh&&!R.showVeh._dead)W.remove(R.showVeh);if(W.player.veh&&W.player.veh!==R.showVeh){W.remove(W.player.veh);W.player.veh=null}
 const v=spawnCar(car,sp.x,sp.y,0,{ai:true,color:own?own.col:car.cols[0],name:'vis',up:own?own.up:{}});R.showVeh=v;R.showCar=car.id;if(v){v.lights=true;v.showAng=-.6}}
function garageTick(dt){const v=R.showVeh,sp=R.showcase;if(!v||!v.body||!sp)return;v.showAng=(v.showAng||0)+dt*.45;v.body.setTransform(PL.Vec2(sp.x,sp.y),v.showAng);v.body.setLinearVelocity(PL.Vec2(0,0));v.body.setAngularVelocity(0);v.ctrl={throttle:R.rev>0?.9:0,brake:1,steer:0,hand:true};if(R.rev>0)R.rev-=dt;W.player.x=sp.x;W.player.y=sp.y;W.player.vx=0;W.player.vy=0}
function garageBg(c){const W2=E.W,H=E.H;let g=c._garG;if(!g||c._garK!==W2+'|'+H){g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#15171d');g.addColorStop(.5,'#22252c');g.addColorStop(1,'#0c0d11');c._garG=g;c._garK=W2+'|'+H}
 // P2-5: ekte garasje i stedet for byen bak (åkeren så ut som en feil): betonggulv med fliser, gul/svart kant og takspot
 c.fillStyle=g;c.fillRect(0,0,W2,H);c.strokeStyle='rgba(255,255,255,.045)';c.lineWidth=1;c.beginPath();for(let x=-H;x<W2;x+=46){c.moveTo(x,H);c.lineTo(x+H*.6,0)}for(let y=40;y<H;y+=46){c.moveTo(0,y);c.lineTo(W2,y)}c.stroke();
 for(let x=0;x<W2;x+=28){c.fillStyle=(x/28)%2?'#111':'#d8a92a';c.fillRect(x,H-8,28,8)}}
function scrGarage(c){const W2=E.W,H=E.H,L2=land(),S=R.save,L=carList();let w=cw(),x=(W2-w)/2;if(L2){x=W2*.5;w=W2*.5-14}garageBg(c);
 // saldo og tittel på egen mørk stripe (var uleselig inni utstillingssirkelen)
 c.fillStyle='rgba(5,6,10,.85)';c.fillRect(0,0,W2,92);if(!L2)header(c,'GARASJE','main');
 const car=L[cl(R.sel.garIdx,0,L.length-1)],own=S.owned[car.id],unl=!!S.unlocked[car.cls];
 if(W.drawCarPreview&&car.bil){const cx=L2?W2*.25:W2/2,cy=L2?H*.6:H*.3,sc=L2?min(H*.07,W2*.06):min(W2*.13,H*.055,52),t=E.rt;c.save();c.globalCompositeOperation='lighter';E.drawGlow(c,cx,cy,sc*4.2,'#ffb83d',.16);c.globalCompositeOperation='source-over';
  c.fillStyle='rgba(0,0,0,.45)';c.beginPath();c.ellipse(cx,cy,sc*3,sc*3,0,0,TAU);c.fill();c.strokeStyle='rgba(255,209,102,.6)';c.lineWidth=2;c.beginPath();c.arc(cx,cy,sc*2.9,0,TAU);c.stroke();
  for(let k=0;k<24;k++){const a=t*.4+k*TAU/24;c.fillStyle=k%2?'rgba(255,209,102,.7)':'rgba(255,255,255,.2)';c.beginPath();c.arc(cx+cos(a)*sc*2.65,cy+sin(a)*sc*2.65,2.2,0,TAU);c.fill()}
  try{W.drawCarPreview(c,car.id,cx,cy,sc,-Math.PI/2+sin(t*.5)*.5+t*.3,own?own.col:car.cols[0],own?own.up:{})}catch(e){}c.restore();if(!unl){E.txt('🔒',cx,cy,40,'#fff','center',900,.8)}}
 else if(R.showCar!==car.id)placeShowcar();
 const top=L2?112:H*.47;if(L2){c.fillStyle='rgba(5,6,12,.78)';c.fillRect(W2*.48,92,W2*.52,H-92);header(c,'GARASJE','main')}else{const g=c.createLinearGradient(0,top-40,0,H);g.addColorStop(0,'rgba(5,6,12,0)');g.addColorStop(.12,'rgba(5,6,12,.86)');g.addColorStop(1,'rgba(5,6,12,.96)');c.fillStyle=g;c.fillRect(0,top-40,W2,H-top+40)}
 const ax0=L2?14:x,ax1=L2?W2*.46-44:x+w-44,ayy=L2?H*.6-27:H*.3-27;btn(c,ax0,ayy,44,54,'‹',()=>{R.sel.garIdx=(R.sel.garIdx+L.length-1)%L.length},{size:30,r:14,ls:0});btn(c,ax1,ayy,44,54,'›',()=>{R.sel.garIdx=(R.sel.garIdx+1)%L.length},{size:30,r:14,ls:0});
 E.txt(car.name,x+w/2,top-2,24,'#ffffff','center',900,1,1);E.txt('Klasse '+car.cls+(own?(S.car===car.id?' · I BRUK':' · EID'):' · '+(car.price?car.price.toLocaleString('nb-NO')+' kr':'Gratis')),x+w/2,top+22,13,own?'#9cffc0':'#ffd166','center',800,1,1);
 let y=top+40;const tabs=[['biler','BIL'],['trim','TRIMMING'],['lakk','LAKK']],tw=(w-16)/3;tabs.forEach(([k,l],i)=>chip(c,x+i*(tw+8),y,tw,36,l,R.sel.garTab===k,()=>{R.sel.garTab=k;if(W.sfx.ui)try{W.sfx.ui('tab')}catch(e){}}));y+=48;
 if(R.sel.garTab==='biler'){E.txt(car.desc||'',x+w/2,y,L2?11:13,'rgba(255,255,255,.7)','center',500);y+=20;const st=carStats(car,own?own.up:{});
  [['TOPPFART','fart'],['AKSELERASJON','aks'],['GREP','grep'],['LETTHET','vekt'],['DRIFT','drift']].forEach(([l,k])=>{const v=cl(st[k]==null?.5:st[k],0,1),bw=w-130,rowH=L2?18:22;E.txt(l,x,y+6,11,'rgba(255,255,255,.55)','left',700,1,1);c.fillStyle='rgba(255,255,255,.1)';rrect(c,x+120,y,bw,10,5);c.fill();c.fillStyle=k==='vekt'?'#9aa0aa':'#ffd166';rrect(c,x+120,y,bw*v,10,5);c.fill();y+=rowH});
  y+=6;const bh=min(58,H-y-16);
  if(!unl)btn(c,x,y,w,bh,'🔒 LÅS OPP '+car.cls+'-KLASSEN I KARRIEREN',null,{dis:true,size:14});
  else if(own)btn(c,x,y,w,bh,S.car===car.id?'VALGT':'KJØR DENNE',S.car===car.id?()=>{R.rev=.6}:()=>{S.car=car.id;save();R.rev=.8;if(W.sfx.ui)try{W.sfx.ui('click')}catch(e){}},{primary:S.car!==car.id,size:18});
  else btn(c,x,y,w,bh,'KJØP · '+car.price.toLocaleString('nb-NO')+' kr',()=>{if(S.money<car.price){msg2('Ikke nok penger');if(W.sfx.ui)try{W.sfx.ui('error')}catch(e){}return}S.money-=car.price;S.owned[car.id]={up:{},col:car.cols[0]};S.car=car.id;save();R.rev=1.2;msg2(car.name+' er din!');if(W.sfx.ui)try{W.sfx.ui('buy')}catch(e){}},{primary:true,size:18,dis:S.money<car.price})}
 else if(R.sel.garTab==='trim'){if(!own){E.txt('Kjøp bilen for å trimme den.',W2/2,y+30,14,'rgba(255,255,255,.6)','center',600);return}
  const rh=min(50,(H-y-14)/UPG.length-6),SN={fart:'fart',aks:'aks.',grep:'grep',vekt:'vekt',drift:'drift'};UPG.forEach(u=>{const lv=own.up[u.id]||0,UD=W.UPGRADES&&W.UPGRADES[u.id],lvN=UD&&UD.nivaaer[lv]?UD.nivaaer[lv].navn:'Nivå '+lv;card(c,x,y,w,rh,{r:12});
   E.txt(u.n,x+14,y+rh*.34,14,'#ffffff','left',800);
   for(let k=0;k<3;k++){c.fillStyle=k<lv?'#ffd166':'rgba(255,255,255,.14)';rrect(c,x+104+k*16,y+rh*.34-5,12,10,3);c.fill()}
   // P2-5: hva neste nivå heter og hva det gir (før → etter)
   if(lv<3&&rh>=40){const nx=UD&&UD.nivaaer[lv+1]?UD.nivaaer[lv+1].navn:'',s0=carStats(car,own.up),s1=carStats(car,Object.assign({},own.up,{[u.id]:lv+1}));let bk='',bd=0;for(const k in SN){const d=(s1[k]||0)-(s0[k]||0);if(abs(d)>abs(bd)){bd=d;bk=k}}
    E.txt(lvN+' → '+nx+(bk?'  '+(bd>0?'+':'')+round(bd*100)+' '+SN[bk]:''),x+14,y+rh*.72,10,'rgba(255,255,255,.62)','left',600)}else E.txt(lvN,x+14,y+rh*.72,11,'#ffd166','left',700);
   if(lv<3){const cost=upCost(car,lv,u.id);btn(c,x+w-112,y+6,104,rh-12,cost.toLocaleString('nb-NO')+' kr',()=>{if(S.money<cost){msg2('Ikke nok penger');if(W.sfx.ui)try{W.sfx.ui('error')}catch(e){}return}S.money-=cost;own.up[u.id]=lv+1;save();R.rev=.7;msg2(u.n+': '+(UD&&UD.nivaaer[lv+1]?UD.nivaaer[lv+1].navn:'')+' montert');if(W.sfx.ui)try{W.sfx.ui('upgrade')}catch(e){}},{size:13,r:10,dis:S.money<cost})}
   else E.txt('MAKS',x+w-16,y+rh/2,13,'#9cffc0','right',900);y+=rh+6})}
 else{if(!own){E.txt('Kjøp bilen for å lakkere den.',W2/2,y+30,14,'rgba(255,255,255,.6)','center',600);return}
  const n=8,sw=(w-(n-1)*8)/n;PAINTS.forEach((col,i)=>{const cx=x+(i%n)*(sw+8),cy=y+floor(i/n)*(sw+8);c.fillStyle=col;rrect(c,cx,cy,sw,sw,12);c.fill();if(own.col===col){c.strokeStyle='#ffffff';c.lineWidth=3;c.stroke()}else{c.strokeStyle='rgba(255,255,255,.28)';c.lineWidth=1.2;c.stroke()}hit(cx,cy,sw,sw,()=>{own.col=col;save();if(R.showVeh)R.showVeh.color=col;if(W.sfx.ui)try{W.sfx.ui('paint')}catch(e){}})});
  E.txt('Lakk er gratis.',W2/2,y+2*(sw+8)+14,12,'rgba(255,255,255,.5)','center',600)}}

/* --- pause, resultater og pall --- */
function scrPause(c){const W2=E.W,H=E.H,w=min(cw(),360),x=(W2-w)/2;c.fillStyle='rgba(4,5,10,.7)';c.fillRect(0,0,W2,H);E.txt('PAUSE',W2/2,H*.24,36,'#ffffff','center',900,1,6);let y=H*.33;const bh=56;
 btn(c,x,y,w,bh,'FORTSETT',()=>{RS.paused=false;R.go('race')},{primary:true});y+=bh+10;
 btn(c,x,y,w,bh,'TILBAKESTILL BILEN',()=>{RS.paused=false;R.go('race');R.resetPlayer()});y+=bh+10;
 btn(c,x,y,w,bh,'START PÅ NYTT',()=>{RS.paused=false;R.loading={ev:RS.ev,t:0}});y+=bh+10;
 const arm=R.quitArm!=null&&E.rt-R.quitArm<3;btn(c,x,y,w,bh,arm?'TRYKK IGJEN FOR Å AVSLUTTE':'AVSLUTT LØPET',()=>{if(arm){R.quitArm=null;RS.paused=false;leaveRace()}else{R.quitArm=E.rt;if(W.sfx.ui)try{W.sfx.ui('error')}catch(e){}}},arm?{col:'#ff6a5a',col2:'#c8302a',primary:true,size:15}:{});if(arm)E.txt('Løpet og plasseringen går tapt',W2/2,y+bh+18,12,'rgba(255,255,255,.6)','center',600);
 // KAMERA: hurtigvalg for kamera og styring (bare stående – liggende er pausen full; der ligger valgene i Innstillinger)
 if(!land()){const S=W.settings,hf=(w-8)/2;y+=bh+(arm?34:18);E.txt('KAMERA',x,y,10,'rgba(255,255,255,.5)','left',700,1,2);y+=10;
  chip(c,x,y,hf,36,'Følger bilen',S.cam!=='nord',()=>{S.cam='følg';W.camFollow=true;W.saveSettings()});chip(c,x+hf+8,y,hf,36,'Nord opp',S.cam==='nord',()=>{S.cam='nord';W.camFollow=false;W.saveSettings()});y+=48;
  E.txt('STYRING',x,y,10,'rgba(255,255,255,.5)','left',700,1,2);y+=10;const q=[['ratt','Ratt'],['knapper','Knapper'],['retning','Pek'],['vipp','Vipp']],tw=(w-24)/4;q.forEach(([k,l],i)=>chip(c,x+i*(tw+8),y,tw,36,l,S.steer===k,()=>{S.steer=k;W.saveSettings();if(k==='vipp'&&W.tiltEnable)W.tiltEnable()}))}}
function clearRace(){ // P1-3: alle racerbiler bort, spilleren uten bil, lyden ryddet – før menybyen bygges
 if(R.scr==='pause')sfxCall('pause',false);
 for(const r of RS.racers)if(r.veh&&!r.veh._dead)W.remove(r.veh);for(const v of W.vehicles)if(v._lr||v.racer||v.driver==='player'||v.driver==='ai'&&v.car)W.remove(v);
 try{W.flushKills()}catch(e){}W.player.veh=null;W.player.mode='meny';RS.racers=[];RS.state='menu';W.track=null;RS.T=null;W.trackRoad=null;W.trackIsland=null;W.raceMode=false;W.raceNoExplode=false;W.driftAssist=false;
 W.camDirector.safe=null;if(W.render)W.render.bloomMul=1;sfxCall('stopAll');W.event('race_leave',0,0,1,{});R.needReset=true}
function sfxCall(fn,a){if(W.sfx&&typeof W.sfx[fn]==='function')try{W.sfx[fn](a)}catch(e){}}
function leaveRace(){const ev=RS.ev;W.input.locked=true;if(W.sfx.music&&W.sfx.music.stop)try{W.sfx.music.stop()}catch(e){}clearRace();R.go(ev&&ev.career?'career':ev?'quick':'main')}
function scrResults(c){const W2=E.W,H=E.H,L2=land(),res=RS.result;if(!res)return;bgShade(c,min(1.2,R.scrT*3));const a=min(1,R.scrT*3),T=res.track,solo=res.type==='drift'||res.type==='tid';
 // P2-4: liggende = liste til venstre, premie og knapper til høyre; stående = lista krymper så premien aldri havner under knappene
 let w=cw(),x=(W2-w)/2;const rx=L2?W2*.6:x,rw=L2?W2*.4-16:w,tY=L2?34:H*.11;if(L2){x=14;w=W2*.56}
 const title=solo?(res.medal?['','GULL!','SØLV!','BRONSE!'][res.medal]:'INGEN MEDALJE'):(RS.player.out?'SLÅTT UT':res.place===1?'SEIER!':res.place+'. PLASS');
 const s=E.outBack(min(1,R.scrT*2.5));c.save();c.translate(L2?rx+rw/2:W2/2,tY);c.scale(s,s);E.txt(title,0,0,min(L2?40:46,W2*.11),res.place<=3?'#ffd166':'#ffffff','center',900,a,3);c.restore();
 E.txt(T.name+' · '+TYPES[res.type],L2?rx+rw/2:W2/2,tY+(L2?30:36),13,T.col,'center',700,a);let y=L2?16:tY+60;
 const bh=L2?46:54,by=H-bh-(L2?14:18),podium=!solo&&res.place<=3&&!RS.player.out,btnTop=podium?by-bh-10:by,ev=res.ev;
 const extraH=(res.best!=null&&res.type!=='tid'?22:0)+40+res.unlock.length*22;
 if(res.type==='drift'){const g=driftGoals(T,res.ev);if(L2)y=H*.3;card(c,x,y,w,100,{r:16});E.txt(res.score.toLocaleString('nb-NO')+' poeng',x+w/2,y+36,30,'#ff9ae0','center',900);E.txt('Bronse '+g[0].toLocaleString('nb-NO')+' · Sølv '+g[1].toLocaleString('nb-NO')+' · Gull '+g[2].toLocaleString('nb-NO'),x+w/2,y+70,12,'rgba(255,255,255,.6)','center',600);y+=112}
 else if(res.type==='tid'){const m=medalTimes(T);if(L2)y=H*.3;card(c,x,y,w,100,{r:16});E.txt('Beste runde '+fmt(res.best),x+w/2,y+36,24,'#9fe8ff','center',900);E.txt('Bronse '+fmt(m[2])+' · Sølv '+fmt(m[1])+' · Gull '+fmt(m[0]),x+w/2,y+70,12,'rgba(255,255,255,.6)','center',600);y+=112}
 else{const avail=L2?H-y-12:btnTop-y-extraH-14,rh=min(34,avail/res.rows.length);res.rows.forEach((r,i)=>{const d=min(1,max(0,(R.scrT-.2-i*.06)*5));c.globalAlpha=d;c.fillStyle=r.player?'rgba(255,209,102,.22)':i%2?'rgba(255,255,255,.04)':'rgba(255,255,255,.07)';rrect(c,x,y,w,rh-3,8);c.fill();
   const fs=rh<26?12:13;c.fillStyle=r.col||'#fff';c.fillRect(x+4,y+6,3,rh-15);E.txt(String(r.pos),x+22,y+rh/2-1,fs+2,i<3?'#ffd166':'#fff','center',900);E.txt(r.name,x+40,y+rh/2-1,fs,'#fff','left',r.player?900:600);
   E.txt(r.car,x+w*.5,y+rh/2-1,11,'rgba(255,255,255,.5)','left',500);E.txt(r.out?'UTE':(r.est?'~':'')+fmt(r.time),x+w-12,y+rh/2-1,fs,'#fff','right',700);c.globalAlpha=1;y+=rh});y+=8}
 if(L2)y=tY+60;const cx2=L2?rx+rw/2:W2/2;
 if(res.best!=null&&res.type!=='tid')E.txt('Din beste runde: '+fmt(res.best),cx2,y+6,12,'rgba(255,255,255,.6)','center',600),y+=22;
 E.txt('+'+res.prize.toLocaleString('nb-NO')+' kr',cx2,y+16,26,'#ffd166','center',900,min(1,max(0,(R.scrT-.6)*3)));y+=40;
 for(const u of res.unlock){E.txt('🔓 '+u,cx2,y,L2?12:14,'#9cffc0','center',800);y+=22}
 const bx=L2?rx:x,bw=L2?rw:w;
 if(podium){btn(c,bx,by-bh-10,bw,bh,'VIS PALLEN',()=>{startPodium();R.go('podium')},{primary:true,size:17})}
 const hw=(bw-10)/2;btn(c,bx,by,hw,bh,'KJØR IGJEN',()=>{R.loading={ev,t:0}},{size:15});btn(c,bx+hw+10,by,hw,bh,'FORTSETT',()=>leaveRace(),{primary:!podium,size:15})}
function startPodium(){const T=RS.T,c0=ptAtS(T,T.start.s+26),a=c0.a,nx=-sin(a),ny=cos(a),top=RS.order.slice(0,3);RS.podium={blocks:[]};
 const offs=[0,-5.4,5.4],hs=[1.6,1.1,.75],cols=['#ffd166','#98a4b4','#c98a4a'];if(W.render)W.render.bloomMul=.35;top.forEach((r,i)=>{const x=c0.x+offs[i],y=c0.y;const v=r.veh;RS.podium.blocks.push({x,y,col:cols[i],h:hs[i],n:i+1,veh:v});
  if(v&&v.body){const pq=W.persp(x,y,hs[i]);v.body.setTransform(PL.Vec2(x,y),-Math.PI/2);v.body.setLinearVelocity(PL.Vec2(0,0));v.body.setAngularVelocity(0);setHold(v,true);if(v._fb)v._myAI=true}});
 for(const r of RS.racers)if(!top.includes(r)&&r.veh&&r.veh.body){const p=ptAtS(T,T.start.s-30-r.pos*7);r.veh.body.setTransform(PL.Vec2(p.x,p.y),p.a);r.veh.body.setLinearVelocity(PL.Vec2(0,0));setHold(r.veh,true)}
 RS.state='podium';W.camDirector.cinematic('podium',{at:{x:c0.x,y:c0.y+2},z:1.9});R.confetti=[];W.event('podium',c0.x,c0.y,10,{});if(W.fx.confetti){try{W.fx.confetti(220)}catch(e){}}else for(let q=0;q<160;q++)R.confetti.push(newConf(true));
 for(let q=0;q<5;q++)setTimeout(()=>{if(W.fx.fireworks)W.fx.fireworks(c0.x+(Math.random()-.5)*30,c0.y+(Math.random()-.5)*20);else fbFirework(c0.x+(Math.random()-.5)*30,c0.y+(Math.random()-.5)*20)},q*500);if(W.sfx.crowd)try{W.sfx.crowd(1)}catch(e){}}
function newConf(init){return{x:Math.random()*E.W,y:init?-Math.random()*E.H:-10,vx:(Math.random()-.5)*40,vy:60+Math.random()*90,r:Math.random()*6,vr:(Math.random()-.5)*10,c:['#ffd166','#ff5fa8','#6ecbff','#9dff8a','#ffffff','#ff7a3a'][floor(Math.random()*6)],s:4+Math.random()*5}}
function scrPodium(c){const W2=E.W,H=E.H,w=cw(),x=(W2-w)/2,top=RS.order.slice(0,3);const dt=1/60;
 for(const p of R.confetti||[]){p.x+=p.vx*dt+sin(E.rt*2+p.r)*.6;p.y+=p.vy*dt;p.r+=p.vr*dt;if(p.y>H+10)Object.assign(p,newConf(false));c.save();c.translate(p.x,p.y);c.rotate(p.r);c.fillStyle=p.c;c.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);c.restore()}
 E.txt('PALLEN',W2/2,54,30,'#ffd166','center',900,1,6);
 top.forEach((r,i)=>{const b=RS.podium&&RS.podium.blocks[i];if(!b)return;const pp=W.persp(b.x,b.y-3.6,b.h+1.6),s=W.toScreen(pp.x,pp.y);
  const nm=r.player?'DU':r.name.split(' ')[0].toUpperCase();c.font='800 13px '+FONTS;const tw=c.measureText(nm).width+18;c.fillStyle=r.player?'rgba(255,209,102,.9)':'rgba(8,10,16,.8)';rrect(c,s.x-tw/2,s.y-24,tw,22,11);c.fill();E.txt(nm,s.x,s.y-13,13,r.player?'#1a0e05':'#fff','center',800)});
 btn(c,x,H-74,w,56,'FORTSETT',()=>leaveRace(),{primary:true})}

/* ---------------- modul og spillobjekt ---------------- */
W.mods.push({name:'race',order:60,
 init(){},
 update(dt){if(RS.T&&W.raceMode&&R.scr!=='garage'){try{updRace(dt,R.rdt||dt)}catch(e){console.error(e)}}if(R.scr==='garage')garageTick(dt)},
 contact(info){if(!RS.T||RS.T.bilBuilds)return;const A=info.a,Bb=info.b;if(info.sensor)return;
  for(const [o,p] of[[A,Bb],[Bb,A]]){if(o&&o.kind==='barrier'&&p&&p.kind==='car'&&info.imp>600){const now=W.t;if(now-(o._snd||0)>.15){o._snd=now;
    if(W.sfx.crash)try{W.sfx.crash(info.imp,info.x,info.y,o.mat==='rubber'?'rubber':o.mat==='plastic'?'plastic':'concrete')}catch(e){}
    if(o.mat==='concrete'&&info.imp>2500)W.fx.sparks(info.x,info.y,info.nx*3,info.ny*3,6);if(o.loose)W.fx.debris(info.x,info.y,o.type==='kjegle'?'#ff6a1a':'#222',3,.2)}}}},
 drawGround,drawLow,drawMid,drawHigh});

let lastHits=[];
function dispatchTap(x,y,drag){for(let i=lastHits.length-1;i>=0;i--){const h=lastHits[i];if(x>=h.x&&x<=h.x+h.w&&y>=h.y&&y<=h.y+h.h){if(drag&&!(h.o&&h.o.drag))return true;h.fn(x,y);return true}}return false}
Object.assign(GAME,{key:'sving_race',name:'Sving',sub:'Gatekamp',col:'#ffb83d',startText:'TRYKK FOR Å STARTE',
 how:['Gatebilløp i byen – ni baner, fire klasser','Venstre tommel styrer','Gass, brems, håndbrekk og nitro til høyre','Tastatur: WASD/piler · Space · Shift/N'],
 titleExtra(c){},titleTap(){return false},
 init(){load();setDefaults();W.raceMode=false;W.reset();menuNoCar();W.setSigns&&W.setSigns(false);const cd=W.camDirector;cd.active=true;cd.reset(W.SIZE/2,W.SIZE/2);cd.cinematic('menu',{cx:W.SIZE*.5,cy:W.SIZE*.5,r:170,z:.62,a0:1});W.clock=18.6;W.input.locked=true;applyQuality()},
 start(){applyVolume();R.go('main')},
 idle(dt,rdt){W.input.locked=true;W.step(min(dt,1/30));W.camDirector.update(rdt)},
 update(dt,rdt){R.rdt=rdt;R.scrT+=rdt;
  if(R.loading){R.loading.t++;if(R.loading.t>2){const ev=R.loading.ev;R.loading=null;try{R.startRace(ev)}catch(e){console.error(e);R.go('main')}}return}
  if(R.scr==='pause'){W.camDirector.update(0);return}
  if(R.scr!=='race'&&R.scr!=='results'&&R.scr!=='podium')W.input.locked=true;
  W.step(min(dt,1/30));W.updateDown&&W.updateDown(rdt);W.camDirector.update(rdt)},
 hud(c){R.hits=[];const s=R.scr;
  if(s==='race'||s==='pause'||((s==='results'||s==='podium')&&RS.T)){if(s==='race'){drawRaceHUD(c);if(RS.state!=='done')drawRaceControls(c)}}
  if(s==='main')scrMain(c);else if(s==='career')scrCareer(c);else if(s==='quick')scrQuick(c);else if(s==='settings')scrSettings(c);else if(s==='garage')scrGarage(c);
  else if(s==='pause'){drawRaceHUD(c);scrPause(c)}else if(s==='results')scrResults(c);else if(s==='podium')scrPodium(c);
  if(R.note&&E.rt-R.note.time<2.6){const a=min(1,(2.6-(E.rt-R.note.time))*3);c.font='700 14px '+FONTS;const gar=R.scr==='garage',tw=min((gar&&land()?E.W*.48:E.W)-30,c.measureText(R.note.t).width+32);const nx=gar&&land()?E.W*.25:E.W/2,ny=gar?(land()?E.H*.22:112):E.H*.5;card(c,nx-tw/2,ny-22,tw,44,{bg:'rgba(20,22,32,.95)',a,r:22,stroke:'#ffd166'});E.txt(R.note.t,nx,ny,14,'#ffffff','center',700,a)}
  if(R.loading){c.fillStyle='rgba(4,5,10,.88)';c.fillRect(0,0,E.W,E.H);const T=TRACKS.find(t=>t.id===R.loading.ev.t);E.txt('LASTER BANE',E.W/2,E.H*.45,13,'rgba(255,255,255,.5)','center',700,1,4);E.txt(T?T.name:'',E.W/2,E.H*.45+30,26,'#ffd166','center',900)}
  W.toasts.forEach((t,i)=>{const a=min(1,(4-t.t)*2)*min(1,t.t*6);E.txt(t.s,E.W/2,E.H*.16+i*22,13,t.c,'center',700,a)});
  lastHits=R.hits},
 down(x,y,id){R.press={x,y,t:E.rt};if(R.loading)return;if(R.scr==='race'&&(RS.state==='intro'||RS.state==='countdown'&&RS.stT<CDL))RS.skip=true;
  if(R.scr!=='race'){R.dragId=id;dispatchTap(x,y,false);return}
  if(dispatchTap(x,y,false))return;
  if(RS.state==='done')return;
  if(W.touchDown(x,y,id))return;W.free[id]={x,y};const ks=Object.keys(W.free);if(ks.length===2){const a=W.free[ks[0]],b=W.free[ks[1]];W.pinch={d:hyp(a.x-b.x,a.y-b.y)||1,z:W.zoomMul||1}}},
 move(x,y,id){if(R.scr!=='race'){if(R.dragId===id)dispatchTap(x,y,true);return}
  if(W.free[id]){W.free[id]={x,y};const ks=Object.keys(W.free);if(ks.length===2&&W.pinch){const a=W.free[ks[0]],b=W.free[ks[1]];W.setZoom(W.pinch.z*hyp(a.x-b.x,a.y-b.y)/W.pinch.d)}return}W.touchMove(x,y,id)},
 up(x,y,id){if(R.dragId===id)R.dragId=null;delete W.free[id];if(Object.keys(W.free).length<2)W.pinch=null;W.touchUp(x,y,id)},
 key(code,d){if(d&&R.scr==='race'&&RS.state==='intro'&&(code==='Space'||code==='Enter'))RS.skip=true;if(d&&code==='Escape'){if(R.scr==='results'&&RS.result){leaveRace()}else if(R.scr==='race'&&RS.state!=='done'){RS.paused=true;R.go('pause')}else if(R.scr==='pause'){RS.paused=false;R.go('race')}else if(R.scr==='career'||R.scr==='quick'||R.scr==='garage'||R.scr==='settings')R.go('main');return}
  if(d&&code==='KeyR'&&R.scr==='race'){R.resetPlayer();return}
  if(d&&(code==='Enter'||code==='Space')&&R.scr==='results'){leaveRace();return}
  W.key(code,d)}});
R.RS=RS;R.load=load;R.save_=save;R.carList=carList;R.buildResult=buildResult;R.leaveRace=leaveRace;
})();
