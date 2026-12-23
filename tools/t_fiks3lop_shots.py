# FIKS3-LØP: skjermbilder i sanntid. Spillerbilen flyttes rett før et punkt (chikane, Ringveien, sprintmål) og kjører med pek-bot.
# Env: SPOTS (bane:type:sted[:fart], sted = chic0|chic1|ring|fin|s<meter>), TAG (filnavn), TIME (dag|natt)
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
TAG = os.environ.get('TAG', 'p')
async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    vw = await pg.evaluate("E.W"); vh = await pg.evaluate("E.H")
    for _ in range(10):
        await pg.touchscreen.tap(vw/2, vh*.4); await pg.wait_for_timeout(300)
        if await scr(pg) == 'main': break
    for spot in os.environ.get('SPOTS', 'ring:bane:chic0,kaia:bane:chic0,ring:bane:s1200,storby:sprint:fin').split(','):
        tid, typ, where = spot.split(':')[:3]
        await pg.evaluate(f"W.raceUI.startRace({{t:'{tid}',type:'{typ}',laps:2,opp:5,time:'{os.environ.get('TIME','dag')}',quick:true}})")
        t0 = time.time()
        while time.time() - t0 < 15 and await pg.evaluate("W.race.state") != 'race': await pg.wait_for_timeout(50)
        s = await J(pg, f"""(()=>{{const T=W.track,w='{where}';if(w.startsWith('chic'))return T.line[T.chics[+w[4]].i0].s-170;if(w==='fin')return T.finish.s-260;return +w.slice(1)}})()""")
        # teleporter spillerbilen til s og gi fart
        await pg.evaluate(f"""(()=>{{const T=W.track,p=W.raceUI.ptAtS(T,{s}),v=W.player.veh,r=W.race.player;v.body.setTransform(PL.Vec2(p.x,p.y),p.a);v.body.setLinearVelocity(PL.Vec2(Math.cos(p.a)*55,Math.sin(p.a)*55));
          r.s=r.prevS={s};r.idx=-1;r.cp=T.checkpoints.filter(c=>!c.last&&c.s<{s}).length;if(!T.closed)r.prog={s}-T.start.s;if(v.racer){{v.racer.idx=-1;v.racer.relocate=true}}
          W.camDirector.hd=p.a;for(const o of W.race.racers)if(!o.player&&o.veh.body){{const q=W.raceUI.ptAtS(T,{s}+12+o.id*14);o.veh.body.setTransform(PL.Vec2(q.x,q.y),q.a);o.veh.body.setLinearVelocity(PL.Vec2(Math.cos(q.a)*50,Math.sin(q.a)*50));if(o.veh.racer){{o.veh.racer.idx=-1;o.veh.racer.relocate=true}};o.s=o.prevS={s}+12;o.idx=-1}}}})()""")
        await pg.evaluate("QA.startBot('knapp',{noise:.6,aggr:1.6})")
        rows = []
        for k in range(int(os.environ.get('N', '8'))):
            await pg.wait_for_timeout(int(os.environ.get('GAP', '450')))
            L = await J(pg, "(()=>{const v=W.player.veh,z=W.cam.z;return{kmh:Math.round(v.speed()*3.6),z:+z.toFixed(2),carpx:Math.round(v.car.len*z),sx:Math.round((v.x-W.cam.x)*z+E.W/2),sy:Math.round((v.y-W.cam.y)*z+E.H/2),st:W.race.state,hp:Math.round(v.hp),s:Math.round(W.race.player.s)}})()")
            rows.append(L)
            await pg.screenshot(path=f'shots/fiks3_lop_{TAG}_{tid}_{where}_{k:02d}.png')
        log(spot, json.dumps(rows))
        await pg.evaluate("QA.stopBot();W.raceUI.leaveRace()"); await pg.wait_for_timeout(600)
    log('feil', await J(pg, "QA.errs"))
