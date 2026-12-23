import asyncio,json
async def run(pg):
    await pg.wait_for_timeout(1500)
    await pg.screenshot(path='shots/lop_01_title.png')
    await pg.mouse.click(195,400)
    await pg.wait_for_timeout(1200)
    await pg.screenshot(path='shots/lop_02_main.png')
    print(await pg.evaluate("JSON.stringify({scr:W.raceUI.scr,money:W.raceUI.save.money,car:W.raceUI.save.car,cars:W.raceUI.carList().map(c=>c.id+':'+c.cls)})"))
    await pg.evaluate("W.raceUI.go('quick')");await pg.wait_for_timeout(500)
    await pg.screenshot(path='shots/lop_03_quick.png')
    await pg.evaluate("W.raceUI.startRace({t:'sentrum',type:'bane',laps:2,opp:7})")
    for i in range(6):
        await pg.wait_for_timeout(700)
        await pg.screenshot(path=f'shots/lop_04_start{i}.png')
    print(await pg.evaluate("JSON.stringify({st:W.race.state,n:W.race.racers.length,veh:W.vehicles.length,props:W.props.length,pos:W.race.racers.map(r=>[r.name,Math.round(r.prog),r.veh.driver])})"))
    await pg.evaluate("W.player.veh.driver='ai';if(W.player.veh.racer)W.player.veh.racer.aiOn=true")
    t0=await pg.evaluate("performance.now()");f0=await pg.evaluate("window._fc||0")
    await pg.evaluate("window._fc=0;(function f(){window._fc++;requestAnimationFrame(f)})()")
    for i in range(8):
        await pg.wait_for_timeout(2500)
        await pg.screenshot(path=f'shots/lop_05_race{i}.png')
    fc=await pg.evaluate("window._fc");t1=await pg.evaluate("performance.now()")
    print('fps',fc/((t1-t0)/1000))
    print(await pg.evaluate("JSON.stringify({st:W.race.state,t:W.race.raceT,pos:W.race.racers.map(r=>[r.name.slice(0,8),r.pos,r.lap,Math.round(r.prog),r.cp])})"))
