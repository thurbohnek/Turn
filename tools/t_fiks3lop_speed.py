# FIKS3-LØP: kopi av t_qa3_speed.py der chikanene (T.warnL) også telles som «svinger» i rytme-målet. Utfil shots/fiks3_lop_speed_<bot>_<bil><QA_SUF>.json
# I tillegg: AI-utspinn (vinkel mellom bil og fartsretning > 60° over 25 km/t), AI-tilbakestillinger (respawn/reset),
# kø i første sving (tid fra første til siste AI passerer første svingtopp, bil-mot-bil-krasj de første 20 s),
# sakte film, nitro_on, framoverblikk ikke her (se t_qa3_feel).
# Bruk: test.py out/qa3.html tools/t_qa3_speed.py 390 780  (env QA_MODE pek|knapp, QA_CAR, QA_ONLY, QA_SUF, QA_OPP)
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
MODE = os.environ.get('QA_MODE', 'pek')
CAR = os.environ.get('QA_CAR', 'spire')
ONLY = os.environ.get('QA_ONLY', '')
OPP = int(os.environ.get('QA_OPP', '5'))

SETUP = """(()=>{window.Q3={smp:[],ai:{},n:0,spin:{},spinOn:{},fc:{},cc:0,ccE:[],resp:0,respN:{}};
 const T=W.track;const cs=[];for(const c of (T.warnL||T.corners||[]))if(c.r<130||c.chic)cs.push({s:((c.s%T.length)+T.length)%T.length,r:Math.round(c.r)});
 Q3.corners=cs;Q3.len=T.length;Q3.closed=T.closed;Q3.laps=T.laps;Q3.fcS=cs.length?Math.min(...cs.map(c=>c.s)):null;Q3.fcR=cs.length?cs.find(c=>c.s===Q3.fcS).r:null;
 if(!window.__q3h){window.__q3h=1;const oe=W.event;W.event=function(t,x,y,r,o){try{const RS=W.race;if(t==='crash'&&o&&RS&&RS.raceT<20&&RS.state==='race'){if(o.ent&&o.ent.kind==='car'&&o.other&&o.other.kind==='car'){Q3.cc++;}}
  if(t==='respawn'||t==='reset'){const v=o&&o.veh;const n=v&&v.racer?(v.racer.player?'SPILLER':(v.racer.name||v.car.id)):'?';Q3.respN[n]=(Q3.respN[n]||0)+1;Q3.resp++}}catch(e){}return oe.apply(this,arguments)}}})()"""
STEP = """Q3step=function(){const RS=W.race;if(RS.state!=='race'&&RS.state!=='finish')return;const pl=RS.racers.find(r=>r.player);if(!pl||!pl.veh||!pl.veh.body)return;Q3.n++;
 const sp=pl.veh.speed();Q3.smp.push([+RS.raceT.toFixed(2),+sp.toFixed(1),+(pl.prog!=null?pl.prog:pl.s).toFixed(1),pl.finished?1:0,+(W.input.brake||0).toFixed(2),pl.veh.nitroOn?1:0]);
 for(const r of RS.racers){if(!r.veh||!r.veh.body)continue;const v=r.veh,nm=r.player?'SPILLER':r.name;
  if(Q3.fcS!=null&&Q3.fc[nm]==null&&r.prog!=null&&r.prog>=Q3.fcS-(W.track.closed?0:0))Q3.fc[nm]=+RS.raceT.toFixed(2);
  if(r.player||r.finished||r.out)continue;const a=Q3.ai[nm]||(Q3.ai[nm]={sum:0,n:0,max:0,stk:0,car:v.car&&v.car.id});const s=v.speed();a.sum+=s;a.n++;a.max=Math.max(a.max,s);if(RS.state==='race'&&RS.raceT>4&&s<1)a.stk++;
  const lv=v.body.getLinearVelocity();const ang=Math.abs(E.angDiff(v.a,Math.atan2(lv.y,lv.x)));const sp2=Math.hypot(lv.x,lv.y);
  const on=sp2>7&&ang>1.05&&ang<2.6;if(on&&!Q3.spinOn[nm]){Q3.spin[nm]=(Q3.spin[nm]||0)+1}Q3.spinOn[nm]=on}}"""

