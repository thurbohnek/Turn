# RESPONS: kopi av t_qa3_matrix.py som bare kjører drift-kombinasjonene (pek-bot), for å sjekke at drift-løp fortsatt kan vinnes.
# QA-3 (kopi av t_qa2_matrix.py med Ringveien, drift og tid på flere baner, egne filnavn). QA-2: som t_qa_matrix.py + Elvekaia og opptelling av krasjmaterialer. QA: alle baner × løpstyper × tid på døgnet i hurtigsimulering med «menneskelig» pek-bot. Ser etter feil, softlocks, AI som setter seg fast, biler utenfor kartet.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
MODE = os.environ.get('QA_MODE', 'pek')
CAR = os.environ.get('QA_CAR', 'spire')
ONLY = os.environ.get('QA_ONLY', '')
COMBOS = [
    ('ring', 'bane', 'dag', 2), ('ring', 'drift', 'natt', 1), ('ring', 'tid', 'dag', 1), ('ring', 'utslag', 'skumring', 4),
    ('gard', 'drift', 'dag', 2), ('villa', 'drift', 'skumring', 1), ('kaia', 'drift', 'dag', 1), ('sentrum', 'drift', 'natt', 1), ('skog', 'drift', 'dag', 1),
    ('skog', 'tid', 'skumring', 2), ('stal', 'tid', 'dag', 1), ('broer', 'tid', 'natt', 1), ('kaia', 'tid', 'natt', 1), ('sentrum', 'tid', 'dag', 1),
    ('sentrum', 'utslag', 'natt', 4), ('stal', 'utslag', 'dag', 5), ('kaia', 'utslag', 'skumring', 4), ('storby', 'sprint', 'dag', 1), ('villa', 'sprint', 'natt', 1), ('femBroer', 'sprint', 'natt', 1),
    ('storby', 'bane', 'natt', 1), ('gard', 'bane', 'skumring', 2),
]

STATS_JS = """(()=>{const RS=W.race;return{st:RS.state,scr:W.raceUI.scr,t:+RS.raceT.toFixed(1),
 racers:RS.racers.map(r=>{const v=r.veh;return{n:r.name.split(' ')[0],pl:!!r.player,pos:r.pos,lap:r.lap,fin:!!r.finished,out:!!r.out,
  x:v?Math.round(v.x):null,y:v?Math.round(v.y):null,sp:v&&v.body?+v.speed().toFixed(1):null,hp:v?Math.round(v.hp):null,wr:!!(v&&v.wrecked),
  rs:v&&v.racer?v.racer.respawnN||0:0,car:v&&v.car?v.car.id:''}})}})()"""

async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    for _ in range(10):
        await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(300)
        if await scr(pg) == 'main': break; await pg.evaluate("QA.wrapSfx()")
    await pg.evaluate(f"(()=>{{const S=W.raceUI.save;S.owned['{CAR}']={{up:{{}},col:'#3dd6ff'}};S.car='{CAR}';S.unlocked={{C:true,B:true,A:true,S:true}}}})()")
    summary = []
    await pg.evaluate("window.__mat={};const oc=W.sfx.crash;W.sfx.crash=function(){const m=String(arguments[3]);__mat[m]=(__mat[m]||0)+1;return oc.apply(this,arguments)}")
    for (tid, typ, tm, laps) in COMBOS:
        if ONLY and tid not in ONLY.split(','): continue
        if typ != 'drift': continue
        name = f'{tid}_{typ}_{tm}'
        await pg.evaluate("QA.ev={};QA.sfx={};QA.slow=[];QA.errs=[]")
        if os.environ.get('R_PRE'): await pg.evaluate(os.environ['R_PRE'])
        await pg.evaluate(f"W.raceUI.startRace({{t:'{tid}',type:'{typ}',laps:{laps},opp:{5 if typ!='utslag' else laps},time:'{tm}',quick:true}})")
        await pg.evaluate(f"QA.startBot('{MODE}',{{noise:1.2}})")
        t0 = time.time(); stuck = {}; minsp = {}; maxres = 0; track = []
        steps = 0; done = False
        while time.time() - t0 < 150:
            await sim(pg, 150); steps += 150
            st = await J(pg, STATS_JS)
            for r in st['racers']:
                if r['x'] is not None and (r['x'] < -30 or r['y'] < -30 or r['x'] > 680 or r['y'] > 680):
                    log(f'  !! {name}: {r["n"]} utenfor kartet ved t={st["t"]}: {r["x"]},{r["y"]}')
                k = r['n']
                if st['st'] == 'race' and not r['fin'] and not r['out'] and r['sp'] is not None and r['sp'] < 1.0:
                    stuck[k] = stuck.get(k, 0) + 1
            if st['scr'] in ('results', 'podium') or st['st'] == 'done':
                done = True; break
            if steps == 600 and 'p' not in os.environ.get('QA_NOSHOT', ''):
                await pg.screenshot(path=f'shots/respons_drift_{name}.png')
        st = await J(pg, STATS_JS)
        bot = await J(pg, "QA.bot&&QA.bot.stats")
        await pg.evaluate("QA.stopBot()")
        await sim(pg, 200)
        scr_ = await scr(pg)
        res = await J(pg, "W.race.result?{place:W.race.result.place,prize:W.race.result.prize,score:W.race.result.score,medal:W.race.result.medal,title:W.race.result.title}:null")
        ev = await J(pg, "QA.ev"); errs = await J(pg, "QA.errs"); sl = await J(pg, "(QA.slow||[]).length")
        line = {'bane': name, 'ferdig': done, 'scr': scr_, 'løpstid': st['t'], 'sim_s': round(time.time() - t0), 'res': res,
                'racers': [(r['n'], r['pos'], r['fin'], r['out'], r['rs'], r['hp'], r['car']) for r in st['racers']],
                'stuck(1s-ticks)': stuck, 'bot': bot, 'slowmo': sl,
                'ev': {k: ev.get(k) for k in ['crash', 'jump', 'land', 'near_miss', 'overtake', 'reset', 'respawn', 'wrong_way', 'wrecked', 'photo_finish', 'knockout', 'drift_combo', 'cone']}, 'errs': errs}
        log(json.dumps(line, ensure_ascii=False))
        summary.append(line)
        # tilbake til menyen
        await pg.evaluate("W.raceUI.leaveRace&&W.raceUI.leaveRace()"); await sim(pg, 10)
    log('krasjmaterialer totalt', await J(pg, "__mat"))
    log('sfx-argumenter crash', await J(pg, "QA.sfxArgs.crash"))
    log('sfx-argumenter ui', await J(pg, "QA.sfxArgs.ui"))
    log('sfx-argumenter play', await J(pg, "QA.sfxArgs.play"))
    log('sfx-argumenter music.play', await J(pg, "QA.sfxArgs['music.play']"))
    log('sfx-state', await J(pg, "W.sfx._state?W.sfx._state():null"))
    open(f'shots/respons_drift_{MODE}_{CAR}_{os.environ.get("R_TAG","x")}.json', 'w').write(json.dumps(summary, ensure_ascii=False, indent=1))
