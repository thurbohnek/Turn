// QA-hjelper: logger tekst, knapper, lyd, hendelser, fps og kjører en «menneskelig» bot via ekte pekerhendelser.
window.QA={sfx:{},sfxArgs:{},ev:{},evT:[],txt:[],lastTxt:[],ft:[],samples:[],errs:[],bot:null,ids:20,
hook(){if(QA._hooked)return;QA._hooked=true;
 const ot=E.txt;E.txt=function(s,x,y,size,col,align,weight,alpha,ls){if(QA.rec){const c=E.ctx;ot.call(this,s,x,y,size,col,align,weight,alpha,ls);c.font=(weight||600)+' '+size+'px '+(c.font.split('px ')[1]||'sans-serif');
   const w=c.measureText(String(s)).width+(ls||0)*String(s).length,T=c.getTransform(),d=E.dpr||1;const sx=T.a/d,tx=T.e/d,ty=T.f/d;
   const al=align||'center',X=tx+sx*x,Y=ty+sx*y,W2=w*sx;const x0=al==='left'?X:al==='right'?X-W2:X-W2/2;
   QA.txt.push({s:String(s),x0,x1:x0+W2,y:Y,h:size*sx,a:alpha==null?1:alpha,col});return}
  return ot.call(this,s,x,y,size,col,align,weight,alpha,ls)};
 const oh=GAME.hud;GAME.hud=function(c){QA.txt=[];QA.rec=true;try{oh.call(this,c)}finally{QA.rec=false;QA.lastTxt=QA.txt}};
 const oe=W.event;W.event=function(t){QA.ev[t]=(QA.ev[t]||0)+1;if(QA.evT.length<4000)QA.evT.push([+(W.t||0).toFixed(2),t]);return oe.apply(this,arguments)};
 QA.wrapSfx();
 const os=W.camDirector.slowmo.bind(W.camDirector);W.camDirector.slowmo=function(s,t){QA.slow=(QA.slow||[]);QA.slow.push([+(W.t||0).toFixed(2),s,t]);return os(s,t)};
 let last=performance.now();const f=now=>{QA.ft.push(now-last);last=now;if(QA.ft.length>20000)QA.ft.splice(0,10000);if(QA.bot)try{QA.botStep()}catch(e){QA.errs.push(String(e))}requestAnimationFrame(f)};requestAnimationFrame(f);
 addEventListener('error',e=>QA.errs.push(String(e.message)));
},
wrapSfx(){const S=W.sfx;if(!S||S._qa)return;S._qa=true;
 const wrap=(o,pre)=>{for(const k of Object.keys(o)){const f=o[k];if(typeof f!=='function'||k[0]==='_')continue;o[k]=function(){const n=pre+k;QA.sfx[n]=(QA.sfx[n]||0)+1;
   if(!QA.sfxArgs[n])QA.sfxArgs[n]=[];if(QA.sfxArgs[n].length<12)QA.sfxArgs[n].push(Array.from(arguments).map(a=>typeof a==='object'&&a?(a.kind||a.type||'obj'):typeof a==='number'?+a.toFixed(2):a));return f.apply(this,arguments)}}};
 wrap(S,'');if(S.music)wrap(S.music,'music.')},
fps(){const a=QA.ft.slice(-240).filter(x=>x<1000);if(!a.length)return 0;const m=a.reduce((p,q)=>p+q,0)/a.length;return 1000/m},
ftStats(n){const a=QA.ft.slice(-(n||600)).filter(x=>x<2000).sort((p,q)=>p-q);if(!a.length)return{};const m=a.reduce((p,q)=>p+q,0)/a.length;return{fps:+(1000/m).toFixed(1),p50:+a[a.length>>1].toFixed(1),p95:+a[Math.floor(a.length*.95)].toFixed(1),max:+a[a.length-1].toFixed(1),n:a.length}},
btns(){const H=(W.raceUI.hits&&W.raceUI.hits.length?W.raceUI.hits:[]);return H.map(h=>{const L=QA.lastTxt.filter(t=>{const cx=(t.x0+t.x1)/2;return cx>=h.x&&cx<=h.x+h.w&&t.y>=h.y&&t.y<=h.y+h.h}).map(t=>t.s);return{x:Math.round(h.x),y:Math.round(h.y),w:Math.round(h.w),h:Math.round(h.h),l:L.join(' | ')}})},
find(label){const B=QA.btns();const u=label.toUpperCase();let b=B.find(q=>q.l.toUpperCase().split(' | ')[0]===u)||B.find(q=>q.l.toUpperCase().includes(u));return b?{x:b.x+b.w/2,y:b.y+b.h/2,b}:null},
// tekstproblemer: utenfor skjermen og overlapp mellom synlige tekster
textIssues(){const T=QA.lastTxt.filter(t=>t.a>.5&&t.s.trim()),out=[];for(const t of T){if(t.x0<-1||t.x1>E.W+1||t.y-t.h/2<-1||t.y+t.h/2>E.H+1)out.push('UTENFOR: «'+t.s+'» x0='+t.x0.toFixed(0)+' x1='+t.x1.toFixed(0)+' y='+t.y.toFixed(0))}
 for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){const a=T[i],b=T[j];const ox=Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0),oy=Math.min(a.y+a.h*.4,b.y+b.h*.4)-Math.max(a.y-a.h*.4,b.y-b.h*.4);if(ox>2&&oy>2&&a.s!==b.s)out.push('OVERLAPP: «'+a.s+'» / «'+b.s+'»')}
 return out},
