import asyncio,json,sys
async def run(pg):
    await pg.wait_for_timeout(1000)
    await pg.mouse.click(195,400)
    await pg.wait_for_timeout(500)
    await pg.evaluate("W.render.setQuality('lav');W.raceUI.startRace({t:'sentrum',type:'bane',laps:2,opp:7})")
    await pg.wait_for_timeout(6000)
    await pg.evaluate("window._fc=0;window._t0=performance.now();(function f(){window._fc++;requestAnimationFrame(f)})()")
    await pg.wait_for_timeout(5000)
    print('fps',await pg.evaluate("window._fc/((performance.now()-window._t0)/1000)"), await pg.evaluate("W.render?JSON.stringify({q:W.render.quality}):'no render'"))
