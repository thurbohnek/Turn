# KAMERA: deterministisk kost per del av verdenstegningen, samme fryste øyeblikk med ulik kamerarotasjon.
# Kjører et løp en stund (pek-bot, hurtigsimulering), fryser, og tegner GAME.draw N ganger per rotasjon med getImageData-flush per del.
# env TR, TIME, SIMN, N, ROTS (grader, komma; 'n' = nord/0 uten følg), SNAP=0/1
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
TR=os.environ.get('TR','sentrum');TM=os.environ.get('TIME','dag');SIMN=int(os.environ.get('SIMN','420'));N=int(os.environ.get('N','12'))
ROTS=os.environ.get('ROTS','0,auto,auto+0.7,auto+20,auto+45')
JS=r"""(function(rots,N){const c=E.ctx,out={},fl=()=>c.getImageData(0,0,1,1),PN=()=>performance.now();
 const parts={};const wrap=(o,k,name)=>{const f=o[k];if(!f||f._kw)return;const g=function(){const t=PN();const r=f.apply(this,arguments);fl();parts[name]=(parts[name]||0)+PN()-t;return r};g._kw=1;o[k]=g};
 for(const m of W.mods)for(const k of['drawGround','drawDecal','drawLow','drawMid','drawHigh','drawLight'])wrap(m,k,(m.name||'?')+'.'+k);
 wrap(W,'drawGround','core.ground');wrap(W,'drawRiver','core.river');wrap(W,'drawHighway','core.hw');wrap(W,'drawBuildings','bygninger');wrap(W,'drawHighwayHigh','core.hwHigh');wrap(E,'drawParts','E.parts');wrap(W,'drawSignals','core.signals');
 const C=W.cam,base=C.r;
 const RR=rots.map(rs=>rs==='auto'?base:rs.startsWith('auto+')?base+parseFloat(rs.slice(5))*Math.PI/180:parseFloat(rs)*Math.PI/180),acc=rots.map(()=>({tot:0})),nL=W.lights.length;
 // vekselvis (rotasjon A, B, C, A, B, C …) så last fra andre prosesser fordeles likt
 for(let i=0;i<N+2;i++)for(let j=0;j<rots.length;j++){for(const k in parts)delete parts[k];C.r=RR[j];W.camSet();W.lights.length=nL;const t=PN();c.setTransform(E.dpr,0,0,E.dpr,0,0);c.save();G_draw(c);c.restore();fl();const dt=PN()-t;
  if(i>=2){const a=acc[j];a.tot+=dt;for(const k in parts)a[k]=(a[k]||0)+parts[k]}}
 rots.forEach((rs,j)=>{const a=acc[j],o={};for(const k in a)if(a[k]/N>.05)o[k]=+(a[k]/N).toFixed(2);out[rs+' ('+(RR[j]*57.3).toFixed(1)+'°)']=o});
 C.r=base;W.camSet();return out})"""
async def run(pg):
    await pg.evaluate("localStorage.clear()"); await pg.reload()
    for i in range(100):
        if await pg.evaluate("!!(window.W&&W.raceUI)"): break
        await pg.wait_for_timeout(50)
    await pg.wait_for_timeout(500); await inject(pg)
    vw = await pg.evaluate("E.W"); vh = await pg.evaluate("E.H")
    await pg.touchscreen.tap(vw/2, vh*.4); await pg.wait_for_timeout(700)
    await pg.evaluate("W.render.setQuality('medium');W.render.auto=false")
    await pg.evaluate(f"W.raceUI.startRace({{t:'{TR}',type:'bane',laps:3,opp:7,time:'{TM}',quick:true}})")
    await pg.evaluate("Math.random=E.seed(7);QA.startBot('pek',{noise:.6})")
    await sim(pg, SIMN)
    # frys: stopp løkka sin oppdatering og tegning ved å bytte ut GAME.update/draw
    await pg.evaluate("window.G_draw=GAME.draw.bind(GAME);GAME.update=function(){};GAME.draw=function(){};GAME.hud=function(){};QA.stopBot()")
    await pg.wait_for_timeout(300)
    info = await J(pg, "{kmh:Math.round(W.player.veh.speed()*3.6),r:+(W.cam.r*57.3).toFixed(1),z:+W.cam.z.toFixed(2),x:Math.round(W.player.x),y:Math.round(W.player.y)}")
    log('sted', json.dumps(info))
    res = await J(pg, f"({JS})({json.dumps(ROTS.split(','))},{N})")
    for k, v in res.items(): log(k, json.dumps(v))
