import asyncio,json
async def run(pg):
    await pg.wait_for_timeout(800)
    await pg.mouse.click(195,400)
    await pg.wait_for_timeout(600)
    for s in ['career','quick','garage','settings']:
        await pg.evaluate(f"W.raceUI.go('{s}')");await pg.wait_for_timeout(900)
        await pg.screenshot(path=f'shots/lop_m_{s}.png')
    await pg.evaluate("W.raceUI.sel.garTab='trim'");await pg.wait_for_timeout(400);await pg.screenshot(path='shots/lop_m_garage_trim.png')
    await pg.evaluate("W.raceUI.sel.garTab='lakk'");await pg.wait_for_timeout(400);await pg.screenshot(path='shots/lop_m_garage_lakk.png')
    # karriere: trykk første løp
    await pg.evaluate("W.raceUI.go('career')");await pg.wait_for_timeout(300)
    await pg.mouse.click(195,260);await pg.wait_for_timeout(1500)
    print(await pg.evaluate("JSON.stringify({scr:W.raceUI.scr,ev:W.race.ev,st:W.race.state})"))
    await pg.evaluate("W.raceUI.go('pause')");await pg.wait_for_timeout(300);await pg.screenshot(path='shots/lop_m_pause.png')