// ---- pekerhendelser (som en ekte tommel) ----
pd(id,x,y){E.cv.dispatchEvent(new PointerEvent('pointerdown',{pointerId:id,clientX:x,clientY:y,bubbles:true,cancelable:true,pointerType:'touch',isPrimary:id===QA.ids}))},
pm(id,x,y){E.cv.dispatchEvent(new PointerEvent('pointermove',{pointerId:id,clientX:x,clientY:y,bubbles:true,cancelable:true,pointerType:'touch'}))},
pu(id,x,y){E.cv.dispatchEvent(new PointerEvent('pointerup',{pointerId:id,clientX:x,clientY:y,bubbles:true,cancelable:true,pointerType:'touch'}))},
key(code,d){dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code,key:code,bubbles:true}))},
// ---- bot ----
// mode: 'pek' (bare venstre tommel), 'knapp' (tommel styrer + GASS/BREMS/NITRO-knapper), 'tast' (tastatur), 'klassisk' (styrespak x + knapper)
startBot(mode,o){o=o||{};QA.stopBot();if(W.settings&&(mode==='pek'||mode==='knapp'||mode==='klassisk')){W.settings.steer=mode==='klassisk'?'klassisk':'retning'} // KAMERA: ratt er ny standard – boten bruker tommelstikka
 QA.bot={mode,noise:o.noise==null?1.2:o.noise,lat:0,t:0,held:{},thumb:null,lastDir:0,react:o.react||.12,nextT:0,nitro:o.nitro!==false,stats:{resets:0,maxOff:0,offT:0,stuckT:0,minZ:0,oob:0,nan:0},aggr:o.aggr||1};
},
stopBot(){const b=QA.bot;if(!b)return;if(b.thumb)QA.pu(b.thumb.id,b.thumb.x,b.thumb.y);for(const k in b.held){if(b.held[k].id)QA.pu(b.held[k].id,b.held[k].x,b.held[k].y);else QA.key(k,false)}QA.bot=null},
hold(name,on){const b=QA.bot,h=b.held;if(b.mode==='tast'){const code=name;if(on&&!h[code]){QA.key(code,true);h[code]={}}else if(!on&&h[code]){QA.key(code,false);delete h[code]}return}
 const R=W.ctrlRects(),r=R[name];if(!r)return;if(on&&!h[name]){const id=++QA.ids,x=r.x+r.w/2,y=r.y+r.h/2;QA.pd(id,x,y);h[name]={id,x,y}}else if(!on&&h[name]){QA.pu(h[name].id,h[name].x,h[name].y);delete h[name]}},
