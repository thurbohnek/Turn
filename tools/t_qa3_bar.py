# QA-3: dekkvegger, sperringer og løse rekvisitter i kjørebanen. For hver bane: avstand fra hver sperreblokk (W.RC.blocks)
# og hver rekvisitt (W.RC.props) til ideallinja sammenlignet med halv banebredde. Etter 2 runder med pek-bot: hvor mange løse
# dekk/kjegler ligger nå inne i kjørebanen (midtre 70 %)? Bilde av verste sted.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
CHK = """(()=>{const T=W.track,L=T.line,M=L.length;const near=(x,y)=>{let bd=1e18,bi=0;for(let k=0;k<M;k++){const p=L[k],d=(p.x-x)**2+(p.y-y)**2;if(d<bd){bd=d;bi=k}}return[Math.sqrt(bd),L[bi].w/2,bi]};
 const out={blocks:0,inLane:[],edge:0,props:0,propsIn:[],propsInCore:0};
 const S0=T.closed?null:[L[0],L[M-1]];
 for(const b of W.RC.blocks||[]){out.blocks++;const [d,hw,i]=near(b.x,b.y);if(S0&&(Math.hypot(b.x-S0[0].x,b.y-S0[0].y)<8||Math.hypot(b.x-S0[1].x,b.y-S0[1].y)<8))continue;
  if(d<hw-.3)out.inLane.push({k:b.kind,x:+b.x.toFixed(1),y:+b.y.toFixed(1),d:+d.toFixed(1),hw:+hw.toFixed(1)});else if(d<hw+.4)out.edge++}
 for(const p of W.RC.props||[]){out.props++;const [d,hw]=near(p.x,p.y);if(d<hw-.3){out.propsIn.push({t:p.type,x:+p.x.toFixed(1),y:+p.y.toFixed(1),d:+d.toFixed(1),hw:+hw.toFixed(1)});if(d<hw*.7)out.propsInCore++}}
 out.inLane=out.inLane.slice(0,8);out.nInLane=out.inLane.length;out.nPropsIn=out.propsIn.length;out.propsIn=out.propsIn.slice(0,6);return out})()"""
async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(600)
    await pg.evaluate("(()=>{const S=W.raceUI.save;S.unlocked={C:true,B:true,A:true,S:true}})()")
    ids = await J(pg, "W.raceUI.TRACKS.map(t=>[t.id,t.type])")
    for tid, ttype in ids:
        typ = 'sprint' if ttype == 'sprint' else ('drift' if ttype == 'drift' else 'bane')
        await pg.evaluate(f"W.raceUI.startRace({{t:'{tid}',type:'{typ}',laps:2,opp:{0 if typ=='drift' else 5},time:'dag',quick:true}})")
        await sim(pg, 5)
        a = await J(pg, CHK)
        await pg.evaluate("QA.startBot('pek',{noise:1.2})")
        t0 = time.time()
        while time.time() - t0 < 200:
            await sim(pg, 150)
            s = await J(pg, "[W.race.state,W.raceUI.scr]")
            if s[1] in ('results', 'podium') or s[0] in ('done', 'finish'): break
        b = await J(pg, CHK)
        log(json.dumps({'bane': tid, 'start': {k: a[k] for k in ['blocks', 'nInLane', 'edge', 'props']}, 'start_i_bane': a['inLane'][:4], 'start_props_i_bane': a['propsIn'],
                        'start_props_n': a['nPropsIn'], 'etter_løp_props_i_bane': b['nPropsIn'], 'etter_i_kjernen': b['propsInCore'], 'eks': b['propsIn'][:4]}, ensure_ascii=False))
        await pg.evaluate("QA.stopBot();W.raceUI.leaveRace()"); await sim(pg, 5)
