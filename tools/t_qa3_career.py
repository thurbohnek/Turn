# QA-3: karrierelås. Ny spiller (startbilen, ingen kjøp eller med kjøp når BUY=1), middels bot (QA_MODE pek|knapp, støy NOISE),
# kjører C-klassen i rekkefølge i hurtigsimulering (hvert åpne løp, nytt forsøk opptil TRIES ganger), og deretter B hvis den åpnes.
# Logger plass, penger, hva som åpnes. Bruk: test.py out/qa3.html tools/t_qa3_career.py 390 780
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
MODE = os.environ.get('QA_MODE', 'pek'); NOISE = float(os.environ.get('NOISE', '1.2')); TRIES = int(os.environ.get('TRIES', '2'))
BUY = os.environ.get('BUY', '') == '1'; AGGR = float(os.environ.get('AGGR', '1'))

async def race_once(pg, cls, i):
    ev = await J(pg, f"W.raceUI.CAREER['{cls}'][{i}]")
    await pg.evaluate("QA.ev={};QA.slow=[];QA.errs=[]")
    await pg.evaluate(f"(()=>{{const ev=Object.assign({{}},W.raceUI.CAREER['{cls}'][{i}],{{cls:'{cls}',career:{{cls:'{cls}',i:{i}}}}});W.raceUI.startRace(ev)}})()")
    await pg.evaluate(f"QA.startBot('{MODE}',{{noise:{NOISE},aggr:{AGGR}}})")
    field = await J(pg, "W.race.racers.map(r=>(r.player?'DU:':'')+(r.veh&&r.veh.car?r.veh.car.id:'?'))")
    t0 = time.time()
    while time.time() - t0 < 300:
        await sim(pg, 150)
        s = await J(pg, "[W.race.state,W.raceUI.scr]")
        if s[1] in ('results', 'podium') or s[0] == 'done': break
    await pg.evaluate("QA.stopBot()"); await sim(pg, 120)
    res = await J(pg, "W.race.result?{place:W.race.result.place,medal:W.race.result.medal,score:W.race.result.score,prize:W.race.result.prize,unlock:W.race.result.unlock,rows:(W.race.result.rows||[]).slice(0,8).map(r=>[r.name||r.n,r.pos,r.time!=null?+(+r.time).toFixed(1):null,r.car||''])}:null")
    st = await J(pg, "{money:W.raceUI.save.money,career:W.raceUI.save.career,unlocked:W.raceUI.save.unlocked}")
    log(json.dumps({'løp': f'{cls}{i}', 'bane': ev['t'], 'type': ev['type'], 'felt': field, 'res': res, 'save': st, 'slowmo': len(await J(pg, "QA.slow||[]")), 'errs': await J(pg, "QA.errs"), 'sim_s': round(time.time()-t0)}, ensure_ascii=False))
    await pg.evaluate("W.raceUI.leaveRace&&W.raceUI.leaveRace()"); await sim(pg, 10)
    return res

async def buy(pg):
    # kjøp billigste oppgradering som har råd (via save direkte er juks; bruk garasjens egen pris om eksponert)
    r = await J(pg, "(()=>{const R=W.raceUI;return R.buyUp?'api':Object.keys(R).filter(k=>/up|buy|price|cost/i.test(k))})()")
    log('kjøps-API', r)

async def run(pg):
    await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1500); await inject(pg)
    for _ in range(10):
        await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(300)
        if await scr(pg) == 'main': break
    await pg.evaluate("QA.wrapSfx()")
    log('startsave', await J(pg, "W.raceUI.save"))
    if BUY: await buy(pg)
    for cls in ['C', 'B']:
        if not await J(pg, f"!!W.raceUI.save.unlocked['{cls}']"):
            log(f'Klasse {cls} er LÅST – stopp'); break
        n = await J(pg, f"W.raceUI.CAREER['{cls}'].length")
        for i in range(n):
            unl = await J(pg, f"(()=>{{const S=W.raceUI.save,C=W.raceUI.CAREER['{cls}'];const done=j=>{{const e=C[j],p=S.career['{cls}'+j];if(p==null||!e)return false;return e.type==='drift'||e.type==='tid'||p<=5}};return i<=1||done({i}-1)||done({i}-2)}})()".replace('i<=1', f'{i}<=1'))
            if not unl: log(f'{cls}{i} låst'); continue
            for k in range(TRIES):
                res = await race_once(pg, cls, i)
                if res and (res['place'] or 9) <= (3 if i == n-1 else 5): break
    log('slutt', await J(pg, "{money:W.raceUI.save.money,career:W.raceUI.save.career,unlocked:W.raceUI.save.unlocked}"))
    open(f'shots/qa3_career_{MODE}_log.txt', 'w').write('\n'.join(LOG))
