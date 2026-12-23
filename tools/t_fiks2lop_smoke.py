# FIKS2-LØP: røyktest av alle baner – bygging, sperringer, svinger, oversiktsbilde av hele banen, 15 s pek-bot.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
ONLY = os.environ.get('ONLY', '')
async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(600)
    ids = await J(pg, "W.raceUI.TRACKS.map(t=>t.id)")
    for tid in ids:
        if ONLY and tid not in ONLY.split(','): continue
        await pg.evaluate(f"W.raceUI.startRace({{t:'{tid}',quick:true,opp:5}})")
        info = await J(pg, """(()=>{const T=W.track;return{len:Math.round(T.length),pts:T.line.length,corners:T.corners.map(c=>[Math.round(c.s),c.dir,+(c.ang*57).toFixed(0),Math.round(c.r)]),bar:T.barriers.length,rails:T.barriers.filter(b=>b.rail).length,crowd:T.crowd.length,chev:T.chev.length,cps:T.checkpoints.length,ramps:T.ramps.length,off:T.offCells.size}})()""")
        log(tid, json.dumps(info))
        # oversikt
        await pg.evaluate("""(()=>{const T=W.track;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of T.line){x0=Math.min(x0,p.x);y0=Math.min(y0,p.y);x1=Math.max(x1,p.x);y1=Math.max(y1,p.y)}
          const cd=W.camDirector,z=Math.min(E.W/(x1-x0+40),E.H/(y1-y0+40));cd.cinematic('pan',{at:{x:(x0+x1)/2,y:(y0+y1)/2},z:z/cd.base(),k:50});})()""")
        await sim(pg, 20)
        await pg.screenshot(path=f'shots/fiks2_lop_map_{tid}.png')
        await pg.evaluate("W.camDirector.cinematic('none')")
        await pg.evaluate("QA.startBot('pek',{noise:1.0})")
        await sim(pg, 120); await sim(pg, 330)
        st = await J(pg, "(()=>{const p=W.race.player;return{state:W.race.state,t:+W.race.raceT.toFixed(1),prog:Math.round(p.prog),kmh:Math.round(p.veh.speed()*3.6),pos:p.pos,resets:p.veh.racer?p.veh.racer.respawnN:0}})()")
        log('  etter 15 s:', json.dumps(st))
        await pg.screenshot(path=f'shots/fiks2_lop_run_{tid}.png')
        await pg.evaluate("QA.stopBot();W.raceUI.leaveRace&&W.raceUI.leaveRace()"); await sim(pg, 10)
