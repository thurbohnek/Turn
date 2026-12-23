# QA-2: oppstartstid (navigasjon → load → første bilde → tittel kan trykkes) og når tittel-trykk virker.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
async def run(pg):
    for rep in range(3):
        await pg.evaluate("localStorage.clear()")
        t0 = time.time(); await pg.reload(); tl = time.time() - t0
        nav = await J(pg, "(()=>{const n=performance.getEntriesByType('navigation')[0];return{dcl:Math.round(n.domContentLoadedEventEnd),load:Math.round(n.loadEventEnd),now:Math.round(performance.now())}})()")
        # forsøk å trykke hvert 250 ms til hovedmenyen kommer
        k = 0
        while k < 40:
            await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(250); k += 1
            if await pg.evaluate("W.raceUI&&W.raceUI.scr") == 'main': break
        log(f'runde {rep}: reload() {tl:.2f} s, nav {nav}, trykk til hovedmeny: {k} forsøk ({k*0.25+tl:.2f} s etter start)')