async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(800); await pg.evaluate("QA.wrapSfx()")
    await pg.evaluate(f"(()=>{{const S=W.raceUI.save;S.owned['{CAR}']={{up:{{}},col:'#3dd6ff'}};S.car='{CAR}';S.unlocked={{C:true,B:true,A:true,S:true}}}})()")
    ids = await J(pg, "W.raceUI.TRACKS.map(t=>[t.id,t.type,t.time])")
    out = []
    for tid, ttype, ttime in ids:
        if ONLY and tid not in ONLY.split(','): continue
        if ttype == 'drift': continue
        typ = 'sprint' if ttype == 'sprint' else 'bane'
        laps = 1 if typ == 'sprint' else 2
        tm = os.environ.get('QA_DAY') or ttime
        await pg.evaluate("QA.ev={};QA.sfx={};QA.slow=[];QA.errs=[]")
        await pg.evaluate(f"W.raceUI.startRace({{t:'{tid}',type:'{typ}',laps:{laps},opp:{OPP},time:'{tm}',quick:true}})")
        await pg.evaluate(SETUP); await pg.evaluate(STEP)
        await pg.evaluate(f"QA.startBot('{MODE}',{{noise:1.2,aggr:{os.environ.get('AGGR','1')}}})")
        t0 = time.time(); done = False
        while time.time() - t0 < 240:
            await pg.evaluate(f"(()=>{{for(let i=0;i<120;i++){{E.rt+=1/30;if(QA.bot)QA.botStep();GAME.update((1/30)*E.ts,1/30);if(i%3==0)Q3step()}}}})()")
            s = await J(pg, "[W.race.state,W.raceUI.scr]")
            if s[1] in ('results', 'podium') or s[0] == 'done': done = True; break
        d = await J(pg, "Q3")
        fin = await J(pg, "W.race.racers.map(r=>({n:r.player?'SPILLER':r.name,pl:!!r.player,place:r.place||null,time:r.time!=null?+r.time.toFixed(1):null,fin:!!r.finished,rs:r.veh&&r.veh.racer?r.veh.racer.respawnN||0:0,car:r.veh&&r.veh.car?r.veh.car.id:''}))")
        bot = await J(pg, "QA.bot&&QA.bot.stats"); ev = await J(pg, "QA.ev"); errs = await J(pg, "QA.errs"); slow = await J(pg, "QA.slow||[]")
        await pg.evaluate("QA.stopBot()")
        smp = [x for x in d['smp'] if not x[3]]
        if not smp: log(tid, 'ingen data'); continue
        sp = [x[1] for x in smp]; T = smp[-1][0] - smp[0][0]
        dist = smp[-1][2] - smp[0][2]; avg = dist / max(T, 1e-3)
        cs = sorted(c['s'] for c in d['corners']); L = d['len']; passes = []
        if cs:
            targets = []
            for lap in range(d['laps'] + 1):
                for c in cs: targets.append(c + lap * L if d['closed'] else c)
                if not d['closed']: break
            targets = sorted(set(targets)); j = 0
            for k in range(1, len(smp)):
                while j < len(targets) and smp[k][2] >= targets[j]:
                    if smp[k-1][2] < targets[j]: passes.append(smp[k][0])
                    j += 1
        gaps = [round(passes[i+1] - passes[i], 1) for i in range(len(passes)-1)]
        fcai = sorted(v for k, v in d['fc'].items() if k != 'SPILLER')
        times = sorted([f['time'] for f in fin if f['time'] is not None])
        pl = [f for f in fin if f['pl']][0]
        win = sorted([f for f in fin if f['place']], key=lambda f: f['place'])
        row = {'bane': tid, 'tid': tm, 'type': typ, 'ferdig': done, 'lengde_m': round(L), 'svinger': len(cs), 'løpstid_s': round(T, 1),
               'snitt_kmh': round(avg*3.6), 'topp_kmh': round(max(sp)*3.6),
               'andel>150': round(sum(1 for v in sp if v*3.6 > 150)/len(sp), 2), 'andel>200': round(sum(1 for v in sp if v*3.6 > 200)/len(sp), 2), 'andel<60': round(sum(1 for v in sp if v*3.6 < 60)/len(sp), 2),
               's_mellom_svinger_median': sorted(gaps)[len(gaps)//2] if gaps else None, 's_mellom_svinger_min': min(gaps) if gaps else None,
               'andel_nitro': round(sum(1 for x in smp if x[5])/len(smp), 2),
               'plass': pl['place'], 'vinner': win[0]['n'] + '/' + win[0]['car'] if win else None, 'spredning_s': round(times[-1]-times[0], 1) if len(times) > 1 else None,
               'første_sving_r': d['fcR'], 'første_sving_AI_spredning_s': round(fcai[-1]-fcai[0], 2) if len(fcai) > 1 else None, 'første_sving_spiller_s': d['fc'].get('SPILLER'), 'første_sving_AI_første_s': fcai[0] if fcai else None,
               'bil_krasj_første_20s': d['cc'], 'AI_utspinn': d['spin'], 'tilbakestilt': d['respN'],
               'AI_fast_s': {k: round(v['stk']*0.1, 1) for k, v in d['ai'].items() if v['stk'] > 10},
               'slowmo': len(slow), 'slowmo_liste': slow[:8], 'nitro_on': ev.get('nitro_on'), 'ev': {k: ev.get(k) for k in ['crash', 'near_miss', 'overtake', 'reset', 'respawn', 'wrecked', 'jump', 'photo_finish']}, 'bot': bot, 'errs': errs}
        log(json.dumps(row, ensure_ascii=False))
        out.append(row)
        await pg.evaluate("W.raceUI.leaveRace&&W.raceUI.leaveRace()"); await sim(pg, 10)
    open(f'shots/fiks3_lop_speed_{MODE}_{CAR}{os.environ.get("QA_SUF","")}.json', 'w').write(json.dumps(out, ensure_ascii=False, indent=1))
