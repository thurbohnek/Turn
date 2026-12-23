# FIKS2-LØP: kopi av QA-2s fartsmåling, men svingene hentes fra W.track.corners (alle svinger med radius < 130 m, også de vide på ringen).
# QA-2: fartsmåling per bane i hurtigsimulering. Pek-bot med Spire (eller QA_CAR), 2 runder (sprint: 1).
# Måler snittfart, toppfart, andel tid over 100/150 km/t, tid mellom svinger, bremsing, feltets spredning, fastkjøring og AI-snittfart.
# Bruk: test.py out/qa2.html tools/t_qa2_speed.py 390 780   (env QA_CAR, QA_MODE, QA_ONLY, QA_DAY)
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
MODE = os.environ.get('QA_MODE', 'pek')
CAR = os.environ.get('QA_CAR', 'spire')
ONLY = os.environ.get('QA_ONLY', '')

SETUP = """(()=>{window.Q2={smp:[],ai:{},brk:0,n:0,stuck:{}};
 const RS=W.race,T=W.track,L=T.line,M=L.length;const cs=[];let inC=false,a=0,peak=0,pi=0;
 for(const c of (T.corners||[]))if(c.r<130)cs.push({s:((c.s%T.length)+T.length)%T.length,k:+(1/c.r).toFixed(3),r:Math.round(c.r)});Q2.corners=cs;Q2.len=T.length;Q2.closed=T.closed;Q2.laps=T.laps})()"""
STEP = """Q2step=function(){const RS=W.race;if(RS.state!=='race'&&RS.state!=='finish')return;const pl=RS.racers.find(r=>r.player);if(!pl||!pl.veh||!pl.veh.body)return;Q2.n++;
 const sp=pl.veh.speed();Q2.smp.push([+RS.raceT.toFixed(2),+sp.toFixed(1),+(pl.prog!=null?pl.prog:pl.s).toFixed(1),pl.finished?1:0,+(W.input.brake||0).toFixed(2),pl.veh.nitroOn?1:0]);
 for(const r of RS.racers){if(r.player||r.finished||r.out||!r.veh||!r.veh.body)continue;const a=Q2.ai[r.name]||(Q2.ai[r.name]={sum:0,n:0,max:0,stk:0,car:r.veh.car&&r.veh.car.id});const s=r.veh.speed();a.sum+=s;a.n++;a.max=Math.max(a.max,s);if(RS.state==='race'&&RS.raceT>4&&s<1)a.stk++}}"""

