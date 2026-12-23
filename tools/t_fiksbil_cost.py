# FIKS-BIL: JS-kostnad per bilde for vehicles/racers (oppdatering + fysikksteg) i et løp med 8 biler (uavhengig av maskinlast så langt det går)
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(800)
    await pg.evaluate("W.raceUI.startRace({t:'sentrum',type:'bane',laps:2,opp:7,time:'dag',quick:true})")
    await pg.evaluate("QA.startBot('pek',{noise:1.2})")
    await sim(pg,30*8)
    await pg.evaluate("""(()=>{QA.cost={};for(const m of W.mods){if(!['vehicles','racers'].includes(m.name))continue;for(const k of['update','postStep','contact']){const f=m[k];if(!f)continue;m[k]=function(){const t=performance.now();const r=f.apply(this,arguments);QA.cost[m.name+'.'+k]=(QA.cost[m.name+'.'+k]||0)+performance.now()-t;return r}}}
      const os=W.step;QA.stepT=0;W.step=function(){const t=performance.now();const r=os.apply(this,arguments);QA.stepT+=performance.now()-t;return r}})()""")
    n=600
    await sim(pg,n//2)
    log('ms per 1/60-steg', await J(pg,f"(()=>{{const o={{}};for(const k in QA.cost)o[k]=+(QA.cost[k]/{n}).toFixed(3);o.W_step_total=+(QA.stepT/{n}).toFixed(3);return o}})()"))
