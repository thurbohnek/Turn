/* ===== SVING – BY: kjerne (kart, veinett, fysikk, kamera, input, rendering-pipeline) =====
   Enheter: meter, sekunder, radianer. x mot øst, y mot sør (ned på skjermen). Vinkel 0 = øst.
   Moduler registrerer seg med W.mods.push({...}) – se SPEC.md. */
const PL=planck;
const W={B:72,RW:10,SW:3,N:9,LANE:2.3,PERS:.010,mods:[],t:0,dayLen:720,clock:7.5,events:[],lights:[],markers:[],toasts:[],
 vehicles:[],people:[],animals:[],props:[],buildings:[],blocks:[],nodes:[],edges:[],
 player:{mode:'car',veh:null,ped:null,money:800,x:0,y:0,vx:0,vy:0},
 input:{steer:0,throttle:0,brake:0,hand:false,horn:false,nitro:false,locked:false,mx:0,my:0,run:false,action:false,fire:false,weaponNext:false,throwNow:false,aimx:1,aimy:0},
 cam:{x:0,y:0,z:10,r:0,cr:1,sr:0,hw:1,hh:1,view:{x0:0,y0:0,x1:0,y1:0}},stats:{}};
W.SIZE=W.N*W.B;

/* ---------- hjelpefunksjoner ---------- */
W.rng=E.seed(20261122);W.rand=(a,b)=>a+W.rng()*(b-a);W.pick=a=>a[Math.floor(W.rng()*a.length)];
W.dist=(a,b,c,d)=>Math.hypot(c-a,d-b);
W.fmtTime=h=>{h=((h%24)+24)%24;const hh=Math.floor(h),mm=Math.floor((h-hh)*60);return String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0')};
W.toast=(s,col)=>{W.toasts.push({s,c:col||'#ffffff',t:0});if(W.toasts.length>4)W.toasts.shift()};
W.event=(type,x,y,r,extra)=>{const e=Object.assign({type,x,y,r:r||20,t:W.t},extra||{});W.events.push(e);return e};
W.light=(x,y,r,col,a,opt)=>{W.lights.push(Object.assign({x,y,r,c:col||'#ffd9a0',a:a==null?1:a},opt||{}))};
W.daylight=()=>{const h=W.clock%24;if(h>=7&&h<18)return 1;if(h>=21||h<5)return 0;if(h<7)return (h-5)/2;return 1-(h-18)/3};

/* ---------- bygningstyper ---------- */
W.BT={
 hus:{n:'Bolighus',col:'#c9a27e',roof:'#8a4b3a',h:[6,8],res:4,work:0},
 blokk:{n:'Boligblokk',col:'#9aa3b5',roof:'#5d6577',h:[18,30],res:24,work:0},
 butikk:{n:'Matbutikk',col:'#d8d2c4',roof:'#3d7a5a',h:[7,10],res:0,work:6,sign:'MAT'},
 kafe:{n:'Kafé',col:'#e0b8a0',roof:'#7a3d3d',h:[6,9],res:0,work:4,sign:'KAFÉ'},
 varehus:{n:'Varehus',col:'#c8c8d0',roof:'#3a4a7a',h:[9,12],res:0,work:10,sign:'VARER'},
 kontor:{n:'Kontorbygg',col:'#7f93ad',roof:'#45546a',h:[30,60],res:0,work:40},
 bank:{n:'Bank',col:'#cfc6a8',roof:'#6a6248',h:[14,20],res:0,work:12,sign:'BANK'},
 bensin:{n:'Bensinstasjon',col:'#e8e8e8',roof:'#c8302a',h:[5,5],res:0,work:3,sign:'DRIVSTOFF'},
 sykehus:{n:'Sykehus',col:'#e6eef2',roof:'#b8c8d0',h:[20,26],res:0,work:30,sign:'+'},
 brann:{n:'Brannstasjon',col:'#b8443a',roof:'#6e2a24',h:[9,11],res:0,work:10,sign:'BRANN'},
 politi:{n:'Politistasjon',col:'#5a6e8e',roof:'#2e3a52',h:[12,15],res:0,work:12,sign:'POLITI'},
 fabrikk:{n:'Fabrikk',col:'#8e8a80',roof:'#5a5650',h:[12,16],res:0,work:30},
 matfabrikk:{n:'Matfabrikk',col:'#b5aa8a',roof:'#6e6650',h:[10,14],res:0,work:20},
 stalverk:{n:'Stålverk',col:'#6e6a66',roof:'#3e3a38',h:[22,28],res:0,work:50},
 gruve:{n:'Gruve',col:'#7a6650',roof:'#4a3c2e',h:[8,10],res:0,work:20},
 kraftverk:{n:'Kraftverk',col:'#8a9098',roof:'#4a5058',h:[18,24],res:0,work:15},
 raffineri:{n:'Raffineri',col:'#a0a4a8',roof:'#60646a',h:[10,14],res:0,work:15},
 tank:{n:'Drivstofftank',col:'#d0d4d8',roof:'#e8ecef',h:[12,14],res:0,work:0,round:true},
 lager:{n:'Lager og transport',col:'#9a8a6a',roof:'#5e5240',h:[9,11],res:0,work:15},
 gard:{n:'Gård',col:'#b04a3a',roof:'#6a2a22',h:[7,9],res:4,work:6},
 laave:{n:'Låve',col:'#a03a30',roof:'#5a2620',h:[9,11],res:0,work:0},
 skur:{n:'Skur',col:'#8a7a60',roof:'#5a4e3e',h:[3,3.5],res:0,work:0,weak:true}
};

/* Bygningsnavn (MAT, KAFÉ …) av/på – menyene skjuler dem så de ikke skinner gjennom (gjelder også destruction.js sin tegning) */
W.setSigns=on=>{for(const k in W.BT){const T=W.BT[k];if(T._sign==null&&T.sign)T._sign=T.sign;if(T._sign)T.sign=on?T._sign:null}};
/* ---------- kartgenerering ---------- */
W.RIVER=2;W.districtOf=(bx,by)=>{const N=W.N;
 if(by===W.RIVER)return 'river';if(by===0&&bx<=3)return 'farm';if(bx<=1&&by>=7)return 'forest';if(bx===4&&by===4)return 'park';if(bx===1&&by===4)return 'park';
 if(bx>=6&&by>=5)return 'industry';if(bx>=3&&bx<=5&&by>=3&&by<=5)return 'downtown';return 'res'};
W.gen=function(){W.rng=E.seed(20261122);const B=W.B,N=W.N,RW=W.RW;W.blocks=[];W.buildings=[];W.propSpots=[];W.nodes=[];W.edges=[];
 for(let j=0;j<=N;j++)for(let i=0;i<=N;i++)W.nodes.push({i,j,x:i*B,y:j*B,id:j*(N+1)+i,nb:[],phase:W.rng()*30,signal:true});
 const nid=(i,j)=>j*(N+1)+i;
 for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){if(i<N){W.edges.push({a:nid(i,j),b:nid(i+1,j),axis:'ew'});}if(j<N){W.edges.push({a:nid(i,j),b:nid(i,j+1),axis:'ns'})}}
 for(const e of W.edges){W.nodes[e.a].nb.push(e.b);W.nodes[e.b].nb.push(e.a)}
 for(const n of W.nodes){n.signal=n.nb.length>=3}
 const special={'5,3':'sykehus','3,5':'politi','5,6':'brann','2,1':'bensin','6,3':'bensin','2,7':'bensin','5,8':'bensin',
  '6,5':'fabrikk','7,5':'matfabrikk','8,5':'gruve','6,6':'lager','7,6':'stalverk','8,6':'fabrikk','6,7':'varehus','7,7':'lager','8,7':'raffineri','6,8':'fabrikk','7,8':'raffineri','8,8':'kraftverk'};
 for(let by=0;by<N;by++)for(let bx=0;bx<N;bx++){const x0=bx*B+RW/2,y0=by*B+RW/2,x1=(bx+1)*B-RW/2,y1=(by+1)*B-RW/2,d=W.districtOf(bx,by);
  const blk={bx,by,x0,y0,x1,y1,ix0:x0+W.SW,iy0:y0+W.SW,ix1:x1-W.SW,iy1:y1-W.SW,d,special:special[bx+','+by]||null,idx:W.blocks.length};W.blocks.push(blk);W.fillBlock(blk)}
 W.buildBridges();W.buildHighway();W.buildWalls();W.buildSidewalkGraph();W.buildPhysics()};
/* Elv (rad W.RIVER) med broer der nord–sør-veiene krysser. Seksjoner kan ødelegges (s.broken=true). */
W.buildBridges=function(){const B=W.B,RW=W.RW,SW=W.SW,r=W.RIVER;W.river={y0:r*B+RW/2+SW,y1:(r+1)*B-RW/2-SW};W.bridges=[];
 for(let i=0;i<=W.N;i++){const x=i*B,hw=RW/2+SW,y0=W.river.y0,y1=W.river.y1,n=5,secs=[];for(let k=0;k<n;k++)secs.push({y0:y0+(y1-y0)*k/n,y1:y0+(y1-y0)*(k+1)/n,hp:900,maxhp:900,broken:false,crack:0});
  W.bridges.push({i,x,x0:x-hw,x1:x+hw,y0,y1,secs,nodeA:W.nodes[r*(W.N+1)+i].id,nodeB:W.nodes[(r+1)*(W.N+1)+i].id})}};
/* Ringveien: motorvei rundt hele byen (senterlinje W.HW_OFF utenfor ytterveiene), store svinger (r 80) i hjørnene, tilkoblinger fra hver ytre node 1–8,
   og egne broer over elva. Brukes av løpsbanene (lange strekk, store svinger) og er åpen i byversjonen. */
W.HW_OFF=45;W.WALL=115;
W.buildHighway=function(){const O=W.HW_OFF,S=W.SIZE,r=80,w=12,B=W.B,a=-O,b=S+O,segs=[],arcs=[],con=[];
 segs.push({x0:a+r,y0:a,x1:b-r,y1:a,w},{x0:b,y0:a+r,x1:b,y1:b-r,w},{x0:b-r,y0:b,x1:a+r,y1:b,w},{x0:a,y0:b-r,x1:a,y1:a+r,w});
 arcs.push({cx:a+r,cy:a+r,r,a0:Math.PI,a1:Math.PI*1.5,w},{cx:b-r,cy:a+r,r,a0:-Math.PI/2,a1:0,w},{cx:b-r,cy:b-r,r,a0:0,a1:Math.PI/2,w},{cx:a+r,cy:b-r,r,a0:Math.PI/2,a1:Math.PI,w});
 for(let i=1;i<W.N;i++){const q=i*B;con.push({x0:q,y0:a,x1:q,y1:0,w:W.RW},{x0:q,y0:S,x1:q,y1:b,w:W.RW},{x0:a,y0:q,x1:0,y1:q,w:W.RW},{x0:S,y0:q,x1:b,y1:q,w:W.RW})}
 W.highway={off:O,w,r,segs,arcs,con,a,b}};
W.onHighway=function(x,y){const H=W.highway;if(!H)return false;const a=H.a,b=H.b,hw=H.w/2+.5;if(x>-4.5&&x<W.SIZE+4.5&&y>-4.5&&y<W.SIZE+4.5)return false;
 if(x<a-hw-1||x>b+hw+1||y<a-hw-1||y>b+hw+1)return false;
 for(const s of H.segs){if(s.y0===s.y1){if(Math.abs(y-s.y0)<hw&&x>=Math.min(s.x0,s.x1)-.5&&x<=Math.max(s.x0,s.x1)+.5)return true}else if(Math.abs(x-s.x0)<hw&&y>=Math.min(s.y0,s.y1)-.5&&y<=Math.max(s.y0,s.y1)+.5)return true}
 for(const c of H.arcs){const d=Math.hypot(x-c.cx,y-c.cy);if(Math.abs(d-c.r)<hw){const f=Math.atan2(y-c.cy,x-c.cx);let u=f;while(u<c.a0-1e-6)u+=Math.PI*2;if(u<=c.a1+1e-6)return true}}
 for(const s of H.con){const h2=s.w/2+.5;if(s.x0===s.x1){if(Math.abs(x-s.x0)<h2&&y>=Math.min(s.y0,s.y1)-.5&&y<=Math.max(s.y0,s.y1)+.5)return true}else if(Math.abs(y-s.y0)<h2&&x>=Math.min(s.x0,s.x1)-.5&&x<=Math.max(s.x0,s.x1)+.5)return true}
 return false};
/* Utenfor byen: gress med mindre man er på Ringveien eller på løpsbanens egen asfalt (W.trackRoad settes av race.js). */
W.offRoad=function(x,y){if(W.trackIsland&&W.trackIsland(x,y))return true; // FIKS3-LØP: chikane-øyer i løp
 if(x>-5&&x<W.SIZE+5&&y>-5&&y<W.SIZE+5)return false;if(W.onHighway(x,y))return false;if(W.trackRoad&&W.trackRoad(x,y))return false;return true};
W.drawHighway=function(c){const H=W.highway;if(!H)return;const v=W.cam.view,pad=14;if(v.x0>-6&&v.x1<W.SIZE+6&&v.y0>-6&&v.y1<W.SIZE+6)return;
 const vis=(x0,y0,x1,y1)=>Math.max(x0,x1)>v.x0-pad&&Math.min(x0,x1)<v.x1+pad&&Math.max(y0,y1)>v.y0-pad&&Math.min(y0,y1)<v.y1+pad;
 const R=W.river,path=(w,col,dash)=>{c.strokeStyle=col;c.lineWidth=w;c.setLineDash(dash||[]);c.beginPath();
   for(const s of H.segs)if(vis(s.x0,s.y0,s.x1,s.y1)){c.moveTo(s.x0,s.y0);c.lineTo(s.x1,s.y1)}
   for(const a of H.arcs)if(vis(a.cx-a.r,a.cy-a.r,a.cx+a.r,a.cy+a.r)){c.moveTo(a.cx+Math.cos(a.a0)*a.r,a.cy+Math.sin(a.a0)*a.r);c.arc(a.cx,a.cy,a.r,a.a0,a.a1)}c.stroke();c.setLineDash([])};
 c.lineCap='butt';
 // skulder, asfalt, tilkoblinger
 path(H.w+3,'#565b52');
 c.strokeStyle='#34373d';c.lineWidth=W.RW;c.beginPath();for(const s of H.con)if(vis(s.x0,s.y0,s.x1,s.y1)){c.moveTo(s.x0,s.y0);c.lineTo(s.x1,s.y1)}c.stroke();
 path(H.w,'#34373d');
 // broer over elva (dekke + rekkverk)
 if(R)for(const x of[H.a,H.b]){if(!vis(x-8,R.y0,x+8,R.y1))continue;c.fillStyle='rgba(0,0,0,.28)';c.fillRect(x-H.w/2-1+1.2,R.y0,H.w+2,R.y1-R.y0);c.fillStyle='#8d8b86';c.fillRect(x-H.w/2-1,R.y0-.5,H.w+2,R.y1-R.y0+1);c.fillStyle='#3a3d43';c.fillRect(x-H.w/2,R.y0-.5,H.w,R.y1-R.y0+1);
  c.fillStyle='#bdb8ae';if(x<0)c.fillRect(x-H.w/2-1.15,R.y0-.5,.35,R.y1-R.y0+1);else c.fillRect(x+H.w/2+.8,R.y0-.5,.35,R.y1-R.y0+1)} // rekkverk bare på yttersiden (banene kan svinge inn på broa fra innsiden)
 // merking: hvite kantlinjer og stiplede kjørefelt
 const e=H.w/2-.5;c.strokeStyle='rgba(235,235,235,.7)';c.lineWidth=.2;c.beginPath();
 for(const s of H.segs)if(vis(s.x0,s.y0,s.x1,s.y1)){const nx=s.y0===s.y1?0:1,ny=s.y0===s.y1?1:0;for(const o of[-e,e]){c.moveTo(s.x0+nx*o,s.y0+ny*o);c.lineTo(s.x1+nx*o,s.y1+ny*o)}}
 for(const a of H.arcs)if(vis(a.cx-a.r,a.cy-a.r,a.cx+a.r,a.cy+a.r))for(const o of[-e,e]){c.moveTo(a.cx+Math.cos(a.a0)*(a.r+o),a.cy+Math.sin(a.a0)*(a.r+o));c.arc(a.cx,a.cy,a.r+o,a.a0,a.a1)}c.stroke();
 path(.18,'rgba(240,220,120,.75)',[3,3])};
/* FIKS3-LØP (P2-G): ting langs Ringveien som farer forbi i fart – autovern med stolper, lyktestolper med arm (lys om natta), skiltportaler,
   gangbroer over veien og trær utenfor. Bare tegning (ingen fysikk), enkle former, bygges én gang. I løp hoppes autovern over der banelinja krysser
   (tilkoblinger) og trær der banen har egen asfalt. W.hwLamps=true: race.js legger da ikke egne lys langs banen på ringen (samme antall lys). */
