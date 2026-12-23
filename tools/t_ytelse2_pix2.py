# YTELSE-2: samme frosne bilde i to bygg (env A_HTML, B_HTML) – sammenligner skjermbilder (sjekk av at endringer er usynlige). env TR, TIME, Q, FRAMES, TAG
import asyncio,os,sys,io
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from t_ytelse_shots import INIT
from PIL import Image
import numpy as np
RD="""(()=>{for(let n=0;n<4;n++){W.lights.length=W._n0;let s=777;Math.random=function(){s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 const c=E.ctx;c.setTransform(E.dpr,0,0,E.dpr,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';
 c.save();c.translate(E.W/2+E.sx,E.H/2+E.sy);c.rotate(E.sr);c.translate(-E.W/2,-E.H/2);GAME.draw(c);c.restore();c.globalAlpha=1;c.globalCompositeOperation='source-over';if(E.vig&&!E.noVig)E.drawVig(c);GAME.hud(c)}})()"""
async def one(pg,html):
    q=os.environ.get('Q','medium');tm=os.environ.get('TIME','natt');tr=os.environ.get('TR','storby')
    await pg.goto('file://'+os.path.abspath(html));await pg.wait_for_timeout(300)
    await pg.evaluate("__step(30)");await pg.mouse.click(195,400)
    await pg.evaluate(f"W.render&&W.render.setQuality('{q}');W.raceUI.startRace({{t:'{tr}',type:'bane',laps:3,opp:7,time:'{tm}',quick:true}})")
    await pg.evaluate("window.__auto=false;__step(7*60)")
    await pg.evaluate("(()=>{const v=W.player.veh;v.driver='ai';if(v.racer)v.racer.aiOn=true})()");await pg.evaluate("__step(%s)"%os.environ.get('FRAMES','480'))
    await pg.evaluate("(()=>{const st=W.step;W.step=function(dt){st.call(this,dt);W._n0=W.lights.length}})()");await pg.evaluate("__step(2)")
    await pg.evaluate("E.sx=E.sy=E.sr=0");await pg.evaluate(RD)
    return Image.open(io.BytesIO(await pg.screenshot())).convert('RGB')
async def run(pg):
    await pg.add_init_script(INIT)
    a=await one(pg,os.environ['A_HTML']);b=await one(pg,os.environ['B_HTML'])
    A=np.asarray(a).astype(int);B=np.asarray(b).astype(int);d=np.abs(A-B).max(axis=2)
    print('diff maks',d.max(),'snitt',round(float(d.mean()),3),'andel>8',round(float((d>8).mean())*100,3),'%')
    tag=os.environ.get('TAG','pix2');os.makedirs('shots/ytelse2',exist_ok=True);a.save(f'shots/ytelse2/{tag}_A.png');b.save(f'shots/ytelse2/{tag}_B.png')
