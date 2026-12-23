# YTELSE-2: lederens oppsett (t_fiks2fx_fps.py: pek-bot, sanntid, start + 7 s) men med 1-s-vinduer: fps, tunge bilder, sted og JS+raster per krok (FLUSH=1) eller uten (FLUSH=0)
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
from t_ytelse2_prof import WRAP
TR=os.environ.get('TR','sentrum');TM=os.environ.get('TIME','dag');Q=os.environ.get('Q','');SEC=float(os.environ.get('SEC','6'));FL=int(os.environ.get('FLUSH','1'))
async def run(pg):
    await pg.evaluate("localStorage.clear()"); await pg.reload()
    for i in range(100):
        if await pg.evaluate("!!(window.W&&W.raceUI)"): break
        await pg.wait_for_timeout(50)
    await pg.wait_for_timeout(500); await inject(pg)
    vw = await pg.evaluate("E.W"); vh = await pg.evaluate("E.H")
    await pg.touchscreen.tap(vw/2, vh*.4); await pg.wait_for_timeout(700)
    await pg.evaluate("QA.hook()")
    if Q: await pg.evaluate(f"W.render.setQuality('{Q}')")
    await pg.evaluate(f"W.raceUI.startRace({{t:'{TR}',type:'bane',laps:3,opp:7,time:'{TM}',quick:true}})")
    await pg.evaluate("QA.startBot('pek',{noise:.6})")
    await pg.wait_for_timeout(int(os.environ.get('WAIT','6000')))
    await pg.evaluate(WRAP%FL)
    await pg.evaluate('''(()=>{window.TL=[];let last=performance.now();const f=t=>{const o=Object.assign({},LT);for(const k in LT)LT[k]=0;TL.push({dt:t-last,h:o,x:W.player.x|0,y:W.player.y|0,v:Math.round(Math.hypot(W.player.vx,W.player.vy)*3.6),z:+W.cam.z.toFixed(2),q:W.render.quality});last=t;requestAnimationFrame(f)};requestAnimationFrame(f)})()''')
    await pg.wait_for_timeout(int(SEC*1000))
    tl=await pg.evaluate("TL")
    win=[];cur=[];acc=0
    for fr in tl[1:]:
        cur.append(fr);acc+=fr['dt']
        if acc>=1000: win.append(cur);cur=[];acc=0
    for w in win:
        d=sum(f['dt'] for f in w);hv=[f for f in w if f['dt']>20]
        agg={}
        for f in w:
            for k,v in f['h'].items(): agg[k]=agg.get(k,0)+v/len(w)
        top=sorted([(round(v,1),k) for k,v in agg.items() if not k.startswith('=')],reverse=True)[:6]
        print(f"1s fps {len(w)/d*1000:5.1f} tunge {len(hv):2d} q {w[0]['q']} pos {w[0]['x']},{w[0]['y']} v {w[0]['v']} z {w[0]['z']} draw {agg.get('=GAME.draw',0):4.1f} hud {agg.get('=GAME.hud',0):3.1f} upd {agg.get('=GAME.update',0):3.1f} | {top}",flush=True)