W.hwLamps=true;
W.hwDecoBuild=function(){const H=W.highway;if(!H)return null;const S=W.SIZE,cx=S/2,cy=S/2,R=W.river,rg=E.seed(4711),hw=H.w/2;
 const pieces=[];for(const g of H.segs){const l=Math.hypot(g.x1-g.x0,g.y1-g.y0),a=Math.atan2(g.y1-g.y0,g.x1-g.x0);pieces.push({l,at:u=>({x:g.x0+(g.x1-g.x0)*u/l,y:g.y0+(g.y1-g.y0)*u/l,a}),str:true})}
 for(const c of H.arcs){const l=c.r*(c.a1-c.a0);pieces.push({l,at:u=>{const f=c.a0+u/c.r;return{x:c.cx+Math.cos(f)*c.r,y:c.cy+Math.sin(f)*c.r,a:f+Math.PI/2}},str:false})}
 const D={rails:[],lamps:[],trees:[],gant:[],bridges:[]};const wet=(x,y)=>R&&y>R.y0-6&&y<R.y1+6;
 const nearCon=(x,y,m)=>{for(const k of H.con){if(k.x0===k.x1){if(Math.abs(x-k.x0)<k.w/2+m&&y>=Math.min(k.y0,k.y1)-m&&y<=Math.max(k.y0,k.y1)+m)return true}else if(Math.abs(y-k.y0)<k.w/2+m&&x>=Math.min(k.x0,k.x1)-m&&x<=Math.max(k.x0,k.x1)+m)return true}return false};
 const NAMES=['SENTRUM','HAVNA','INDUSTRIOMRÅDET','ELVA','BOLIGFELTET','SKOGEN','GÅRDEN','STÅLVERKET'];let gi=0,li=0;
 for(const P of pieces){const step=6,n=Math.floor(P.l/step);
  for(let q=0;q<n;q++){const p0=P.at(q*step),p1=P.at((q+1)*step),nx=-Math.sin(p0.a),ny=Math.cos(p0.a);
   for(const sd of[-1,1]){const o=hw+1.1,x0=p0.x+nx*o*sd,y0=p0.y+ny*o*sd,x1=p1.x-Math.sin(p1.a)*o*sd,y1=p1.y+Math.cos(p1.a)*o*sd,mx=(x0+x1)/2,my=(y0+y1)/2;
    const out=Math.hypot(mx-cx,my-cy)>Math.hypot(p0.x-cx,p0.y-cy);if(wet(mx,my))continue;if(!out&&nearCon(mx,my,2.5))continue;
    D.rails.push({x0,y0,x1,y1,a:p0.a,out})}}
  // lyktestolper vekselvis på hver side (34 m), arm inn over veien
  for(let u=17;u<P.l-5;u+=34){const p=P.at(u),nx=-Math.sin(p.a),ny=Math.cos(p.a),sd=(li++%2)?1:-1,o=hw+2.0,bx=p.x+nx*o*sd,by=p.y+ny*o*sd;if(wet(bx,by)||nearCon(bx,by,3))continue;
   D.lamps.push({x:bx,y:by,hx:p.x+nx*(hw-2.4)*sd,hy:p.y+ny*(hw-2.4)*sd})}
  if(P.str){// skiltportaler på 1/4 og 3/4, gangbro midt på
   for(const f of[.25,.75]){const p=P.at(P.l*f);if(wet(p.x,p.y))continue;D.gant.push({x:p.x,y:p.y,a:p.a,txt:NAMES[gi++%NAMES.length]})}
   const p=P.at(P.l*.5);if(!wet(p.x,p.y))D.bridges.push({x:p.x,y:p.y,a:p.a})}
  // trær utenfor autovernet: ytre side 14–45 m ut, indre side 14–28 m inn (ikke på tilkoblinger eller i elva)
  for(let u=4;u<P.l;u+=9+rg()*8){const p=P.at(u),nx=-Math.sin(p.a),ny=Math.cos(p.a);for(const sd of[-1,1]){if(rg()<.35)continue;const o=hw+12+rg()*24,x=p.x+nx*o*sd,y=p.y+ny*o*sd;
    const out=Math.hypot(x-cx,y-cy)>Math.hypot(p.x-cx,p.y-cy);if(!out&&o>hw+24)continue;if(x>-8&&x<S+8&&y>-8&&y<S+8)continue;if(wet(x,y)||nearCon(x,y,6)||W.onHighway(x,y))continue;
    if(x<H.a-H.w-62||x>H.b+H.w+62||y<H.a-H.w-62||y>H.b+H.w+62)continue;D.trees.push({x,y,r:2+rg()*1.6,h:4.5+rg()*2.5,c:rg()<.5?'#2f5a2e':'#3b6b34'})}}}
 W.hwLamps=true;return D};
W.hwDecoTrack=function(D){const T=W.track,key=T||null;if(D._key===key)return;D._key=key;for(const r of D.rails)r.skip=false;for(const t of D.trees)t.skip=false;for(const g of D.gant)g.skip=false;if(!T||!T.line)return;
 const L=T.line,G=new Map(),cell=8;for(const p of L){const k=Math.floor(p.x/cell)*100000+Math.floor(p.y/cell);let b=G.get(k);if(!b)G.set(k,b=[]);b.push(p)}
 const near=(x,y,r,fn)=>{for(let i=Math.floor((x-r)/cell);i<=Math.floor((x+r)/cell);i++)for(let j=Math.floor((y-r)/cell);j<=Math.floor((y+r)/cell);j++){const b=G.get(i*100000+j);if(b)for(const p of b)if((p.x-x)**2+(p.y-y)**2<r*r&&fn(p))return true}return false};
 for(const r of D.rails){const mx=(r.x0+r.x1)/2,my=(r.y0+r.y1)/2;r.skip=near(mx,my,(T.line[0].w||12)/2+2,p=>Math.abs(Math.sin(p.a-r.a))>.22)}
 for(const t of D.trees)t.skip=near(t.x,t.y,t.r+9,()=>true);
 const gates=[T.start,T.finish].concat(T.banners||[]).filter(Boolean);for(const g of D.gant)g.skip=gates.some(q=>Math.hypot(q.x-g.x,q.y-g.y)<30)};
