# QA: hvor setter bilene seg fast / vrakes på Stålverksløkka og Storbyløypa? Tar skjermbilde første gang spilleren står fast > 3 s.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
COMBOS = [('stal', 'bane', 'natt', 2), ('storby', 'sprint', 'dag', 1)]

async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(800)
    for (tid, typ, tm, laps) in COMBOS:
        await pg.evaluate("QA.evT=[]")
        await pg.evaluate(f"W.raceUI.startRace({{t:'{tid}',type:'{typ}',laps:{laps},opp:5,time:'{tm}',quick:true}})")
        await pg.evaluate("QA.startBot('pek',{noise:1.2})")
        st0 = 0; shots = 0; wrk = []
        for i in range(160):
            await sim(pg, 30)
            s = await J(pg, "(()=>{const v=W.player.veh;const RS=W.race;return{t:+RS.raceT.toFixed(1),st:RS.state,scr:W.raceUI.scr,x:Math.round(v.x),y:Math.round(v.y),sp:+v.speed().toFixed(1),hp:Math.round(v.hp),wr:!!v.wrecked,li:QA.bot&&QA.bot.li,thr:+(W.input.throttle||0).toFixed(2),br:+(W.input.brake||0).toFixed(2),steer:+(W.input.steer||0).toFixed(2),props:(W.track.props||[]).filter(p=>p.ent&&Math.hypot(p.ent.x-v.x,p.ent.y-v.y)<8).map(p=>p.type),near:W.racers.filter(o=>o!==v&&Math.hypot(o.x-v.x,o.y-v.y)<7).length,bars:(W.track.barriers||[]).filter(b=>Math.hypot(b.x-v.x,b.y-v.y)<9).length}})()")
            if s['scr'] == 'results': break
            if s['st'] == 'race' and s['sp'] < 1: st0 += 1
            else: st0 = 0
            if st0 == 3 and shots < 3:
                log(f'FAST {tid}:', s); await shot(pg, f'stuck_{tid}_{shots}'); shots += 1
        ev = await J(pg, "QA.evT.filter(e=>['wrecked','explosion','reset','respawn'].includes(e[1])).slice(0,40)")
        log(tid, 'hendelser', ev)
        log(tid, 'eksplosive rekv.', await J(pg, "W.props.filter(p=>p.explosive||/tonne|pumpe/.test(p.type||'')).length"), await J(pg, "(W.track.props||[]).map(p=>p.type).reduce((a,t)=>(a[t]=(a[t]||0)+1,a),{})"))
        await pg.evaluate("QA.stopBot();W.raceUI.leaveRace()"); await sim(pg, 10)
