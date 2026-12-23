# Integrasjon: alle løpsbanene i race.js, 8 AI-biler (spilleren også på AI), hurtigsimulert
import json
SIM='''((n)=>{let i=0;for(;i<n;i++){W.step(1/60);if(W.race&&(W.race.state==='done'||W.race.state==='podium'))break}
 return {st:W.race.state,t:+W.t.toFixed(0),r:W.race.racers.map(r=>[r.veh.car?r.veh.car.id:'?',r.pos,r.lap,Math.round(r.prog),r.veh.racer?r.veh.racer.respawnN||0:0,Math.round(r.veh.hp),r.finished?+r.time.toFixed(1):null,r.best?+r.best.toFixed(1):null])}})'''
async def run(pg):
    await pg.wait_for_timeout(1200)
    await pg.mouse.click(195,400)
    await pg.wait_for_timeout(1000)
    tracks=await pg.evaluate("['sentrum','broer','villa','stal','skog','gard','storby']")
    for t in tracks:
        await pg.evaluate(f"W.raceUI.startRace({{t:'{t}',type:'bane',laps:2,opp:7}})")
        await pg.wait_for_timeout(5500)  # nedtelling i sanntid
        await pg.evaluate("E.hit=1e9;W.player.veh.driver='ai';if(W.player.veh.racer)W.player.veh.racer.aiOn=true")
        r=await pg.evaluate(SIM+'(60*240)')
        L=await pg.evaluate("W.track?Math.round(W.track.length||0):0")
        print(t,L,'m',json.dumps(r,ensure_ascii=False))
        await pg.screenshot(path=f'shots/bil_full_{t}.png')
        await pg.evaluate("E.hit=0")
        await pg.evaluate("W.raceUI.go&&W.raceUI.go('main')")
        await pg.wait_for_timeout(500)