W.drawHighwayHigh=function(c){const H=W.highway;if(!H)return;const v=W.cam.view;if(v.x0>-6&&v.x1<W.SIZE+6&&v.y0>-6&&v.y1<W.SIZE+6)return;
 const D=W.hwDeco||(W.hwDeco=W.hwDecoBuild());if(!D)return;W.hwDecoTrack(D);const hw=H.w/2,pad=10,inV=(x,y,m)=>x>v.x0-m&&x<v.x1+m&&y>v.y0-m&&y<v.y1+m,P=W.persp,night=1-W.daylight();
 // trær (skygge-ellipse på bakken, to kroner i høyden)
 for(const t of D.trees){if(t.skip||!inV(t.x,t.y,pad))continue;const p=P(t.x,t.y,t.h),q=P(t.x,t.y,t.h*.75);c.fillStyle='rgba(0,0,0,.22)';c.beginPath();c.arc(t.x+.8,t.y+.8,t.r*.9,0,7);c.fill();
  c.fillStyle=t.c;c.beginPath();c.arc(q.x,q.y,t.r,0,7);c.fill();c.fillStyle=t.c==='#2f5a2e'?'#46803f':'#56904a';c.beginPath();c.arc(p.x-t.r*.2,p.y-t.r*.2,t.r*.62,0,7);c.fill()}
 // autovern: stolper og skinne
 c.lineCap='butt';c.strokeStyle='#9aa0a8';c.lineWidth=.24;c.beginPath();let any=false;
 for(const r of D.rails){if(r.skip||!inV(r.x0,r.y0,pad))continue;any=true;const t=P(r.x0,r.y0,.75);c.moveTo(r.x0,r.y0);c.lineTo(t.x,t.y)}if(any)c.stroke();
 if(any){c.strokeStyle='#c9ccd2';c.lineWidth=.3;c.beginPath();for(const r of D.rails){if(r.skip||!inV(r.x0,r.y0,pad))continue;const a=P(r.x0,r.y0,.75),b=P(r.x1,r.y1,.75);c.moveTo(a.x,a.y);c.lineTo(b.x,b.y)}c.stroke()}
 // lyktestolper
 c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=.3;c.beginPath();for(const l of D.lamps){if(!inV(l.x,l.y,14))continue;c.moveTo(l.x+.3,l.y+.3);c.lineTo(l.x+2.6,l.y+2.6)}c.stroke();
 c.strokeStyle='#a3aab4';c.lineWidth=.32;c.beginPath();const heads=[];for(const l of D.lamps){if(!inV(l.x,l.y,14))continue;const t=P(l.x,l.y,8.5),h=P(l.hx,l.hy,8.5);c.moveTo(l.x,l.y);c.lineTo(t.x,t.y);c.lineTo(h.x,h.y);heads.push([h,l])}c.stroke();
 for(const [h,l] of heads){c.fillStyle='#2b2f36';c.fillRect(h.x-.75,h.y-.4,1.5,.8);c.fillStyle=night>.25?'#fff3cf':'#e8ebef';c.fillRect(h.x-.6,h.y-.28,1.2,.56);if(night>.25)W.light(l.hx,l.hy,16,'#ffd9a8',.55*night)}
 // gangbroer (dekke i 6 m høyde, trapperamper i hver ende)
 for(const b of D.bridges){if(!inV(b.x,b.y,30))continue;const nx=-Math.sin(b.a),ny=Math.cos(b.a),tx=Math.cos(b.a),ty=Math.sin(b.a),half=hw+5,w2=1.6,hgt=6;
  const Q=(o,t,h)=>P(b.x+nx*o+tx*t,b.y+ny*o+ty*t,h);
  for(const sd of[-1,1]){const a=Q(sd*half,-w2,hgt),bb=Q(sd*half,w2,hgt),e1=Q(sd*(half+12),w2,0),e0=Q(sd*(half+12),-w2,0);c.fillStyle='#7d7a73';c.beginPath();c.moveTo(a.x,a.y);c.lineTo(bb.x,bb.y);c.lineTo(e1.x,e1.y);c.lineTo(e0.x,e0.y);c.closePath();c.fill();
   const p0=Q(sd*(half-1),0,0),p1=Q(sd*(half-1),0,hgt);c.strokeStyle='#5f5c56';c.lineWidth=.8;c.beginPath();c.moveTo(p0.x,p0.y);c.lineTo(p1.x,p1.y);c.stroke()}
  const a0=Q(-half,-w2,hgt),a1=Q(half,-w2,hgt),b1=Q(half,w2,hgt),b0=Q(-half,w2,hgt),s0=Q(-half,w2,hgt-.9),s1=Q(half,w2,hgt-.9);
  c.fillStyle='#5f5c56';c.beginPath();c.moveTo(b0.x,b0.y);c.lineTo(b1.x,b1.y);c.lineTo(s1.x,s1.y);c.lineTo(s0.x,s0.y);c.closePath();c.fill();
  c.fillStyle='#a6a39b';c.beginPath();c.moveTo(a0.x,a0.y);c.lineTo(a1.x,a1.y);c.lineTo(b1.x,b1.y);c.lineTo(b0.x,b0.y);c.closePath();c.fill();
  const r0=Q(-half,-w2,hgt+1),r1=Q(half,-w2,hgt+1),r2=Q(half,w2,hgt+1),r3=Q(-half,w2,hgt+1);c.strokeStyle='#e2e0da';c.lineWidth=.14;c.beginPath();c.moveTo(r0.x,r0.y);c.lineTo(r1.x,r1.y);c.moveTo(r3.x,r3.y);c.lineTo(r2.x,r2.y);c.stroke();
  if(night>.25)W.light(b.x,b.y,10,'#cfe2ff',.35*night)}
 // skiltportaler (grønne skilt med hvit tekst)
 for(const g of D.gant){if(g.skip||!inV(g.x,g.y,20))continue;const nx=-Math.sin(g.a),ny=Math.cos(g.a),o=hw+1.6,ax=g.x+nx*o,ay=g.y+ny*o,bx=g.x-nx*o,by=g.y-ny*o,ta=P(ax,ay,7),tb=P(bx,by,7);
  c.strokeStyle='#4a4e56';c.lineWidth=.35;c.beginPath();c.moveTo(ax,ay);c.lineTo(ta.x,ta.y);c.moveTo(bx,by);c.lineTo(tb.x,tb.y);c.stroke();
  // skiltet sett ovenfra: grønn tavle (1,8 m dyp) i 7 m høyde med teksten på tvers av veien
  const tx=Math.cos(g.a),ty=Math.sin(g.a),Q=(o,t)=>P(g.x+nx*o+tx*t,g.y+ny*o+ty*t,7),c0=Q(hw-.6,-.9),c1=Q(-(hw-.6),-.9),c2=Q(-(hw-.6),.9),c3=Q(hw-.6,.9);
  c.fillStyle='rgba(0,0,0,.25)';c.fillRect(g.x-tx*.9+1.2-hw*Math.abs(nx),g.y-ty*.9+1.2-hw*Math.abs(ny),Math.abs(nx)*2*hw+Math.abs(tx)*1.8,Math.abs(ny)*2*hw+Math.abs(ty)*1.8);
  c.fillStyle='#1f6a3e';c.beginPath();c.moveTo(c0.x,c0.y);c.lineTo(c1.x,c1.y);c.lineTo(c2.x,c2.y);c.lineTo(c3.x,c3.y);c.closePath();c.fill();c.strokeStyle='#e8efe8';c.lineWidth=.14;c.stroke();
  const mx=(c0.x+c1.x+c2.x+c3.x)/4,my=(c0.y+c1.y+c2.y+c3.y)/4,len=Math.hypot(c1.x-c0.x,c1.y-c0.y),ang=Math.atan2(c1.y-c0.y,c1.x-c0.x);
  c.save();c.translate(mx,my);{const as=ang+(W.cam.r||0);c.rotate(ang+(Math.cos(as)<-1e-3||(Math.abs(Math.cos(as))<1e-3&&Math.sin(as)<0)?Math.PI:0))}c.fillStyle='#ffffff';c.font='800 1.15px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(g.txt,0,.05,len*.9);c.restore()}};
/* Murer: steinmurer rundt gårder, betongmurer rundt industri, lave murer rundt parker. Spots {type:'mur',x0,y0,x1,y1,mat,h}. */
W.buildWalls=function(){for(const k of W.blocks){const mat=k.d==='industry'?'betong':k.d==='farm'?'stein':k.d==='park'?'tegl':null;if(!mat)continue;const o=.4,x0=k.ix0+o,y0=k.iy0+o,x1=k.ix1-o,y1=k.iy1-o,h=mat==='betong'?2.6:mat==='stein'?1.2:1,g=8;
  const seg=(ax,ay,bx,by)=>W.propSpots.push({type:'mur',x0:ax,y0:ay,x1:bx,y1:by,mat,h,thick:mat==='betong'?.5:.7});
  const mx=(x0+x1)/2,my=(y0+y1)/2;seg(x0,y0,mx-g/2,y0);seg(mx+g/2,y0,x1,y0);seg(x0,y1,mx-g/2,y1);seg(mx+g/2,y1,x1,y1);seg(x0,y0,x0,my-g/2);seg(x0,my+g/2,x0,y1);seg(x1,y0,x1,my-g/2);seg(x1,my+g/2,x1,y1)}};
/* Underlag: 'water' | 'bridge' | 'road' | 'sidewalk' | 'grass' | 'lot'. Moduler kan legge til egne lag (krater osv.) via W.groundHooks. */
W.groundHooks=[];
// broene: motorveien og løpsbanens egne biter over elva utenfor byen er bro, ikke vann
W.groundHooks.push((x,y)=>{const R=W.river;if(!R||y<=R.y0||y>=R.y1||(x>-5&&x<W.SIZE+5))return null;if(W.onHighway(x,y)||(W.trackRoad&&W.trackRoad(x,y)))return 'bridge';return null});
W.groundAt=function(x,y){for(const h of W.groundHooks){const g=h(x,y);if(g)return g}const R=W.river;if(R&&y>R.y0&&y<R.y1){for(const b of W.bridges){if(x>b.x0&&x<b.x1){for(const s of b.secs)if(y>=s.y0&&y<=s.y1)return s.broken?'water':'bridge'}}return 'water'}
 const k=W.blockAt(x,y);if(!k)return 'road';if(x<k.x0||x>k.x1||y<k.y0||y>k.y1)return 'road';if(x<k.ix0||x>k.ix1||y<k.iy0||y>k.iy1)return 'sidewalk';return k.d==='res'||k.d==='park'||k.d==='forest'||k.d==='farm'?'grass':'lot'};
W.blockedEdges=new Set();W.blockEdge=(a,b)=>{W.blockedEdges.add(a+'-'+b);W.blockedEdges.add(b+'-'+a)};
W.drawRiver=function(c){const R=W.river,v=W.cam.view;if(!R||R.y1<v.y0||R.y0>v.y1)return;const x0=Math.max(v.x0,-(W.WALL||60)),x1=Math.min(v.x1,W.SIZE+(W.WALL||60));
 const g=c.createLinearGradient(0,R.y0,0,R.y1);g.addColorStop(0,'#1d4a63');g.addColorStop(.5,'#235a78');g.addColorStop(1,'#1d4a63');c.fillStyle=g;c.fillRect(x0,R.y0,x1-x0,R.y1-R.y0);
 c.strokeStyle='rgba(180,220,255,.18)';c.lineWidth=.25;const t=W.t;for(let k=0;k<9;k++){const yy=R.y0+4+k*(R.y1-R.y0-8)/8;c.beginPath();for(let x=Math.floor(x0/6)*6;x<x1;x+=6){const ph=Math.sin(x*.13+t*1.2+k)*0.6;c.moveTo(x+((t*1.5+k*3)%6),yy+ph);c.lineTo(x+2.5+((t*1.5+k*3)%6),yy+ph)}c.stroke()}
 c.fillStyle='#6d6a64';c.fillRect(x0,R.y0-.6,x1-x0,.6);c.fillRect(x0,R.y1,x1-x0,.6);
 for(const b of W.bridges){if(b.x1<v.x0||b.x0>v.x1)continue;c.fillStyle='rgba(0,0,0,.28)';c.fillRect(b.x0+1.2,b.y0,b.x1-b.x0,b.y1-b.y0);
  for(const s of b.secs){if(s.broken){c.fillStyle='#4a4844';c.beginPath();for(let k=0;k<=8;k++){const xx=b.x0+(b.x1-b.x0)*k/8;c.lineTo(xx,s.y0+((k*37+b.i*11)%5)*.35)}c.lineTo(b.x1,s.y0);c.closePath();c.fill();c.beginPath();for(let k=0;k<=8;k++){const xx=b.x0+(b.x1-b.x0)*k/8;c.lineTo(xx,s.y1-((k*53+b.i*7)%5)*.35)}c.lineTo(b.x1,s.y1);c.closePath();c.fill();
    c.strokeStyle='#8a7a6a';c.lineWidth=.12;for(let k=0;k<7;k++){const xx=b.x0+1+k*(b.x1-b.x0-2)/6;c.beginPath();c.moveTo(xx,s.y0);c.lineTo(xx+.4,s.y0+1.4);c.moveTo(xx,s.y1);c.lineTo(xx-.3,s.y1-1.3);c.stroke()}continue}
   const dk=1-.35*(1-s.hp/s.maxhp);c.fillStyle=W.shade('#8d8b86',dk);c.fillRect(b.x0,s.y0,b.x1-b.x0,s.y1-s.y0+.02);c.fillStyle=W.shade('#34373d',dk);c.fillRect(b.x0+W.SW,s.y0,W.RW,s.y1-s.y0+.02);
   c.fillStyle='rgba(240,220,120,.75)';for(let yy=s.y0;yy<s.y1;yy+=6)c.fillRect(b.x-.09,yy,.18,3);
   if(s.crack>0){c.strokeStyle='rgba(20,20,20,.7)';c.lineWidth=.15;c.beginPath();for(let k=0;k<s.crack*6;k++){const xx=b.x0+((k*41+b.i*13)%16),yy=s.y0+((k*29)%10);c.moveTo(xx,yy);c.lineTo(xx+1.5,yy+1.1);c.lineTo(xx+2.2,yy+.3)}c.stroke()}
   c.fillStyle='#bdb8ae';c.fillRect(b.x0-.25,s.y0,.35,s.y1-s.y0);c.fillRect(b.x1-.1,s.y0,.35,s.y1-s.y0)}}};
W.addBuilding=function(type,x,y,w,h,blk){const T=W.BT[type],b={kind:'building',type,T,name:T.n,x:x+w/2,y:y+h/2,w,h,x0:x,y0:y,x1:x+w,y1:y+h,hgt:E.lerp(T.h[0],T.h[1],W.rng()),blk,id:W.buildings.length,
  hp:1,maxhp:w*h*(T.weak?.3:4),burning:0,ruined:false,round:!!T.round,res:Math.round(T.res*(w*h)/(type==='blokk'?400:150)),work:T.work,inv:{},seed:W.rng()};
 if(type==='hus'||type==='gard')b.res=T.res;b.hpMax=b.maxhp;b.hp=b.maxhp;
 const sides=[{s:'n',d:y-blk.iy0},{s:'s',d:blk.iy1-(y+h)},{s:'w',d:x-blk.ix0},{s:'e',d:blk.ix1-(x+w)}];sides.sort((a,c)=>a.d-c.d);b.face=sides[0].s;
 const sw=W.SW/2,cx=x+w/2,cy=y+h/2;
 b.door={n:{x:cx,y:blk.y0+sw},s:{x:cx,y:blk.y1-sw},w:{x:blk.x0+sw,y:cy},e:{x:blk.x1-sw,y:cy}}[b.face];
 const off=W.RW/2-W.LANE*.5;b.dock={n:{x:cx,y:blk.y0-1.6,a:Math.PI},s:{x:cx,y:blk.y1+1.6,a:0},w:{x:blk.x0-1.6,y:cy,a:-Math.PI/2},e:{x:blk.x1+1.6,y:cy,a:Math.PI/2}}[b.face];
 W.buildings.push(b);return b};
W.fillBlock=function(k){const R=W.rng,iw=k.ix1-k.ix0,ih=k.iy1-k.iy0,X=k.ix0,Y=k.iy0,add=(t,x,y,w,h)=>W.addBuilding(t,X+x,Y+y,w,h,k),spot=(t,x,y,o)=>W.propSpots.push(Object.assign({type:t,x,y},o||{}));
 // lyktestolper og trær langs fortau
 const sw=W.SW;for(let s=8;s<k.x1-k.x0-4;s+=18){spot('lykt',k.x0+s,k.y0+.6);spot('lykt',k.x0+s,k.y1-.6)}for(let s=8;s<k.y1-k.y0-4;s+=18){spot('lykt',k.x0+.6,k.y0+s);spot('lykt',k.x1-.6,k.y0+s)}
 if(k.d==='res'&&!k.special){for(let s=17;s<k.x1-k.x0-4;s+=18){spot('tre',k.x0+s,k.y0+1.5,{small:true});spot('tre',k.x0+s,k.y1-1.5,{small:true})}}
 spot('hydrant',k.x0+3.5,k.y0+1.2);spot('benk',k.x1-12,k.y1-1.2);spot('soppel',k.x1-3.5,k.y0+1.2);if(R()<.5)spot('postkasse',k.x0+25,k.y1-1);
 if(k.d==='river'){for(let s2=10;s2<k.x1-k.x0-6;s2+=24){spot('benk',k.x0+s2,k.y0+1.4);spot('benk',k.x0+s2+8,k.y1-1.4)}return}
 const sp=k.special;
 if(sp==='bensin'){add('bensin',iw-22,ih-16,18,12);for(let i=0;i<3;i++)spot('pumpe',X+10+i*8,Y+18,{station:true});spot('kalesje',X+18,Y+18,{w:30,h:12});spot('tonne',X+3,Y+3);return}
 if(sp==='sykehus'){add('sykehus',4,4,iw-8,ih*.6);spot('ambulanseplass',X+iw/2,Y+ih-8);return}
 if(sp==='politi'||sp==='brann'){add(sp,6,6,iw-12,ih*.55);spot('garasje',X+iw/2,Y+ih-8);add('skur',iw-14,ih-12,10,8);return}
 if(sp==='stalverk'){add('stalverk',2,2,iw-4,ih*.55);add('skur',4,ih-12,10,8);for(let i=0;i<5;i++)spot('tonne',X+18+i*3.2,Y+ih-6,{explosive:true});spot('skrap',X+iw-16,Y+ih-10,{w:22,h:14});return}
 if(sp==='raffineri'){add('raffineri',2,2,iw*.45,ih*.5);/* tankene holdes innenfor kvartalet (før: den andre kolonnen sto ute i veien på østkanten) */const r=9,r2=Math.min(4.5,(iw-iw*.5-r*2-3)/2);for(let a=0;a<2;a++)for(let b2=0;b2<2;b2++){const rr=a?r2:r;add('tank',a?iw-rr*2-1:iw*.5,4+b2*(r*2+4)+(a?r-rr:0),rr*2,rr*2)}for(let i=0;i<6;i++)spot('tonne',X+6+i*2.5,Y+ih-5,{explosive:true});return}
 if(sp==='kraftverk'){add('kraftverk',3,3,iw*.6,ih*.6);add('tank',iw*.66,ih*.1,16,16);spot('trafo',X+iw*.3,Y+ih-10);return}
 if(sp==='gruve'){add('gruve',4,4,iw*.4,ih*.35);spot('malmhaug',X+iw*.7,Y+ih*.6,{w:20,h:18});add('skur',6,ih-12,10,8);return}
 if(sp==='lager'){add('lager',3,3,iw-6,ih*.45);for(let i=0;i<4;i++)spot('container',X+6+i*12,Y+ih-10,{w:10,h:4});return}
 if(sp){add(sp,4,4,iw-8,ih*.55);for(let i=0;i<4;i++)spot('pall',X+8+i*7,Y+ih-6);for(let i=0;i<3;i++)spot('tonne',X+iw-8-i*3,Y+ih-6,{explosive:R()<.5});return}
 if(k.d==='farm'){if((k.bx+k.by)%2===0){add('gard',4,4,16,12);add('laave',24,4,22,14);spot('aker',X+4,Y+22,{w:iw-8,h:ih-26});}else spot('aker',X+3,Y+3,{w:iw-6,h:ih-6});for(let i=0;i<5;i++)spot('dyr_ku',X+R()*iw,Y+20+R()*(ih-22));return}
 if(k.d==='forest'){for(let i=0;i<46;i++)spot('tre',X+R()*iw,Y+R()*ih);if(k.by===8)spot('elg',X+iw/2,Y+ih/2);add('skur',iw/2-4,ih/2-3,8,6);return}
 if(k.d==='park'){spot('dam',X+iw*.55,Y+ih*.5,{r:9});for(let i=0;i<18;i++){const x=R()*iw,y=R()*ih;if(Math.hypot(x-iw*.55,y-ih*.5)>13)spot('tre',X+x,Y+y)}for(let i=0;i<5;i++)spot('benk',X+5+R()*(iw-10),Y+5+R()*(ih-10));spot('fugler',X+iw*.3,Y+ih*.3);return}
 if(k.d==='downtown'){const m=W.pick([['kontor','butikk','kafe','kontor'],['bank','kontor','varehus','kafe'],['kontor','kontor','butikk','kafe']]);const q=[[2,2],[iw/2+1,2],[2,ih/2+1],[iw/2+1,ih/2+1]];
  q.forEach((p,i)=>add(m[i],p[0],p[1],iw/2-3,ih/2-3));return}
 // bolig
 const corner=W.rng()<.35,q=[[2,2],[iw/2+1,2],[2,ih/2+1],[iw/2+1,ih/2+1]];
 q.forEach((p,i)=>{if(corner&&i===0){add(W.rng()<.6?'butikk':'kafe',p[0],p[1],iw/2-3,ih/2-6);return}
  if(W.rng()<.35)add('blokk',p[0]+1,p[1]+1,iw/2-5,ih/2-5);else{add('hus',p[0]+3,p[1]+3,13,11);spot('tre',X+p[0]+20,Y+p[1]+20,{small:true});if(W.rng()<.5)spot('gjerde',X+p[0]+1,Y+p[1]+ih/2-4,{w:iw/2-3,h:.3})}})};

/* ---------- veinett og ruter for kjøretøy ---------- */
W.nodeAt=(x,y)=>{const i=Math.round(x/W.B),j=Math.round(y/W.B);return W.nodes[E.clamp(j,0,W.N)*(W.N+1)+E.clamp(i,0,W.N)]};
W.nearestRoad=function(x,y){const B=W.B,gx=Math.round(x/B)*B,gy=Math.round(y/B)*B,dx=Math.abs(x-gx),dy=Math.abs(y-gy);
 if(dx<dy){const yy=E.clamp(y,0,W.SIZE);return{x:gx,y:yy,axis:'ns',a:W.nodeAt(gx,Math.floor(yy/B)*B),b:W.nodeAt(gx,Math.min(W.N,Math.floor(yy/B)+1)*B)}}
 const xx=E.clamp(x,0,W.SIZE);return{x:xx,y:gy,axis:'ew',a:W.nodeAt(Math.floor(xx/B)*B,gy),b:W.nodeAt(Math.min(W.N,Math.floor(xx/B)+1)*B,gy)}};
W.astar=function(start,goal){const N=W.nodes,open=[start],came={},g={},f={};g[start]=0;f[start]=0;const h=(a)=>Math.abs(N[a].x-N[goal].x)+Math.abs(N[a].y-N[goal].y);
 while(open.length){let bi=0;for(let i=1;i<open.length;i++)if(f[open[i]]<f[open[bi]])bi=i;const cur=open.splice(bi,1)[0];if(cur===goal){const p=[cur];let c=cur;while(came[c]!=null){c=came[c];p.unshift(c)}return p}
  for(const nb of N[cur].nb){if(W.blockedEdges.has(cur+'-'+nb))continue;const tg=g[cur]+W.B+(W.rng()*6);if(g[nb]==null||tg<g[nb]){came[nb]=cur;g[nb]=tg;f[nb]=tg+h(nb);if(!open.includes(nb))open.push(nb)}}}return[start]};
/* Rute for kjøretøy i høyre fil. Returnerer liste med punkter {x,y,node?,stop?}. 'stop' = nodeindeks ved stopplinje. */
W.roadRoute=function(x0,y0,x1,y1){const s=W.nearestRoad(x0,y0),e=W.nearestRoad(x1,y1);const da=W.dist(x0,y0,s.a.x,s.a.y),db=W.dist(x0,y0,s.b.x,s.b.y);
 // velg startnode i kjøreretning: noden vi er nærmest å kjøre mot (best av begge)
 let best=null;for(const sn of[s.a,s.b])for(const en of[e.a,e.b]){const p=W.astar(sn.id,en.id),L=p.length+(sn===s.a?da:db)/W.B*.5+W.dist(en.x,en.y,x1,y1)/W.B*.5;if(!best||L<best.L)best={p,L}}
 const nodes=best.p,pts=[],off=W.LANE,inset=W.RW/2+1.2;
 const seg=(ax,ay,bx,by,stopNode)=>{const dx=bx-ax,dy=by-ay,l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l,rx=-uy,ry=ux;pts.push({x:ax+ux*inset+rx*off,y:ay+uy*inset+ry*off});pts.push({x:bx-ux*inset+rx*off,y:by-uy*inset+ry*off,stop:stopNode})};
 pts.push({x:x0,y:y0});
 for(let i=0;i<nodes.length-1;i++){const a=W.nodes[nodes[i]],b=W.nodes[nodes[i+1]];seg(a.x,a.y,b.x,b.y,b.signal?b.id:null)}
 const last=W.nodes[nodes[nodes.length-1]];const dx=x1-last.x,dy=y1-last.y,l=Math.hypot(dx,dy)||1;if(l>W.RW){const ux=dx/l,uy=dy/l;pts.push({x:last.x+ux*(W.RW/2+1.2)-uy*off,y:last.y+uy*(W.RW/2+1.2)+ux*off})}
 pts.push({x:x1,y:y1,end:true});return{nodes,pts}};
/* Trafikklys: 'g','y','r' for trafikk som kommer langs 'axis' ('ns' eller 'ew') inn i node */
W.signal=function(nodeId,axis){const n=W.nodes[nodeId];if(!n||!n.signal)return 'g';const cyc=32,t=(W.t+n.phase)%cyc,ns=t<12?'g':t<15?'y':'r',ew=t<16||t>=31?'r':t<28?'g':'y';return axis==='ns'?ns:ew};
W.pedSignal=function(nodeId,roadAxis){return W.signal(nodeId,roadAxis)==='r'&&W.signal(nodeId,roadAxis==='ns'?'ew':'ns')!=='g'?'walk':(W.signal(nodeId,roadAxis)==='r'?'walk':'wait')};

/* ---------- fortau og gangruter ---------- */
W.buildSidewalkGraph=function(){const sw=W.SW/2;W.sw={nodes:[],adj:[]};const S=W.sw;
 const add=(x,y,blk,c)=>{S.nodes.push({x,y,blk,c,id:S.nodes.length});S.adj.push([]);return S.nodes.length-1};
 const link=(a,b,cross)=>{S.adj[a].push({to:b,cross});S.adj[b].push({to:a,cross})};
 for(const k of W.blocks){k.sw=[add(k.x0+sw,k.y0+sw,k,'nw'),add(k.x1-sw,k.y0+sw,k,'ne'),add(k.x1-sw,k.y1-sw,k,'se'),add(k.x0+sw,k.y1-sw,k,'sw')];link(k.sw[0],k.sw[1]);link(k.sw[1],k.sw[2]);link(k.sw[2],k.sw[3]);link(k.sw[3],k.sw[0])}
 const bk=(bx,by)=>W.blocks.find(b=>b.bx===bx&&b.by===by);
 for(const k of W.blocks){const e=bk(k.bx+1,k.by),s=bk(k.bx,k.by+1);
  if(e){const n=W.nodeAt((k.bx+1)*W.B,k.by*W.B),m=W.nodeAt((k.bx+1)*W.B,(k.by+1)*W.B);link(k.sw[1],e.sw[0],{node:n.id,axis:'ns'});link(k.sw[2],e.sw[3],{node:m.id,axis:'ns'})}
  if(s){const n=W.nodeAt(k.bx*W.B,(k.by+1)*W.B),m=W.nodeAt((k.bx+1)*W.B,(k.by+1)*W.B);link(k.sw[3],s.sw[0],{node:n.id,axis:'ew'});link(k.sw[2],s.sw[1],{node:m.id,axis:'ew'})}}};
W.blockAt=(x,y)=>{const bx=Math.floor(x/W.B),by=Math.floor(y/W.B);return W.blocks.find(b=>b.bx===bx&&b.by===by)||null};
W.projSidewalk=function(x,y){let k=W.blockAt(x,y);if(!k){const nb=W.nearestRoad(x,y);k=W.blockAt(E.clamp(nb.x,1,W.SIZE-1)+.1,E.clamp(nb.y,1,W.SIZE-1)+.1)||W.blocks[0]}
 const sw=W.SW/2,ax0=k.x0+sw,ay0=k.y0+sw,ax1=k.x1-sw,ay1=k.y1-sw,cx=E.clamp(x,ax0,ax1),cy=E.clamp(y,ay0,ay1),d=[Math.abs(cy-ay0),Math.abs(ay1-cy),Math.abs(cx-ax0),Math.abs(ax1-cx)],m=Math.min(...d);
 let p;if(m===d[0])p={x:cx,y:ay0,side:0};else if(m===d[1])p={x:cx,y:ay1,side:2};else if(m===d[2])p={x:ax0,y:cy,side:3};else p={x:ax1,y:cy,side:1};p.blk=k;
 const ends=[[0,1],[1,2],[2,3],[3,0]][p.side];p.ends=[k.sw[ends[0]],k.sw[ends[1]]];return p};
/* Gangrute: punkter {x,y,cross?:{node,axis}} – 'cross' på punktet der man skal krysse veien (vent på W.pedSignal). */
W.walkRoute=function(x0,y0,x1,y1){const S=W.sw,a=W.projSidewalk(x0,y0),b=W.projSidewalk(x1,y1),pts=[{x:x0,y:y0},{x:a.x,y:a.y}];
 if(a.blk===b.blk){const per=(p)=>{const k=p.blk;return p.side===0?p.x-k.x0:p.side===1?(k.x1-k.x0)+(p.y-k.y0):p.side===2?(k.x1-k.x0)+(k.y1-k.y0)+(k.x1-p.x):2*(k.x1-k.x0)+(k.y1-k.y0)+(k.y1-p.y)};
  const P=2*((a.blk.x1-a.blk.x0)+(a.blk.y1-a.blk.y0)),pa=per(a),pb=per(b),fw=((pb-pa)+P)%P,dir=fw<P/2?1:-1;let side=a.side;const cs=[[0,1],[1,2],[2,3],[3,0]];
  for(let g=0;g<4&&side!==b.side;g++){const corner=dir>0?cs[side][1]:cs[side][0];const n=S.nodes[a.blk.sw[corner]];pts.push({x:n.x,y:n.y});side=(side+dir+4)%4}
  pts.push({x:b.x,y:b.y},{x:x1,y:y1});return pts}
 const start=-1,goalSet=new Set(b.ends),dist=new Map(),prev=new Map(),pq=[];
 for(const e of a.ends){const n=S.nodes[e],d=W.dist(a.x,a.y,n.x,n.y);dist.set(e,d);prev.set(e,{from:start});pq.push(e)}
 let goal=null;while(pq.length){let bi=0;for(let i=1;i<pq.length;i++)if(dist.get(pq[i])+W.dist(S.nodes[pq[i]].x,S.nodes[pq[i]].y,b.x,b.y)<dist.get(pq[bi])+W.dist(S.nodes[pq[bi]].x,S.nodes[pq[bi]].y,b.x,b.y))bi=i;const cur=pq.splice(bi,1)[0];if(goalSet.has(cur)){goal=cur;break}
  for(const ed of S.adj[cur]){const n=S.nodes[ed.to],nd=dist.get(cur)+W.dist(S.nodes[cur].x,S.nodes[cur].y,n.x,n.y)+(ed.cross?6:0);if(!dist.has(ed.to)||nd<dist.get(ed.to)){dist.set(ed.to,nd);prev.set(ed.to,{from:cur,cross:ed.cross});if(!pq.includes(ed.to))pq.push(ed.to)}}}
 if(goal==null){pts.push({x:x1,y:y1});return pts}
 const chain=[];let c=goal;while(c!==start&&c!=null){const pr=prev.get(c);chain.unshift({id:c,cross:pr&&pr.cross});c=pr?pr.from:start}
 for(let i=0;i<chain.length;i++){const n=S.nodes[chain[i].id],nxt=chain[i+1];pts.push({x:n.x,y:n.y,cross:nxt&&nxt.cross?nxt.cross:undefined})}
 pts.push({x:b.x,y:b.y},{x:x1,y:y1});return pts};

/* ---------- fysikk ---------- */
W.CAT={STATIC:1,CAR:2,PERSON:4,PROP:8,ANIMAL:16,DEBRIS:32,SENSOR:64};
W.buildPhysics=function(){if(W.pl){}W.pl=new PL.World({gravity:PL.Vec2(0,0)});W.contacts=[];W.killQ=[];
 W.pl.on('post-solve',(c,imp)=>{const fa=c.getFixtureA(),fb=c.getFixtureB(),A=fa.getBody().getUserData(),Bb=fb.getBody().getUserData();if(!A&&!Bb)return;
  let n=0;for(const v of imp.normalImpulses)n=Math.max(n,v);let tg=0;for(const v of imp.tangentImpulses)tg=Math.max(tg,Math.abs(v));if(n<.05&&tg<.05)return;
  const wm=c.getWorldManifold(null),p=wm&&wm.points[0]?wm.points[0]:fa.getBody().getPosition(),nn=wm?wm.normal:PL.Vec2(0,0);
  const va=fa.getBody().getLinearVelocityFromWorldPoint(p),vb=fb.getBody().getLinearVelocityFromWorldPoint(p);
  W.contacts.push({a:A,b:Bb,fa,fb,imp:n,timp:tg,x:p.x,y:p.y,nx:nn.x,ny:nn.y,rvx:va.x-vb.x,rvy:va.y-vb.y})});
 W.pl.on('begin-contact',c=>{const fa=c.getFixtureA(),fb=c.getFixtureB();if(fa.isSensor()||fb.isSensor()){W.contacts.push({sensor:true,a:fa.getBody().getUserData(),b:fb.getBody().getUserData(),fa,fb})}});
 const ground=W.pl.createBody({type:'static'}),S=W.SIZE,m=W.WALL||40;
 for(const [x,y,w,h] of[[-m,-m,S+2*m,4],[-m,S+m-4,S+2*m,4],[-m,-m,4,S+2*m],[S+m-4,-m,4,S+2*m]])ground.createFixture(PL.Box(w/2,h/2,PL.Vec2(x+w/2,y+h/2),0),{friction:.4,filterCategoryBits:W.CAT.STATIC});
 if(W.highway&&W.river){const R=W.river,H=W.highway,hl=(R.y1-R.y0)/2+.5,my=(R.y0+R.y1)/2;for(const [x,o] of[[H.a,-1],[H.b,1]])ground.createFixture(PL.Box(.18,hl,PL.Vec2(x+o*(H.w/2+1),my),0),{friction:.3,filterCategoryBits:W.CAT.STATIC})}
 for(const b of W.buildings){const body=W.pl.createBody({type:'static',position:PL.Vec2(b.x,b.y)});if(b.round)body.createFixture(PL.Circle(b.w/2),{friction:.5,filterCategoryBits:W.CAT.STATIC});else body.createFixture(PL.Box(b.w/2,b.h/2),{friction:.5,filterCategoryBits:W.CAT.STATIC});body.setUserData(b);b.body=body}};
W.remove=ent=>{if(ent&&!ent._dead){ent._dead=true;W.killQ.push(ent)}};
W.flushKills=function(){for(const e of W.killQ){if(e.body){try{W.pl.destroyBody(e.body)}catch(_){ }e.body=null}const L=e.kind==='car'?W.vehicles:e.kind==='person'?W.people:e.kind==='animal'?W.animals:e.kind==='prop'?W.props:null;if(L){const i=L.indexOf(e);if(i>=0)L.splice(i,1)}if(e.onRemoved)e.onRemoved()}W.killQ.length=0};

/* ---------- romlig hash ---------- */
W.hash=new Map();W.HC=16;
W.rebuildHash=function(){const H=W.hash;H.clear();const add=e=>{const k=Math.floor(e.x/W.HC)+','+Math.floor(e.y/W.HC);let a=H.get(k);if(!a){a=[];H.set(k,a)}a.push(e)};for(const L of[W.vehicles,W.people,W.animals,W.props])for(const e of L)if(!e._dead)add(e)};
W.near=function(x,y,r,kinds){const out=[],c0=Math.floor((x-r)/W.HC),c1=Math.floor((x+r)/W.HC),r0=Math.floor((y-r)/W.HC),r1=Math.floor((y+r)/W.HC);
 for(let i=c0;i<=c1;i++)for(let j=r0;j<=r1;j++){const a=W.hash.get(i+','+j);if(!a)continue;for(const e of a){if(kinds&&!kinds.includes(e.kind))continue;if((e.x-x)**2+(e.y-y)**2<=r*r)out.push(e)}}return out};
W.buildingAt=function(x,y,pad){pad=pad||0;for(const b of W.buildings){if(b.round){if(W.dist(x,y,b.x,b.y)<b.w/2+pad)return b}else if(x>b.x0-pad&&x<b.x1+pad&&y>b.y0-pad&&y<b.y1+pad)return b}return null};
W.buildingsNear=(x,y,r)=>W.buildings.filter(b=>Math.abs(b.x-x)<r+b.w/2&&Math.abs(b.y-y)<r+b.h/2);

/* ---------- standard-API (overstyres av moduler) ---------- */
W.fx={explosion(){},fire(){},smoke(){},sparks(){},debris(){},glass(){},water(){},dust(){},skid(){},scorch(){},oil(){},exhaust(){}};
W.sfx={crash(){},explosion(){},glass(){},horn(){},scrape(){},siren(){},play(){},engine(){return{set(){},stop(){}}}};
W.econ={buildingInfo(){return[]}};
W.explode=function(x,y,power){W.event('explosion',x,y,power*8);W.fx.explosion(x,y,power)};

/* ---------- kjerne-oppdatering ---------- */
W.reset=function(){W.t=0;W.clock=7.5;W.events=[];W.toasts=[];W.markers=[];W.vehicles=[];W.people=[];W.animals=[];W.props=[];W.player={mode:'car',veh:null,ped:null,money:800,x:0,y:0,vx:0,vy:0};W.gen();
 const k=W.blocks.find(b=>b.bx===2&&b.by===4);W.player.x=k.x1+W.RW/2-W.LANE;W.player.y=k.y0+20;W.cam.x=W.player.x;W.cam.y=W.player.y;
 W.mods.sort((a,b)=>(a.order||50)-(b.order||50));for(const m of W.mods)if(m.init)m.init();
 if(W.spawnVehicle){const v=W.spawnVehicle('personbil',W.player.x,W.player.y,Math.PI/2,{color:'#e8402a'});W.player.veh=v;W.player.mode='car';v.driver='player'}
 else{W.player.mode='debug';const b=W.pl.createBody({type:'dynamic',position:PL.Vec2(W.player.x,W.player.y),linearDamping:4});b.createFixture(PL.Circle(.8),{density:1,filterCategoryBits:W.CAT.PERSON});W.player.dbg=b}};
W.step=function(dt){W.t+=dt;W.clock=(W.clock+dt*24/W.dayLen)%24;W.lights.length=0;
 W.events=W.events.filter(e=>W.t-e.t<3);
 W.updatePlayerControl();
 for(const m of W.mods)if(m.update)m.update(dt);
 W.acc=(W.acc||0)+dt;let n=0;while(W.acc>=1/60&&n<4){W.pl.step(1/60,8,3);W.acc-=1/60;n++;
  const cs=W.contacts;W.contacts=[];for(const c of cs){for(const m of W.mods)if(m.contact)m.contact(c);if(c.a&&c.a.onContact)c.a.onContact(c,c.b,1);if(c.b&&c.b.onContact)c.b.onContact(c,c.a,-1)}
  for(const m of W.mods)if(m.postStep)m.postStep(1/60)}
 if(n>=4)W.acc=0;W.flushKills();
 for(const L of[W.vehicles,W.people,W.animals,W.props])for(const e of L)if(e.body){const p=e.body.getPosition();e.x=p.x;e.y=p.y;e.a=e.body.getAngle()}
 W.rebuildHash();
 const P=W.player;let tx,ty,vx=0,vy=0;if(P.mode==='car'&&P.veh){tx=P.veh.x;ty=P.veh.y;const v=P.veh.body.getLinearVelocity();vx=v.x;vy=v.y}else if(P.mode==='foot'&&P.ped){tx=P.ped.x;ty=P.ped.y}else if(P.dbg){const p=P.dbg.getPosition();tx=p.x;ty=p.y}else{tx=P.x;ty=P.y}
 P.x=tx;P.y=ty;P.vx=vx;P.vy=vy;
 for(const t of W.toasts)t.t+=dt;W.toasts=W.toasts.filter(t=>t.t<4)};
W.updatePlayerControl=function(){W.mergeInput();const I=W.input,P=W.player;
 if(P.mode==='car'&&P.veh){if(I.locked)P.veh.ctrl={throttle:I.throttle,brake:1,steer:0,hand:true,nitro:false};else P.veh.ctrl={throttle:I.throttle,brake:I.brake,steer:I.steer,hand:I.hand,nitro:!!I.nitro,steerA:I.steerA};if((P.veh._dead||P.veh.wrecked)&&!W.raceMode){if(W.exitVehicle)W.exitVehicle(true)}}
 else if(P.mode==='foot'&&P.ped){P.ped.ctrl={mx:I.mx,my:I.my,run:I.run}}
 else if(P.dbg){P.dbg.applyForceToCenter(PL.Vec2(I.mx*400,I.my*400),true)}
 if(I.action){I.action=false;if(W.raceMode){}else if(P.mode==='car'&&W.exitVehicle)W.exitVehicle(false);else if(P.mode==='foot'&&W.enterNearestVehicle)W.enterNearestVehicle()}
 if(I.horn&&P.mode==='car'&&P.veh){if(!P._horn){W.sfx.horn(P.veh);W.event('horn',P.veh.x,P.veh.y,25)}P._horn=true}else P._horn=false};
/* Inn/ut av kjøretøy – krever kjøretøy- og menneskemodul */
W.exitVehicle=function(forced){const P=W.player,v=P.veh;if(!v||!W.spawnPerson)return;const a=v.a||v.body.getAngle(),sx=v.x-Math.sin(a)*2.2*(1),sy=v.y+Math.cos(a)*-2.2;
 const ped=W.spawnPerson(v.x+Math.cos(a+Math.PI/2)*-2.4,v.y+Math.sin(a+Math.PI/2)*-2.4,{player:true});v.driver=null;if(v.ctrl)v.ctrl={throttle:0,brake:0,steer:0,hand:true};P.ped=ped;P.mode='foot';P.veh=null;if(!forced)W.sfx.play('door')};
W.enterNearestVehicle=function(){const P=W.player;if(!P.ped)return;let best=null,bd=4.5;for(const v of W.vehicles){if(v.wrecked)continue;const d=W.dist(P.ped.x,P.ped.y,v.x,v.y);if(d<bd){bd=d;best=v}}if(!best)return false;
 if(best.driver&&best.driver!=='player'){if(best.ejectDriver)best.ejectDriver();W.event('carjack',best.x,best.y,15)}W.remove(P.ped);P.ped=null;P.veh=best;best.driver='player';if(best.ai)best.ai=null;P.mode='car';W.sfx.play('door');return true};

/* Spilleren slås ut (påkjørt, eksplosjon osv.): fade, regning fra sykehuset, våkner ved sykehuset. */
W.playerDown=function(reason){const P=W.player;if(P.downT!=null)return;P.downT=0;P.downReason=reason||'skadet';E.slow(.3,1.2);E.flash('#ffffff',.4);W.toast('Du ble skadet ('+P.downReason+')','#ff8a8a')};
W.updateDown=function(rdt){const P=W.player;if(P.downT==null)return;P.downT+=rdt;if(P.downT>2.2){P.downT=null;const bill=Math.min(Math.round(P.money*.15)+100,Math.max(0,Math.round(P.money)));P.money-=bill;
 const h=W.buildings.find(b=>b.type==='sykehus'&&!b.ruined)||W.buildings[0];if(P.veh){P.veh.driver=null;P.veh=null}if(P.ped){W.remove(P.ped);P.ped=null}
 if(W.spawnPerson){P.ped=W.spawnPerson(h.door.x,h.door.y,{player:true});P.mode='foot'}W.toast('Du våknet på sykehuset · regning '+bill+' kr','#ffd166');W.event('respawn',h.door.x,h.door.y,10)}};
/* ---------- kamera og rendering ---------- */
W.updateCam=function(rdt){W.updateDown(rdt);if(W.camDirector&&W.camDirector.active){W.camDirector.update(rdt);return}const P=W.player,sp=Math.hypot(P.vx,P.vy),zm=W.zoomMul||1,base=zm*Math.min(E.W,E.H)/40*(P.mode==='car'?1:1.85),z=base*E.clamp(1.3-sp/40,.5,1.3);W.cam.z=E.damp(W.cam.z,z,1.6,rdt);
 W.cam.x=E.damp(W.cam.x,P.x+P.vx*.45,4,rdt);W.cam.y=E.damp(W.cam.y,P.y+P.vy*.45,4,rdt);W.cam.r=0;W.camSet()};
/* KAMERA: skjermrotasjon W.cam.r (skjerm = Rot(r)·(verden − cam)·z + midten). r = 0 → nord opp (som før, samme kodevei).
   W.camSet() regner cos/sin og utsnittet (AABB av det roterte skjermrektangelet) – kalles etter hver endring av W.cam. */
W.camSet=function(){const C=W.cam,z=C.z,r=C.r||0;C.cr=Math.cos(r);C.sr=Math.sin(r);if(Math.abs(C.sr)<1e-6){C.sr=0;C.cr=C.cr<0?-1:1}else if(Math.abs(C.cr)<1e-6){C.cr=0;C.sr=C.sr<0?-1:1} /* nøyaktige 0/±1 ved 90°-steg: rektangler forblir rektangler (rask vei i Skia) */const hw=E.W/2/z,hh=E.H/2/z,ac=Math.abs(C.cr),as=Math.abs(C.sr),ex=ac*hw+as*hh,ey=as*hw+ac*hh;C.hw=hw;C.hh=hh;C.view={x0:C.x-ex,y0:C.y-ey,x1:C.x+ex,y1:C.y+ey}};
W.inView=(x,y,r)=>{const C=W.cam;r=r||0;if(!C.sr&&C.cr===1){const v=C.view;return x+r>v.x0&&x-r<v.x1&&y+r>v.y0&&y-r<v.y1}const dx=x-C.x,dy=y-C.y,u=C.cr*dx-C.sr*dy,w=C.sr*dx+C.cr*dy;return u<C.hw+r&&u>-C.hw-r&&w<C.hh+r&&w>-C.hh-r};
W.toScreen=(x,y)=>{const C=W.cam,dx=x-C.x,dy=y-C.y;return{x:(C.cr*dx-C.sr*dy)*C.z+E.W/2,y:(C.sr*dx+C.cr*dy)*C.z+E.H/2}};
W.toWorld=(sx,sy)=>{const C=W.cam,u=(sx-E.W/2)/C.z,w=(sy-E.H/2)/C.z;return{x:C.cr*u+C.sr*w+C.x,y:-C.sr*u+C.cr*w+C.y}};
// verden → lagpiksler for et skjermjustert lag med skala k (px/m) og origo (ox,oy) = der kameraets midtpunkt havner i laget
W.camMat=function(k,ox,oy){const C=W.cam,a=k*C.cr,b=k*C.sr,c=-k*C.sr,d=k*C.cr;return[a,b,c,d,ox-(a*C.x+c*C.y),oy-(b*C.x+d*C.y)]};
// full verdenstransform (dpr, risting, rotasjon, zoom) – for moduler som tegner i verden etter at kjernen har gjenopprettet konteksten
W.camApply=function(c,z){const C=W.cam;z=z==null?C.z:z;c.setTransform(E.dpr,0,0,E.dpr,0,0);c.translate(E.W/2+(E.sx||0),E.H/2+(E.sy||0));if(E.sr)c.rotate(E.sr);if(C.r)c.transform(C.cr,C.sr,-C.sr,C.cr,0,0);c.scale(z,z);c.translate(-C.x,-C.y)};
// blit av et skjermjustert lag (matrise M = verden → lag) inn i c med c sin nåværende verdenstransform. runs(fn) gir fliser (sx,sy,sw,sh) i lagpiksler.
// Når sammensetningen er akseparallell (vanlig: samme rotasjon i lag og verden) tegnes det med identitetstransform og rektangler (billig, kan bli 1:1).
W.layerBlit=function(c,cv,M,runs){const T=c.getTransform(),det=M[0]*M[3]-M[1]*M[2];if(!det)return;const ia=M[3]/det,ib=-M[1]/det,ic=-M[2]/det,id=M[0]/det,ie=-(ia*M[4]+ic*M[5]),iff=-(ib*M[4]+id*M[5]);
 const A=T.a*ia+T.c*ib,B=T.b*ia+T.d*ib,Cc=T.a*ic+T.c*id,D=T.b*ic+T.d*id,Ee=T.a*ie+T.c*iff+T.e,F=T.b*ie+T.d*iff+T.f;
 c.save();if(Math.abs(B)<1e-6&&Math.abs(Cc)<1e-6){c.setTransform(1,0,0,1,0,0);runs((sx,sy,sw,sh)=>c.drawImage(cv,sx,sy,sw,sh,A*sx+Ee,D*sy+F,A*sw,D*sh))}else{c.setTransform(A,B,Cc,D,Ee,F);runs((sx,sy,sw,sh)=>c.drawImage(cv,sx,sy,sw,sh,sx,sy,sw,sh))}c.restore()};
W.persp=(x,y,h)=>({x:x+(x-W.cam.x)*h*W.PERS,y:y+(y-W.cam.y)*h*W.PERS});
/* Ytelse: hver piksel fylles helst én gang (gress bare når utsnittet går utenfor byen, fortau som ramme rundt kvartalet). */
W.drawGround=function(c){const v=W.cam.view,B=W.B,RW=W.RW,m=4;if(v.x0-m<-RW/2||v.y0-m<-RW/2||v.x1+m>W.SIZE+RW/2||v.y1+m>W.SIZE+RW/2){c.fillStyle='#2a3b26';c.fillRect(v.x0-5,v.y0-5,v.x1-v.x0+10,v.y1-v.y0+10)}
 c.fillStyle='#34373d';c.fillRect(Math.max(v.x0-m,-RW/2),Math.max(v.y0-m,-RW/2),Math.min(v.x1+m,W.SIZE+RW/2)-Math.max(v.x0-m,-RW/2),Math.min(v.y1+m,W.SIZE+RW/2)-Math.max(v.y0-m,-RW/2));
 const DC={river:'#235a78',res:'#3e5a35',downtown:'#5a5a5e',industry:'#4a4740',farm:'#6a6a30',forest:'#253d22',park:'#3f6a35'};
 for(const k of W.blocks){if(k.x1<v.x0||k.x0>v.x1||k.y1<v.y0||k.y0>v.y1)continue;c.fillStyle='#8d8b86';{const w=k.x1-k.x0,h=k.y1-k.y0,a=k.ix0-k.x0+.02,b=k.iy0-k.y0+.02;c.fillRect(k.x0,k.y0,w,b);c.fillRect(k.x0,k.y1-b,w,b);c.fillRect(k.x0,k.y0,a,h);c.fillRect(k.x1-a,k.y0,a,h)}c.fillStyle='#a3a19b';c.fillRect(k.x0,k.y0,k.x1-k.x0,.25);c.fillRect(k.x0,k.y0,.25,k.y1-k.y0);
  c.fillStyle=k.special==='bensin'||k.special==='lager'||k.special==='brann'||k.special==='politi'||k.special==='sykehus'?'#4d4f55':DC[k.d];c.fillRect(k.ix0,k.iy0,k.ix1-k.ix0,k.iy1-k.iy0);
  if(k.d==='res'||k.d==='park'){c.fillStyle='rgba(255,255,255,.03)';for(let i=0;i<8;i++)c.fillRect(k.ix0+((i*37+k.idx*13)%50),k.iy0+((i*23+k.idx*7)%50),3,2)}}
 // veimerking
 c.strokeStyle='rgba(240,220,120,.75)';c.lineWidth=.18;c.setLineDash([3,3]);c.beginPath();
 for(let j=0;j<=W.N;j++){const y=j*B;if(y<v.y0-RW||y>v.y1+RW)continue;for(let i=0;i<W.N;i++){const x0=i*B+RW/2+1,x1=(i+1)*B-RW/2-1;if(x1<v.x0||x0>v.x1)continue;c.moveTo(x0,y);c.lineTo(x1,y)}}
 for(let i=0;i<=W.N;i++){const x=i*B;if(x<v.x0-RW||x>v.x1+RW)continue;for(let j=0;j<W.N;j++){const y0=j*B+RW/2+1,y1=(j+1)*B-RW/2-1;if(y1<v.y0||y0>v.y1)continue;c.moveTo(x,y0);c.lineTo(x,y1)}}c.stroke();c.setLineDash([]);
 const rot=!!(W.cam.sr&&W.cam.cr); // KAMERA: skrått kamera → fotgjengerfelt som én sti per felt (hvert fillRect blir ellers en egen sti)
 c.fillStyle='rgba(235,235,235,.8)';for(const n of W.nodes){if(!W.inView(n.x,n.y,12))continue;const h=RW/2;
  for(const [dx,dy] of[[0,-1],[0,1],[-1,0],[1,0]]){const has=n.nb.some(id=>{const m=W.nodes[id];return Math.sign(m.x-n.x)===dx&&Math.sign(m.y-n.y)===dy});if(!has)continue;
   const cx=n.x+dx*(h+1.6),cy=n.y+dy*(h+1.6);if(rot){c.beginPath();for(let s=-h+.6;s<h-.4;s+=1.1){if(dx===0)c.rect(n.x+s,cy-.9,.55,1.8);else c.rect(cx-.9,n.y+s,1.8,.55)}c.fill()}else for(let s=-h+.6;s<h-.4;s+=1.1){if(dx===0)c.fillRect(n.x+s,cy-.9,.55,1.8);else c.fillRect(cx-.9,n.y+s,1.8,.55)}
   if(n.signal){const sx=n.x+dx*(h+.3),sy=n.y+dy*(h+.3);c.fillStyle='rgba(255,255,255,.9)';if(dx===0)c.fillRect(dy<0?n.x-h:n.x,sy-.15,h,.3);else c.fillRect(sx-.15,dx>0?n.y-h:n.y,.3,h);c.fillStyle='rgba(235,235,235,.8)'}}}};
W.drawSignals=function(c){for(const n of W.nodes){if(!n.signal||!W.inView(n.x,n.y,10))continue;const h=W.RW/2+.8;
 for(const [dx,dy,ax] of[[1,-1,'ns'],[-1,1,'ns'],[-1,-1,'ew'],[1,1,'ew']]){const x=n.x+dx*h,y=n.y+dy*h,s=W.signal(n.id,ax);c.fillStyle='#1a1a1a';c.fillRect(x-.35,y-.35,.7,.7);const col=s==='g'?'#3dff7a':s==='y'?'#ffd23d':'#ff3d3d';c.fillStyle=col;c.beginPath();c.arc(x,y,.26,0,7);c.fill();W.light(x,y,2.2,col,.5)}}};
W.drawBuildings=function(c){const v=W.cam.view,list=W.buildings.filter(b=>b.x1>v.x0-30&&b.x0<v.x1+30&&b.y1>v.y0-30&&b.y0<v.y1+30);const cx=W.cam.x,cy=W.cam.y;
 list.sort((a,b)=>(W.dist(b.x,b.y,cx,cy)-W.dist(a.x,a.y,cx,cy)));const night=1-W.daylight();
 for(const b of list){const h=b.ruined?1.5:b.hgt,dmg=1-b.hp/b.hpMax,T=b.T;
  if(b.round){const top=W.persp(b.x,b.y,h);c.fillStyle=W.shade(T.col,.7-dmg*.4);c.beginPath();c.arc(b.x,b.y,b.w/2,0,7);c.fill();c.lineWidth=b.w;c.strokeStyle=W.shade(T.col,.6-dmg*.4);c.lineCap='round';c.beginPath();c.moveTo(b.x,b.y);c.lineTo(top.x,top.y);c.lineWidth=b.w;c.stroke();c.lineCap='butt';c.fillStyle=W.shade(T.roof,1-dmg*.5);c.beginPath();c.arc(top.x,top.y,b.w/2,0,7);c.fill();c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=.3;c.beginPath();c.arc(top.x,top.y,b.w/2*.7,0,7);c.stroke();continue}
  const cs=[[b.x0,b.y0],[b.x1,b.y0],[b.x1,b.y1],[b.x0,b.y1]],tp=cs.map(p=>W.persp(p[0],p[1],h));
  const faces=[[0,1,'n',b.y0<cy],[1,2,'e',b.x1>cx],[2,3,'s',b.y1>cy],[3,0,'w',b.x0<cx]];
  for(const [i,j,s,vis] of faces){if(!vis&&!(s==='n'?cy<b.y0:s==='s'?cy>b.y1:s==='e'?cx>b.x1:cx<b.x0))continue;
   c.fillStyle=W.shade(T.col,(s==='n'||s==='s'?.62:.78)-dmg*.35);c.beginPath();c.moveTo(cs[i][0],cs[i][1]);c.lineTo(cs[j][0],cs[j][1]);c.lineTo(tp[j].x,tp[j].y);c.lineTo(tp[i].x,tp[i].y);c.closePath();c.fill();
   if(!b.ruined&&h>5){const fl=Math.floor(h/3.2),len=W.dist(cs[i][0],cs[i][1],cs[j][0],cs[j][1]),nw=Math.floor(len/3.5),lit=night>.3&&b.power!==false;
    for(let f=0;f<fl;f++)for(let q=0;q<nw;q++){const u=(q+.5)/nw,vv=(f+.55)/fl,rnd=((b.id*31+f*7+q*13)%10)/10;const bx2=E.lerp(cs[i][0],cs[j][0],u),by2=E.lerp(cs[i][1],cs[j][1],u),tx=E.lerp(tp[i].x,tp[j].x,u),ty=E.lerp(tp[i].y,tp[j].y,u),wx=E.lerp(bx2,tx,vv),wy=E.lerp(by2,ty,vv);
     const on=lit&&rnd<.45+(b.res?.2:0);c.fillStyle=on?'rgba(255,214,140,.9)':(dmg>.5&&rnd<dmg-.3?'rgba(0,0,0,.8)':'rgba(30,40,55,.55)');c.fillRect(wx-.5,wy-.4,1,.8);if(on&&rnd<.12)W.light(wx,wy,3,'#ffcf8a',.35)}}}
  c.fillStyle=W.shade(T.roof,1-dmg*.45);c.beginPath();tp.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.closePath();c.fill();
  c.strokeStyle='rgba(255,255,255,.12)';c.lineWidth=.35;c.stroke();
  if(!b.ruined){const rx=tp[0].x,ry=tp[0].y,rw=tp[1].x-tp[0].x,rh=tp[3].y-tp[0].y;c.fillStyle='rgba(0,0,0,.18)';const n2=Math.floor(b.seed*4)+1;for(let i=0;i<n2;i++){const u=((b.seed*97+i*.37)%1),w2=((b.seed*53+i*.61)%1);c.fillRect(rx+rw*(.15+u*.6),ry+rh*(.15+w2*.6),1.6,1.6)}
   if(T.sign){c.save();c.translate(rx+rw/2,ry+rh/2);const fs=Math.min(rw/(T.sign.length*.75+1),rh*.35,4);c.font='900 '+fs+'px '+FONT;c.textAlign='center';c.textBaseline='middle';c.fillStyle='rgba(255,255,255,.85)';c.fillText(T.sign,0,0);c.restore()}}
  if(b.ruined){c.fillStyle='rgba(30,25,20,.9)';for(let i=0;i<14;i++){const u=((b.seed*71+i*.29)%1),w2=((b.seed*37+i*.53)%1);c.fillRect(b.x0+u*b.w,b.y0+w2*b.h,1+u*2,1+w2*2)}}
  b.roofPoly=tp}};
W.shade=function(hex,k){const n=parseInt(hex.slice(1),16),r=Math.min(255,((n>>16)&255)*k),g=Math.min(255,((n>>8)&255)*k),bl=Math.min(255,(n&255)*k);return`rgb(${r|0},${g|0},${bl|0})`};
W.free={};W.zoomMul=(()=>{try{return +localStorage.getItem('sving_zoom')||1}catch(e){return 1}})();
W.setZoom=z=>{W.zoomMul=E.clamp(z,.3,1.8);try{localStorage.setItem('sving_zoom',W.zoomMul)}catch(e){}};
W.zoomBtns=()=>{const s=Math.min(118,E.W*.3),x=E.W-s-10-46;return{inn:{x,y:52,w:38,h:38},out:{x,y:96,w:38,h:38}}};
W.drawZoomBtns=function(c){const b=W.zoomBtns();for(const [k,l] of[['inn','+'],['out','−']]){const r=b[k];c.fillStyle='rgba(10,12,18,.6)';E.rr(c,r.x,r.y,r.w,r.h,10);c.fill();E.txt(l,r.x+r.w/2,r.y+r.h/2+1,22,'#ffffff','center',800,.85)}};
addEventListener('wheel',e=>{if(E.mode!=='play')return;W.setZoom((W.zoomMul||1)*(e.deltaY>0?.9:1.1))},{passive:true});
W.drawMinimap=function(c){const s=Math.min(118,E.W*.3),x=E.W-s-10,y=52,k=s/W.SIZE;c.save();c.globalAlpha=.9;c.fillStyle='rgba(10,12,18,.8)';E.rr(c,x-4,y-4,s+8,s+8,8);c.fill();c.fillStyle='#3a3d44';c.fillRect(x,y,s,s);
 const DC={river:'#2f6f93',res:'#4f6a44',downtown:'#6e6e74',industry:'#6a5f50',farm:'#7f7f3a',forest:'#2e4a2a',park:'#4f8a44'};for(const b of W.blocks){c.fillStyle=DC[b.d];c.fillRect(x+b.x0*k,y+b.y0*k,(b.x1-b.x0)*k,(b.y1-b.y0)*k)}
 c.fillStyle='rgba(20,20,20,.45)';for(const b of W.buildings)c.fillRect(x+b.x0*k,y+b.y0*k,b.w*k,b.h*k);
 for(const m of W.markers){c.fillStyle=m.c||'#ffd166';c.beginPath();c.arc(x+E.clamp(m.x*k,0,s),y+E.clamp(m.y*k,0,s),3.2,0,7);c.fill()}
 for(const v of W.vehicles){if(v.mapCol){c.fillStyle=v.mapCol;c.fillRect(x+v.x*k-1,y+v.y*k-1,2,2)}}
 const P=W.player,a=P.mode==='car'&&P.veh?P.veh.a:0;c.save();c.translate(x+P.x*k,y+P.y*k);c.rotate(a);c.fillStyle='#ffffff';c.beginPath();c.moveTo(5,0);c.lineTo(-3,-3);c.lineTo(-3,3);c.closePath();c.fill();c.restore();c.restore()};

/* ---------- berøringskontroller ---------- */
W.ui={stick:null,btn:{}};
W.settings=Object.assign({steer:'retning',gore:true,arsenal:true,rain:false},(()=>{try{return JSON.parse(localStorage.getItem('sving_settings'))||{}}catch(e){return{}}})());
W.saveSettings=()=>{try{localStorage.setItem('sving_settings',JSON.stringify(W.settings))}catch(e){}};
W.ctrlRects=function(){const w=E.W,h=E.H,s=Math.min(80,w*.2),car=W.player.mode==='car';
 if(W.raceMode){const b=Math.min(92,w*.22),g=12;return{gas:{x:w-b-g,y:h-b*1.25-g,w:b,h:b*1.25,l:'GASS'},brems:{x:w-2*b-2*g,y:h-b*.95-g,w:b,h:b*.95,l:'BREMS'},hand:{x:w-2*b-2*g,y:h-b*.95-b*.7-2*g,w:b,h:b*.7,l:'HÅNDBR.'},nitro:{x:w-b-g,y:h-b*1.25-b*.8-2*g,w:b,h:b*.8,l:'NITRO'}}}
 if(car)return{gas:{x:w-s-14,y:h-s-18,w:s,h:s,l:'GASS'},brems:{x:w-2*s-24,y:h-s*.8-18,w:s,h:s*.8,l:'BREMS'},hand:{x:w-s-14,y:h-2*s-30,w:s,h:s*.75,l:'HÅNDBR.'},act:{x:w-2*s-24,y:h-2*s-22,w:s,h:s*.75,l:'UT'},fire:{x:w-3*s-34,y:h-2*s-22,w:s*.8,h:s*.75,l:'SKYT'},horn:{x:w-3*s-34,y:h-s*.7-18,w:s*.8,h:s*.7,l:'TUT'}};
 return{fire:{x:w-s*1.25-14,y:h-s*1.25-18,w:s*1.25,h:s*1.25,l:'SKYT'},wep:{x:w-2*s-34,y:h-s*.8-18,w:s*.75,h:s*.8,l:'VÅPEN'},act:{x:w-s-14,y:h-2*s-40,w:s,h:s*.7,l:'INN'},jump:{x:w-2*s-34,y:h-2*s-24,w:s*.75,h:s*.7,l:'KAST'}}};
W.touchDown=function(x,y,id){const R=W.ctrlRects();for(const k in R)if(E.inR(R[k],x,y)){W.ui.btn[id]=k;if(k==='act')W.input.action=true;if(k==='wep')W.input.weaponNext=true;if(k==='jump')W.input.throwNow=true;W.applyButtons();return true}
 if(W.player.mode==='car'&&W.steerTouchDown(x,y,id))return true;
 if(x<E.W*.55&&y>E.H*.35){W.ui.stick={id,ox:x,oy:y,x,y};W.applyStick();return true}return false};
W.touchMove=function(x,y,id){if(W.steerTouchMove(x,y,id))return;const s=W.ui.stick;if(s&&s.id===id){s.x=x;s.y=y;const dx=x-s.ox,dy=y-s.oy,m=Math.hypot(dx,dy);if(m>70){s.ox=x-dx/m*70;s.oy=y-dy/m*70}W.applyStick()}else if(W.ui.btn[id]){const R=W.ctrlRects();let k2=null;for(const k in R)if(E.inR(R[k],x,y))k2=k;if(k2&&k2!=='act'&&k2!=='wep'&&k2!=='jump')W.ui.btn[id]=k2;W.applyButtons()}};
W.touchUp=function(x,y,id){W.steerTouchUp(x,y,id);if(W.ui.stick&&W.ui.stick.id===id){W.ui.stick=null;W.applyStick()}if(W.ui.btn[id]){delete W.ui.btn[id];W.applyButtons()}};
W.applyStick=function(){const s=W.ui.stick,I=W.input;if(!s){I._sx=0;I._sy=0}else{const dx=s.x-s.ox,dy=s.y-s.oy,m=Math.hypot(dx,dy),r=55,k=Math.min(1,m/r);I._sx=m>4?dx/m*k:0;I._sy=m>4?dy/m*k:0}W.mergeInput()};
W.applyButtons=function(){const on=new Set(Object.values(W.ui.btn));W.input._gas=on.has('gas');W.input._brk=on.has('brems');W.input._hand=on.has('hand');W.input._horn=on.has('horn');W.input._fire=on.has('fire');W.input._nitro=on.has('nitro');W.mergeInput()};
W.keys={};W.key=function(code,d){W.keys[code]=d;if(d&&(code==='Minus'||code==='NumpadSubtract'))W.setZoom(W.zoomMul/1.25);if(d&&(code==='Equal'||code==='NumpadAdd'))W.setZoom(W.zoomMul*1.25);if(d&&(code==='KeyE'||code==='KeyF'||code==='Enter'))W.input.action=true;if(d&&(code==='KeyQ'||code==='Tab'))W.input.weaponNext=true;if(d&&code==='KeyG')W.input.throwNow=true;W.mergeInput()};
/* ---------- KAMERA: ratt (analogt), styreknapper og vipping ----------
   W.settings.steer: 'ratt' | 'knapper' | 'retning' (pek-og-kjør) | 'vipp' | 'klassisk' (gammel stikke). Rattet står nede til venstre; dra rundt felgen
   (≈105° = fullt utslag) eller sideveis fra navet/utenfor felgen (65 px = fullt). Liten dødsone og myk kurve; fjærer tilbake når du slipper. */
W.steerMode=()=>{const s=W.settings.steer;return s==='ratt'?'ratt':s==='knapper'?'knapper':s==='vipp'?'vipp':s==='retning'?'pek':'klassisk'};
W.wheel={g:null,raw:0,out:0,vis:0,t:0,full:105*Math.PI/180,lat:65,dz:.035,exp:1.3};
W.ui.sbtn={};W.ui.sbtnOn={l:false,r:false};
W.wheelGeom=function(){const land=E.W>E.H*1.15,R=Math.round(Math.max(44,Math.min(62,E.W*.16,E.H*.17))),cx=R+20,cy=E.H-R-(land?20:30);return{cx,cy,R,land}};
W.steerBtnRects=function(){const land=E.W>E.H*1.15,w=Math.round(Math.min(78,E.W*.2,E.H*.22)),h=Math.round(w*1.05),y=E.H-h-(land?16:22);return{l:{x:14,y,w,h,l:'◀'},r:{x:14+w+12,y,w,h,l:'▶'}}};
W.steerCurve=function(u){const Wh=W.wheel,m=Math.abs(u);if(m<=Wh.dz)return 0;const k=Math.min(1,(m-Wh.dz)/(1-Wh.dz));return (u<0?-1:1)*Math.pow(k,Wh.exp)};
W.steerTouchDown=function(x,y,id){const sm=W.steerMode();
 if(sm==='knapper'){const B=W.steerBtnRects();for(const k of['l','r'])if(E.inR(B[k],x,y)){W.ui.sbtn[id]=k;W.applySteerBtns();return true}return false}
 if(sm!=='ratt'&&sm!=='vipp')return false;const G=W.wheelGeom(),d=Math.hypot(x-G.cx,y-G.cy);
 // grepssone: rattet + romslig område rundt (venstre del av skjermen nede), ikke over HUD
 if(!(d<G.R*1.5||x<Math.min(E.W*.46,G.cx+G.R*2.3)&&y>G.cy-G.R*2.1))return false;
 const Wh=W.wheel;Wh.g={id,x0:x,y0:y,mode:d>G.R*.42&&d<G.R*1.45?'rot':'lat',a:Math.atan2(y-G.cy,x-G.cx),acc:0,base:Wh.raw};W.mergeInput();return true};
W.steerTouchMove=function(x,y,id){const sb=W.ui.sbtn[id];if(sb){const B=W.steerBtnRects();for(const k of['l','r'])if(E.inR(B[k],x,y))W.ui.sbtn[id]=k;W.applySteerBtns();return true}
 const Wh=W.wheel,g=Wh.g;if(!g||g.id!==id)return false;const G=W.wheelGeom();
 if(g.mode==='rot'){const d=Math.hypot(x-G.cx,y-G.cy),a=Math.atan2(y-G.cy,x-G.cx);if(d>G.R*.22){g.acc+=E.angDiff(g.a,a);g.a=a}
  const lo=(-1-g.base)*Wh.full,hi=(1-g.base)*Wh.full;g.acc=E.clamp(g.acc,lo,hi);Wh.raw=E.clamp(g.base+g.acc/Wh.full,-1,1)}
 else Wh.raw=E.clamp(g.base+(x-g.x0)/Wh.lat,-1,1);
 W.mergeInput();return true};
W.steerTouchUp=function(x,y,id){if(W.ui.sbtn[id]){delete W.ui.sbtn[id];W.applySteerBtns()}const g=W.wheel.g;if(g&&g.id===id){W.wheel.g=null;W.mergeInput()}};
W.applySteerBtns=function(){const v=Object.values(W.ui.sbtn);W.ui.sbtnOn={l:v.includes('l'),r:v.includes('r')};W.mergeInput()};
// per bilde (kalles fra mergeInput): fjær tilbake til midten når rattet slippes, vipping, utgang med kurve
W.steerTick=function(){const Wh=W.wheel,dt=E.clamp(E.rt-(Wh.t||E.rt),0,.1);Wh.t=E.rt;const sm=W.steerMode();
 if(!Wh.g){if(sm==='vipp'&&W.tilt.ok){Wh.raw=E.damp(Wh.raw,E.clamp(W.tilt.g/(W.tilt.span||.42),-1,1),22,dt)}else if(dt>0){Wh.raw=E.damp(Wh.raw,0,17,dt);if(Math.abs(Wh.raw)<.004)Wh.raw=0}}
 Wh.out=W.steerCurve(Wh.raw);Wh.vis=Wh.raw};
// vipping: tyngdekraftens komponent langs skjermens x-akse (fra deviceorientation β/γ og skjermorienteringen); iOS krever tillatelse fra et trykk
W.tilt={ok:false,g:0,span:.42,lis:null};
W.tiltEnable=function(){try{const D=window.DeviceOrientationEvent;if(D&&typeof D.requestPermission==='function'){D.requestPermission().then(r=>{if(r==='granted')W.tiltListen()}).catch(()=>{})}else W.tiltListen()}catch(e){}};
W.tiltListen=function(){if(W.tilt.lis)return;W.tilt.lis=e=>{if(e.beta==null||e.gamma==null)return;const b=e.beta*Math.PI/180,g=e.gamma*Math.PI/180,gx=Math.sin(g)*Math.cos(b),gy=-Math.sin(b),
  th=(((screen.orientation&&screen.orientation.angle)!=null?screen.orientation.angle:(window.orientation||0))||0)*Math.PI/180;W.tilt.g=gx*Math.cos(th)-gy*Math.sin(th);W.tilt.ok=true};addEventListener('deviceorientation',W.tilt.lis)};
if(W.settings.steer==='vipp')W.tiltListen();
// tegning (skjermrom): rattet roterer med utslaget; styreknapper
W.drawSteerUI=function(c){const sm=W.steerMode();
 if(sm==='knapper'){const B=W.steerBtnRects(),on=W.ui.sbtnOn;for(const k of['l','r']){const r=B[k],p=on[k];c.save();c.globalAlpha=p?.85:.5;c.fillStyle=p?'#ffffff':'rgba(10,12,18,.55)';E.rr(c,r.x,r.y,r.w,r.h,18);c.fill();c.globalAlpha=p?1:.8;c.strokeStyle='#ffffff';c.lineWidth=2.2;c.stroke();c.restore();E.txt(r.l,r.x+r.w/2,r.y+r.h/2+1,24,p?'#0a0c12':'#ffffff','center',900,p?1:.85)}return true}
 if(sm!=='ratt'&&sm!=='vipp')return false;const G=W.wheelGeom(),Wh=W.wheel,held=!!Wh.g,ang=Wh.vis*Wh.full,R=G.R;
 c.save();c.translate(G.cx,G.cy);
 // utslagsbue bak rattet (viser hvor mye du styrer)
 if(Math.abs(Wh.out)>.02){c.globalAlpha=.55;c.strokeStyle='#ffd166';c.lineWidth=4;c.lineCap='round';c.beginPath();c.arc(0,0,R+7,-Math.PI/2,-Math.PI/2+Wh.out*Wh.full,Wh.out<0);c.stroke()}
 c.rotate(ang);c.globalAlpha=held?.62:.4;c.lineCap='round';
 c.strokeStyle='rgba(8,10,16,.55)';c.lineWidth=15;c.beginPath();c.arc(0,0,R-7,0,Math.PI*2);c.stroke();
 c.strokeStyle='#ffffff';c.lineWidth=9;c.beginPath();c.arc(0,0,R-7,0,Math.PI*2);c.stroke();
 c.lineWidth=7;c.beginPath();c.moveTo(-R*.26,0);c.lineTo(-R+9,0);c.moveTo(R*.26,0);c.lineTo(R-9,0);c.moveTo(0,R*.26);c.lineTo(0,R-9);c.stroke();
 c.fillStyle='rgba(10,12,18,.6)';c.beginPath();c.arc(0,0,R*.27,0,Math.PI*2);c.fill();c.lineWidth=2;c.stroke();
 c.globalAlpha=held?.95:.7;c.fillStyle='#ff6a2a';E.rr(c,-5,-R-1,10,12,3);c.fill();
 c.restore();if(sm==='vipp'&&!W.tilt.ok)E.txt('VIPP: ingen sensor – bruk rattet',G.cx+R+12,G.cy+R-4,10,'rgba(255,255,255,.6)','left',700);return true};
/* Retningsstyring: pek med venstre tommel dit bilen skal; bilen svinger, gasser, bremser og rygger selv. Knappene overstyrer. */
W.mergeInput=function(){W.steerTick();const I=W.input,K=W.keys,kx=(K.ArrowRight||K.KeyD?1:0)-(K.ArrowLeft||K.KeyA?1:0),ky=(K.ArrowDown||K.KeyS?1:0)-(K.ArrowUp||K.KeyW?1:0),P=W.player,car=P.mode==='car';
 const sx=I._sx||0,sy=I._sy||0,m=Math.hypot(sx,sy);I.steer=0;I.throttle=0;I.brake=0;const sm=W.steerMode();I.steerMode=sm;I.steerA=undefined;
 // KAMERA: ratt/vipp = analogt utslag (W.input.steerA), knapper = digitalt; tastene legges oppå (og gjør styringen digital så lenge rattet står i midten)
 if(car&&(sm==='ratt'||sm==='vipp')){const a=W.wheel.out;I.steerA=a;I.steer=a;if(kx&&Math.abs(a)<.05){I.steerMode='knapper';I.steerA=undefined}}
 else if(car&&sm==='knapper'){const L=W.ui.sbtnOn;I.steer=(L.r?1:0)-(L.l?1:0)}
 else if(car&&W.settings.steer==='retning'&&m>.22&&P.veh){const a=P.veh.a||0,want=Math.atan2(sy,sx)-(W.cam.r||0),d=E.angDiff(a,want),sp=Math.hypot(P.vx,P.vy),fwd=(P.vx*Math.cos(a)+P.vy*Math.sin(a));
  if(Math.abs(d)<2.2||sp>9&&fwd>0){I.steer=E.clamp(d*1.6,-1,1);I.throttle=m*E.clamp(1.15-Math.abs(d)/2.4,.25,1);if(Math.abs(d)>1.5&&fwd>12){I.throttle=.2;I.brake=.5}}
  else{const d2=E.angDiff(a+Math.PI,want);I.steer=E.clamp(-d2*1.6,-1,1);I.brake=1}I._auto=true}
 else{I._auto=false;if(!(car&&(sm==='ratt'||sm==='vipp'||sm==='knapper')))I.steer=sx;if(car){if(sy<-.35)I.throttle=Math.min(1,-sy*1.3);if(sy>.45)I.brake=1}}
 I.steer=E.clamp(I.steer+kx,-1,1);if(I._gas||K.ArrowUp||K.KeyW)I.throttle=1;if(I._brk||K.ArrowDown||K.KeyS)I.brake=1;
 I.hand=!!(I._hand||K.Space);I.nitro=!!(I._nitro||K.ShiftLeft||K.ShiftRight||K.KeyN);I.horn=!!(I._horn||K.KeyH);I.fire=!!(I._fire||K.KeyJ||K.ControlLeft);
 I.mx=E.clamp(sx+kx,-1,1);I.my=E.clamp(sy+ky,-1,1);I.run=Math.hypot(I.mx,I.my)>.85||(!W.raceMode&&!!K.ShiftLeft);
 if(Math.hypot(I.mx,I.my)>.2){I.aimx=I.mx;I.aimy=I.my}};
W.drawControls=function(c){const R=W.ctrlRects(),on=new Set(Object.values(W.ui.btn)),car=W.player.mode==='car';
 for(const k in R){const r=R[k],p=on.has(k),col=k==='fire'?'#ff6a5a':'#ffffff';c.globalAlpha=p?.55:.26;c.fillStyle=col;E.rr(c,r.x,r.y,r.w,r.h,16);c.fill();c.globalAlpha=p?1:.6;c.strokeStyle=col;c.lineWidth=2;c.stroke();
  let lab=r.l;if(k==='wep'&&W.weaponName)lab=W.weaponName();E.txt(lab,r.x+r.w/2,r.y+r.h/2,Math.min(13,r.w*.17),'#ffffff','center',800,p?1:.85);c.globalAlpha=1}
 const s=W.ui.stick;if(s){c.globalAlpha=.25;c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(s.ox,s.oy,55,0,7);c.stroke();const dx=s.x-s.ox,dy=s.y-s.oy,m=Math.hypot(dx,dy),k=m>55?55/m:1;c.globalAlpha=.45;c.fillStyle='#fff';c.beginPath();c.arc(s.ox+dx*k,s.oy+dy*k,22,0,7);c.fill();c.globalAlpha=1}
 else if(car&&W.drawSteerUI(c)){}
 else{c.globalAlpha=.18;c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(84,E.H-110,48,0,7);c.stroke();E.txt(car?(W.settings.steer==='retning'?'PEK DIT DU VIL':'◀ STYR ▶'):'GÅ',84,E.H-110,10,'#fff','center',800,.55);c.globalAlpha=1}};

/* ---------- kameraregissør (racing): fart-zoom, framoverblikk, rykk, risting, sakte film, fokus og filmatiske klipp ----------
   W.camDirector.active=true → erstatter W.updateCam. Moduler bruker shake/punch/slowmo/focus/cinematic eller sender hendelser. */
W.camDirector={active:false,z:10,x:0,y:0,lx:0,ly:0,pz:1,pzT:0,pzD:0,pzA:1,focusE:null,focusT:0,focusZ:1,cin:null,seen:0,user:1,spdZ:1,
 shake(a){E.shake(E.clamp(a,0,1))},
 punch(zoom,t){this.pzA=zoom||1;this.pzD=Math.max(.05,t||.5);this.pzT=this.pzD},
 slowmo(scale,t){const s=E.clamp(scale,.05,1);if(E.slowT>0&&E.slowS<s&&E.slowT>(t||.5)*.5)return;E.slow(s,t||.5);E.tsK=s<.5?14:10},
 smOk(gap){if(W.t-(this.smT==null?-99:this.smT)<gap)return false;this.smT=W.t;return true}, // sakte film sjeldnere: farten skal ikke stoppe opp hele tida
 focus(ent,t,zoom){this.focusE=ent;this.focusT=t||1.5;this.focusZ=zoom||1.25},
 cinematic(name,o){o=o||{};if(!name||name==='none'){this.cin=null;return}this.cin=Object.assign({name,t:0},o)},
 reset(x,y){this.x=this.lx=x;this.y=this.ly=y;this.csx=this.csy=null;this.hd=null;this.th=-Math.PI/2;this.om=0;this.ffr=0;this.tgtP=null;this.kick=0;this.kv=0;W.cam.r=0;this.unlockT=0;this.cin=null;this.focusE=null;this.focusT=0;this.pzT=0;this.seen=W.t;this.z=this.base()*1.1},
 base(){return (W.zoomMul||1)*Math.min(E.W,E.H)/40},
 onEvent(e){const P=W.player,pv=P.veh,mine=e.veh===pv||e.ent===pv;
  // sakte film og fokus bare på spillerens egne høydepunkter (stor egen krasj, eget hopp, målgang/fotofinish) – og sjelden
  switch(e.type){
   case 'nitro_on':if(mine&&W.t-(this.nitT==null?-99:this.nitT)>=2&&(pv.nitro==null||pv.nitro>.12)){this.nitT=W.t;this.punch(.84,.7);this.kickUp(260);this.shake(.18);if(W.render&&W.render.blurBoost)W.render.blurBoost(1.1,.8);if(W.fx.speedLines)W.fx.speedLines(1.4)}break;
   case 'crash':{const d=Math.hypot(e.x-this.x,e.y-this.y);if(d>60)break;const m=(e.ent&&e.ent.mass)||1400,dv=(e.imp||0)/m;
    if(mine||e.other===pv){this.shake(E.clamp(dv/30,.05,.7));if(dv>18&&this.smOk(15)){this.slowmo(.4,.45);this.punch(1.14,.7)}else if(dv>11)this.punch(1.08,.45)}
    else if(dv>14&&d<30)this.shake(E.clamp(dv/80,.04,.15));break}
   case 'jump':if(mine){const js=pv&&pv.speed?pv.speed():0;if(js>24&&W.t-(this.jmpT==null?-99:this.jmpT)>30&&this.smOk(12)){this.jmpT=W.t;this.slowmo(.62,.45)}this.punch(1.1,.9)}break; // hopp: sakte film bare i stor fart og høyst hvert 30. s
   case 'perfect_start':if(mine){this.kickUp(280);this.punch(.9,.6)}break;
   case 'reset':case 'respawn':if(mine)this.calmT=1.6;break;
   case 'land':if(mine)this.shake(E.clamp((e.imp||4)/25,.08,.45));break;
   case 'near_miss':if(mine)this.punch(1.04,.4);break;
   case 'overtake':if(mine)this.punch(.97,.4);break;
   case 'photo_finish':{const o=e.other;if(e.veh===pv||o===pv){this.slowmo(.2,1.3);this.punch(1.3,1.6)}break}
   case 'wrecked':if(e.veh===pv&&this.smOk(10)){this.slowmo(.35,.6);this.focus(e.veh,1,1.25)}break;
   case 'explosion':{const d=Math.hypot(e.x-this.x,e.y-this.y);if(d<50)this.shake(E.clamp(.6-d/90,.1,.6));break}}},
 /* KAMERA: rotasjon. this.th = verdensretningen som vises opp på skjermen (W.cam.r = −π/2 − th). Følgemodus (W.camFollow, bare i løp med bane):
    mål = nesa blandet med fartsretningen (sladd vises som at bilen står på skrå), kritisk dempet fjær med framkobling av svingraten (lite etterslep i
    lange svinger), tak på vinkelfart og -akselerasjon (ingen rykk ved krasj), holder retningen i spinn og finner den rolig igjen etter reset. Ellers: nord opp. */
 followOn(){return !!(W.raceMode&&W.track&&W.camFollow!==false)},
 updRot(rdt,pv,sp,vx,vy){if(this.th==null){this.th=-Math.PI/2;this.om=0}if(!(rdt>0)){W.cam.r=this.snapR(-Math.PI/2-this.th);return}
  const C=this.cin,fol=this.followOn();let tgt=-Math.PI/2,car=false,maxW=3.4;
  if(fol&&pv&&pv.body&&!(C&&(C.name==='menu'||C.name==='podium'||C.name==='pan'))){
   if(C&&C.name==='finish'){tgt=this.th}
   else if(this.roadOn()){const rt=this.roadTgt(pv,sp);car=true;tgt=rt==null?this.th:rt}
   else{const nose=pv.a||0;car=true;let yaw=0;try{yaw=pv.body.getAngularVelocity()}catch(_){}
    const fwd=vx*Math.cos(nose)+vy*Math.sin(nose);tgt=nose;
    if(sp>1.5&&fwd>-.5){const vel=Math.atan2(vy,vx),sl=E.angDiff(vel,nose),wn=Math.abs(sl)>1.1?0:(this.noseW==null?.3:this.noseW)*E.clamp(1.6-Math.abs(sl),0,1),
      blend=vel+sl*wn,wv=E.clamp((sp-1.5)/6,0,1);tgt=nose+E.angDiff(nose,blend)*wv}
    // spinn i lav fart: hold retningen til bilen roer seg (kameraet skal ikke virvle med nesa)
    if(Math.abs(yaw)>1.6&&sp<9)tgt=this.th}}
  if(this.calmT>0){this.calmT-=rdt;maxW=1.7}
  let ff=0;if(car){const d=E.angDiff(this.tgtP==null?tgt:this.tgtP,tgt);let rate=d/rdt;if(Math.abs(d)>.3)rate=0;this.ffr=E.damp(this.ffr||0,E.clamp(rate,-3,3),10,rdt);ff=this.ffr*(this.ffK==null?.85:this.ffK)}else this.ffr=0;this.tgtP=car?tgt:null;
  const err=E.angDiff(this.th,tgt),K=this.rotK||5.4;if(Math.abs(err)>1.3)maxW=Math.min(maxW,2.4);
  const acc=E.clamp(K*K*err+2*K*(ff-this.om),-32,32);this.om=E.clamp(this.om+acc*rdt,-maxW,maxW);this.th+=this.om*rdt;
  if(this.th>Math.PI*4||this.th<-Math.PI*4)this.th=Math.atan2(Math.sin(this.th),Math.cos(this.th));
  W.cam.r=this.snapR(-Math.PI/2-this.th)},
 // «magnet» mot nærmeste 90°-steg (byens gater går nord–sør/øst–vest): innenfor ±0,6° står bildet nøyaktig rett (raske, akseparallelle fyll og blits i Skia),
 // og glir kontinuerlig over til fri rotasjon ved ±2,5° – ingen hopp. W.camDirector.snap=false slår av.
 snapR(r){if(this.snap===false)return r;const q=Math.PI/2,k=Math.round(r/q),d=r-k*q,a=Math.abs(d),A0=.6*Math.PI/180,A1=2.5*Math.PI/180;if(a>=A1)return r;if(a<=A0)return k*q;const u=(a-A0)/(A1-A0),w=1-u*u*(3-2*u);return k*q+d*(1-w)},
 /* KAMERA (Ørjan 24.12: «Kamera må følge veien ikke bilen»): i løp orienteres kameraet etter banen, ikke bilens nese/fart.
    Mål = vektet snitt av banetangenten fra spillerens punkt og ~1,2 s kjøring fram (25–95 m, avtagende vekt) – glatter S-kurver og gir tidlig innsving.
    Bilen kan stå på skrå, sladde og vingle uten at bildet roterer; feil vei/spinn/langt ute: banens retning holdes. W.camDirector.road=false → gammel bilfølging. */
 roadOn(){const T=W.track;return this.road!==false&&!!(T&&T.line&&T.line.length>4)},
 roadIdx(pv){const T=W.track,L=T.line,n=L.length,rp=W.race&&W.race.player;let i=rp&&rp.veh===pv&&rp.idx>=0&&rp.idx<n?rp.idx:-1;
  if(i<0){let bd=1e18,s0=this._ri==null?0:this._ri-40,s1=this._ri==null?n:this._ri+40;if(this._ri==null){s0=0;s1=n}for(let k=s0;k<s1;k++){const kk=T.closed?((k%n)+n)%n:Math.max(0,Math.min(n-1,k)),p=L[kk],d=(p.x-pv.x)**2+(p.y-pv.y)**2;if(d<bd){bd=d;i=kk}}}
  this._ri=i;return i},
 roadTgt(pv,sp){const T=W.track,L=T.line,n=L.length,i=this.roadIdx(pv);if(i<0)return null;const D=E.clamp(sp*1.2,25,95);let ax=0,ay=0,d=0,k=i,prev=L[i];
  for(let q=0;q<80&&d<=D;q++){const p=L[k],w=1-.65*d/D;ax+=Math.cos(p.a||0)*w;ay+=Math.sin(p.a||0)*w;let nk=k+1;if(nk>=n){if(!T.closed)break;nk=0}const np=L[nk];d+=Math.hypot(np.x-p.x,np.y-p.y)||3;k=nk;prev=p}
  this._roadOff=null;{const p=L[i];this._roadOff=[pv.x-p.x,pv.y-p.y]}
  return ax||ay?Math.atan2(ay,ax):null},
 // kamerarykk: bilen glipper litt fram på skjermen ved kraftig gass fra lav fart / nitro og fjærer tilbake (px langs skjermens loddakse, − = opp)
 kickUp(v){this.kv=(this.kv||0)-v*Math.min(1,E.H/780)},
 update(rdt){const P=W.player,pv=P.veh;
  for(const e of W.events){if(e.t>this.seen||(e.t===this.seen&&!e._cam)){if(!e._cam){e._cam=1;try{this.onEvent(e)}catch(_){}}}}if(W.events.length)this.seen=W.events[W.events.length-1].t;
  let tx=P.x,ty=P.y,vx=P.vx,vy=P.vy,zt;const base=this.base(),sp=Math.hypot(vx,vy);
  // fartsretning (glattet, så kameraet ikke svaiper i sladd)
  if(sp>2.5){const h=Math.atan2(vy,vx);this.hd=this.hd==null?h:this.hd+E.angDiff(this.hd,h)*Math.min(1,rdt*(sp>12?3.2:5))}
  const hd=this.hd==null?(pv&&pv.a)||0:this.hd;
  // rotasjon først; videre regnes fartsretningen i skjermrom (ux,uy) – med r = 0 er det det samme som før
  this.updRot(rdt,pv,sp,vx,vy);const R0=W.cam.r||0,rc=Math.cos(R0),rs=Math.sin(R0),fol=this.followOn()&&!!pv;
  const ux=rc*Math.cos(hd)-rs*Math.sin(hd),uy=rs*Math.cos(hd)+rc*Math.sin(hd);
  // rykk ved kraftig gass fra lav fart (og ved nitro, se onEvent): liten fjær i skjermrom + kort zoompuls
  if(rdt>0){if(W.raceMode&&pv&&!W.input.locked&&!this.cin){const th=W.input.throttle||0;if(th>.8&&(this.thrP==null?1:this.thrP)<.45&&sp<14&&W.t-(this.kT==null?-9:this.kT)>.8){this.kT=W.t;this.kickUp(150+170*(1-sp/14));this.punch(.94,.5)}this.thrP=th}else this.thrP=1;
   const Kk=7.5;this.kv=(this.kv||0)+(-Kk*Kk*(this.kick||0)-2*.72*Kk*(this.kv||0))*rdt;this.kick=E.clamp((this.kick||0)+this.kv*rdt,-40,40)}
  // fart-zoom: litt nærmere i lav fart (bilen større), ut med farten, litt ekstra ut ved nitro
  const nit=pv&&pv.nitroOn?.9:1;this.spdZ=E.damp(this.spdZ,E.clamp(1.34-sp/52,.55,1.34)*nit,sp>this.lastSp?1.1:1.8,rdt);this.lastSp=sp;zt=base*this.spdZ;
  // framoverblikk ≥ 2,1 s: bilen legges bakerst i feltet som er fritt for HUD (this.safe, px) mot fartsretningen,
  // og zoomen settes så strekningen fra bilen til kanten av feltet dekker minst 2,1 s – også på tvers i stående modus
  // FIKS3-LØP (P2-C/D): bakmarg = 16 % av feltet langs fartsretningen (bilen står tydelig innenfor kanten, ikke helt ute), og et zoomgulv
  // som holder egen bil ≥ 18,5 CSS-px lang. Stående: bilstørrelsen vinner (framoverblikket blir det feltet gir). Liggende: gulvet gjelder bare
  // så lenge framoverblikket holder ≥ 1,85 s – langs den korte aksen zoomes det heller ut. Høyere gulv = mindre areal = bedre fps.
  const Sf=this.safe||{t:0,b:0,l:0,r:0},fx0=Sf.l,fx1=E.W-Sf.r,fy0=Sf.t,fy1=E.H-Sf.b,fcx=(fx0+fx1)/2,fcy=(fy0+fy1)/2,fw=fx1-fx0,fh=fy1-fy0;
  const land=E.W>E.H*1.15;let cxT,cyT,kb;
  if(fol){// KAMERA: følgemodus – fram er alltid opp: bilen lavt på skjermen (62 % → 74 % ned med farten), hele den lange aksen foran bilen.
   // Sideveis: henger kameraet etter i en sving, skyves bilen litt mot yttersida så man ser inn i svingen.
   kb=E.clamp((sp-3)/14,0,1);cyT=Math.min(fy1-(land?18:6),E.H*(land?.70+.14*kb:.60+.06*kb));const svx=sp>1?(rc*vx-rs*vy)/sp:0;
   // sideforskyvning høyst ±15 % av bredden (lederen 24.12: bilen gled inn over rattet); rotasjonen tar igjen raskere (ffK 0,85)
   if(this.roadOn()&&this._roadOff){// veifølging: bilen ligger til siden når den er ute av linja (veien står rolig); høyst ±20 % av bredden
    const o=this._roadOff,zz=this.z||4,sx2=(rc*o[0]-rs*o[1])*zz;cxT=fcx+E.clamp(sx2*.75,-.2*E.W,.2*E.W)}
   else cxT=fcx-E.clamp((this.om||0)*.3+svx*.4,-.15,.15)*E.W*kb;cxT=E.clamp(cxT,fx0+36,Sf.cx1!=null?Math.max(fcx,Sf.cx1):fx1-36);
   // aldri over kontrollene: bilen (± 16 px) holdes over toppen av ratt-/styreknapp-/høyreknappsonene den ellers ville overlappe
   {const hb=Math.max(16,((pv.car&&pv.car.len)||pv.len||4.2)*(this.z||4)*.5+4),zs=[],G=W.wheelGeom&&W.wheelGeom();if(G)zs.push([G.cx-G.R-12,G.cx+G.R+12,G.cy-G.R-12]);if(W.steerBtnRects){const B=W.steerBtnRects();zs.push([B.l.x-6,B.r.x+B.r.w+6,B.l.y-8])}
    const CR=W.ctrlRects();for(const k in CR){const r=CR[k];zs.push([r.x-6,r.x+r.w+6,r.y-8])}
    for(const z of zs)if(cxT+hb>z[0]&&cxT-hb<z[1])cyT=Math.min(cyT,z[2]-hb)}
   const ahead=Math.max(40,cyT-fy0),look=land?(this.lookL||1.7):(this.look||2.1);if(W.raceMode&&sp>1)zt=Math.min(zt,ahead/(sp*look));
   if(W.raceMode&&pv){const len=(pv.car&&pv.car.len)||pv.len||4.2,zCar=(this.carPx||17)/len*(W.zoomMul||1);this.zCar=zCar;zt=Math.max(zt,land&&sp>3?Math.min(zCar,ahead/(sp*(this.minLookL||1.35))):zCar)}}
  else{
  const mE=W.raceMode?Math.max(Sf.m==null?44:Math.min(44,Sf.m),.16*(Math.abs(ux)*fw+Math.abs(uy)*fh)):(Sf.m==null?44:Math.min(44,Sf.m));
  const hx=Math.max(20,fw/2-mE),hy=Math.max(20,fh/2-mE),e=Math.min(Math.abs(ux)>1e-3?hx/Math.abs(ux):1e9,Math.abs(uy)>1e-3?hy/Math.abs(uy):1e9);
  kb=W.raceMode?E.clamp((sp-3)/14,0,1):E.clamp((sp-3)/10,0,1)*.6;const ahead=e*(1+kb)+mE*.6,need=sp*(hx<hy?2.1+.2*Math.abs(ux):2.1+.2*Math.abs(uy)); // langs skjermens lange akse 2,1 s, på tvers 2,3 s; utzoomen ellers mindre i fart (bilen større)
  if(W.raceMode&&need>1)zt=Math.min(zt,ahead/need);
  if(W.raceMode&&pv){const len=(pv.car&&pv.car.len)||pv.len||4.2,zCar=(this.carPx||17)/len*(W.zoomMul||1);
   this.zCar=zCar;zt=Math.max(zt,land&&sp>3?Math.min(zCar,ahead/(sp*(this.minLook||1.85))):zCar)}
  cxT=fcx-ux*e*kb;cyT=fcy-uy*e*kb}
  zt=Math.max(zt,base*(W.raceMode?.3:.34));
  const pk=fol?4.5:3;this.csx=E.damp(this.csx==null?fcx:this.csx,cxT,pk,rdt);this.csy=E.damp(this.csy==null?fcy:this.csy,cyT,pk,rdt);
  // fartsfølelse i løp: fartslinjer fra ~90 km/t, uskarphet og lett risting over ~150 km/t
  if(W.raceMode&&pv&&!this.cin&&rdt>0){const kf=E.clamp((sp-25)/30,0,1);if(kf>0&&W.fx.speedLines)W.fx.speedLines(kf*(pv.nitroOn?1.3:.95));
   if(sp>40&&W.render&&W.render.blurBoost)W.render.blurBoost(E.clamp((sp-40)/40,0,.6),.2)} // fartsristing eies nå av render.js (FIKS2-FX); trauma bare ved krasj/landing
  let posK=40,zK=fol?3.2:2.2,lock=true;const rot=(ox,oy)=>[rc*ox+rs*oy,-rs*ox+rc*oy]; // skjermforskyvning → verden
  if(this.focusT>0){this.focusT-=rdt;const f=this.focusE;if(f&&f.x!=null){const w=E.clamp(this.focusT*2,0,1);lock=false;posK=5.5;const z0=this.z||zt,o=rot((this.csx-E.W/2)/z0,(this.csy-E.H/2)/z0);tx=E.lerp(tx-o[0],f.x,w);ty=E.lerp(ty-o[1],f.y,w);zt*=E.lerp(1,this.focusZ,w)}}
  const C0=this.cin;if(C0)lock=false;
  const C=this.cin;if(C){C.t+=rdt;const T=C.dur||4,u=E.clamp(C.t/T,0,1);
   if(C.name==='start'&&C.from&&C.to){const e2=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;tx=E.lerp(C.from.x,C.to.x,e2);ty=E.lerp(C.from.y,C.to.y,e2);zt=base*E.lerp(C.z0||.55,C.z1||1.05,e2);posK=20;zK=20;if(u>=1)this.cin=null}
   else if(C.name==='finish'){const en=C.ent||pv;if(en){const ang=(C.a0||0)+C.t*.75,r=E.lerp(2,6,E.clamp(C.t/1.5,0,1));tx=en.x+Math.cos(ang)*r;ty=en.y+Math.sin(ang)*r;zt=base*E.lerp(1.15,1.55,E.clamp(C.t/2,0,1));posK=3;zK=1.6}if(C.t>T)this.cin=null}
   else if(C.name==='podium'&&C.at){tx=C.at.x;ty=C.at.y;zt=base*(C.z||1.7)*(1+Math.sin(C.t*.4)*.03);posK=2.5;zK=1.5}
   else if(C.name==='menu'){const R=C.r||150,ang=C.t*.035+(C.a0||0);tx=(C.cx||W.SIZE/2)+Math.cos(ang)*R;ty=(C.cy||W.SIZE/2)+Math.sin(ang*1.3)*R*.7;zt=base*(C.z||.75);posK=1.2;zK=1}
   else if(C.name==='pan'&&C.at){tx=C.at.x;ty=C.at.y;zt=base*(C.z||1);posK=C.k||3;zK=C.k||3;if(C.dur&&C.t>C.dur)this.cin=null}}
  if(this.pzT>0){this.pzT-=rdt;const u=1-this.pzT/this.pzD,env=u<.18?E.outCubic(u/.18):1-E.outCubic((u-.18)/.82);this.pz=1+(this.pzA-1)*env}else this.pz=1;
  this.z=E.damp(this.z,zt,zK,rdt);
  // bilen står fast på sin skjermplass (csx/csy + rykk); kameraet følger den uten etterslep, så framoverblikket ikke spises av forsinkelse
  if(lock){const zz=this.z*(this.pz||1),o=rot((this.csx-E.W/2)/zz,(this.csy+(fol?this.kick||0:0)-E.H/2)/zz);tx=P.x-o[0];ty=P.y-o[1];if(this.unlockT>0){this.unlockT-=rdt;this.x=E.damp(this.x,tx,6,rdt);this.y=E.damp(this.y,ty,6,rdt)}else{this.x=tx;this.y=ty}}
  else{this.unlockT=.6;this.x=E.damp(this.x,tx,posK,rdt);this.y=E.damp(this.y,ty,posK,rdt)}
  W.cam.x=this.x;W.cam.y=this.y;W.cam.z=this.z*this.pz;W.camSet()}};
/* ---------- spillobjekt for Grane-motoren ---------- */
const GAME={key:'sving_by',name:'Sving',sub:'Byen lever – kjør, krasj, tjen penger',col:'#ffd166',
 how:['Venstre tommel: pek dit du vil kjøre eller gå','Høyre: gass, brems, håndbrekk, skyt · INN/UT','Kjør oppdrag, hold byen i gang – eller lag kaos'],
 titleExtra(c){const y=E.H*.57,W2=E.W;const t1='Styring: '+({retning:'Pek-og-kjør',ratt:'Ratt',knapper:'Knapper',vipp:'Vipp'}[W.settings.steer]||'Klassisk'),t2='Blod og kroppsdeler: '+(W.settings.gore?'På':'Av'),t3='Alle våpen, fri ammo: '+(W.settings.arsenal?'På':'Av'),t4='Regn: '+(W.settings.rain?'På (lett)':'Av');
  [[t1,y],[t2,y+36],[t3,y+72],[t4,y+108]].forEach(([t,yy])=>{c.fillStyle='rgba(255,255,255,.1)';E.rr(c,W2/2-130,yy-16,260,32,14);c.fill();E.txt(t,W2/2,yy,13,'#ffffff','center',700)})},
 titleTap(x,y){const yy=E.H*.57;if(Math.abs(x-E.W/2)<130){if(Math.abs(y-yy)<16){const o=['retning','ratt','knapper','klassisk'];W.settings.steer=o[(o.indexOf(W.settings.steer)+1)%o.length];W.saveSettings();return true}if(Math.abs(y-yy-108)<16){W.settings.rain=!W.settings.rain;W.saveSettings();if(W.weather){W.weather.auto=W.settings.rain;if(!W.settings.rain){W.weather.target=0;W.weather.rain=0;W.weather.wet=0}}return true}if(Math.abs(y-yy-36)<16){W.settings.gore=!W.settings.gore;W.saveSettings();return true}if(Math.abs(y-yy-72)<16){W.settings.arsenal=!W.settings.arsenal;W.saveSettings();return true}}return false},
 init(){W.reset()},
 start(){W.reset();W.toast('Velkommen til byen!','#ffd166')},
 idle(dt,rdt){W.input.throttle=0;W.step(Math.min(dt,1/30));W.updateCam(rdt)},
 update(dt,rdt){W.step(Math.min(dt,1/30));W.updateCam(rdt)},
 down(x,y,id){const zb=W.zoomBtns();if(E.inR(zb.out,x,y)){W.setZoom((W.zoomMul||1)/1.25);return}if(E.inR(zb.inn,x,y)){W.setZoom((W.zoomMul||1)*1.25);return}
  if(W.touchDown(x,y,id))return;W.free[id]={x,y};const ks=Object.keys(W.free);if(ks.length===2){const a=W.free[ks[0]],b=W.free[ks[1]];W.pinch={d:Math.hypot(a.x-b.x,a.y-b.y)||1,z:W.zoomMul||1};W.selected=null;return}for(const m of W.mods)if(m.tap&&m.tap(x,y))return;const p=W.toWorld(x,y);W.selected=W.buildingAt(p.x,p.y,1);if(W.selected)W.selT=0},
 move(x,y,id){if(W.free[id]){W.free[id]={x,y};const ks=Object.keys(W.free);if(ks.length===2&&W.pinch){const a=W.free[ks[0]],b=W.free[ks[1]];W.setZoom(W.pinch.z*Math.hypot(a.x-b.x,a.y-b.y)/W.pinch.d)}return}W.touchMove(x,y,id)},up(x,y,id){delete W.free[id];if(Object.keys(W.free).length<2)W.pinch=null;W.touchUp(x,y,id)},key(code,d){W.key(code,d)},
 draw(c){const z=W.cam.z;c.save();// (ingen fullskjerm-bakgrunn: W.drawGround dekker hele utsnittet)
  c.translate(E.W/2,E.H/2);if(W.cam.r)c.transform(W.cam.cr,W.cam.sr,-W.cam.sr,W.cam.cr,0,0);c.scale(z,z);c.translate(-W.cam.x,-W.cam.y);
  W.drawGround(c);W.drawRiver(c);W.drawHighway(c);for(const m of W.mods)if(m.drawGround)m.drawGround(c);for(const m of W.mods)if(m.drawDecal)m.drawDecal(c);
  W.drawSignals(c);for(const m of W.mods)if(m.drawLow)m.drawLow(c);
  if(W.player.dbg){const p=W.player.dbg.getPosition();c.fillStyle='#fff';c.beginPath();c.arc(p.x,p.y,.8,0,7);c.fill()}
  for(const m of W.mods)if(m.drawMid)m.drawMid(c);E.drawParts(c);W.drawBuildings(c);W.drawHighwayHigh(c);for(const m of W.mods)if(m.drawHigh)m.drawHigh(c);
  if(W.selected){const b=W.selected;c.strokeStyle='#ffd166';c.lineWidth=.5;c.setLineDash([1.5,1]);c.strokeRect(b.x0,b.y0,b.w,b.h);c.setLineDash([])}
  c.restore();for(const m of W.mods)if(m.drawLight)m.drawLight(c)},
 hud(c){const P=W.player,W2=E.W;
  E.txt(W.fmtTime(W.clock),16,28,20,'#ffffff','left',900);E.txt(Math.round(P.money)+' kr',16,52,16,'#ffd166','left',800);
  if(P.mode==='car'&&P.veh){const v=P.veh,sp=Math.hypot(P.vx,P.vy)*3.6;E.txt(Math.round(sp)+' km/t',16,76,13,'rgba(255,255,255,.75)','left',700);const hp=E.clamp((v.hp||1)/(v.maxHp||1),0,1);c.fillStyle='rgba(255,255,255,.15)';E.rr(c,16,88,90,6,3);c.fill();c.fillStyle=hp>.5?'#7dffb0':hp>.25?'#ffd166':'#ff5a5a';E.rr(c,16,88,90*hp,6,3);c.fill()}
  W.drawMinimap(c);W.drawZoomBtns(c);for(const m of W.mods)if(m.drawScreen)m.drawScreen(c);
  W.toasts.forEach((t,i)=>{const a=Math.min(1,(4-t.t)*2)*Math.min(1,t.t*6);E.txt(t.s,W2/2,E.H*.2+i*24,15,t.c,'center',800,a)});
  if(W.selected){W.selT=(W.selT||0)+1/60;const b=W.selected,lines=[b.name+(b.ruined?' (ruin)':'')].concat(W.econ.buildingInfo(b)||[]),w=Math.min(300,W2-30),h=24+lines.length*19,x=(W2-w)/2,y=E.H-h-130;
   c.fillStyle='rgba(10,12,20,.85)';E.rr(c,x,y,w,h,12);c.fill();lines.forEach((l,i)=>E.txt(l,x+14,y+18+i*19,i?12:14,i?'rgba(255,255,255,.8)':'#ffd166','left',i?500:800));if(W.selT>6)W.selected=null}
  W.drawControls(c)}};
