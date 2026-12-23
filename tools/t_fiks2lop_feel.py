# FIKS2-LØP: kopi av QA-2s t_qa2_feel.py med egne filnavn (shots/fiks2_lop_feel_*).
# QA-2: fartsfølelse i sanntid, stående. Tid fra trykk i meny til KJØR, framoverblikk (meter/sekunder synlig foran bilen
# innenfor HUD-fritt felt), fartslinjer, risting, zoom; skjermbildeserie shots/qa2_<bane>_NN.png; målgang → resultat.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
async def shot(pg, name):
    await pg.screenshot(path=f'shots/fiks2_lop_feel_{name}.png')

LOOK = """(()=>{const v=W.player.veh,RS=W.race;if(!v||!v.body)return null;const z=W.cam.z,lv=v.body.getLinearVelocity(),sp=Math.hypot(lv.x,lv.y);
 const sx=(v.x-W.cam.x)*z+E.W/2,sy=(v.y-W.cam.y)*z+E.H/2;const S=W.camDirector.safe||{t:0,b:0,l:0,r:0};
 let ux=Math.cos(v.a),uy=Math.sin(v.a);if(sp>2){ux=lv.x/sp;uy=lv.y/sp}
 const ray=(x0,y0,x1,y1)=>{let t=1e9;if(ux>1e-6)t=Math.min(t,(x1-sx)/ux);if(ux<-1e-6)t=Math.min(t,(x0-sx)/ux);if(uy>1e-6)t=Math.min(t,(y1-sy)/uy);if(uy<-1e-6)t=Math.min(t,(y0-sy)/uy);return Math.max(0,t)};
 const pxSafe=ray(S.l,S.t,E.W-S.r,E.H-S.b),pxAll=ray(0,0,E.W,E.H),pxBack=(()=>{ux=-ux;uy=-uy;const r=ray(0,0,E.W,E.H);ux=-ux;uy=-uy;return r})();
 return{t:+RS.raceT.toFixed(1),kmh:Math.round(sp*3.6),z:+z.toFixed(2),scrX:Math.round(sx),scrY:Math.round(sy),fwd_m:+(pxSafe/z).toFixed(0),fwd_all_m:+(pxAll/z).toFixed(0),back_m:+(pxBack/z).toFixed(0),
  fwd_s:sp>3?+((pxSafe/z)/sp).toFixed(2):null,view_w_m:+(E.W/z).toFixed(0),view_h_m:+(E.H/z).toFixed(0),trauma:+(E.trauma||0).toFixed(2),sl:+((W.render&&W.render._sl)||0).toFixed(2),
  safe:S,ts:+E.ts.toFixed(2),nitro:!!v.nitroOn,gear:v.gear,state:RS.state}})()"""

async def wait_state(pg, want, timeout=20):
    t0 = time.time()
    while time.time() - t0 < timeout:
        s = await pg.evaluate("W.race&&W.race.state")
        if s in want: return time.time() - t0, s
        await pg.wait_for_timeout(30)
    return None, s

async def go_time(pg, label, skip=False):
    # fra trykk på START til state==='race' (KJØR)
    t0 = time.time()
    if skip:
        await pg.wait_for_timeout(350)
        for _ in range(2):
            await pg.touchscreen.tap(195, 400); await pg.wait_for_timeout(120)
    dt, s = await wait_state(pg, ('race',), 20)
    tot = time.time() - t0
    log(f'[GO {label}] trykk → KJØR: {tot:.2f} s (state {s})')
    return tot

