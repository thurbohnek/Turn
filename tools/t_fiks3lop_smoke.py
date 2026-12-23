# FIKS3-LØP: røyktest. Starter alle baner (og sprint der det gir mening), simulerer, logger baneinfo (lengde, chikaner, utkjøring),
# feltet (bil, nivå, tempo per startplass) og feil. Env: TR (komma), SIMN (bilder), SHOT=1 skjermbilde ved chikane/ring.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(800)
    TR = os.environ.get('TR', 'kaia:bane,sentrum:bane,ring:bane,broer:bane,femBroer:sprint,villa:sprint,storby:sprint,skog:sprint,broer:sprint,stal:bane,gard:drift')
    for spec in TR.split(','):
        tid, typ = spec.split(':')
        await pg.evaluate("QA.errs=[]")
        await pg.evaluate(f"W.raceUI.startRace({{t:'{tid}',type:'{typ}',laps:2,opp:5,time:'dag',quick:true}})")
        info = await J(pg, """(()=>{const T=W.track;return{len:Math.round(T.length),runout:T.runout,chics:T.chics.map(c=>({s:Math.round(T.line[c.i0].s),np:c.np,isl:c.isl.length})),
          bars:T.barriers.filter(b=>b.chic).length,field:W.race.fieldInfo,first:(T.corners[0]||{}).s,start:Math.round(T.start.s),fin:Math.round(T.finish.s),end:Math.round(T.line[T.line.length-1].s)}})()""")
        await pg.evaluate("QA.startBot('pek',{noise:.8})")
        await sim(pg, int(os.environ.get('SIMN', '600')))
        st = await J(pg, "[W.race.state,Math.round(W.race.player.veh.speed()*3.6),Math.round(W.race.player.s)]")
        log(tid, typ, json.dumps(info, ensure_ascii=False), st, 'errs', await J(pg, "QA.errs"))
        await pg.evaluate("QA.stopBot();W.raceUI.leaveRace()"); await sim(pg, 5)
