import asyncio
async def run(pg):
    await pg.wait_for_timeout(800)
    await pg.mouse.click(195,400)
    await pg.wait_for_timeout(400)
    ids=await pg.evaluate("W.raceUI.TRACKS.map(t=>t.id)")
    for tid in ids:
        await pg.evaluate(f"W.raceUI.startRace({{t:'{tid}',type:W.raceUI.TRACKS.find(t=>t.id==='{tid}').type,laps:1,opp:7}})")
        await pg.evaluate("const T=W.track;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of T.line){x0=Math.min(x0,p.x);y0=Math.min(y0,p.y);x1=Math.max(x1,p.x);y1=Math.max(y1,p.y)};const z=Math.min(E.W/(x1-x0+60),E.H/(y1-y0+60));W.camDirector.cinematic('pan',{at:{x:(x0+x1)/2,y:(y0+y1)/2},z:z/W.camDirector.base(),k:50})")
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path=f'shots/lop_map_{tid}.png')