botStep(){const b=QA.bot,RS=W.race,v=W.player.veh,T=W.track;if(!b||!v||!T||!v.body||W.raceUI.scr!=='race')return;const dt=1/60;b.t+=dt;
 const x=v.x,y=v.y;if(!isFinite(x)||!isFinite(y))b.stats.nan++;if(x<-20||y<-20||x>W.SIZE+20||y>W.SIZE+20)b.stats.oob++;
 // nærmeste punkt på linja (søk i vindu rundt forrige)
 const L=T.line,M=L.length;let bi=b.li==null?0:b.li,bd=1e18;const s0=b.li==null?0:b.li-30,s1=b.li==null?M:b.li+60;for(let k=s0;k<s1;k++){const kk=T.closed?((k%M)+M)%M:Math.max(0,Math.min(M-1,k));const p=L[kk],d=(p.x-x)**2+(p.y-y)**2;if(d<bd){bd=d;bi=kk}}
 if(bd>900&&b.li!=null){for(let k=0;k<M;k++){const p=L[k],d=(p.x-x)**2+(p.y-y)**2;if(d<bd){bd=d;bi=k}}}
 b.li=bi;const off=Math.sqrt(bd);b.stats.maxOff=Math.max(b.stats.maxOff,off);if(off>L[bi].w/2+1)b.stats.offT+=dt;
 const sp=v.speed();if(RS.state==='race'&&sp<1.5)b.stats.stuckT+=dt;
 // støy: tilfeldig vandring sideveis
 if(b.t>b.nextT){b.nextT=b.t+b.react;b.lat+=((Math.random()-.5)*b.noise-b.lat*.15);b.lat=Math.max(-2.5,Math.min(2.5,b.lat))}
 const ahead=Math.round((7+sp*.55)/3);const ti=T.closed?(bi+ahead)%M:Math.min(M-1,bi+ahead);const tp=L[ti];const nx=-Math.sin(tp.a),ny=Math.cos(tp.a);
 const tx=tp.x+nx*b.lat,ty=tp.y+ny*b.lat;const want=Math.atan2(ty-y,tx-x),err=E.angDiff(v.a,want);
 // krumning framover → ønsket fart
 let kmax=0;for(let q=2;q<Math.round((10+sp*1.6)/3);q++){const kk=T.closed?(bi+q)%M:Math.min(M-1,bi+q);kmax=Math.max(kmax,Math.abs(L[kk].k||0))}
 const vlim=Math.sqrt(8.5*b.aggr/Math.max(kmax,.004));const straight=kmax<.006;
 const locked=W.input.locked||RS.state!=='race';
 if(b.mode==='pek'||b.mode==='knapp'||b.mode==='klassisk'){
  // tommel: venstre nede
  const ox=E.W*.2,oy=E.H*.78;if(!b.thumb){const id=++QA.ids;QA.pd(id,ox,oy);b.thumb={id,x:ox,y:oy}}
  let dx,dy;if(b.mode==='klassisk'){const st=Math.max(-1,Math.min(1,err*2.2));dx=st*50;dy=-10}else{const k=b.mode==='pek'?55:55,ws=want+(W.cam.r||0);dx=Math.cos(ws)*k;dy=Math.sin(ws)*k} // KAMERA: skjermretning (kameraet kan rotere)
  b.thumb.x=ox+dx;b.thumb.y=oy+dy;QA.pm(b.thumb.id,b.thumb.x,b.thumb.y);
  if(b.mode!=='pek'){const brake=sp>vlim*1.08;QA.hold('gas',!brake||locked);QA.hold('brems',brake&&!locked);QA.hold('nitro',b.nitro&&straight&&sp>14&&!locked);QA.hold('hand',!locked&&kmax>.06&&sp>13&&Math.abs(err)>.5)}
 }else if(b.mode==='tast'){
  const st=err*2.5;QA.hold('ArrowLeft',st<-.15);QA.hold('ArrowRight',st>.15);const brake=sp>vlim*1.08;QA.hold('KeyW',!brake);QA.hold('KeyS',brake&&!locked);QA.hold('ShiftLeft',b.nitro&&straight&&sp>14&&!locked);QA.hold('Space',!locked&&kmax>.06&&sp>13&&Math.abs(err)>.5)}
},
sample(){const v=W.player.veh,RS=W.race,me=RS.racers&&RS.racers.find(r=>r.player);return{t:+(W.t||0).toFixed(1),st:RS.state,scr:W.raceUI.scr,kmh:v&&v.speed?Math.round(v.speed()*3.6):null,pos:me?me.pos:null,lap:me?me.lap:null,hp:v?Math.round(v.hp):null,ts:+E.ts.toFixed(2),z:+W.cam.z.toFixed(1),fps:+QA.fps().toFixed(0),parts:(E.parts?E.parts.length:-1),nitro:v?+(v.nitro||0).toFixed(2):null,ev:Object.keys(QA.ev).length}},
};
QA.hook();
