import json
async def sim(pg,n):await pg.evaluate(f"(()=>{{for(let i=0;i<{n};i++){{E.rt+=1/30;GAME.update(1/30,1/30)}}}})()")
async def run(pg):
    await pg.evaluate("localStorage.clear()")
    await pg.reload();await pg.wait_for_timeout(1200)
    await pg.mouse.click(195,400);await pg.wait_for_timeout(500)
    await pg.mouse.click(195,370)   # KARRIERE
    await pg.wait_for_timeout(500);print('scr',await pg.evaluate("W.raceUI.scr"))
    await pg.mouse.click(195,210)   # første løp
    await pg.wait_for_timeout(300);await sim(pg,3)
    print(await pg.evaluate("JSON.stringify({scr:W.raceUI.scr,ev:W.race.ev})"))
    await sim(pg,150)
    await pg.evaluate("const v=W.player.veh;v.driver='ai';if(v.racer)v.racer.aiOn=true;v.racer.skill=1")
    for i in range(40):
        await sim(pg,150)
        if await pg.evaluate("W.raceUI.scr")=='results':break
    await sim(pg,40);await pg.wait_for_timeout(300)
    await pg.screenshot(path='shots/lop_c_results.png')
    res=json.loads(await pg.evaluate("JSON.stringify({place:W.race.result.place,prize:W.race.result.prize,unlock:W.race.result.unlock,career:W.raceUI.save.career,money:W.raceUI.save.money})"));print(res)
    if res['place']<=3:
        await pg.mouse.click(195,780-54-18-54-10+27)  # VIS PALLEN
        await sim(pg,90);await pg.wait_for_timeout(500);await pg.screenshot(path='shots/lop_c_podium.png');print('scr',await pg.evaluate("W.raceUI.scr"))
        await pg.mouse.click(195,780-74+28)  # FORTSETT
    else:
        await pg.mouse.click(300,780-18-27)
    await pg.wait_for_timeout(600);await sim(pg,10)
    print('scr',await pg.evaluate("W.raceUI.scr"))
    await pg.wait_for_timeout(500);await pg.screenshot(path='shots/lop_c_career2.png')
