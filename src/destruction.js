/* ===== SVING – BY: ØDELEGGELSE (Agent ØDELEGGELSE) =====
   Bygninger delt i veggceller med egen hp (lazy: bare skadde bygg får celler og egen kropp), hull man kan kjøre inn i,
   delvis og full kollaps med støvsky og ruinhaug, murer i blokker, rekkverk og broseksjoner som raser, vann (plask/synking),
   krater i bakken og vannrør som sprekker. Overtar W.drawBuildings og W.damageBuilding. */
(function(){
'use strict';
const TAU=Math.PI*2,abs=Math.abs,hyp=Math.hypot,cos=Math.cos,sin=Math.sin,clamp=(v,a,b)=>v<a?a:v>b?b:v,rnd=(a,b)=>a+Math.random()*(b-a);
const DS={walls:[],wsegs:[],rails:[],railBodies:[],craters:[],geysers:[],q:[],pend:[],collapsing:[],ruins:[],holeB:[],vis:[],frame:0,step:0,lodT:0,wetT:0,pedWT:0,stats:{cells:0,collapses:0,walls:0,rails:0,secs:0,sunk:0,craters:0}};
W.DS=DS;
const KJ=1600;      // J per hp-poeng når en bil knuser en celle
const CELL=2.8;     // ønsket cellestørrelse (m)
// materialer: hp for ytterveggcelle, materiale for lyd/effekter, innvendig faktor
const BM={skur:[12,'wood',.6],laave:[35,'wood',.6],gard:[40,'wood',.6],hus:[55,'brick',.5],butikk:[75,'brick',.5],kafe:[65,'brick',.5],bensin:[45,'brick',.5],
 brann:[100,'brick',.5],politi:[110,'brick',.5],blokk:[120,'concrete',.5],kontor:[150,'concrete',.45],bank:[170,'concrete',.5],sykehus:[140,'concrete',.5],
 fabrikk:[130,'concrete',.45],matfabrikk:[120,'concrete',.45],gruve:[100,'concrete',.5],kraftverk:[150,'concrete',.45],lager:[90,'steel',.4],
 stalverk:[160,'steel',.45],raffineri:[110,'steel',.45],varehus:[95,'steel',.4],tank:[200,'steel',1]};
const MATSND={wood:'wood',brick:'stone',concrete:'stone',steel:'metal'};
const sfx=(n,x,y)=>{if(W.sfx.play)W.sfx.play(n,x,y)};
const near=(x,y,r)=>hyp(x-W.player.x,y-W.player.y)<r;
function bm(b){return BM[b.type]||[80,'concrete',.5]}

/* =====================================================================
   BYGNINGER: celler
   ===================================================================== */
function grid(b){if(b.G)return b.G;const nx=b.gnx,ny=b.gny,n=nx*ny,M=bm(b),G={nx,ny,n,cw:b.w/nx,ch:b.h/ny,hp:new Float32Array(n),mx:new Float32Array(n),st:new Uint8Array(n),cr:new Float32Array(n),sc:new Float32Array(n),hf:new Float32Array(n),fix:new Array(n).fill(null),
  nb:0,wb:0,wt:0,per:0,perB:0,detailed:false,mat:M[1],ord:[],seed:b.seed||Math.random()};
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=j*nx+i,p=i===0||j===0||i===nx-1||j===ny-1,h=M[0]*(p?1:M[2]);G.hp[k]=G.mx[k]=h;G.hf[k]=1;G.wt+=h;if(p)G.per++}
 b.G=G;return G}
DS.grid=grid;
const cellAt=(b,G,x,y)=>{const i=clamp(Math.floor((x-b.x0)/G.cw),0,G.nx-1),j=clamp(Math.floor((y-b.y0)/G.ch),0,G.ny-1);return j*G.nx+i};
const isPer=(G,k)=>{const i=k%G.nx,j=(k/G.nx)|0;return i===0||j===0||i===G.nx-1||j===G.ny-1};
function exposed(G,k){const i=k%G.nx,j=(k/G.nx)|0,nx=G.nx;if(i===0||j===0||i===nx-1||j===G.ny-1)return true;return G.st[k-1]||G.st[k+1]||G.st[k-nx]||G.st[k+nx]}
function cellC(b,G,k){const i=k%G.nx,j=(k/G.nx)|0;return{x:b.x0+(i+.5)*G.cw,y:b.y0+(j+.5)*G.ch}}
function addFix(b,G,k){if(G.fix[k]||G.st[k]||!b.body)return;const c=cellC(b,G,k);G.fix[k]=b.body.createFixture(PL.Box(G.cw/2,G.ch/2,PL.Vec2(c.x,c.y),0),{friction:.5,filterCategoryBits:W.CAT.STATIC,userData:k})}
function makeDetailed(b){const G=grid(b);if(G.detailed)return;if(W.pl.isLocked()){DS.q.push({t:'det',b});return}
 if(b.body){try{W.pl.destroyBody(b.body)}catch(e){}b.body=null}
 b.body=W.pl.createBody({type:'static',position:PL.Vec2(0,0)});b.body.setUserData(b);G.detailed=true;
 for(let k=0;k<G.n;k++)if(!G.st[k]&&exposed(G,k))addFix(b,G,k);
 if(DS.holeB.indexOf(b)<0)DS.holeB.push(b)}
// knus én celle (kalles bare utenfor fysikksteget)
function breakCell(b,k,dx,dy,quiet){const G=grid(b);if(G.st[k]||b.ruined)return false;if(!G.detailed)makeDetailed(b);
 G.st[k]=1;G.hp[k]=0;G.nb++;G.wb+=G.mx[k];if(isPer(G,k))G.perB++;DS.stats.cells++;
 if(G.fix[k]){try{b.body.destroyFixture(G.fix[k])}catch(e){}G.fix[k]=null}
 const i=k%G.nx,j=(k/G.nx)|0,nx=G.nx;
 for(const [di,dj] of[[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,c=j+dj;if(a<0||c<0||a>=nx||c>=G.ny)continue;const q=c*nx+a;if(!G.st[q]){addFix(b,G,q);G.cr[q]=Math.max(G.cr[q],.35)}}
 // delvis kollaps: naboceller synker litt
 for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const a=i+di,c=j+dj;if(a<0||c<0||a>=nx||c>=G.ny)continue;const q=c*nx+a;if(G.st[q])continue;let nbk=0;
  for(let ej=-1;ej<=1;ej++)for(let ei=-1;ei<=1;ei++){const a2=a+ei,c2=c+ej;if(a2<0||c2<0||a2>=nx||c2>=G.ny)continue;if(G.st[c2*nx+a2])nbk++}
  G.hf[q]=Math.min(G.hf[q],clamp(1-.11*Math.max(0,nbk-1)-((q*7919+G.seed*100)%10)/100,.38,1))}
 if(!quiet&&DS.fxN++<5){const c=cellC(b,G,k),per=isPer(G,k),H=b.hgt;
  if(G.mat==='wood'){W.fx.splinters&&W.fx.splinters(c.x,c.y,dx||0,dy||0,14);W.fx.dust(c.x,c.y,6)}
  else{W.fx.concrete?W.fx.concrete(c.x,c.y,7,.5,G.mat==='brick'?1:0):W.fx.dust(c.x,c.y,8);W.fx.debris(c.x,c.y,b.T.col,6,.3)}
  if(per&&G.mat!=='wood'&&H>4){W.fx.glassRain?W.fx.glassRain(c.x,c.y,rnd(3,Math.min(H,30)),10):W.fx.glass(c.x,c.y,8)}
  if(W.t-(b._sndT||0)>.12){b._sndT=W.t;sfx(G.mat==='wood'?'wood':'brick',c.x,c.y);if(per&&H>4&&Math.random()<.5)W.sfx.glass(c.x,c.y)}}
 return true}
// ustøttede celler (≥3 knuste naboer) raser også
function cascade(b){const G=b.G;if(!G||b.ruined)return;let n=0;for(let pass=0;pass<3;pass++){let any=false;for(let k=0;k<G.n;k++){if(G.st[k])continue;const i=k%G.nx,j=(k/G.nx)|0;let c=0,tot=0;
  for(const [di,dj] of[[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,q=j+dj;if(a<0||q<0||a>=G.nx||q>=G.ny)continue;tot++;if(G.st[q*G.nx+a])c++}
  if(tot>=2&&c>=3||tot<=2&&c>=tot&&G.nb>2){breakCell(b,k,0,0,n>3);n++;any=true}}if(!any)break}}
function updateHp(b){if(b.round){b.hp=Math.max(0,b.hpMax-(b.rdmg||0)-(b.fireDmg||0));b._hpCalc=b.hp;if(b.type==='tank'&&!b.blown&&b.hp<b.hpMax*.55){b.blown=true;DS.q.push({t:'boom',x:b.x,y:b.y,p:4.2,d:rnd(.3,1),b});if(W.ignite)W.ignite(b,3)}if(b.hp<=0&&!b.ruined)startCollapse(b);return}
 const G=b.G,frac=G?G.wb/Math.max(1,G.wt):0;b._frac=frac;const hp=Math.max(0,b.hpMax*(1-frac*2.5)-(b.fireDmg||0));b.hp=hp;b._hpCalc=hp;
 if(b.ruined||b.collapsing)return;const weak=b.T.weak||b.w*b.h<90;
 if(frac>(weak?.16:.34)||(G&&G.per>4&&G.perB/G.per>(weak?.3:.42))||b.hp<=b.hpMax*.02)startCollapse(b)}
// lokal skade fra eksplosjon/kule/krasj (x,y = senter, radius i meter). Uten x,y: strukturskade (brann).
W.damageBuilding=function(b,amount,x,y,radius){if(!b||!(amount>0)||b.ruined)return;
 if(x==null||y==null){b.fireDmg=(b.fireDmg||0)+amount;if(!b.round&&b.G&&Math.random()<amount*.02){const G=b.G,k=(Math.random()*G.n)|0;if(!G.st[k])G.cr[k]=Math.min(1,G.cr[k]+.15)}updateHp(b);return}
 if(b.round){const d=Math.max(0,hyp(x-b.x,y-b.y)-b.w/2),r=radius||1.5;if(d>r)return;const f=Math.pow(1-d/r,1.1);b.rdmg=(b.rdmg||0)+amount*f*(b.hpMax/600);
  const px=clamp(x,b.x0,b.x1),py=clamp(y,b.y0,b.y1);if(amount*f>4){W.fx.sparks(px,py,x-b.x,y-b.y,Math.min(20,amount*f/4|0));sfx('metal',px,py)}
  updateHp(b);return}
 const G=grid(b);radius=Math.max(.4,radius||1.6);const brk=[];
 const i0=clamp(Math.floor((x-radius-b.x0)/G.cw),0,G.nx-1),i1=clamp(Math.floor((x+radius-b.x0)/G.cw),0,G.nx-1),j0=clamp(Math.floor((y-radius-b.y0)/G.ch),0,G.ny-1),j1=clamp(Math.floor((y+radius-b.y0)/G.ch),0,G.ny-1);
 if(x+radius<b.x0||x-radius>b.x1||y+radius<b.y0||y-radius>b.y1)return;
 let tot=0;
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*G.nx+i;if(G.st[k])continue;const cx0=b.x0+i*G.cw,cy0=b.y0+j*G.ch,dx=Math.max(cx0-x,0,x-(cx0+G.cw)),dy=Math.max(cy0-y,0,y-(cy0+G.ch)),d=hyp(dx,dy);if(d>radius)continue;
  const f=Math.pow(1-d/radius,1.2),dm=amount*f;G.hp[k]-=dm;tot+=dm;G.cr[k]=Math.max(G.cr[k],clamp(1-G.hp[k]/G.mx[k],0,1));G.sc[k]=Math.max(G.sc[k],f*clamp(amount/60,0,1)*(radius>2.5?1:.3));if(G.cr[k]>.15||G.sc[k]>.05)G.dirty=true;if(G.hp[k]<=0)brk.push(k)}
 const px=clamp(x,b.x0,b.x1),py=clamp(y,b.y0,b.y1);
 if(tot>1.5){const n=Math.round(clamp(tot/10,2,9));if(G.mat==='wood')W.fx.splinters&&W.fx.splinters(px,py,px-b.x,py-b.y,n);else if(W.fx.concrete)W.fx.concrete(px,py,Math.max(2,n>>1),.4,G.mat==='brick'?1:0);else W.fx.dust(px,py,n>>1);W.fx.debris(px,py,b.T.col,n,.22);
  if(tot>6&&G.mat!=='wood'&&Math.random()<.6){W.fx.glassRain?W.fx.glassRain(px,py,rnd(2,Math.min(b.hgt,25)),8):W.fx.glass(px,py,6);if(Math.random()<.5)W.sfx.glass(px,py)}
  if(tot>12&&W.t-(b._sndT||0)>.1){b._sndT=W.t;sfx(G.mat==='wood'?'wood':'crumble',px,py)}}
 if(brk.length){if(W.pl.isLocked()){DS.q.push({t:'brk',b,cells:brk,dx:px-x,dy:py-y})}else{for(const k of brk)breakCell(b,k,px-x,py-y);cascade(b)}}
 updateHp(b);
 if(amount*1>b.hpMax*.05&&!b.burning&&Math.random()<.2&&W.ignite)W.ignite(b,.6)};

/* ---------- kollaps ---------- */
function startCollapse(b){if(b.collapsing||b.ruined)return;if(!b.round){const G=grid(b);for(let k=0;k<G.n;k++)G.hp[k]*=.3}b.collapsing=true;b.colT=0;b.colDur=1.9+Math.min(2.2,b.hgt*.04);DS.collapsing.push(b);DS.stats.collapses++;
 W.event('collapse',b.x,b.y,Math.max(b.w,b.h)+30,{ent:b});W.event('crash',b.x,b.y,60,{imp:60000,ent:b});
 sfx(b.T.weak?'crumble':'collapse',b.x,b.y);if(!b.T.weak)sfx('rumble',b.x,b.y);
 const d=hyp(b.x-W.player.x,b.y-W.player.y);if(d<110){E.shake(clamp((1-d/110)*(b.T.weak?.3:.7),0,.7));E.vib(Math.round(80*(1-d/110)))}
 if(W.fx.dustCloud)W.fx.dustCloud(b.x,b.y,Math.max(b.w,b.h)*.45,b.T.weak?15:40,b.G&&b.G.mat==='brick'?1:0);
 // folk og biler under raset
 for(const e of W.near(b.x,b.y,Math.max(b.w,b.h)/2+4,['person','animal','car'])){if(e.x<b.x0-2||e.x>b.x1+2||e.y<b.y0-2||e.y>b.y1+2)continue;
  if(e.kind==='car'){if(!e.wrecked&&e.hurt)e.hurt(b.T.weak?10:40,{type:'crash',zone:'f'});if(W.VK&&W.VK.addDent)W.VK.addDent(e,0,0,b.T.weak?8:18,0,0);if(e.glass)for(const k in e.glass)e.glass[k]=2}
  else if(e.hurt){try{e.hurt(b.T.weak?15:45,{type:'collapse',x:b.x,y:b.y})}catch(er){}}}}
function finishCollapse(b){b.collapsing=false;b.ruined=true;b.hp=0;b.burning=Math.min(b.burning||0,.4);
 if(b.body){try{W.pl.destroyBody(b.body)}catch(e){}b.body=null}if(b.G){b.G.fix.fill(null);b.G.detailed=false}
 // ruinhaug: forhåndsberegnede biter
 const R=E.seed((b.id*7919+13)|0),n=Math.min(110,Math.round(b.w*b.h/5)+10),rub=[],col=b.T.col,M=bm(b)[1],big=b.T.weak?.5:1,mh=Math.min(3.2,1+b.hgt*.06)*big;
 const pal=[W.shade(col,.5),W.shade(col,.68),W.shade(col,.85),W.shade(b.T.roof,.7),M==='wood'?'#5a4630':'#6b6862',M==='wood'?'#7a5a38':'#8a857c','#4a4640'];
 for(let i=0;i<n;i++){const u=R(),v=R(),cxm=b.x0+b.w*(.03+.94*u),cym=b.y0+b.h*(.03+.94*v),cen=1-Math.max(abs(u-.5),abs(v-.5))*2;
  rub.push({x:cxm,y:cym,r:(.3+R()*R()*1.3)*(b.T.weak?.7:1),h:mh*(.15+cen*.85)*(.6+R()*.5),c:pal[(R()*pal.length)|0],a:R()*TAU,k:4+(R()*3|0)})}
 rub.sort((p,q)=>p.h-q.h);b.rub=rub;b.rubH=mh;
 // veggstumper
 const st=[];if(!b.T.weak&&!b.round)for(let i=0;i<6;i++){const s=R(),side=(R()*4)|0,L=2+R()*4,H=2+R()*Math.min(9,b.hgt*.25);let x0,y0,x1,y1;
  if(side===0){x0=b.x0+s*(b.w-L);x1=x0+L;y0=b.y0;y1=b.y0+.6}else if(side===1){x0=b.x0+s*(b.w-L);x1=x0+L;y1=b.y1;y0=b.y1-.6}else if(side===2){y0=b.y0+s*(b.h-L);y1=y0+L;x0=b.x0;x1=b.x0+.6}else{y0=b.y0+s*(b.h-L);y1=y0+L;x1=b.x1;x0=b.x1-.6}
  st.push({x0,y0,x1,y1,h:H})}b.stumps=st;
 if(DS.ruins.indexOf(b)<0)DS.ruins.push(b);const hi=DS.holeB.indexOf(b);if(hi>=0)DS.holeB.splice(hi,1);
 // fysiske steinbiter rundt kanten
 const sp=W.VK&&W.VK.spawnDebris;if(sp&&near(b.x,b.y,140)){const m=Math.min(10,4+Math.round((b.w+b.h)/12));for(let i=0;i<m;i++){const a=Math.random()*TAU,px=clamp(b.x+cos(a)*b.w*.55,b.x0-1.5,b.x1+1.5),py=clamp(b.y+sin(a)*b.h*.55,b.y0-1.5,b.y1+1.5),s=rnd(.6,1.3);
   sp(px,py,Math.random()*TAU,s,s*rnd(.6,.9),Math.random()<.5?'#7d7a73':W.shade(col,.7),{kind:'rubble',mat:'stone',solid:true,flat:false,mass:s*s*180,vx:cos(a)*rnd(1,4),vy:sin(a)*rnd(1,4),w:rnd(-3,3),rebar:M==='concrete'&&Math.random()<.5})}}
 if(W.fx.dustCloud)W.fx.dustCloud(b.x,b.y,Math.max(b.w,b.h)*.6,b.T.weak?20:70,M==='brick'?1:0);
 sfx(b.T.weak?'wood':'rubble',b.x,b.y);const d=hyp(b.x-W.player.x,b.y-W.player.y);if(d<90)E.shake(clamp((1-d/90)*.45,0,.45));
 W.event('crash',b.x,b.y,50,{imp:50000,ent:b})}
function collapseUpdate(dt){for(let i=DS.collapsing.length-1;i>=0;i--){const b=DS.collapsing[i];b.colT+=dt/b.colDur;const k=Math.min(1,b.colT),vis=W.inView(b.x,b.y,Math.max(b.w,b.h)+20);
  if(vis){const H=b.hgt*(1-k*k),per=2*(b.w+b.h),nE=Math.min(6,1+per/25)|0;for(let e=0;e<nE;e++){if(Math.random()>dt*14)continue;let s=Math.random()*per,x,y;if(s<b.w){x=b.x0+s;y=b.y0}else if((s-=b.w)<b.h){x=b.x1;y=b.y0+s}else if((s-=b.h)<b.w){x=b.x1-s;y=b.y1}else{s-=b.w;x=b.x0;y=b.y1-s}
    if(W.fx.concrete)W.fx.concrete(x,y,3,Math.random()*Math.max(1,H),b.G&&b.G.mat==='brick'?1:0);else W.fx.dust(x,y,3);if(Math.random()<.3&&H>4&&b.G&&b.G.mat!=='wood'&&W.fx.glassRain)W.fx.glassRain(x,y,H*Math.random(),5)}
   if(near(b.x,b.y,70)&&Math.random()<dt*20)E.shake(.06*(1-k))}
  if(b.colT>=1){DS.collapsing.splice(i,1);finishCollapse(b)}}}

/* ---------- bil mot bygning: gjennombrudd (pre-solve) ---------- */
function preSolve(contact){const fa=contact.getFixtureA(),fb=contact.getFixtureB(),ba=fa.getBody(),bb=fb.getBody(),A=ba.getUserData(),B=bb.getUserData();if(!A&&!B)return;
 let me=null,fx=null,ob=null,o=null,carIsA=false;
 if(A&&(A.kind==='building'||A.kind==='wall'||A.kind==='rail')){me=A;fx=fa;ob=bb;o=B;carIsA=false}else if(B&&(B.kind==='building'||B.kind==='wall'||B.kind==='rail')){me=B;fx=fb;ob=ba;o=A;carIsA=true}
 if(!me||!o||!ob.isDynamic())return;
 if(o._dsStep===DS.step&&o._dsMe===me){contact.setEnabled(false);return}
 const wm=contact.getWorldManifold(null);if(!wm)return;const n=wm.normal,v=ob.getLinearVelocity(),vn=carIsA?(v.x*n.x+v.y*n.y):-(v.x*n.x+v.y*n.y);if(vn<2)return;
 const m=ob.getMass(),pt=wm.points[0]||ob.getPosition(),ux=carIsA?n.x:-n.x,uy=carIsA?n.y:-n.y; // (ux,uy) = inn i hindringen
 if(me.kind==='wall'||me.kind==='rail'){const blk=fx.getUserData();if(!blk||blk.st)return;const p=m*vn;if(p<blk.brk)return;
  contact.setEnabled(false);o._dsStep=DS.step;o._dsMe=me;DS.pend.push({t:me.kind,blk,car:o,ob,vn,m,ux,uy,x:pt.x,y:pt.y,p});return}
 const b=me;if(o.kind!=='car'||b.round||b.ruined)return;
 const G=grid(b);let k0=fx.getUserData();if(!(typeof k0==='number'))k0=cellAt(b,G,pt.x+ux*.3,pt.y+uy*.3);if(G.st[k0])return;
 const tx=-uy,ty=ux,hw=(o.wid||1.9)*.45,cells=[k0];for(const s of[-1,1]){const k=cellAt(b,G,pt.x+ux*.3+tx*hw*s,pt.y+uy*.3+ty*hw*s);if(!G.st[k]&&cells.indexOf(k)<0)cells.push(k)}
 let need=0;for(let i=0;i<cells.length;i++)need+=Math.max(0,G.hp[cells[i]])*KJ*(i?.55:1);
 const Ek=.5*m*vn*vn;if(Ek<need)return;
 contact.setEnabled(false);o._dsStep=DS.step;o._dsMe=b;DS.pend.push({t:'bld',b,cells,car:o,ob,vn,m,ux,uy,x:pt.x,y:pt.y,E:need})}
function processPend(){if(!DS.pend.length)return;const L=DS.pend;DS.pend=[];const VK=W.VK||{};
 for(const P of L){const ob=P.ob,car=P.car;if(!ob||!car||car._dead)continue;
  let vn2=P.vn,loss=0;
  if(P.t==='bld'){vn2=Math.sqrt(Math.max(0,P.vn*P.vn-2*P.E/P.m));for(const k of P.cells)breakCell(P.b,k,P.ux,P.uy);cascade(P.b);updateHp(P.b);
   if(W.fx.concrete)W.fx.concrete(P.x,P.y,8,.6,P.b.G.mat==='brick'?1:0);W.sfx.crash(P.m*(P.vn-vn2)*1.2,P.x,P.y,P.b.G.mat==='wood'?'wood':'concrete')}
  else if(P.t==='wall'){const blk=P.blk;loss=blk.loss;vn2=P.vn*(1-loss);breakWall(blk,P.ux*P.vn,P.uy*P.vn,P.p)}
  else if(P.t==='rail'){const blk=P.blk;loss=.18;vn2=P.vn*(1-loss);breakRail(blk,P.ux*P.vn,P.uy*P.vn)}
  const dv=P.vn-vn2,lv=ob.getLinearVelocity();ob.setLinearVelocity(PL.Vec2(lv.x-P.ux*dv,lv.y-P.uy*dv));
  if(car.kind==='car'&&VK.vehImpact&&dv>1){VK.vehImpact(car,P.b||P.blk,{imp:dv*P.m*(P.t==='bld'?1:1.3),timp:0,x:P.x,y:P.y,rvx:lv.x,rvy:lv.y,nx:P.ux,ny:P.uy},1);
   const pl=car===W.player.veh;if(pl){E.shake(clamp(dv/18,.12,.6));if(dv>6){E.stop(Math.min(.08,dv*.004));E.vib(Math.min(110,dv*6))}}
   W.event('crash',P.x,P.y,clamp(8+dv*2,10,50),{imp:dv*P.m,ent:car,other:P.b||P.blk})}}}

/* =====================================================================
   MURER (blokker med hp, lazy kropper)
   ===================================================================== */
const WM={betong:{L:2.4,brk:21000,loss:.4,hp:60,top:'#9c9a94',side:'#7a7872',col:'#8d8a84'},stein:{L:1.6,brk:12500,loss:.3,hp:40,top:'#8a8274',side:'#6a6358',col:'#7d7466'},tegl:{L:1.4,brk:8500,loss:.22,hp:28,top:'#a85a44',side:'#7e3f30',col:'#9a4e3a'}};
function genWalls(){DS.walls=[];DS.wsegs=[];for(const sp of W.propSpots){if(sp.type!=='mur')continue;const M=WM[sp.mat]||WM.betong,horiz=abs(sp.x1-sp.x0)>abs(sp.y1-sp.y0),L=horiz?abs(sp.x1-sp.x0):abs(sp.y1-sp.y0);if(L<.5)continue;
  const n=Math.max(1,Math.round(L/M.L)),bl=L/n,th=(sp.thick||.5)/2,seg={kind:'wall',mat:sp.mat==='tegl'?'stone':'stone',wmat:sp.mat,blocks:[],body:null,x0:Math.min(sp.x0,sp.x1)-th,y0:Math.min(sp.y0,sp.y1)-th,x1:Math.max(sp.x0,sp.x1)+th,y1:Math.max(sp.y0,sp.y1)+th,h:sp.h||1.5,M};
  const sx=Math.min(sp.x0,sp.x1),sy=Math.min(sp.y0,sp.y1);
  for(let i=0;i<n;i++){const b={kind:'wallblk',seg,i,st:0,hp:M.hp,mx:M.hp,brk:M.brk,loss:M.loss,cr:0,fix:null,seed:Math.random()};
   if(horiz){b.x0=sx+i*bl;b.x1=b.x0+bl;b.y0=sp.y0-th;b.y1=sp.y0+th}else{b.y0=sy+i*bl;b.y1=b.y0+bl;b.x0=sp.x0-th;b.x1=sp.x0+th}b.cx=(b.x0+b.x1)/2;b.cy=(b.y0+b.y1)/2;seg.blocks.push(b);DS.walls.push(b)}
  DS.wsegs.push(seg)}}
function wallLOD(){const P=W.player;for(const s of DS.wsegs){const dx=Math.max(s.x0-P.x,0,P.x-s.x1),dy=Math.max(s.y0-P.y,0,P.y-s.y1),d=hyp(dx,dy);
  if(!s.body&&d<120){s.body=W.pl.createBody({type:'static',position:PL.Vec2(0,0)});s.body.setUserData(s);for(const b of s.blocks)if(!b.st)b.fix=s.body.createFixture(PL.Box((b.x1-b.x0)/2,(b.y1-b.y0)/2,PL.Vec2(b.cx,b.cy),0),{friction:.6,filterCategoryBits:W.CAT.STATIC,userData:b})}
  else if(s.body&&d>150){try{W.pl.destroyBody(s.body)}catch(e){}s.body=null;for(const b of s.blocks)b.fix=null}}}
function breakWall(b,vx,vy,p){if(b.st)return;if(W.pl.isLocked()){DS.q.push({t:'wall',b,vx,vy,p});return}const s=b.seg,M=s.M;b.st=1;DS.stats.walls++;
 if(b.fix&&s.body){try{s.body.destroyFixture(b.fix)}catch(e){}}b.fix=null;
 const sp=W.VK&&W.VK.spawnDebris,w=b.x1-b.x0,h=b.y1-b.y0,L=Math.max(w,h),T=Math.min(w,h),horiz=w>h,sv=Math.hypot(vx||0,vy||0);
 if(sp&&near(b.cx,b.cy,150)){const nP=s.wmat==='betong'?2+(Math.random()*2|0):s.wmat==='stein'?4:5;
  for(let i=0;i<nP;i++){const t=(i+.5)/nP-.5,px=b.cx+(horiz?t*L:0),py=b.cy+(horiz?0:t*L),ss=s.wmat==='betong'?L/nP*rnd(.8,1.1):s.wmat==='stein'?rnd(.45,.65):rnd(.28,.4),hh=s.wmat==='betong'?Math.max(.35,T):ss*rnd(.7,1);
   sp(px,py,(horiz?0:Math.PI/2)+rnd(-.4,.4),ss,hh,s.wmat==='tegl'?(Math.random()<.5?'#a85a44':'#8e4a36'):Math.random()<.5?M.top:M.col,{kind:'rubble',mat:'stone',flat:false,mass:s.wmat==='betong'?ss*hh*420:ss*hh*260,vx:(vx||0)*rnd(.35,.7)+rnd(-1.5,1.5),vy:(vy||0)*rnd(.35,.7)+rnd(-1.5,1.5),w:rnd(-4,4),rebar:s.wmat==='betong'})}}
 if(W.fx.concrete)W.fx.concrete(b.cx,b.cy,8,.5,s.wmat==='tegl'?1:0);else W.fx.dust(b.cx,b.cy,6);W.fx.debris(b.cx,b.cy,M.col,10,.2);
 sfx(s.wmat==='betong'?'crumble':'brick',b.cx,b.cy);
 // naboblokker tar skade, og ved svært hardt treff ryker de også
 for(const q of s.blocks){if(q.st||abs(q.i-b.i)!==1)continue;q.cr=Math.min(1,q.cr+.4);if(p>b.brk*2.2&&Math.random()<.6)DS.q.push({t:'wall',b:q,vx:vx*.6,vy:vy*.6,p:p*.5})}}
function damageWall(b,amount,vx,vy){if(!b||b.st)return;b.hp-=amount;b.cr=clamp(1-b.hp/b.mx,0,1);if(amount>2){W.fx.dust(b.cx,b.cy,2);W.fx.debris(b.cx,b.cy,b.seg.M.col,3,.12)}if(b.hp<=0)breakWall(b,vx||0,vy||0,0)}
function drawWalls(c){const v=W.cam.view,K=W.PERS,CX=W.cam.x,CY=W.cam.y;
 for(const s of DS.wsegs){if(s.x1<v.x0-2||s.x0>v.x1+2||s.y1<v.y0-2||s.y0>v.y1+2)continue;const M=s.M,h=s.h;
  for(const b of s.blocks){if(b.x1<v.x0||b.x0>v.x1||b.y1<v.y0||b.y0>v.y1)continue;
   if(b.st){c.fillStyle='rgba(40,36,30,.55)';c.fillRect(b.x0,b.y0,b.x1-b.x0,b.y1-b.y0);c.fillStyle=M.col;const n=4;for(let i=0;i<n;i++){const u=((b.seed*97+i*.37)%1),w2=((b.seed*53+i*.61)%1);c.fillRect(b.x0+u*(b.x1-b.x0)-.12,b.y0+w2*(b.y1-b.y0)-.1,.28,.22)}continue}
   const x0=b.x0,y0=b.y0,x1=b.x1,y1=b.y1,X=(x)=>x+(x-CX)*h*K,Y=(y)=>y+(y-CY)*h*K;
   c.fillStyle=M.side;c.beginPath();
   if(CY>y1){c.moveTo(x0,y1);c.lineTo(x1,y1);c.lineTo(X(x1),Y(y1));c.lineTo(X(x0),Y(y1))}else if(CY<y0){c.moveTo(x0,y0);c.lineTo(x1,y0);c.lineTo(X(x1),Y(y0));c.lineTo(X(x0),Y(y0))}
   if(CX>x1){c.moveTo(x1,y0);c.lineTo(x1,y1);c.lineTo(X(x1),Y(y1));c.lineTo(X(x1),Y(y0))}else if(CX<x0){c.moveTo(x0,y0);c.lineTo(x0,y1);c.lineTo(X(x0),Y(y1));c.lineTo(X(x0),Y(y0))}
   c.fill();
   const tx0=X(x0),ty0=Y(y0),tx1=X(x1),ty1=Y(y1);c.fillStyle=M.top;c.fillRect(tx0,ty0,tx1-tx0,ty1-ty0);
   c.strokeStyle='rgba(0,0,0,.28)';c.lineWidth=.05;c.beginPath();
   if(s.wmat==='tegl'){const horiz=x1-x0>y1-y0,L=horiz?tx1-tx0:ty1-ty0;for(let u=.35;u<L;u+=.35){if(horiz){c.moveTo(tx0+u,ty0);c.lineTo(tx0+u,ty1)}else{c.moveTo(tx0,ty0+u);c.lineTo(tx1,ty0+u)}}}
   else if(s.wmat==='stein'){for(let i=0;i<3;i++){const u=((b.seed*31+i*.33)%1);if(x1-x0>y1-y0){c.moveTo(tx0+u*(tx1-tx0),ty0);c.lineTo(tx0+u*(tx1-tx0)+.1,ty1)}else{c.moveTo(tx0,ty0+u*(ty1-ty0));c.lineTo(tx1,ty0+u*(ty1-ty0)+.1)}}}
   else{c.moveTo(tx1,ty0);c.lineTo(tx1,ty1)}
   c.stroke();
   if(b.cr>.15){c.strokeStyle='rgba(20,16,12,.7)';c.lineWidth=.06;c.beginPath();const mx=(tx0+tx1)/2,my=(ty0+ty1)/2;c.moveTo(mx-.3,my-.1);c.lineTo(mx,my+.08);c.lineTo(mx+.25,my-.05);if(b.cr>.5){c.moveTo(mx,my+.08);c.lineTo(mx+.1,my+.3)}c.stroke()}}}}

/* =====================================================================
   BROER: rekkverk og seksjoner
   ===================================================================== */
function genRails(){DS.rails=[];DS.railBodies=[];for(const br of W.bridges||[]){const body=W.pl.createBody({type:'static',position:PL.Vec2(0,0)}),ud={kind:'rail',mat:'metal',bridge:br};body.setUserData(ud);DS.railBodies.push(body);br._railBody=body;
  for(let si=0;si<br.secs.length;si++){const s=br.secs[si];for(let h2=0;h2<2;h2++){const y0=E.lerp(s.y0,s.y1,h2/2),y1=E.lerp(s.y0,s.y1,(h2+1)/2);
   for(const side of[0,1]){const x=side?br.x1+.05:br.x0-.05,r={kind:'railblk',br,si,side,x,y0,y1,st:0,hp:30,mx:30,brk:9500,seed:Math.random(),fix:null};
    r.fix=body.createFixture(PL.Box(.16,(y1-y0)/2,PL.Vec2(x,(y0+y1)/2),0),{friction:.35,filterCategoryBits:W.CAT.STATIC,userData:r});DS.rails.push(r)}}}}}
function breakRail(r,vx,vy){if(r.st)return;if(W.pl.isLocked()){DS.q.push({t:'rail',r,vx,vy});return}r.st=1;DS.stats.rails++;const body=r.br._railBody;if(r.fix&&body){try{body.destroyFixture(r.fix)}catch(e){}}r.fix=null;
 const sp=W.VK&&W.VK.spawnDebris,cy=(r.y0+r.y1)/2;if(sp&&near(r.x,cy,150))sp(r.x+(r.side?.5:-.5),cy,Math.PI/2+rnd(-.3,.3),r.y1-r.y0,.18,'#bdb8ae',{kind:'debris',mat:'metal',flat:false,mass:90,vx:(vx||0)*.6+(r.side?2:-2),vy:(vy||0)*.6,w:rnd(-2,2)});
 W.fx.sparks(r.x,cy,vx||0,vy||0,16);sfx('clank',r.x,cy);sfx('metal',r.x,cy);W.damageBridge(r.x,cy,40)}
function railAt(br,si){return DS.rails.filter(r=>r.br===br&&r.si===si)}
W.damageBridge=function(x,y,amount){if(!(amount>0)||!W.bridges)return;for(const br of W.bridges){if(x<br.x0-1.5||x>br.x1+1.5||y<br.y0||y>br.y1)continue;for(let si=0;si<br.secs.length;si++){const s=br.secs[si];if(y<s.y0||y>s.y1||s.broken)continue;damageSec(br,si,amount,x,y);return}}};
function damageSec(br,si,amount,x,y){const s=br.secs[si];if(s.broken)return;s.hp-=amount;s.crack=clamp(1-s.hp/s.maxhp,0,1);
 if(amount>8){const px=x==null?(br.x0+br.x1)/2:clamp(x,br.x0,br.x1),py=y==null?(s.y0+s.y1)/2:y;if(W.fx.concrete)W.fx.concrete(px,py,Math.min(10,amount/15|0)+2,.3,0);W.fx.debris(px,py,'#8d8b86',6,.22);if(amount>40)sfx('crumble',px,py)}
 if(s.hp<=0)collapseSec(br,si)}
function collapseSec(br,si){const s=br.secs[si];if(s.broken)return;if(W.pl.isLocked()){DS.q.push({t:'sec',br,si});return}s.broken=true;s.hp=0;s.crack=1;DS.stats.secs++;
 if(W.blockEdge)W.blockEdge(br.nodeA,br.nodeB);
 const cx=(br.x0+br.x1)/2,cy=(s.y0+s.y1)/2;W.event('bridge_collapse',cx,cy,60,{bridge:br,sec:si});W.event('crash',cx,cy,60,{imp:60000,ent:null});
 sfx('collapse',cx,cy);sfx('bigsplash',cx,cy);for(let i=0;i<4;i++)W.fx.splash&&W.fx.splash(rnd(br.x0,br.x1),rnd(s.y0,s.y1),2.5+Math.random()*2);
 if(W.fx.dustCloud)W.fx.dustCloud(cx,cy,8,30,0);const d=hyp(cx-W.player.x,cy-W.player.y);if(d<110){E.shake(clamp((1-d/110)*.6,0,.6));E.vib(90)}
 for(const r of railAt(br,si))if(!r.st){r.st=1;if(r.fix&&br._railBody){try{br._railBody.destroyFixture(r.fix)}catch(e){}}r.fix=null}
 const sp=W.VK&&W.VK.spawnDebris;if(sp)for(let i=0;i<5;i++)sp(rnd(br.x0+1,br.x1-1),rnd(s.y0+1,s.y1-1),Math.random()*TAU,rnd(.8,1.6),rnd(.6,1),'#8d8b86',{kind:'rubble',mat:'stone',flat:false,mass:220,vx:rnd(-2,2),vy:rnd(-2,2),rebar:true});
 for(const k of[si-1,si+1]){if(k<0||k>=br.secs.length)continue;const q=br.secs[k];if(!q.broken){q.hp=Math.min(q.hp,q.maxhp*.55);q.crack=Math.max(q.crack,.5)}}
 // folk på seksjonen faller i vannet
 for(const p of W.near(cx,cy,Math.max(10,(s.y1-s.y0)),['person','animal'])){if(p.x<br.x0-.5||p.x>br.x1+.5||p.y<s.y0||p.y>s.y1)continue;if(p.hurt)try{p.hurt(10,{type:'fall',x:p.x,y:p.y})}catch(e){}W.fx.splash&&W.fx.splash(p.x,p.y,1)}
 // AI-ruter som går over broen planlegges på nytt
 for(const v of W.vehicles){const ai=v.ai;if(!ai||!ai.route||!ai.route.nodes||!v.goTo)continue;const N=ai.route.nodes;let hit=false;for(let i=0;i<N.length-1;i++)if((N[i]===br.nodeA&&N[i+1]===br.nodeB)||(N[i]===br.nodeB&&N[i+1]===br.nodeA)){hit=true;break}
  if(hit){try{v.goTo(ai.tx,ai.ty,ai.opts||{},ai.cb)}catch(e){}}}}
function drawRails(c){const v=W.cam.view;if(!W.bridges||!W.river||W.river.y1<v.y0||W.river.y0>v.y1)return;
 for(const r of DS.rails){if(r.x<v.x0-2||r.x>v.x1+2||r.y1<v.y0||r.y0>v.y1)continue;const s=r.br.secs[r.si];if(s.broken)continue;
  if(r.st){const xx=r.side?r.br.x1-.1:r.br.x0-.25;c.fillStyle='#1f4f6a';c.fillRect(r.side?r.br.x1:xx,r.y0,.25,r.y1-r.y0);c.fillStyle='#7a776f';c.fillRect(r.side?r.br.x1-.12:r.br.x0,r.y0,.12,r.y1-r.y0);
   c.strokeStyle='#9a958c';c.lineWidth=.1;c.beginPath();c.moveTo(r.x,r.y0);c.lineTo(r.x+(r.side?.6:-.6),r.y0+.9);c.moveTo(r.x,r.y1);c.lineTo(r.x+(r.side?.4:-.5),r.y1-1);c.stroke();continue}
  c.fillStyle='#6e6a62';for(let y=r.y0+.5;y<r.y1;y+=1.4)c.fillRect(r.x-.11,y-.09,.22,.18);
  if(r.hp<r.mx){c.fillStyle='rgba(0,0,0,.35)';c.fillRect(r.x-.15,(r.y0+r.y1)/2-.5,.3,1)}}}

/* =====================================================================
   KRATER, ASFALTSPREKKER OG VANNRØR
   ===================================================================== */
const craterSpr=[];
function mkCrater(seed){const S=128,cv=document.createElement('canvas');cv.width=cv.height=S;const x=cv.getContext('2d'),R=E.seed(seed),h=S/2;
 // sprekker ut fra krateret
 x.strokeStyle='rgba(12,10,8,.75)';x.lineCap='round';for(let i=0;i<9;i++){let a=R()*TAU,r=h*.42,px=h+cos(a)*r,py=h+sin(a)*r;x.lineWidth=1.6;x.beginPath();x.moveTo(px,py);const L=h*(.25+R()*.3);for(let s=0;s<5;s++){a+=(R()-.5)*.9;px+=cos(a)*L/5;py+=sin(a)*L/5;x.lineTo(px,py);x.lineWidth=Math.max(.4,1.6-s*.3)}x.stroke()}
 let g=x.createRadialGradient(h,h,0,h,h,h*.5);g.addColorStop(0,'rgba(20,16,12,.95)');g.addColorStop(.55,'rgba(48,38,28,.92)');g.addColorStop(.82,'rgba(92,78,60,.85)');g.addColorStop(1,'rgba(92,78,60,0)');x.fillStyle=g;x.beginPath();
 for(let i=0;i<=16;i++){const a=i/16*TAU,r=h*(.44+R()*.08);x.lineTo(h+cos(a)*r,h+sin(a)*r)}x.closePath();x.fill();
 // kant med asfaltflak
 for(let i=0;i<22;i++){const a=R()*TAU,r=h*(.36+R()*.16),s=2+R()*5;x.fillStyle=R()<.5?'rgba(58,60,66,.95)':'rgba(84,74,60,.9)';x.save();x.translate(h+cos(a)*r,h+sin(a)*r);x.rotate(R()*TAU);x.fillRect(-s/2,-s/3,s,s*.66);x.restore()}
 g=x.createRadialGradient(h*.92,h*.9,0,h,h,h*.3);g.addColorStop(0,'rgba(0,0,0,.6)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,S,S);
 return cv}
function addCrater(x,y,r){if(!craterSpr.length)for(let i=0;i<3;i++)craterSpr.push(mkCrater(77+i*31));
 for(const q of DS.craters){if(hyp(q.x-x,q.y-y)<Math.max(q.r,r)*.6){q.r=Math.min(6,Math.max(q.r,r)*1.12);return q}}
 const q={x,y,r,k:(Math.random()*3)|0,a:Math.random()*TAU};DS.craters.push(q);if(DS.craters.length>40)DS.craters.shift();DS.stats.craters++;return q}
W.addCrater=addCrater;
function drawCraters(c){const v=W.cam.view;for(const q of DS.craters){const R=q.r*2;if(q.x+R<v.x0||q.x-R>v.x1||q.y+R<v.y0||q.y-R>v.y1)continue;c.save();c.translate(q.x,q.y);c.rotate(q.a);c.drawImage(craterSpr[q.k],-R,-R,R*2,R*2);c.restore()}}
function geyserUpdate(dt){for(let i=DS.geysers.length-1;i>=0;i--){const g=DS.geysers[i];g.t+=dt;if(g.t>g.life){DS.geysers.splice(i,1);continue}const k=g.t<1?g.t:g.t>g.life-3?(g.life-g.t)/3:1;g.k=k;
  if(W.inView(g.x,g.y,25)){if(W.fx.geyser)W.fx.geyser(g.x,g.y,k);else W.fx.water(g.x,g.y,0,-1,3*k);if(Math.random()<dt*3&&W.fx.puddle)W.fx.puddle(g.x+rnd(-3,3),g.y+rnd(-3,3),1+Math.random(),25)}
  if(W.extinguish&&Math.random()<dt*2)W.extinguish(g.x,g.y,6,.05);g.snd-=dt;if(g.snd<=0&&near(g.x,g.y,60)){g.snd=1.6;sfx('geyser',g.x,g.y)}}}
function drawGeysers(c){for(const g of DS.geysers){if(!W.inView(g.x,g.y,12))continue;const h=9*g.k;for(let i=0;i<8;i++){const f=((W.t*2.4+i/8)%1),p=W.persp(g.x+sin(i*2.1+W.t*3)*.4*f,g.y+cos(i*1.7)*.4*f,h*(1-(2*f-1)*(2*f-1)));c.fillStyle=`rgba(175,215,250,${.55*(1-f*.6)})`;c.beginPath();c.arc(p.x,p.y,.3+f*.7,0,TAU);c.fill()}
  const tp=W.persp(g.x,g.y,h);c.fillStyle='rgba(225,240,255,.65)';c.beginPath();c.arc(tp.x,tp.y,.7,0,TAU);c.fill()}}

/* ---------- eksplosjonskrok (kalles fra W.explode i vehicles.js) ---------- */
function onExplode(x,y,power,R,src){
 // broer
 if(W.bridges&&W.river&&y>W.river.y0-R&&y<W.river.y1+R){for(const br of W.bridges){if(x<br.x0-R||x>br.x1+R)continue;for(let si=0;si<br.secs.length;si++){const s=br.secs[si];if(s.broken)continue;const dx=Math.max(br.x0-x,0,x-br.x1),dy=Math.max(s.y0-y,0,y-s.y1),d=hyp(dx,dy),rr=4+power*3.5;if(d>rr)continue;damageSec(br,si,power*300*Math.pow(1-d/rr,1.2),x,y)}}
  for(const r of DS.rails){if(r.st)continue;const cy=(r.y0+r.y1)/2,d=hyp(r.x-x,cy-y);if(d<2+power*2.2&&Math.random()<.8)breakRail(r,(r.x-x)*3,(cy-y)*3)}}
 // murer
 const rw=2.5+power*3.2;for(const b of DS.walls){if(b.st||abs(b.cx-x)>rw+2||abs(b.cy-y)>rw+2)continue;const d=hyp(b.cx-x,b.cy-y);if(d>rw)continue;const f=1-d/rw;damageWall(b,power*80*f,(b.cx-x)/(d||1)*10*f,(b.cy-y)/(d||1)*10*f)}
 // krater + vannrør
 const g=W.groundAt(x,y);if(power>=.7&&g!=='water'&&g!=='bridge'&&!(W.buildingAt(x,y,-.3)&&!W.buildingAt(x,y,-.3).ruined)){addCrater(x,y,.6+power*.7);if(W.fx.dirt)W.fx.dirt(x,y,Math.round(3+power*2));
  if(power>=1.2&&(g==='road'||g==='sidewalk'||g==='krater')&&Math.random()<.3&&DS.geysers.length<4)DS.geysers.push({x,y,t:0,life:rnd(16,30),k:0,snd:0})}
 if(g==='water'&&W.fx.splash){W.fx.splash(x,y,1.5+power);sfx('bigsplash',x,y)}}
if(!W.explodeHooks)W.explodeHooks=[];if(W.explodeHooks.indexOf(onExplode)<0)W.explodeHooks.push(onExplode);

/* ---------- underlag ---------- */
function groundHook(x,y){for(const q of DS.craters){const dx=x-q.x,dy=y-q.y;if(dx*dx+dy*dy<q.r*q.r*.8)return 'krater'}
 for(const b of DS.ruins){if(x>b.x0-.5&&x<b.x1+.5&&y>b.y0-.5&&y<b.y1+.5)return 'ruin'}
 for(const b of DS.holeB){if(x>b.x0&&x<b.x1&&y>b.y0&&y<b.y1){const G=b.G;if(G&&G.st[cellAt(b,G,x,y)])return 'ruin'}}
 return null}

/* =====================================================================
   VANN
   ===================================================================== */
function inRiver(x,y){const R=W.river;return R&&y>R.y0&&y<R.y1&&W.groundAt(x,y)==='water'}
function enterWater(v){v.inWater=true;v.sinkT=0;const lv=v.body.getLinearVelocity(),sp=hyp(lv.x,lv.y),size=clamp(v.mass/1600*(.5+sp/14),.7,5.5);
 W.fx.splash&&W.fx.splash(v.x,v.y,size);W.fx.splash&&W.fx.splash(v.x+cos(v.a)*v.len*.35,v.y+sin(v.a)*v.len*.35,size*.6);sfx('bigsplash',v.x,v.y);W.event('crash',v.x,v.y,30,{imp:v.mass*sp,ent:v});
 try{v.body.setLinearDamping(1.6);v.body.setAngularDamping(2.5)}catch(e){}
 if(v.burning&&!v.wrecked){v.burning=false;v.burnT=0}else if(v.burning)v.wreckFire=0;v.siren=false;v.engine=Math.min(v.engine,.2);
 if(v===W.player.veh){E.shake(.3);W.toast('Bilen synker – kom deg ut!','#9cd2ff')}
 DS.stats.sunk++}
function sinkUpdate(v,dt){v.sinkT+=dt;const P=W.player;
 if(!v.sunk){if(W.inView(v.x,v.y,8)&&Math.random()<dt*(8-v.sinkT*1.5))W.fx.bubbles&&W.fx.bubbles(v.x+rnd(-1,1),v.y+rnd(-.6,.6),2);
  try{v.body.applyForceToCenter(PL.Vec2(v.mass*.25,0),true)}catch(e){} // svak strøm mot øst
  if(v===P.veh&&P.mode==='car'&&v.sinkT>1){if(W.spawnPerson&&W.exitVehicle)W.exitVehicle(true);else if(W.playerDown)W.playerDown('druknet')}
  if(v.driver==='ai'&&v.sinkT>1.4&&v.ejectDriver){try{if(W.canSwim)v.ejectDriver();else{v.driver=null;v.ai=null}}catch(e){}}
  if(v.sinkT>3.2){v.sunk=true;v.wrecked=true;v.hp=0;v.burning=false;v.ai=null;if(v.driver!=='player')v.driver=null;try{let f=v.body.getFixtureList();while(f){f.setFilterData({categoryBits:W.CAT.CAR,maskBits:0,groupIndex:0});f=f.getNext()}v.body.setLinearDamping(6)}catch(e){}
   W.fx.bubbles&&W.fx.bubbles(v.x,v.y,6)}}
 else if(v.sinkT>40&&!W.inView(v.x,v.y,10)&&v!==P.veh)W.remove(v)}
function waterUpdate(dt){const R=W.river;if(!R)return;DS.frame++;
 for(const v of W.vehicles){if(!v.body||v._dead)continue;if(v.inWater){sinkUpdate(v,dt);continue}if((DS.frame+v.id)%4)continue;if(v.y>R.y0-1&&v.y<R.y1+1&&inRiver(v.x,v.y))enterWater(v)}
 DS.wetT-=dt;if(DS.wetT<=0){DS.wetT=.2;const VK=W.VK;
  if(VK&&VK.debris)for(const d of VK.debris){if(!d.body||d.y<R.y0||d.y>R.y1)continue;if(inRiver(d.x,d.y)){const m=d.body.getMass();W.fx.splash&&W.fx.splash(d.x,d.y,clamp(m/150,.4,2.5));if(m>60)sfx('splash',d.x,d.y);try{W.pl.destroyBody(d.body)}catch(e){}d.body=null}}
  for(const p of W.props){if(!p.body||!p.body.isDynamic()||p.y<R.y0||p.y>R.y1)continue;if(inRiver(p.x,p.y)){W.fx.splash&&W.fx.splash(p.x,p.y,p.type==='tre'?2.5:1);sfx('splash',p.x,p.y);p.state='gone';W.remove(p)}}
  // reserve uten svømming
  if(!W.canSwim){const P=W.player;if(P.mode==='foot'&&P.ped&&inRiver(P.ped.x,P.ped.y)){DS.pedWT+=.2;if(DS.pedWT>2){DS.pedWT=0;W.playerDown&&W.playerDown('druknet')}}else DS.pedWT=0}}}

/* =====================================================================
   GENERISK TREFF (kuler, slag)
   ===================================================================== */
W.hitEntity=function(ent,amount,x,y,dx,dy){if(!ent)return 'concrete';amount=+amount||1;const VK=W.VK||{};
 if(ent.kind==='building'){W.damageBuilding(ent,amount,x,y,.7);const m=ent.round?'steel':bm(ent)[1];return m==='steel'?'metal':m==='wood'?'wood':'stone'}
 if(ent.kind==='wall'){let best=null,bd=1e9;for(const b of ent.blocks){if(b.st)continue;const d=hyp(b.cx-x,b.cy-y);if(d<bd){bd=d;best=b}}if(best)damageWall(best,amount,dx,dy);return 'stone'}
 if(ent.kind==='rail'){let best=null,bd=1e9;for(const r of DS.rails){if(r.st||r.br!==ent.bridge)continue;const d=hyp(r.x-x,(r.y0+r.y1)/2-y);if(d<bd){bd=d;best=r}}if(best){best.hp-=amount;if(best.hp<=0)breakRail(best,dx||0,dy||0)}return 'metal'}
 if(ent.kind==='car'){if(ent.hurt)ent.hurt(amount,{type:'bullet'});if(ent.glass&&Math.random()<.25){const k=['f','b','l','r'][(Math.random()*4)|0];ent.glass[k]=Math.min(2,ent.glass[k]+1);W.fx.glass(x,y,5)}return 'metal'}
 if(ent.kind==='prop'){const D=ent.D||{};if(ent.type==='tre')ent.shakeT=Math.min(1,(ent.shakeT||0)+.3);
  if(ent.explosive&&!ent.boomT&&amount>2){ent.boomT=rnd(.1,.5);ent.burning=Math.max(ent.burning||0,.5)}
  else if(D.st&&D.brk&&ent.state==='ok'&&amount*600>D.brk&&VK.breakStatic){if(W.pl.isLocked())DS.q.push({t:'prop',p:ent,dx,dy});else VK.breakStatic(ent,{x:ent.x,y:ent.y,vx:(dx||0)*6,vy:(dy||0)*6,vn:0,m:0,ob:null,other:null})}
  else if(D.brkImp&&ent.state==='ok'&&amount>6&&VK.shatterProp)VK.shatterProp(ent,{rvx:-(dx||0),rvy:-(dy||0)});
  if(ent.type==='busskur'&&ent.state==='ok'&&VK.breakStatic&&!W.pl.isLocked())VK.breakStatic(ent,{x:ent.x,y:ent.y,vx:0,vy:0,vn:0,m:0,ob:null,other:null});
  return D.mat==='wood'?'wood':D.mat==='glass'?'glass':D.mat==='plastic'?'soft':'metal'}
 if(ent.kind==='debris'||ent.kind==='rubble'){if(ent.body)ent.body.applyLinearImpulse(PL.Vec2((dx||0)*amount*8,(dy||0)*amount*8),ent.body.getPosition(),true);return ent.mat==='stone'?'stone':ent.mat}
 if((ent.kind==='person'||ent.kind==='animal')&&ent.hurt){try{ent.hurt(amount,{type:'bullet',x,y,dx,dy})}catch(e){}return 'flesh'}
 return 'concrete'};

/* =====================================================================
   TEGNING AV BYGNINGER (overtar kjernens W.drawBuildings)
   ===================================================================== */
const shadeC=new Map();function sh(hex,k){k=Math.round(k*40)/40;const key=hex+k;let s=shadeC.get(key);if(!s){s=W.shade(hex,k);shadeC.set(key,s);if(shadeC.size>4000)shadeC.clear()}return s}
let CX=0,CY=0,K=.01;
const PX=(x,h)=>x+(x-CX)*h*K,PY=(y,h)=>y+(y-CY)*h*K;
function quad(c,ax,ay,bx,by,h0,h1){c.beginPath();c.moveTo(PX(ax,h0),PY(ay,h0));c.lineTo(PX(bx,h0),PY(by,h0));c.lineTo(PX(bx,h1),PY(by,h1));c.lineTo(PX(ax,h1),PY(ay,h1));c.closePath()}
// vinduer på en fasade (a→b), høyde h0..h1, ncol kolonner; cellState(q) gir sprekk 0..1 (eller null)
function windows(c,b,ax,ay,bx,by,h0,h1,ncol,colOff,side,night,crk,G,kBase,kStep){const fl=Math.floor(h1/3.2);if(fl<1)return;const lit=night>.3&&b.power!==false,burn=b.burning||0,dmg=1-b.hp/b.hpMax,t=W.t;
 const mx=(ax+bx)/2,my=(ay+by)/2,proj=hyp(PX(mx,h1)-mx,PY(my,h1)-my)/(h1/3.2);if(proj<.45)return;const ew=abs(ax-bx)<.01,colW=hyp(bx-ax,by-ay)/ncol,ws=Math.min(1,colW*.42),wh=Math.min(.8,proj*.55),WW=ew?wh:ws,WH=ew?ws:wh;
 for(let f=Math.ceil(h0/3.2);f<fl;f++){const hh=(f+.55)*3.2*(h1/(fl*3.2));if(hh<h0+.4||hh>h1-.4)continue;
  for(let q=0;q<ncol;q++){const u=(q+.5)/ncol,qq=q+colOff,rnd1=((b.id*31+f*7+qq*13)%10)/10,wx=E.lerp(ax,bx,u),wy=E.lerp(ay,by,u),X=PX(wx,hh),Y=PY(wy,hh);
   let cr=crk;if(G){const k=kBase+qq*kStep;cr=G.cr[k]+G.sc[k]*.8}
   let col;
   if(burn>0&&((b.id*17+f*5+qq*11)%10)/10<burn*.95){const fl2=.55+.45*Math.sin(t*9+f*1.7+qq*2.3);col=`rgba(255,${(120+fl2*90)|0},40,${.75+fl2*.25})`;if(night>.2&&((f+qq)&3)===0&&Math.random()<.04)W.light(X,Y,5,'#ff8a3a',.6*burn)}
   else if(cr>rnd1*.75+.12||(dmg>.5&&rnd1<dmg-.3))col='rgba(6,6,8,.9)';
   else if(lit&&rnd1<.45+(b.res?.2:0)){col='rgba(255,214,140,.9)';if(rnd1<.12)W.light(X,Y,3,'#ffcf8a',.35)}
   else col='rgba(30,40,55,.55)';
   c.fillStyle=col;c.fillRect(X-WW/2,Y-WH/2,WW,WH);
   if(cr>.35&&cr>rnd1*.75+.12&&!burn){c.fillStyle='rgba(200,225,240,.5)';c.fillRect(X-WW/2,Y-WH/2,WW*.25,WH*.25)}}}}
function fastBuilding(c,b,hm,night){const h=b.hgt*hm,dmg=1-b.hp/b.hpMax,T=b.T,x0=b.x0,y0=b.y0,x1=b.x1,y1=b.y1;
 const fns=sh(T.col,.62-dmg*.35),few=sh(T.col,.78-dmg*.35);
 if(CY>y1){c.fillStyle=fns;quad(c,x0,y1,x1,y1,0,h);c.fill();if(h>5)windows(c,b,x0,y1,x1,y1,0,h,b.gnx,0,'s',night,0)}
 else if(CY<y0){c.fillStyle=fns;quad(c,x0,y0,x1,y0,0,h);c.fill();if(h>5)windows(c,b,x0,y0,x1,y0,0,h,b.gnx,0,'n',night,0)}
 if(CX>x1){c.fillStyle=few;quad(c,x1,y0,x1,y1,0,h);c.fill();if(h>5)windows(c,b,x1,y0,x1,y1,0,h,b.gny,0,'e',night,0)}
 else if(CX<x0){c.fillStyle=few;quad(c,x0,y0,x0,y1,0,h);c.fill();if(h>5)windows(c,b,x0,y0,x0,y1,0,h,b.gny,0,'w',night,0)}
 const tx0=PX(x0,h),ty0=PY(y0,h),tx1=PX(x1,h),ty1=PY(y1,h);c.fillStyle=sh(T.roof,1-dmg*.45);c.fillRect(tx0,ty0,tx1-tx0,ty1-ty0);c.strokeStyle='rgba(255,255,255,.12)';c.lineWidth=.35;c.strokeRect(tx0,ty0,tx1-tx0,ty1-ty0);
 const rw=tx1-tx0,rh=ty1-ty0;c.fillStyle='rgba(0,0,0,.18)';const n2=Math.floor(b.seed*4)+1;for(let i=0;i<n2;i++){const u=((b.seed*97+i*.37)%1),w2=((b.seed*53+i*.61)%1);c.fillRect(tx0+rw*(.15+u*.6),ty0+rh*(.15+w2*.6),1.6,1.6)}
 if(T.sign&&hm>.9){c.save();c.translate(tx0+rw/2,ty0+rh/2);const fs=Math.min(rw/(T.sign.length*.75+1),rh*.35,4);c.font='900 '+fs+'px '+FONT;c.textAlign='center';c.textBaseline='middle';c.fillStyle='rgba(255,255,255,.85)';c.fillText(T.sign,0,0);c.restore()}
 if(b.burning>.05)roofFireGlow(c,b,tx0,ty0,rw,rh)}
function roofFireGlow(c,b,tx0,ty0,rw,rh){c.save();c.globalCompositeOperation='lighter';const k=b.burning;for(let i=0;i<3;i++){const u=.2+((b.id*.37+i*.29)%1)*.6,v=.2+((b.id*.61+i*.43)%1)*.6;E.drawGlow(c,tx0+u*rw,ty0+v*rh,2+k*4*(.8+.2*Math.sin(W.t*6+i)),'#ff6a20',.25*k)}c.restore()}
// skadd bygning: celle for celle
function gridBuilding(c,b,hm,night){const G=b.G,T=b.T,nx=G.nx,ny=G.ny,cw=G.cw,ch=G.ch,H=b.hgt*hm,dmg=1-b.hp/b.hpMax;
 const fns=sh(T.col,.62-dmg*.3),few=sh(T.col,.78-dmg*.3),ins=sh(T.col,.22),inL=sh(T.col,.34),roof=sh(T.roof,1-dmg*.4);
 // 2) hele celler sortert fjernest først
 const ord=G.ord;ord.length=0;for(let k=0;k<G.n;k++)if(!G.st[k])ord.push(k);
 const dk=(k)=>{const i=k%nx,j=(k/nx)|0,x=b.x0+(i+.5)*cw-CX,y=b.y0+(j+.5)*ch-CY;return x*x+y*y};
 if(!G.dk||G.dk.length<G.n)G.dk=new Float32Array(G.n);for(const k of ord)G.dk[k]=dk(k);ord.sort((p,q)=>G.dk[q]-G.dk[p]);
 const hOf=(i,j)=>{if(i<0||j<0||i>=nx||j>=ny)return -1;const k=j*nx+i;return G.st[k]?0:H*G.hf[k]};
 for(const k of ord){const i=k%nx,j=(k/nx)|0,x0=b.x0+i*cw,y0=b.y0+j*ch,x1=x0+cw,y1=y0+ch,h=H*G.hf[k],cr=G.cr[k],sc=G.sc[k];
  // sider mot kameraet
  const face=(ni,nj,ax,ay,bx,by,ew)=>{const hn=hOf(ni,nj),outer=hn<0,h0=outer?0:hn;if(h0>=h-.05)return;
   if(outer){c.fillStyle=ew?few:fns;quad(c,ax,ay,bx,by,h0,h);c.fill();if(h>5)windows(c,b,ax,ay,bx,by,h0,h,1,ew?j:i,'',night,cr,G,k,0)}
   else{c.fillStyle=ins;quad(c,ax,ay,bx,by,h0,h);c.fill();c.strokeStyle=inL;c.lineWidth=.22;c.beginPath();for(let f=Math.max(1,Math.ceil(h0/3.2));f*3.2<h;f++){const hh=f*3.2;c.moveTo(PX(ax,hh),PY(ay,hh));c.lineTo(PX(bx,hh),PY(by,hh))}c.stroke();
    if(b.burning>.1){c.save();c.globalCompositeOperation='lighter';E.drawGlow(c,PX((ax+bx)/2,h*.4),PY((ay+by)/2,h*.4),2.5,'#ff6a20',.35*b.burning);c.restore()}}
   if(sc>.05){c.fillStyle=`rgba(12,10,8,${Math.min(.75,sc*.8)})`;quad(c,ax,ay,bx,by,h0,Math.min(h,h0+2+sc*8));c.fill()}
   if(cr>.18){c.strokeStyle='rgba(18,14,10,.75)';c.lineWidth=.09;c.beginPath();const s=(k*.618+G.seed)%1,hh=h0+(h-h0)*(.2+s*.5),mx=E.lerp(ax,bx,.3+s*.4),my=E.lerp(ay,by,.3+s*.4);
    c.moveTo(PX(mx,hh),PY(my,hh));c.lineTo(PX(E.lerp(ax,bx,.15+s*.3),hh+1.4),PY(E.lerp(ay,by,.15+s*.3),hh+1.4));c.lineTo(PX(E.lerp(ax,bx,.3+s*.2),hh+2.6),PY(E.lerp(ay,by,.3+s*.2),hh+2.6));
    if(cr>.5){c.moveTo(PX(mx,hh),PY(my,hh));c.lineTo(PX(E.lerp(ax,bx,.7),hh-1.2),PY(E.lerp(ay,by,.7),hh-1.2));c.lineTo(PX(E.lerp(ax,bx,.85),hh-2.4),PY(E.lerp(ay,by,.85),hh-2.4))}c.stroke()}};
  if(CY>y1)face(i,j+1,x0,y1,x1,y1,false);else if(CY<y0)face(i,j-1,x0,y0,x1,y0,false);
  if(CX>x1)face(i+1,j,x1,y0,x1,y1,true);else if(CX<x0)face(i-1,j,x0,y0,x0,y1,true);
  // tak
  const tx0=PX(x0,h),ty0=PY(y0,h),tx1=PX(x1,h),ty1=PY(y1,h);c.fillStyle=G.hf[k]<.97?sh(T.roof,(1-dmg*.4)*(.6+.4*G.hf[k])):roof;c.fillRect(tx0-.02,ty0-.02,tx1-tx0+.04,ty1-ty0+.04);
  if(sc>.1){c.fillStyle=`rgba(10,8,6,${Math.min(.7,sc*.7)})`;c.fillRect(tx0,ty0,tx1-tx0,ty1-ty0)}
  if(cr>.3){c.strokeStyle='rgba(0,0,0,.45)';c.lineWidth=.1;c.beginPath();const s=(k*.618+G.seed)%1;c.moveTo(tx0+(tx1-tx0)*s,ty0);c.lineTo(tx0+(tx1-tx0)*(1-s*.5),ty0+(ty1-ty0)*.6);c.lineTo(tx0+(tx1-tx0)*.4,ty1);c.stroke()}}
 if(b.burning>.05){const tx0=PX(b.x0,H),ty0=PY(b.y0,H);roofFireGlow(c,b,tx0,ty0,PX(b.x1,H)-tx0,PY(b.y1,H)-ty0)}}
// knuste celler: mørkt gulv og rusk (tegnes på bakkenivå, under kjøretøyene)
function drawHoles(c){const v=W.cam.view;CX=W.cam.x;CY=W.cam.y;K=W.PERS;for(const b of DS.holeB){const G=b.G;if(!G||!G.nb||b.ruined||b.x1<v.x0||b.x0>v.x1||b.y1<v.y0||b.y0>v.y1)continue;const nx=G.nx,cw=G.cw,ch=G.ch,rubC=sh(b.T.col,.45);
 for(let k=0;k<G.n;k++){if(!G.st[k])continue;const i=k%nx,j=(k/nx)|0,x0=b.x0+i*cw,y0=b.y0+j*ch;c.fillStyle='#2b2926';c.fillRect(x0-.02,y0-.02,cw+.04,ch+.04);
  for(let r=0;r<5;r++){const u=((k*.37+r*.29+G.seed)%1),q=((k*.61+r*.43+G.seed*.7)%1),s=.35+((k*13+r*7)%5)*.12,hh=.2+((k+r)%3)*.25;c.fillStyle=r&1?rubC:'#5d5a54';c.fillRect(PX(x0+u*(cw-s),hh),PY(y0+q*(ch-s),hh),s,s*.8)}}}}
function roundBuilding(c,b,hm){const T=b.T,h=b.hgt*hm,dmg=1-b.hp/b.hpMax,tx=PX(b.x,h),ty=PY(b.y,h);
 c.fillStyle=sh(T.col,.7-dmg*.4);c.beginPath();c.arc(b.x,b.y,b.w/2,0,TAU);c.fill();c.lineWidth=b.w;c.strokeStyle=sh(T.col,.6-dmg*.4);c.lineCap='round';c.beginPath();c.moveTo(b.x,b.y);c.lineTo(tx,ty);c.stroke();c.lineCap='butt';
 c.fillStyle=sh(T.roof,1-dmg*.5);c.beginPath();c.arc(tx,ty,b.w/2,0,TAU);c.fill();c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=.3;c.beginPath();c.arc(tx,ty,b.w/2*.7,0,TAU);c.stroke();
 if(dmg>.15){c.fillStyle=`rgba(15,12,10,${Math.min(.6,dmg*.7)})`;c.beginPath();c.arc(tx+b.w*.12,ty-b.w*.1,b.w*.25*dmg+.5,0,TAU);c.fill()}}
function ruinBuilding(c,b){const T=b.T,mh=b.rubH||1.5;c.fillStyle='rgba(30,26,22,.85)';c.fillRect(b.x0-.4,b.y0-.4,b.w+.8,b.h+.8);
 // haug: to lag med mørk kant og lysere topp
 const ix=b.w*.12,iy=b.h*.12;c.fillStyle=sh(T.col,.38);c.beginPath();c.moveTo(b.x0,b.y0+iy);c.lineTo(b.x0+ix,b.y0);c.lineTo(b.x1-ix,b.y0);c.lineTo(b.x1,b.y0+iy);c.lineTo(b.x1,b.y1-iy);c.lineTo(b.x1-ix,b.y1);c.lineTo(b.x0+ix,b.y1);c.lineTo(b.x0,b.y1-iy);c.closePath();c.fill();
 const h2=mh*.55;c.fillStyle=sh(T.col,.48);c.beginPath();for(let i=0;i<12;i++){const a=i/12*TAU,rr=.36+((b.id*13+i*7)%5)*.025,x=b.x+cos(a)*b.w*rr,y=b.y+sin(a)*b.h*rr;c.lineTo(PX(x,h2),PY(y,h2))}c.closePath();c.fill();
 if(b.stumps)for(const s of b.stumps){const h=s.h;c.fillStyle=sh(T.col,.4);quad(c,s.x0,CY>s.y1?s.y1:s.y0,s.x1,CY>s.y1?s.y1:s.y0,0,h);c.fill();c.fillStyle=sh(T.col,.55);quad(c,CX>s.x1?s.x1:s.x0,s.y0,CX>s.x1?s.x1:s.x0,s.y1,0,h);c.fill();
  c.fillStyle=sh(T.col,.7);const tx0=PX(s.x0,h),ty0=PY(s.y0,h);c.fillRect(tx0,ty0,PX(s.x1,h)-tx0,PY(s.y1,h)-ty0)}
 const ch=b.burning>0||b.fireDmg>b.hpMax*.3;
 for(const r of b.rub||[]){const x=PX(r.x,r.h),y=PY(r.y,r.h);c.fillStyle=ch&&((r.x*7)|0)%3===0?'#2a2420':r.c;c.beginPath();for(let i=0;i<r.k;i++){const a=r.a+i/r.k*TAU,rr=r.r*(.7+((i*37+r.k)%5)*.08);c.lineTo(x+cos(a)*rr,y+sin(a)*rr)}c.closePath();c.fill();
  c.fillStyle='rgba(0,0,0,.22)';c.beginPath();c.moveTo(x+r.r*.6,y-r.r*.2);c.lineTo(x+r.r*.2,y+r.r*.7);c.lineTo(x+r.r*.8,y+r.r*.4);c.closePath();c.fill()}
 c.strokeStyle='rgba(120,80,60,.7)';c.lineWidth=.08;c.beginPath();for(let i=0;i<8;i++){const u=((b.seed*71+i*.29)%1),w2=((b.seed*37+i*.53)%1),x=b.x0+u*b.w,y=b.y0+w2*b.h;c.moveTo(PX(x,1),PY(y,1));c.lineTo(PX(x+.8,2.2),PY(y-.5,2.2))}c.stroke()}
// (YTELSE-2) Utsnittsmargin: perspektivet skyver taket UTOVER fra kameraet (homoteti med faktor >1 om kameraet, som ligger inne i utsnittet),
// så en bygning med grunnflaten helt utenfor utsnittet kan aldri synes. Før: 30 m margin → ~40 % av bygningene i fart ble tegnet utenfor bildet.
// Marginen dekker AA/strek, risting (E.sx/E.sy/E.sr) og ruinrusk.
W.viewMargin=function(m){const z=W.cam.z||1;return (m||0)+(Math.abs(E.sx||0)+Math.abs(E.sy||0))/z+Math.abs(E.sr||0)*Math.hypot(E.W,E.H)/2/z};
W.drawBuildings=function(c){const v=W.cam.view,L=DS.vis;L.length=0;CX=W.cam.x;CY=W.cam.y;K=W.PERS;const night=1-W.daylight(),mg=DS.cull===false?30:W.viewMargin(1.5);
 for(const b of W.buildings){const m=b.ruined||b.collapsing?mg+4:mg;if(b.x1>v.x0-m&&b.x0<v.x1+m&&b.y1>v.y0-m&&b.y0<v.y1+m){b._dc=(b.x-CX)*(b.x-CX)+(b.y-CY)*(b.y-CY);L.push(b)}}
 L.sort((a,b)=>b._dc-a._dc);
 for(const b of L){
  if(b.ruined&&!b.collapsing){ruinBuilding(c,b);continue}
  let hm=1;if(b.collapsing){const k=Math.min(1,b.colT);hm=Math.max(.04,1-k*k*(1+.2*k));c.save();c.translate(rnd(-.12,.12)*(1-k),rnd(-.12,.12)*(1-k));if(k>.5)ruinBuilding(c,Object.assign({},b,{rub:b.rub||null}))}
  if(b.round)roundBuilding(c,b,hm);else if(b.G&&(b.G.nb>0||b.G.dirty))gridBuilding(c,b,hm,night);else fastBuilding(c,b,hm,night);
  if(b.collapsing)c.restore()}};

/* =====================================================================
   KØ, OPPDATERING OG MODUL
   ===================================================================== */
function processQ(dt){if(!DS.q.length)return;const Q=DS.q;DS.q=[];for(const o of Q){
 if(o.t==='det')makeDetailed(o.b);
 else if(o.t==='brk'){for(const k of o.cells)breakCell(o.b,k,o.dx,o.dy);cascade(o.b);updateHp(o.b)}
 else if(o.t==='wall')breakWall(o.b,o.vx,o.vy,o.p||0);
 else if(o.t==='rail')breakRail(o.r,o.vx,o.vy);
 else if(o.t==='sec')collapseSec(o.br,o.si);
 else if(o.t==='prop'){const VK=W.VK;if(VK&&VK.breakStatic&&o.p.state==='ok')VK.breakStatic(o.p,{x:o.p.x,y:o.p.y,vx:(o.dx||0)*6,vy:(o.dy||0)*6,vn:0,m:0,ob:null,other:null})}
 else if(o.t==='boom2'){W.explode(o.x,o.y,o.p)}
 else if(o.t==='boom'){o.d-=dt;if(o.d>0)DS.q.push(o);else W.explode(o.x,o.y,o.p,o.b)}}}
function onContact(info){if(info.sensor)return;const A=info.a,B=info.b;
 // delvis skade når bilen ikke bryter gjennom
 let b=null,fx=null,car=null;if(A&&A.kind==='building'){b=A;fx=info.fa;car=B}else if(B&&B.kind==='building'){b=B;fx=info.fb;car=A}
 if(b&&car&&car.kind==='car'&&!b.ruined&&!b.collapsing){const m=car.mass||1350,dv=info.imp/m;if(dv>2.5){const Ed=info.imp*info.imp/(2*m),amt=Ed/KJ*.55;
   if(b.round){W.damageBuilding(b,amt*.5,info.x,info.y,1.5)}
   else{const G=grid(b);let k=fx&&fx.getUserData();if(!(typeof k==='number'))k=cellAt(b,G,info.x-info.nx*.01,info.y-info.ny*.01);
    const cx=cellC(b,G,k);W.damageBuilding(b,amt,cx.x,cx.y,Math.max(G.cw,G.ch)*.55)}}}
 // tunge krasj på broer
 if(W.bridges&&W.river&&info.y>W.river.y0&&info.y<W.river.y1){const va=A&&A.kind==='car'?A:null,vb=B&&B.kind==='car'?B:null,v=va||vb;if(v){const dv=info.imp/(v.mass||1350);if(dv>9)W.damageBridge(info.x,info.y,(dv-9)*(v.mass/1350)*14)}
  if((A&&A.kind==='rail')||(B&&B.kind==='rail')){const r=(A&&A.kind==='rail'?info.fa:info.fb).getUserData();if(r&&!r.st&&info.imp>800){r.hp-=info.imp/400;if(r.hp<=0)breakRail(r,info.rvx,info.rvy)}}}
 // murer: skade fra mindre treff
 if((A&&A.kind==='wall')||(B&&B.kind==='wall')){const blk=(A&&A.kind==='wall'?info.fa:info.fb).getUserData();if(blk&&!blk.st&&info.imp>1500)damageWall(blk,info.imp/600,info.rvx,info.rvy)}}
function hpSync(){for(const b of W.buildings){if(b._hpCalc!=null&&b.hp>b._hpCalc+.5&&!b.ruined){b.fireDmg=Math.max(0,(b.fireDmg||0)-(b.hp-b._hpCalc));b._hpCalc=b.hp}}}
W.mods.push({name:'destruction',order:25,
 init(){DS.q=[];DS.pend=[];DS.collapsing=[];DS.ruins=[];DS.holeB=[];DS.craters=[];DS.geysers=[];DS.pedWT=0;DS.step=0;for(const k in DS.stats)DS.stats[k]=0;
  for(const b of W.buildings){b.gnx=Math.max(1,Math.round(b.w/CELL));b.gny=Math.max(1,Math.round(b.h/CELL));b.G=null;b.fireDmg=0;b.rdmg=0;b.collapsing=false;b.rub=null;b.stumps=null}
  genWalls();genRails();wallLOD();
  W.pl.on('pre-solve',preSolve);
  if(W.groundHooks.indexOf(groundHook)<0)W.groundHooks.push(groundHook);
  if(!W.explodeHooks)W.explodeHooks=[];if(W.explodeHooks.indexOf(onExplode)<0)W.explodeHooks.push(onExplode);
  W.damageBuilding=DS.damageBuilding;
  // uten kjøretøymodulen: kjernens W.explode får bygningsskade og krokene herfra
  if(!W.mods.some(m=>m.name==='vehicles')&&!W._dsExplode){const base=W.explode;W._dsExplode=true;W.explode=function(x,y,power,src){power=power||1;base(x,y,power,src);if(W.pl.isLocked()){DS.q.push({t:'boom2',x,y,p:power});return}const R=5+power*5.5;
   for(const b of W.buildingsNear(x,y,R))W.damageBuilding(b,power*120,x,y,2.5+power*3.2);for(const h of W.explodeHooks)try{h(x,y,power,R,src)}catch(e){console.error(e)}}}},
 update(dt){if(!(dt>0))return;DS.fxN=0;processQ(dt);collapseUpdate(dt);geyserUpdate(dt);waterUpdate(dt);
  DS.lodT-=dt;if(DS.lodT<=0){DS.lodT=.5;wallLOD();hpSync()}},
 postStep(){DS.step++;processPend();processQ(0)},
 contact(info){try{onContact(info)}catch(e){console.error(e)}},
 drawDecal(c){drawCraters(c)},
 drawGround(c){drawRails(c);drawHoles(c)},
 drawMid(c){drawWalls(c)},
 drawHigh(c){drawGeysers(c)}});
DS.damageBuilding=W.damageBuilding;
})();
