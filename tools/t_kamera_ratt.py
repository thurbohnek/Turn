# KAMERA: test av rattet med ekte berøringshendelser (CDP Input.dispatchTouchEvent, multitouch: gass + ratt samtidig).
# Måler W.input.steerA/steer/throttle ved rotasjon rundt felgen, sideveis dra fra navet, slipp (fjær tilbake), og tar skjermbilder.
import sys, os, json, math
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
TAG=os.environ.get('TAG','ratt')
async def run(pg):
    await pg.evaluate("localStorage.clear()"); await pg.reload()
    for i in range(100):
        if await pg.evaluate("!!(window.W&&W.raceUI)"): break
        await pg.wait_for_timeout(50)
    await pg.wait_for_timeout(500); await inject(pg)
    vw = await pg.evaluate("E.W"); vh = await pg.evaluate("E.H")
    await pg.touchscreen.tap(vw/2, vh*.4); await pg.wait_for_timeout(700)
    await pg.evaluate("W.render.setQuality('medium')")
    await pg.evaluate("W.raceUI.startRace({t:'kaia',type:'bane',laps:3,opp:5,time:'dag',quick:true})")
    log('styring', await pg.evaluate("W.settings.steer"), 'kamera', await pg.evaluate("W.settings.cam"))
    for i in range(80):
        if await pg.evaluate("W.race.state==='race'"): break
        await pg.wait_for_timeout(100)
    cdp = await pg.context.new_cdp_session(pg)
    G = await J(pg, "W.wheelGeom()"); R = await J(pg, "W.ctrlRects()")
    gas = R['gas']; gx, gy = gas['x']+gas['w']/2, gas['y']+gas['h']/2
    cx, cy, Rr = G['cx'], G['cy'], G['R']
    pts = {}
    async def send(typ):
        await cdp.send('Input.dispatchTouchEvent', {'type': typ, 'touchPoints': [{'x': p[0], 'y': p[1], 'id': k, 'radiusX': 6, 'radiusY': 6, 'force': 1} for k, p in pts.items()]})
    async def state(lbl):
        st = await J(pg, "{a:W.input.steerA,s:W.input.steer,mode:W.input.steerMode,thr:W.input.throttle,raw:W.wheel.raw,cs:W.player.veh.ctrl.steer,csa:W.player.veh.ctrl.steerA}")
        st = {k: (round(v, 3) if isinstance(v, float) else v) for k, v in st.items()}
        log(lbl, json.dumps(st)); return st
    # 1) gass ned (finger 1), så ratt (finger 2) på toppen av felgen
    pts[1] = (gx, gy); await send('touchStart'); await pg.wait_for_timeout(150)
    a0 = -math.pi/2; rr = Rr - 7
    pts[2] = (cx + math.cos(a0)*rr, cy + math.sin(a0)*rr); await send('touchStart'); await pg.wait_for_timeout(80)
    await state('grep felg')
    res = {}
    for deg in [5, 15, 30, 45, 60, 90, 105, 130]:
        steps = 6
        cur = res.get('last', 0)
        for k in range(1, steps+1):
            d = cur + (deg-cur)*k/steps; a = a0 + math.radians(d)
            pts[2] = (cx + math.cos(a)*rr, cy + math.sin(a)*rr); await send('touchMove'); await pg.wait_for_timeout(16)
        res['last'] = deg; await pg.wait_for_timeout(60)
        st = await state(f'rot +{deg}°'); res[deg] = st['a']
        if deg == 90: await pg.screenshot(path=f'shots/kamera_{TAG}_rot90.png')
    # tilbake mot venstre
    for deg in [60, 0, -45, -105]:
        cur = res['last']
        for k in range(1, 9):
            d = cur + (deg-cur)*k/8; a = a0 + math.radians(d)
            pts[2] = (cx + math.cos(a)*rr, cy + math.sin(a)*rr); await send('touchMove'); await pg.wait_for_timeout(16)
        res['last'] = deg; await pg.wait_for_timeout(60); await state(f'rot {deg}°')
    await pg.screenshot(path=f'shots/kamera_{TAG}_rotm105.png')
    # 2) slipp rattet, gassen holdes
    wp = pts.pop(2); await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': [{'x': wp[0], 'y': wp[1], 'id': 2}]})
    for ms in [50, 100, 200, 350]:
        await pg.wait_for_timeout(50 if ms == 50 else ms - [50, 100, 200, 350][[50, 100, 200, 350].index(ms)-1]); await state(f'sluppet {ms} ms')
    # 3) sideveis fra navet
    pts[2] = (cx, cy); await send('touchStart'); await pg.wait_for_timeout(60)
    for dx in [2, 4, 10, 20, 33, 50, 65, 90]:
        pts[2] = (cx + dx, cy); await send('touchMove'); await pg.wait_for_timeout(40); await state(f'side +{dx}px')
    pts[2] = (cx - 40, cy + 3); await send('touchMove'); await pg.wait_for_timeout(40); await state('side -40px')
    ep = [{'x': p[0], 'y': p[1], 'id': k} for k, p in pts.items()]; pts.clear(); await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': ep}); await pg.wait_for_timeout(300)
    await state('alt sluppet')
    # 4) tastatur fortsatt
    await pg.keyboard.down('KeyD'); await pg.wait_for_timeout(80); await state('tast D'); await pg.keyboard.up('KeyD'); await pg.wait_for_timeout(80); await state('tast slapp')
    # 5) knapper-modus
    await pg.evaluate("W.settings.steer='knapper'"); B = await J(pg, "W.steerBtnRects()")
    pts[1] = (gx, gy); pts[3] = (B['l']['x']+B['l']['w']/2, B['l']['y']+B['l']['h']/2); await send('touchStart'); await pg.wait_for_timeout(80); await state('knapp venstre + gass')
    await pg.screenshot(path=f'shots/kamera_{TAG}_knapper.png')
    pts[3] = (B['r']['x']+B['r']['w']/2, B['r']['y']+B['r']['h']/2); await send('touchMove'); await pg.wait_for_timeout(80); await state('skli til høyre')
    ep = [{'x': p[0], 'y': p[1], 'id': k} for k, p in pts.items()]; pts.clear(); await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': ep}); await pg.wait_for_timeout(100); await state('knapper sluppet')
    # 6) vipp (simulert deviceorientation)
    await pg.evaluate("W.settings.steer='vipp';W.tiltListen()")
    for g in [0, 5, 12, 25, -20]:
        await pg.evaluate(f"window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{{alpha:0,beta:30,gamma:{g}}}))"); await pg.wait_for_timeout(200); await state(f'vipp gamma {g}')
    await pg.evaluate("W.settings.steer='ratt'"); await pg.wait_for_timeout(300)
    log('feil', await J(pg, "QA.errs"))
