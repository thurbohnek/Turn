# FIKS3-BIL: AI-tempo per bil alene på banen. Start (tid til 100/250 m fra stående) og flygende runde.
# P_EQ=1: utjevning mot Spire nivå 0 på (som i et ekte løp), ellers av. Ingen gummistrikk, samme fører (skill 1, balansert, ingen feil).
# Env: P_TRACKS, P_CARS, P_LV, P_EQ, P_LAUNCH (ok|meh)
import sys, os, json, time, statistics
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
TR = os.environ.get('P_TRACKS', 'sentrum,villa,stal,skog,kaia,broer').split(',')
CARS = os.environ.get('P_CARS', 'spire,bolt,kaze,trofast').split(',')
LV = int(os.environ.get('P_LV', '0'))
EQ = os.environ.get('P_EQ', '0') == '1'
LAUNCH = os.environ.get('P_LAUNCH', 'meh')
async def run(pg):
    await pg.wait_for_timeout(1000); await inject(pg)
    for _ in range(10):
        await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(300)
        if await scr(pg) == 'main': break
    res = {}; lau = {}
    for car in CARS:
        for tid in TR:
            await pg.evaluate(f"(()=>{{const S=W.raceUI.save;const l={LV};S.owned['{car}']={{up:{{motor:l,turbo:l,nitro:l,dekk:l,fjaering:l,vekt:Math.max(0,l-1)}},col:'#3dd6ff'}};S.car='{car}'}})()")
            await pg.evaluate(f"W.raceUI.startRace({{t:'{tid}',type:'bane',laps:4,opp:0,time:'dag',quick:true}})")
            await sim(pg, 3)
            eq = "W.aiEqualize=1;W.aiEqTarget={car:'spire',up:{}};" if EQ else "W.aiEqualize=0;"
            await pg.evaluate("(()=>{const v=W.player.veh;v.driver='ai';v.racer.aiOn=true;v.racer.skill=1;v.racer.mistCool=1e9;v.racer.style='balansert';v.racer.ST={spd:.99,gap:1,block:.5,push:.2,nitro:1,pass:1};v.racer.aiLaunch='" + LAUNCH + "';v.racer.eq=null;" + eq + "W.rubberBand=false;window.__lp=[];})()")
            t0 = time.time(); marks = {}
            while time.time() - t0 < 120:
                r = await J(pg, """(()=>{const r=W.race.racers[0],m=window.__mk=window.__mk||{};for(let i=0;i<300;i++){E.rt+=1/30;GAME.update(1/30,1/30);if(W.race.state==='race'){for(const d of [100,250])if(m[d]==null&&r.veh.racer.prog>=d)m[d]=+W.race.raceT.toFixed(2)}if((r.laps||[]).length>=3||r.finished)break}
                  return{laps:(r.laps||[]).map(x=>+(+x).toFixed(2)),fin:r.finished,rs:r.veh.racer.respawnN||0,m}})()""")
                marks = {int(k): v for k, v in r['m'].items()}
                if len(r['laps']) >= 3 or r['fin']: break
            await pg.evaluate("window.__mk=null")
            res.setdefault(car, {})[tid] = min(r['laps'][1:3]) if len(r['laps']) > 2 else None
            lau.setdefault(car, {})[tid] = marks
            log(car, tid, r['laps'], 'start', marks, 'reset', r['rs'])
            await pg.evaluate("W.raceUI.leaveRace();W.aiEqualize=undefined;W.aiEqTarget=undefined;W.rubberBand=undefined"); await sim(pg, 5)
    base = res.get('spire', {})
    for c in res:
        rel = [res[c][t]/base[t] for t in res[c] if res[c][t] and base.get(t)]
        l100 = [lau[c][t].get(100) for t in lau[c] if lau[c][t].get(100)]; l250 = [lau[c][t].get(250) for t in lau[c] if lau[c][t].get(250)]
        log(c, 'runde rel. Spire: snitt', round(sum(rel)/len(rel), 3) if rel else None, 'median', round(statistics.median(rel), 3) if rel else None,
            '| start 100 m', round(sum(l100)/len(l100), 2) if l100 else None, '250 m', round(sum(l250)/len(l250), 2) if l250 else None, '| per bane', {t: (round(res[c][t]/base[t], 3) if res[c][t] and base.get(t) else None) for t in res[c]})
