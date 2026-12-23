# FIKS3-FX: gåsehud-detaljer i bilder: eksosrøyk ved start (full gass), nitrostart (blink + trykkbølge), gnister ved landing (W.event('land')),
# lysstriper fra gatelys over bilene om natta (utsnitt rundt spillerens bil). env TAG, TIME (dag|natt), TR
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
from PIL import Image
TAG = os.environ.get('TAG', 'g'); TM = os.environ.get('TIME', 'dag'); TR = os.environ.get('TR', 'kaia')
CS = "(()=>{const v=W.player.veh;return{x:(v.x-W.cam.x)*W.cam.z+E.W/2,y:(v.y-W.cam.y)*W.cam.z+E.H/2,kmh:Math.round(v.speed()*3.6),thr:v.throttle,z:W.cam.z}})()"
async def crop(pg, name, r=110):
    c = await J(pg, CS); p = f'shots/fiks3_fx_{TAG}_{name}.png'; await pg.screenshot(path=p)
    im = Image.open(p); s = 2; x, y = int(c['x']*s), int(c['y']*s); R = r*s
    im.crop((max(0, x-R), max(0, y-R), x+R, y+R)).save(f'shots/fiks3_fx_{TAG}_{name}_utsnitt.png'); log(name, c)
async def run(pg):
    await pg.evaluate("localStorage.clear()"); await pg.reload()
    for i in range(100):
        if await pg.evaluate("!!(window.W&&W.raceUI)"): break
        await pg.wait_for_timeout(50)
    await pg.wait_for_timeout(500); await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(700)
    await pg.evaluate("W.render.setQuality('lav')")
    await pg.evaluate(f"W.raceUI.startRace({{t:'{TR}',type:'bane',laps:2,opp:5,time:'{TM}',quick:true}})")
    await pg.evaluate("QA.startBot('pek',{noise:.6})")
    t0 = time.time()
    while time.time() - t0 < 20:
        if await pg.evaluate("W.race&&W.race.state") == 'race': break
        await pg.wait_for_timeout(50)
    await pg.wait_for_timeout(700); await crop(pg, 'start_roeyk')
    t0 = time.time()
    while time.time() - t0 < 30:
        if (await J(pg, CS))['kmh'] > 110: break
        await pg.wait_for_timeout(100)
    await pg.evaluate("(()=>{const v=W.player.veh;v.nitro=1;if(v.racer)v.racer.nitroLock=false;QA.key('ShiftLeft',true)})()")
    await pg.wait_for_timeout(90); await pg.screenshot(path=f'shots/fiks3_fx_{TAG}_nitro_blink.png')
    await pg.wait_for_timeout(160); await pg.screenshot(path=f'shots/fiks3_fx_{TAG}_nitro_boelge.png')
    await pg.evaluate("QA.key('ShiftLeft',false)"); await pg.wait_for_timeout(1500)
    await pg.evaluate("(()=>{const v=W.player.veh;W.event('land',v.x,v.y,10,{veh:v,imp:9})})()")
    await pg.wait_for_timeout(120); await crop(pg, 'landing_gnister')
    if TM == 'natt':
        for k in range(4): await pg.wait_for_timeout(450); await crop(pg, f'lysstriper_{k}', 70)
    log('QA-feil', await J(pg, "QA.errs")); await pg.evaluate("QA.stopBot()")
