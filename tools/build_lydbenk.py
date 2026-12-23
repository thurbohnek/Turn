# Bygger out/lydbenk.html – lyttebenk for LYD (audio.js) uten resten av spillet
import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
audio=open(os.path.join(ROOT,'src/audio.js')).read()
HTML=r'''<!DOCTYPE html><html lang="no"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sving – lyttebenk</title>
<style>
:root{--bg:#07080f;--p:#11131f;--l:#1c2033;--t:#e8ecff;--m:#8a92b8;--a:#ffb347;--b:#58d0ff}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--t);font:14px/1.4 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;padding:14px;max-width:1100px;margin:auto}
h1{font-size:20px;margin:4px 0 2px;letter-spacing:.5px}h1 b{color:var(--a)}.sub{color:var(--m);margin-bottom:12px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:12px}
.card{background:var(--p);border:1px solid var(--l);border-radius:12px;padding:12px}.card h2{font-size:13px;text-transform:uppercase;letter-spacing:1.5px;color:var(--b);margin:0 0 8px}
button{background:var(--l);color:var(--t);border:1px solid #2a3050;border-radius:8px;padding:8px 10px;margin:3px 2px;font:inherit;cursor:pointer}button:hover{border-color:var(--b)}button.on{background:var(--a);color:#1a1000;border-color:var(--a);font-weight:700}
label{display:flex;align-items:center;gap:8px;margin:6px 0;color:var(--m)}label span{min-width:96px}input[type=range]{flex:1;accent-color:var(--a)}output{min-width:52px;text-align:right;color:var(--t);font-variant-numeric:tabular-nums}
#meter{width:100%;height:70px;background:#05060b;border-radius:8px;display:block}.row{display:flex;flex-wrap:wrap;align-items:center}.big{font-size:16px;padding:10px 14px}
#start{position:fixed;inset:0;background:rgba(5,6,12,.92);display:flex;align-items:center;justify-content:center;flex-direction:column;z-index:9;cursor:pointer}#start b{font-size:28px;color:var(--a)}
.hud{font-variant-numeric:tabular-nums;color:var(--m);font-size:13px}.hud b{color:var(--t)}
</style></head><body>
<div id="start"><b>SVING – LYTTEBENK</b><div style="margin-top:8px;color:#8a92b8">Trykk for å slå på lyden</div></div>
<h1>Sving: gatekamp · <b>lyttebenk</b></h1><div class="sub">All lyd er syntetisert i nettleseren (WebAudio). © Studio.grane, alle rettigheter forbeholdt.</div>
<div class="grid">
 <div class="card"><h2>Motor (spillerens bil)</h2>
  <div class="row" id="types"></div>
  <label><span>Turtall</span><input id="rpm" type="range" min="0.1" max="1.05" step="0.005" value="0.15"><output id="rpmO"></output></label>
  <label><span>Gass</span><input id="thr" type="range" min="0" max="1" step="0.01" value="0"><output id="thrO"></output></label>
  <div class="row"><button id="drive" class="big">▶ Akselerer gjennom girene</button><button id="lift">Slipp gassen</button><button id="nitro">Nitro</button><button id="idle">Tomgang</button></div>
  <div class="hud" id="hud"></div>
 </div>
 <div class="card"><h2>Andre biler og dekk</h2>
  <div class="row"><button id="pass" class="big">Forbikjøring (doppler)</button><select id="passT"></select></div>
  <label><span>Dekkslipp</span><input id="slip" type="range" min="0" max="1" step="0.01" value="0"><output id="slipO"></output></label>
  <label><span>Drift</span><input id="drift" type="range" min="0" max="1" step="0.01" value="0"><output id="driftO"></output></label>
  <label><span>Fart (km/t)</span><input id="spd" type="range" min="0" max="300" step="1" value="0"><output id="spdO"></output></label>
  <label><span>Underlag</span><select id="surf"><option value="asfalt">Asfalt</option><option value="grus">Grus</option><option value="gress">Gress</option></select></label>
  <div class="row"><button id="air">Hopp + landing</button><button id="slow">Sakte film</button></div>
 </div>
 <div class="card"><h2>Krasj og smell</h2><div class="row" id="crash"></div></div>
 <div class="card"><h2>Løpet</h2>
  <div class="row"><button id="cd" class="big">3 · 2 · 1 · KJØR!</button><button id="cheer">Publikum jubler</button><button id="fw">Fyrverkeri</button><button id="whoosh">Nesten-kollisjon</button><button id="passr">Forbikjøring (Doppler)</button><button id="nitroH">Nitro-tenning</button><button id="perf">Perfekt start</button><button id="wave">Publikumsbølge</button><button id="fan">Pall-fanfare</button></div>
  <div class="row"><button data-s="lap">Runde</button><button data-s="lastlap">Siste runde</button><button data-s="overtake">Forbikjøring</button><button data-s="win">Seier</button><button data-s="lose">Bak i feltet</button></div>
  <label><span>Publikum</span><input id="crowd" type="range" min="0" max="1" step="0.01" value="0"><output id="crowdO"></output></label>
  <label><span>Mellom bygg</span><input id="room" type="range" min="0" max="1" step="0.01" value="0"><output id="roomO"></output></label>
 </div>
 <div class="card"><h2>Musikk</h2><div class="row" id="themes"></div>
  <label><span>Intensitet</span><input id="int" type="range" min="0" max="1" step="0.01" value="0.3"><output id="intO"></output></label>
  <div class="hud">0–0,5: halvtid · 0,5+: full drum &amp; bass · 0,8+: lead (siste runde)</div></div>
 <div class="card"><h2>Meny-lyder</h2><div class="row" id="ui"></div></div>
 <div class="card"><h2>Miks</h2><div id="vols"></div><canvas id="meter" width="600" height="70"></canvas></div>
</div>
<canvas id="c" style="display:none"></canvas>
<script>
'use strict';
const E={A:{ctx:null,ok:false},muted:false,mode:'play',ts:1,rt:0,
 audioInit(){if(this.A.ctx){if(this.A.ctx.state==='suspended')this.A.ctx.resume();return}try{const C=window.AudioContext||window.webkitAudioContext;this.A.ctx=new C();this.A.master=this.A.ctx.createGain();this.A.master.connect(this.A.ctx.destination);this.A.ok=true}catch(e){this.A.ok=false}},
 get(k,d){try{const v=localStorage.getItem('sg_lydbenk_'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('sg_lydbenk_'+k,JSON.stringify(v))}catch(e){}}};
let ROOM=0;
const W={mods:[],events:[],cam:{x:0,y:0,z:10},vehicles:[],t:0,fx:{},buildings:[],
 buildingsNear(){const n=Math.round(ROOM*4),a=[];for(let i=0;i<n;i++)a.push({hgt:28});return a},
 event(type,x,y,r,ex){const e=Object.assign({type,x,y,r,t:W.t},ex||{});W.events.push(e);return e},
 sfx:{play(){},horn(){},siren(){}}};
const car={x:0,y:0,vx:0,vy:0,rpm:.15,throttle:0,gear:1,nitroOn:false,slip:0,drift:0,v:0,z:0,air:false,engineType:'v8',surface:'asfalt',speed(){return this.v}};
W.player={mode:'car',veh:car,vx:0,vy:0};
</script>
<script>
/*AUDIO*/
</script>
<script>
'use strict';
const $=id=>document.getElementById(id),P=W.sfx.profiles;
let mode='manual',drv=null,passCar=null,slowT=0;
function start(){E.audioInit();W.sfx._live();W.sfx._bench(true);$('start').style.display='none';W.sfx.music.auto(false)}
$('start').onclick=start;
// motortyper
Object.keys(P).forEach(k=>{const b=document.createElement('button');b.textContent=P[k].nm;b.dataset.t=k;b.onclick=()=>{car.engineType=k;document.querySelectorAll('#types button').forEach(x=>x.classList.toggle('on',x.dataset.t===k))};$('types').appendChild(b);
 const o=document.createElement('option');o.value=k;o.textContent=P[k].nm;$('passT').appendChild(o)});
document.querySelector('#types button').classList.add('on');
const bind=(id,f)=>{const el=$(id),o=$(id+'O');const u=()=>{const v=+el.value;if(o)o.textContent=f?f(v):v.toFixed(2)};el.addEventListener('input',()=>{u();if(id==='rpm'||id==='thr')mode='manual'});u();return el};
bind('rpm',v=>Math.round(P[car.engineType].idle+(P[car.engineType].red-P[car.engineType].idle)*Math.max(0,(v-.1)/.9))+' o/m');bind('thr',v=>Math.round(v*100)+' %');bind('slip');bind('drift');bind('spd',v=>v+' km/t');
bind('crowd');bind('room');bind('int');
$('crowd').addEventListener('input',e=>W.sfx.crowd(+e.target.value));$('room').addEventListener('input',e=>ROOM=+e.target.value);$('int').addEventListener('input',e=>W.sfx.music.setIntensity(+e.target.value));
$('surf').onchange=e=>car.surface=e.target.value;
// akselerasjon gjennom girene
const TOP=[13,22,31,40,50,62];
$('drive').onclick=()=>{mode='drive';drv={t:0,v:2,g:1,shiftT:0,lift:false};car.gear=1};
$('lift').onclick=()=>{if(mode==='drive'&&drv)drv.lift=true;else{mode='manual';$('thr').value=0;$('thr').dispatchEvent(new Event('input'))}};
$('idle').onclick=()=>{mode='manual';$('rpm').value=.12;$('thr').value=0;['rpm','thr'].forEach(i=>$(i).dispatchEvent(new Event('input')));car.v=0};
$('nitro').onclick=()=>{car.nitroOn=!car.nitroOn;$('nitro').classList.toggle('on',car.nitroOn);if(car.nitroOn)W.event('nitro_on',0,0,10,{veh:car})};
$('air').onclick=()=>{car.air=true;car.z=1.2;W.event('jump',0,0,10,{veh:car});setTimeout(()=>{car.air=false;car.z=0;W.event('land',0,0,10,{veh:car,imp:9})},900)};
$('slow').onclick=()=>{slowT=2.5};
$('pass').onclick=()=>{passCar={x:-140,y:5,vx:55,vy:0,rpm:.85,throttle:1,gear:5,car:{motor:$('passT').value},racer:{},speed(){return 55},body:{getLinearVelocity(){return{x:55,y:0}}}};W.vehicles=[passCar]};
// krasj
[['Bil mot bil (lett)',()=>W.sfx.crash(1500,3,0,'metal')],['Bil mot bil (tung)',()=>W.sfx.crash(18000,2,0,'metal')],['Betongsperring',()=>W.sfx.crash(12000,3,0,'betong')],['Dekkstabel',()=>W.sfx.crash(6000,3,0,'dekk')],
 ['Kjegle',()=>W.sfx.crash(800,3,0,'kjegle')],['Gjerde',()=>W.sfx.crash(5000,3,0,'gjerde')],['Tre',()=>W.sfx.crash(5000,3,0,'tre')],['Metall (stolpe)',()=>W.sfx.crash(6000,3,0,'metall')],['Glass',()=>W.sfx.glass(2,0)],['Skraping',()=>{let n=0;const i=setInterval(()=>{W.sfx.scrape(2,0,.8);if(++n>40)clearInterval(i)},25)}],
 ['Smell i eksosen',()=>W.sfx.play('backfire',0,0)],['Eksplosjon',()=>W.sfx.explosion(15,0,2)],['Vrak',()=>W.event('wrecked',4,0,20,{veh:{x:4,y:0}})]].forEach(([n,f])=>{const b=document.createElement('button');b.textContent=n;b.onclick=f;$('crash').appendChild(b)});
// løp
$('cd').onclick=()=>{[3,2,1].forEach((n,i)=>setTimeout(()=>W.sfx.countdown(n),i*1000));setTimeout(()=>W.sfx.countdown(0),3000)};
$('cheer').onclick=()=>W.sfx.cheer(1,0,-20);$('fw').onclick=()=>W.sfx.fireworks(0,-30,5);$('whoosh').onclick=()=>W.sfx.whoosh(3,0,1.1);$('passr').onclick=()=>W.sfx.pass&&W.sfx.pass(4,0,30);$('nitroH').onclick=()=>W.sfx.play('nitro',0,0);$('perf').onclick=()=>W.sfx.perfectStart();$('wave').onclick=()=>W.sfx.wave(1.2);$('fan').onclick=()=>W.sfx.fanfare();
document.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>W.sfx.sting(b.dataset.s));
// musikk
[['meny','Meny'],['garasje','Garasje'],['løp','Løp'],['natt','Nattløp'],['drift','Drift'],['pall','Pallen']].forEach(([k,n])=>{const b=document.createElement('button');b.textContent=n;b.dataset.m=k;b.onclick=()=>{W.sfx.music.play(k);W.sfx.music.setIntensity(+$('int').value);document.querySelectorAll('#themes button').forEach(x=>x.classList.toggle('on',x.dataset.m===k))};$('themes').appendChild(b)});
{const b=document.createElement('button');b.textContent='■ Stopp';b.onclick=()=>{W.sfx.music.stop();document.querySelectorAll('#themes button').forEach(x=>x.classList.remove('on'))};$('themes').appendChild(b)}
// UI
[['click','Klikk'],['hover','Pek'],['select','Velg'],['back','Tilbake'],['toggle','Bryter'],['tab','Fane'],['buy','Kjøp'],['upgrade','Oppgradering'],['unlock','Låst opp'],['error','Feil'],['start','Start løp'],['paint','Lakk'],['lap','Runde'],['best','Ny rekord'],['lastlap','Siste runde'],['finish','Målgang']].forEach(([n,t])=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>W.sfx.ui(n);$('ui').appendChild(b)});
// volum
[['master','Master'],['motor','Motor'],['effekter','Effekter'],['miljo','Miljø'],['musikk','Musikk'],['ui','UI']].forEach(([k,n])=>{const l=document.createElement('label');l.innerHTML='<span>'+n+'</span><input type="range" min="0" max="1.5" step="0.01"><output></output>';const i=l.querySelector('input'),o=l.querySelector('output');i.value=W.sfx.getVolume(k);o.textContent=(+i.value).toFixed(2);i.oninput=()=>{W.sfx.setVolume(k,+i.value);o.textContent=(+i.value).toFixed(2)};$('vols').appendChild(l)});
// løkke
let last=performance.now();const mc=$('meter').getContext('2d');let buf=null;
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;W.t+=dt;E.rt+=dt;
 if(slowT>0){slowT-=dt;E.ts=.25}else E.ts=1;
 if(mode==='drive'&&drv){drv.t+=dt;const thr=drv.lift?0:1;let g=drv.g;
  if(drv.shiftT>0)drv.shiftT-=dt;
  const rpm=Math.min(1.02,.12+.88*drv.v/TOP[g-1]);
  if(rpm>=.985&&g<6&&!drv.lift){drv.g=g+1;drv.shiftT=.14}
  const acc=drv.shiftT>0?-.6:thr*(9.5/(.7+g*.38))*(1.08-.25*rpm)*(car.nitroOn?1.5:1)-(1-thr)*2.5-drv.v*drv.v*.0006;drv.v=Math.max(0,drv.v+acc*dt);if(rpm>=1&&g===6)drv.v=Math.min(drv.v,TOP[5]);
  if(drv.lift&&drv.v<1){mode='manual';drv=null}
  car.rpm=Math.max(.12,Math.min(1.02,.12+.88*(drv?drv.v:0)/TOP[(drv?drv.g:1)-1]));car.throttle=thr;car.gear=drv?drv.g:1;car.v=drv?drv.v:0;
  $('rpm').value=car.rpm;$('thr').value=thr;$('rpmO').textContent=Math.round(P[car.engineType].idle+(P[car.engineType].red-P[car.engineType].idle)*Math.max(0,(car.rpm-.1)/.9))+' o/m';$('thrO').textContent=Math.round(thr*100)+' %'}
 else{car.rpm=+$('rpm').value;car.throttle=+$('thr').value;car.v=+$('spd').value/3.6}
 car.slip=+$('slip').value;car.drift=+$('drift').value*.8;
 if(passCar){passCar.x+=55*dt;if(passCar.x>160){passCar=null;W.vehicles=[]}}
 W.sfx._frame(dt);W.events=W.events.filter(e=>W.t-e.t<2);
 const st=W.sfx._state();if(st.engine)$('hud').innerHTML='Gir <b>'+car.gear+'</b> · <b>'+Math.round(st.engine.RPM)+'</b> o/m · turbo <b>'+Math.round(st.engine.boost*100)+'%</b> · '+(car.v*3.6|0)+' km/t · musikk: <b>'+(st.music&&st.music.playing?st.music.theme:'av')+'</b>';
 const an=W.sfx.analyser();if(an){if(!buf)buf=new Float32Array(an.fftSize);an.getFloatTimeDomainData(buf);let pk=0,ss=0;for(const x of buf){const a=Math.abs(x);if(a>pk)pk=a;ss+=x*x}const rms=Math.sqrt(ss/buf.length),db=v=>Math.max(0,(20*Math.log10(v+1e-6)+48)/48);
  const w=600,h=70;mc.fillStyle='#05060b';mc.fillRect(0,0,w,h);mc.strokeStyle='#58d0ff';mc.beginPath();for(let i=0;i<buf.length;i+=4){const x=i/buf.length*w,y=h/2-buf[i]*h*.45;i?mc.lineTo(x,y):mc.moveTo(x,y)}mc.stroke();
  mc.fillStyle=pk>.98?'#ff5050':'#ffb347';mc.fillRect(0,h-6,db(rms)*w,6);mc.fillStyle='#fff';mc.fillRect(db(pk)*w-2,h-8,3,8)}
 requestAnimationFrame(loop)}
requestAnimationFrame(loop);
</script></body></html>'''
out=os.path.join(ROOT,'out/lydbenk.html');os.makedirs(os.path.dirname(out),exist_ok=True)
open(out,'w').write(HTML.replace('/*AUDIO*/',audio));print('built',out)
