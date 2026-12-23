# QA-3: nitro med tom tank, med tastatur (Shift) og berøring (N2O-knappen), holdt inne i 20 s og «hamring» (trykk 3 ganger/s).
# Teller spillerens nitro_on, kamerarykk (punch), vibrasjon (E.vib), nitro-lyd og hvor lenge nitro faktisk er på.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
HOOK = """(()=>{window.__n={on:0,pun:0,vib:0,snd:0,onT:0};const oe=W.event;W.event=function(t,x,y,r,e){if(t==='nitro_on'&&e&&e.veh===W.player.veh)__n.on++;return oe.apply(this,arguments)};
 const op=W.camDirector.punch.bind(W.camDirector);W.camDirector.punch=function(a,b){__n.pun++;return op(a,b)};const ov=E.vib;E.vib=function(){__n.vib++;return ov&&ov.apply(this,arguments)};
 for(const k of ['nitro','nitroOn','boost'])if(W.sfx[k]){const f=W.sfx[k];W.sfx[k]=function(){__n.snd++;return f.apply(this,arguments)}}})()"""
async def phase(pg, label, inp, mode):
    await pg.evaluate("__n.on=0;__n.pun=0;__n.vib=0;__n.snd=0;__n.onT=0")
    rows = []
    for i in range(40):
        if mode == 'hold':
            if i == 0: await pg.evaluate(inp(True))
        else:  # hamring: trykk/slipp hvert 10. steg (3/s)
            await pg.evaluate(inp(True)); await sim(pg, 4); await pg.evaluate(inp(False))
        await pg.evaluate("(()=>{for(let i=0;i<15;i++){E.rt+=1/30;if(QA.bot)QA.botStep();GAME.update((1/30)*E.ts,1/30);if(W.player.veh.nitroOn)__n.onT+=1/30}})()")
        rows.append(await J(pg, "[+W.race.raceT.toFixed(1),+W.player.veh.nitro.toFixed(3),W.player.veh.nitroOn,__n.on,__n.pun,__n.vib]"))
    await pg.evaluate(inp(False)); await sim(pg, 3)
    n = await J(pg, "__n")
    log(f'[{label}] 20 s: nitro_on {n["on"]}, kamerarykk {n["pun"]}, vibrasjoner {n["vib"]}, nitro-lydkall {n["snd"]}, tid med nitro på {n["onT"]:.1f} s; tank start/slutt {rows[0][1]} → {rows[-1][1]}')
    log(f'[{label}] utdrag', rows[::5])
    return n

async def run(pg):
    await pg.wait_for_timeout(1000); await inject(pg)
    for _ in range(10):
        await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(300)
        if await scr(pg) == 'main': break
    await pg.evaluate("QA.wrapSfx()")
    log('sfx-funksjoner med nitro i navnet', await J(pg, "Object.keys(W.sfx).filter(k=>/nitro|boost/i.test(k))"))
    await pg.evaluate("W.raceUI.startRace({t:'ring',type:'bane',laps:3,opp:5,time:'dag',quick:true})")
    await pg.evaluate("QA.startBot('pek',{noise:.6})")
    await pg.evaluate(HOOK)
    await sim(pg, 150)
    key = lambda on: f"QA.key('ShiftLeft',{str(on).lower()})"
    btn = lambda on: f"QA.hold('nitro',{str(on).lower()})"
    # tøm tanken først
    await pg.evaluate("W.player.veh.nitro=.3")
    await phase(pg, 'tastatur holdt fra 30 %', key, 'hold')
    await phase(pg, 'tastatur hamring, tom tank', key, 'tap')
    await pg.evaluate("W.player.veh.nitro=.3")
    await phase(pg, 'berøring N2O holdt fra 30 %', btn, 'hold')
    await phase(pg, 'berøring N2O hamring, tom tank', btn, 'tap')
    # full tank: normal bruk
    await pg.evaluate("W.player.veh.nitro=1;if(W.player.veh.racer)W.player.veh.racer.nitroLock=false")
    await phase(pg, 'berøring N2O holdt, full tank', btn, 'hold')
    log('HUD-tekst nå', [t['s'] for t in await J(pg, "QA.lastTxt")][:40])
    log('QA-feil', await J(pg, "QA.errs"))
