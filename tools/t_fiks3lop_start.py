# FIKS3-LØP (P2-H): kø i første sving. Kjører N starter per bane i hurtigsimulering (5 AI + pek-bot) og måler for første sving (r<130):
# spredning (første→siste AI gjennom svingtoppen), hver AI sin tid gjennom svingen (80 m før → 60 m etter toppen), «kø-tid» = median − beste,
# minste fart i svingen per AI, og bil-mot-bil-krasj innen 120 m fra svingen før alle har passert. Env: TR, N, TAG
import sys, os, json, time, statistics as stt
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
SETUP = """(()=>{const T=W.track,cs=(T.corners||[]).filter(c=>c.r<130);const c=cs.reduce((a,b)=>b.s<a.s?b:a,cs[0]);window.FS={s:c.s,r:Math.round(c.r),ai:{},cc:0,done:false};
 if(!window.__fsh){window.__fsh=1;const oe=W.event;W.event=function(t,x,y,r,o){try{if(window.FS&&!FS.done&&t==='crash'&&o&&o.ent&&o.ent.racer&&o.other&&o.other.racer){const rr=o.ent._lr;if(rr&&Math.abs(rr.s-FS.s)<120)FS.cc++}}catch(e){}return oe.apply(this,arguments)}}
 window.FSstep=function(){const RS=W.race;if(RS.state!=='race')return;let all=true;for(const r of RS.racers){if(r.player||!r.veh||!r.veh.body)continue;const a=FS.ai[r.name]||(FS.ai[r.name]={});const p=r.prog;
  if(a.in==null&&p>=FS.s-80)a.in=RS.raceT;if(a.apex==null&&p>=FS.s)a.apex=RS.raceT;if(a.out==null&&p>=FS.s+60)a.out=RS.raceT;if(a.in!=null&&a.out==null){const v=r.veh.speed();a.vmin=Math.min(a.vmin==null?1e9:a.vmin,v)}if(a.out==null)all=false}
  if(all)FS.done=true}})()"""
async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(600)
    res = {}
    for tid in os.environ.get('TR', 'kaia,sentrum,ring').split(','):
        R = []
        for k in range(int(os.environ.get('N', '3'))):
            await pg.evaluate(f"W.raceUI.startRace({{t:'{tid}',type:'bane',laps:1,opp:5,time:'dag',quick:true}})")
            await pg.evaluate(SETUP); await pg.evaluate("QA.startBot('pek',{noise:1.0})")
            for _ in range(60):
                await pg.evaluate("(()=>{for(let i=0;i<60;i++){E.rt+=1/30;if(QA.bot)QA.botStep();GAME.update((1/30)*E.ts,1/30);FSstep()}})()")
                if await pg.evaluate("FS.done"): break
            fs = await J(pg, "FS")
            ai = [a for a in fs['ai'].values() if a.get('in') is not None and a.get('out') is not None]
            tt = sorted(a['out'] - a['in'] for a in ai); ap = sorted(a['apex'] for a in ai if a.get('apex') is not None)
            row = {'r': fs['r'], 's': round(fs['s']), 'spredning': round(ap[-1] - ap[0], 2) if len(ap) > 1 else None, 'tid_beste': round(tt[0], 2) if tt else None,
                   'kø_tid': round(stt.median(tt) - tt[0], 2) if tt else None, 'kø_maks': round(tt[-1] - tt[0], 2) if tt else None,
                   'vmin_kmh': sorted(round(a['vmin'] * 3.6) for a in ai if a.get('vmin') is not None), 'krasj': fs['cc']}
            R.append(row); log(tid, k, json.dumps(row, ensure_ascii=False))
            await pg.evaluate("QA.stopBot();W.raceUI.leaveRace()"); await sim(pg, 5)
        res[tid] = {'spredning': round(stt.mean([r['spredning'] for r in R if r['spredning'] is not None]), 2), 'kø_tid': round(stt.mean([r['kø_tid'] for r in R if r['kø_tid'] is not None]), 2),
                    'kø_maks': round(stt.mean([r['kø_maks'] for r in R if r['kø_maks'] is not None]), 2), 'krasj': sum(r['krasj'] for r in R)}
        log('SNITT', tid, json.dumps(res[tid], ensure_ascii=False))
    open('shots/fiks3_lop_start_' + os.environ.get('TAG', 'etter') + '.json', 'w').write(json.dumps(res, ensure_ascii=False, indent=1))
