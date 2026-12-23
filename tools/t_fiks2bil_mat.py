# FIKS2-BIL: krasjmaterialer – hvor kommer de fra? Teller W.sfx.crash(mat) per kallsted og hva bilen traff.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
TR = os.environ.get('M_TRACKS','sentrum,stal,storby,skog,villa,kaia').split(',')
async def run(pg):
    await pg.wait_for_timeout(1000); await inject(pg)
    for _ in range(10):
        await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(300)
        if await scr(pg) == 'main': break
    await pg.evaluate("""window.__mat={};window.__src={};const oc=W.sfx.crash;W.sfx.crash=function(imp,x,y,m){m=String(m);__mat[m]=(__mat[m]||0)+1;
      const st=(new Error().stack||'').split('\\n')[2]||'';const fn=(st.match(/at (\\S+)/)||[])[1]||'?';const k=m+' <- '+fn;__src[k]=(__src[k]||0)+1;return oc.apply(this,arguments)}""")
    for tid in TR:
        await pg.evaluate(f"W.raceUI.startRace({{t:'{tid}',type:'bane',laps:2,opp:5,time:'dag',quick:true}})")
        await pg.evaluate("QA.startBot('pek',{noise:1.6})")
        t0=time.time()
        while time.time()-t0<120:
            await sim(pg,150)
            if (await scr(pg)) in ('results','podium') or await J(pg,"W.race.state==='done'"): break
        await pg.evaluate("QA.stopBot();W.raceUI.leaveRace&&W.raceUI.leaveRace()"); await sim(pg,10)
        log(tid, await J(pg,"__mat"))
    m=await J(pg,"__mat"); tot=sum(m.values())
    log('TOTALT', tot, {k:f'{v} ({100*v/tot:.0f} %)' for k,v in sorted(m.items(),key=lambda a:-a[1])})
    log('KALLSTED', json.dumps(dict(sorted((await J(pg,'__src')).items(),key=lambda a:-a[1])),ensure_ascii=False))
