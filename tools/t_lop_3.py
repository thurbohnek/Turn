import asyncio,json,os
TRK=os.environ.get('TRK','sentrum');TYP=os.environ.get('TYP','bane');LAPS=os.environ.get('LAPS','1');OPP=os.environ.get('OPP','5')
async def st(pg):return json.loads(await pg.evaluate("JSON.stringify({scr:W.raceUI.scr,st:W.race.state,t:W.race.raceT,pos:(W.race.racers||[]).map(r=>[r.name.slice(0,6),r.pos,r.lap,Math.round(r.prog),r.cp,r.finished])})"))
async def sim(pg,n):await pg.evaluate(f"(()=>{{for(let i=0;i<{n};i++){{E.rt+=1/30;GAME.update(1/30,1/30)}}}})()")
async def run(pg):
    await pg.wait_for_timeout(800)
    await pg.mouse.click(195,400)
    await pg.wait_for_timeout(300)
    await pg.evaluate(f"W.raceUI.startRace({{t:'{TRK}',type:'{TYP}',laps:{LAPS},opp:{OPP}}})")
    await sim(pg,150)
    await pg.evaluate("const v=W.player.veh;v.driver='ai';if(v.racer)v.racer.aiOn=true;else v._myAI=true")
    for i in range(60):
        await sim(pg,150)
        s=await st(pg)
        if i%3==0:
            print(round(s['t'],1),s['st'],s['pos'])
            await pg.wait_for_timeout(120);await pg.screenshot(path=f'shots/lop_3_{TRK}_{i:02d}.png')
        if s['scr']=='results':break
    await pg.wait_for_timeout(1500)
    await pg.screenshot(path=f'shots/lop_3_{TRK}_results.png')
    print(await pg.evaluate("JSON.stringify({res:W.race.result&&{place:W.race.result.place,medal:W.race.result.medal,score:W.race.result.score,prize:W.race.result.prize,rows:W.race.result.rows.map(r=>r.pos+' '+r.name+' '+(r.time||0).toFixed(1))},money:W.raceUI.save.money,rec:W.raceUI.save.records})"))
