# YTELSE-2: pikselsammenligning i samme frosne bilde: skjermbilde med A (env A, js) og B (env B, js). Skriver forskjell (maks, snitt, andel >8).
# env TR, TIME, Q, FRAMES, A, B, TAG
import asyncio,os,sys,json,io
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from t_ytelse_shots import INIT
from PIL import Image, ImageChops
import numpy as np
async def run(pg):
    q=os.environ.get('Q','medium');tm=os.environ.get('TIME','natt');tr=os.environ.get('TR','storby');tag=os.environ.get('TAG','pix')
    await pg.add_init_script(INIT);await pg.reload();await pg.wait_for_timeout(300)
    await pg.evaluate("__step(30)");await pg.mouse.click(195,400)
    await pg.evaluate(f"W.render&&W.render.setQuality('{q}');W.raceUI.startRace({{t:'{tr}',type:'bane',laps:3,opp:7,time:'{tm}',quick:true}})")
    await pg.evaluate("window.__auto=false;__step(7*60)")
    await pg.evaluate("(()=>{const v=W.player.veh;v.driver='ai';if(v.racer)v.racer.aiOn=true})()");await pg.evaluate("__step(%s)"%os.environ.get('FRAMES','480'))
    await pg.evaluate("(()=>{const st=W.step;W.step=function(dt){st.call(this,dt);W._n0=W.lights.length}})()")
    await pg.evaluate("__step(2)")
    shots=[]
    for k in ('A','B'):
        await pg.evaluate(os.environ.get(k,'0'))
        # samme klokke for vibrasjon/flimmer: frys E.rt-avhengig støy ved å steppe likt
        await pg.evaluate("""(()=>{for(let n=0;n<4;n++){W.lights.length=W._n0;let s=777;Math.random=function(){s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
          if(window._rt0==null){window._rt0=E.rt;window._sx=[E.sx,E.sy,E.sr]}E.rt=_rt0;[E.sx,E.sy,E.sr]=_sx;const c=E.ctx;c.setTransform(E.dpr,0,0,E.dpr,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';
          c.save();c.translate(E.W/2+E.sx,E.H/2+E.sy);c.rotate(E.sr);c.translate(-E.W/2,-E.H/2);GAME.draw(c);c.restore();c.globalAlpha=1;c.globalCompositeOperation='source-over';if(E.vig&&!E.noVig)E.drawVig(c);GAME.hud(c)}})()""")
        b=await pg.screenshot();shots.append(Image.open(io.BytesIO(b)).convert('RGB'))
    a=np.asarray(shots[0]).astype(int);b=np.asarray(shots[1]).astype(int);d=np.abs(a-b).max(axis=2)
    print('diff maks',d.max(),'snitt',round(float(d.mean()),3),'andel>8',round(float((d>8).mean())*100,3),'%','andel>24',round(float((d>24).mean())*100,3),'%')
    os.makedirs('shots/ytelse2',exist_ok=True)
    shots[0].save(f'shots/ytelse2/{tag}_A.png');shots[1].save(f'shots/ytelse2/{tag}_B.png')
    Image.fromarray(np.clip(d*8,0,255).astype('uint8')).save(f'shots/ytelse2/{tag}_diff.png')
