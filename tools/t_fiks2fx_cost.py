# FIKS2-FX: kostnad per bilde for fartseffektene, inkludert rasterisering (GAME.draw + tvungen flush med getImageData),
# målt i fart med fartseffektene av/på vekselvis i samme frosne scene. env Q (lav|medium|høy), TR, TIME, NIT=1
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
Q = os.environ.get('Q', 'medium'); TR = os.environ.get('TR', 'kaia'); TM = os.environ.get('TIME', 'dag')
BENCH = """((on,n)=>{Object.assign(W.render.speedFx,{on});const c=E.ctx;const t=[];for(let i=0;i<n;i++){const t0=performance.now();c.setTransform(E.dpr,0,0,E.dpr,0,0);
 if(window.__MAX){const S=W.render._spv;S.k=1.2;S.kh=1.4;S.nit=1;S.sp=60}GAME.draw(c);c.getImageData(0,0,1,1);t.push(performance.now()-t0)}t.sort((a,b)=>a-b);return +t[0].toFixed(2)})"""

async def run(pg):
    await pg.evaluate("localStorage.clear()"); await pg.reload()
    for i in range(100):
        if await pg.evaluate("!!(window.W&&W.raceUI)"): break
        await pg.wait_for_timeout(50)
    await pg.wait_for_timeout(500); await inject(pg)
    vw = await pg.evaluate("E.W"); vh = await pg.evaluate("E.H")
    await pg.touchscreen.tap(vw/2, vh*.4); await pg.wait_for_timeout(700)
    await pg.evaluate("QA.hook()"); await pg.evaluate(f"W.render.setQuality('{Q}')")
    await pg.evaluate(f"W.raceUI.startRace({{t:'{TR}',type:'bane',laps:3,opp:7,time:'{TM}',quick:true}})")
    await pg.evaluate("QA.startBot('pek',{noise:.6})")
    for i in range(80):
        await pg.wait_for_timeout(250)
        k = await pg.evaluate("W.player.veh?Math.hypot(W.player.vx,W.player.vy)*3.6:0")
        if i > 30 and k > 140: break
    await pg.evaluate("QA.stopBot()")
    if os.environ.get('MAX'): await pg.evaluate("window.__MAX=1")
    LAY = os.environ.get('LAYERS')
    if LAY:
        for lay in LAY.split(','):
            res = []
            for r in range(6):
                await pg.evaluate("Object.assign(W.render.speedFx,{ground:1,wind:1,trail:1,heat:1,edge:1})")
                a = await pg.evaluate(BENCH + "(true,15)")
                await pg.evaluate(f"W.render.speedFx.{lay}=0")
                b = await pg.evaluate(BENCH + "(true,15)")
                res.append(round(a - b, 2))
            log('lag', lay, 'kostnad (min-diff per runde)', res, 'median', sorted(res)[len(res)//2])
        await pg.evaluate("Object.assign(W.render.speedFx,{ground:1,wind:1,trail:1,heat:1,edge:1})")
    on, off = [], []
    for r in range(int(os.environ.get('ROUNDS','10'))):
        on.append(await pg.evaluate(BENCH + "(true,25)")); off.append(await pg.evaluate(BENCH + "(false,25)"))
    log(Q, TM, 'kmh', round(k), 'min ms/bilde (per runde) på', on, 'av', off, 'diff min', round(min(on) - min(off), 2), 'diff median', round(sorted(on)[len(on)//2] - sorted(off)[len(off)//2], 2), 'state', await J(pg, "W.render.speedState()"))