async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(800); await pg.evaluate("QA.wrapSfx()")
    await pg.evaluate(f"(()=>{{const S=W.raceUI.save;S.owned['{CAR}']={{up:{{}},col:'#3dd6ff'}};S.car='{CAR}';S.unlocked={{C:true,B:true,A:true,S:true}}}})()")
    ids = await J(pg, "W.raceUI.TRACKS.map(t=>[t.id,t.type,t.time])")
    out = []
    for tid, ttype, ttime in ids:
        if ONLY and tid not in ONLY.split(','): continue
        typ = 'sprint' if ttype == 'sprint' else 'bane'
        laps = 1 if typ == 'sprint' else 2
        tm = os.environ.get('QA_DAY') or ttime
        await pg.evaluate("QA.ev={};QA.sfx={};QA.slow=[];QA.errs=[]")
        await pg.evaluate(f"W.raceUI.startRace({{t:'{tid}',type:'{typ}',laps:{laps},opp:5,time:'{tm}',quick:true}})")
        await pg.evaluate(SETUP); await pg.evaluate(STEP)
        await pg.evaluate(f"QA.startBot('{MODE}',{{noise:1.2}})")
        t0 = time.time(); done = False
        while time.time() - t0 < 200:
            await pg.evaluate(f"(()=>{{for(let i=0;i<120;i++){{E.rt+=1/30;if(QA.bot)QA.botStep();GAME.update((1/30)*E.ts,1/30);if(i%3==0)Q2step()}}}})()")
            s = await J(pg, "[W.race.state,W.raceUI.scr]")
            if s[1] in ('results', 'podium') or s[0] == 'done': done = True; break
        d = await J(pg, "Q2")
        fin = await J(pg, "W.race.racers.map(r=>({n:r.name,pl:!!r.player,place:r.place||null,time:r.time!=null?+r.time.toFixed(1):null,fin:!!r.finished,rs:r.veh&&r.veh.racer?r.veh.racer.respawnN||0:0,car:r.veh&&r.veh.car?r.veh.car.id:''}))")
        bot = await J(pg, "QA.bot&&QA.bot.stats"); ev = await J(pg, "QA.ev"); errs = await J(pg, "QA.errs")
        await pg.evaluate("QA.stopBot()")
        smp = [x for x in d['smp'] if not x[3]]
        if not smp: log(tid, 'ingen data'); continue
        sp = [x[1] for x in smp]; T = smp[-1][0] - smp[0][0]
        dist = smp[-1][2] - smp[0][2]
        avg = dist / max(T, 1e-3)
        # passeringer av svingtopper (prog = sammenlagt avstand fra start)
        corners = d['corners']; L = d['len']
        cs = sorted(c['s'] for c in corners)
        passes = []
        if cs:
            nl = d['laps']
            targets = []
            for lap in range(nl + 1):
                for c in cs:
                    targets.append(c + lap * L if d['closed'] else c)
                if not d['closed']: break
            targets = sorted(set(targets))
            # prog starter omtrent ved 0 = startlinja; for lukkede baner er cs relativt til linjestart = startlinja
            j = 0
            for k in range(1, len(smp)):
                while j < len(targets) and smp[k][2] >= targets[j]:
                    if smp[k-1][2] < targets[j]: passes.append(smp[k][0])
                    j += 1
        gaps = [round(passes[i+1] - passes[i], 1) for i in range(len(passes)-1)]
        cornsp = []
        # fart ved svingtopp
        for tpass in passes:
            near = min(smp, key=lambda x: abs(x[0]-tpass)); cornsp.append(near[1])
        brake = sum(1 for x in smp if x[4] > .3) / len(smp)
        nit = sum(1 for x in smp if x[5]) / len(smp)
        ai = {k: {'snitt_kmh': round(v['sum']/max(v['n'],1)*3.6), 'maks_kmh': round(v['max']*3.6), 'fast_s': round(v['stk']*0.1, 1), 'bil': v['car']} for k, v in d['ai'].items()}
        times = sorted([f['time'] for f in fin if f['time'] is not None])
        pl = [f for f in fin if f['pl']][0]
        row = {'bane': tid, 'tid': tm, 'type': typ, 'runder': laps, 'ferdig': done, 'lengde_m': round(L), 'svinger_per_runde': len(cs),
               'svingradier_m': sorted(set(c.get('r', 0) for c in corners)), 'løpstid_s': round(T, 1),
               'snitt_kmh': round(avg*3.6), 'median_kmh': round(sorted(sp)[len(sp)//2]*3.6), 'topp_kmh': round(max(sp)*3.6),
               'andel>100': round(sum(1 for v in sp if v*3.6 > 100)/len(sp), 2), 'andel>150': round(sum(1 for v in sp if v*3.6 > 150)/len(sp), 2), 'andel<60': round(sum(1 for v in sp if v*3.6 < 60)/len(sp), 2),
               'svingfart_kmh_median': round(sorted(cornsp)[len(cornsp)//2]*3.6) if cornsp else None,
               's_mellom_svinger': {'median': sorted(gaps)[len(gaps)//2] if gaps else None, 'min': min(gaps) if gaps else None, 'maks': max(gaps) if gaps else None},
               'andel_brems': round(brake, 2), 'andel_nitro': round(nit, 2),
               'plass': pl['place'], 'spredning_mål_s': round(times[-1]-times[0], 1) if len(times) > 1 else None, 'mål_tider': times,
               'ai': ai, 'bot': bot, 'ev': {k: ev.get(k) for k in ['crash', 'near_miss', 'overtake', 'reset', 'wrecked', 'jump', 'photo_finish', 'perfect_start']}, 'errs': errs}
        log(json.dumps(row, ensure_ascii=False))
        out.append(row)
        await pg.evaluate("W.raceUI.leaveRace&&W.raceUI.leaveRace()"); await sim(pg, 10)
    open(f'shots/fiks2_lop_speed_{MODE}_{CAR}{os.environ.get("QA_SUF","")}.json', 'w').write(json.dumps(out, ensure_ascii=False, indent=1))
