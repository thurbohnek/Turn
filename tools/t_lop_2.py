import asyncio,json
async def st(pg):return json.loads(await pg.evaluate("JSON.stringify({scr:W.raceUI.scr,st:W.race.state,t:W.race.raceT,pos:(W.race.racers||[]).map(r=>[r.name.slice(0,6),r.pos,r.lap,Math.round(r.prog),r.cp,r.finished])})"))
async def run(pg):
    await pg.wait_for_timeout(800)
    await pg.mouse.click(195,400)
    await pg.wait_for_timeout(500)
    await pg.evaluate("W.raceUI.startRace({t:window.TRK||'sentrum',type:window.TYP||'bane',laps:1,opp:5})")
    await pg.wait_for_timeout(4800)
    await pg.evaluate("const v=W.player.veh;v.driver='ai';if(v.racer)v.racer.aiOn=true;else v._myAI=true")
    for i in range(48):
        await pg.wait_for_timeout(2000)
        s=await st(pg)
        if i%5==0:
            print(s['t'],s['pos']);await pg.screenshot(path=f'shots/lop_2_r{i:02d}.png')
        if s['scr']=='results':break
    await pg.wait_for_timeout(1500)
    await pg.screenshot(path='shots/lop_2_results.png')
    print(await pg.evaluate("JSON.stringify({res:W.race.result&&{place:W.race.result.place,prize:W.race.result.prize,rows:W.race.result.rows.map(r=>r.pos+' '+r.name+' '+(r.time||0).toFixed(1))},money:W.raceUI.save.money})"))
    await pg.evaluate("W.raceUI.go('podium')")
    await pg.wait_for_timeout(300)