async def run(pg):
    await pg.evaluate("localStorage.clear()"); t0 = time.time(); await pg.reload()
    for i in range(100):
        if await pg.evaluate("!!(window.W&&W.raceUI)"): break
        await pg.wait_for_timeout(50)
    log(f'side lastet til W.raceUI: {time.time()-t0:.2f} s')
    await pg.wait_for_timeout(600); await inject(pg)
    t1 = time.time(); await pg.touchscreen.tap(195, 300)
    for i in range(100):
        if await scr(pg) == 'main': break
        await pg.wait_for_timeout(30)
    log(f'tittel → hovedmeny: {time.time()-t1:.2f} s'); await pg.wait_for_timeout(400)
    await pg.evaluate("QA.wrapSfx()")
    # hurtigløp: meny → KJØR
    t1 = time.time(); await tap(pg, 'HURTIGLØP', 50)
    log(f'hurtigløp-meny åpnet {time.time()-t1:.2f} s, knapper:', [b['l'] for b in await buttons(pg)][:20])
    await pg.wait_for_timeout(400); await shot(pg, '2_hurtig')
    b = await J(pg, "QA.find('START')")
    await pg.touchscreen.tap(b['x'], b['y'])
    tA = await go_time(pg, 'hurtigløp uten å hoppe over')
    await pg.evaluate("W.raceUI.leaveRace()"); await pg.wait_for_timeout(800)
    await tap(pg, 'HURTIGLØP', 400); b = await J(pg, "QA.find('START')"); await pg.touchscreen.tap(b['x'], b['y'])
    tB = await go_time(pg, 'hurtigløp med trykk (hopp over)', skip=True)
    await pg.evaluate("W.raceUI.leaveRace()"); await pg.wait_for_timeout(800)
    # karriere
    await tap(pg, 'KARRIERE', 500); bl = await buttons(pg); log('karriere-knapper', [x['l'] for x in bl])
    ev = [x for x in bl if 'SENTRUM' in x['l'].upper()] or bl[1:2]
    await pg.touchscreen.tap(ev[0]['x'] + ev[0]['w']/2, ev[0]['y'] + ev[0]['h']/2)
    await pg.wait_for_timeout(250); bl2 = await buttons(pg)
    if await scr(pg) != 'race':
        log('karriere: mellomskjerm', await scr(pg), [x['l'] for x in bl2])
    tC = await go_time(pg, 'karriere løp 1 (fra trykk på løpet)')
    await pg.evaluate("W.raceUI.leaveRace()"); await pg.wait_for_timeout(800)

    # skjermbildeserier i fart
    for tid in os.environ.get('QA_TRACKS', 'kaia,sentrum,storby').split(','):
        await pg.evaluate(f"W.raceUI.startRace({{t:'{tid}',type:'bane',laps:1,opp:5,time:'dag',quick:true}})")
        await pg.evaluate("QA.startBot('pek',{noise:1.0});QA.ft=[];QA.ev={};QA.slow=[]")
        await wait_state(pg, ('race',), 15)
        await pg.wait_for_timeout(int(os.environ.get('QA_WARM', '4000')))
        rows = []
        for k in range(16):
            L = await J(pg, LOOK); rows.append(L)
            await shot(pg, f'2_{tid}_{k:02d}')
            await pg.wait_for_timeout(450)
        for L in rows: log(tid, json.dumps(L, ensure_ascii=False))
        # resten av runden: samle blikk-statistikk hvert 0,5 s
        allL = []
        tF = None
        t0 = time.time()
        while time.time() - t0 < 150:
            L = await J(pg, LOOK)
            st = await pg.evaluate("W.race.state")
            if L and st == 'race': allL.append(L)
            if st in ('finish', 'done') and tF is None: tF = time.time()
            if await scr(pg) == 'results': break
            await pg.wait_for_timeout(400)
        tR = time.time() - tF if tF else None
        fast = [x for x in allL if x and x['kmh'] > 120]
        def med(a): a = sorted(a); return a[len(a)//2] if a else None
        log(f'[{tid}] framoverblikk (alle): median {med([x["fwd_m"] for x in allL])} m / {med([x["fwd_s"] for x in allL if x["fwd_s"]])} s; '
            f'over 120 km/t: median {med([x["fwd_m"] for x in fast])} m / {med([x["fwd_s"] for x in fast if x["fwd_s"]])} s, min {min([x["fwd_m"] for x in fast]) if fast else None} m; '
            f'bak {med([x["back_m"] for x in allL])} m; synsfelt {med([x["view_w_m"] for x in allL])}×{med([x["view_h_m"] for x in allL])} m; zoom {med([x["z"] for x in allL])}')
        log(f'[{tid}] målgang → resultatskjerm: {tR:.2f} s' if tR else f'[{tid}] ingen målgang målt')
        log(f'[{tid}] fps', await J(pg, "QA.ftStats(4000)"), 'slowmo', await J(pg, "(QA.slow||[]).length"), 'ev', await J(pg, "QA.ev"))
        await pg.evaluate("QA.stopBot()"); await pg.wait_for_timeout(1200); await shot(pg, f'2_{tid}_res')
        t2 = time.time(); bl = await buttons(pg); log('res-knapper', [x['l'] for x in bl])
        await pg.evaluate("W.raceUI.leaveRace()"); await pg.wait_for_timeout(600)
    log('QA-feil', await J(pg, "QA.errs"))
    open('shots/fiks2_lop_feel_log.txt', 'w').write('\n'.join(LOG))
