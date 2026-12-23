# FIKS-BIL: hvilke materialer får W.sfx.crash i løp (pek-bot med mye støy så den treffer sperringer)
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(800)
    await pg.evaluate(r"""(()=>{const o=W.sfx.crash;QA.mat={};W.sfx.crash=function(imp,x,y,m){QA.mat[m]=(QA.mat[m]||0)+1;if(m==='metal'){const st=(new Error().stack.split('\n')[2]||'').trim();const k='@'+st.slice(st.lastIndexOf(':',st.length-3)-6);QA.mat[k]=(QA.mat[k]||0)+1}return o.apply(this,arguments)}})()""")
    for tid in ['stal','skog','sentrum']:
        await pg.evaluate(f"W.raceUI.startRace({{t:'{tid}',type:'bane',laps:1,opp:5,time:'dag',quick:true}})")
        await pg.evaluate("QA.startBot('pek',{noise:3.5,aggr:1.8})")
        await sim(pg,30*50)
        await pg.evaluate("QA.stopBot();W.raceUI.leaveRace()"); await sim(pg,10)
    log('krasjmaterialer',await J(pg,"QA.mat"))
