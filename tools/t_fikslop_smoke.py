# FIKS-LØP: røyktest – banene bygges, løp i hurtigsim, ytelsesindekser for AI-feltet
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(800)
    log('perf C', await J(pg, "['spire','trofast','bolt','kaze'].map(id=>[id,[0,1,2,3].map(l=>{const s=W.carStats(id,{motor:l,turbo:l,nitro:l,dekk:l,fjaering:l,vekt:Math.max(0,l-1)});return +(s.toppfart*.35+s.akselerasjon*.4+s.grep*.25).toFixed(2)})])"))
    for t in ['sentrum','kaia','villa','stal','skog','storby','broer','femBroer','gard']:
        await pg.evaluate(f"W.raceUI.startRace({{t:'{t}',type:W.raceUI.TRACKS.find(q=>q.id=='{t}').type,laps:1,opp:5,time:'dag',quick:true}})")
        info = await J(pg, "{len:Math.round(W.track.length),def:W.race.defused,cars:W.race.racers.map(r=>r.car.id+':'+(r.up.motor||0)),w:Math.max(...W.track.line.map(p=>p.w))}")
        await pg.evaluate("QA.startBot('pek',{noise:.8})")
        for i in range(40):
            await sim(pg, 150)
            if await scr(pg) in ('results','podium'): break
        r = await J(pg, "{t:+W.race.raceT.toFixed(1),scr:W.raceUI.scr,res:W.race.result&&{place:W.race.result.place,prize:W.race.result.prize,score:W.race.result.score},best:W.race.player&&W.race.player.best,ev:QA.ev}")
        log(t, info, r)
        if t=='kaia': await shot(pg,'fl_kaia_end')
        await pg.evaluate("QA.stopBot();QA.ev={};W.raceUI.leaveRace()"); await sim(pg, 10)
        log(' etter leave:', await J(pg, "{veh:!!W.player.veh,n:W.vehicles.filter(v=>v.racer||v._lr).length,scr:W.raceUI.scr,track:!!W.track}"))
