# YTELSE: hele bildet (frosset, tvunget raster) ved ulike dpr. env Q, TIME, DPRS
import asyncio,os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from t_ytelse_layers import setup
FR='''(n)=>{const c=E.ctx,ts=[];for(let i=0;i<n;i++){W.lights.length=0;for(const l of _L0)W.lights.push(l);const t=performance.now();c.setTransform(E.dpr,0,0,E.dpr,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.save();GAME.draw(c);c.restore();if(E.vig)c.drawImage(E.vig,0,0,E.W,E.H);GAME.hud(c);c.getImageData(0,0,1,1);ts.push(performance.now()-t)}ts.sort((a,b)=>a-b);return [+ts[0].toFixed(1),+ts[n>>1].toFixed(1)]}'''
async def run(pg):
    q=os.environ.get('Q','medium');tm=os.environ.get('TIME','dag')
    await setup(pg,q,tm)
    for d in os.environ.get('DPRS','2,1.5,1.25,1,2').split(','):
        await pg.evaluate(f"(()=>{{Object.defineProperty(window,'devicePixelRatio',{{get:()=>{d},configurable:true}});E.resize()}})()")
        r=await pg.evaluate(f"({FR})(12)")
        print(f"dpr {d}: min {r[0]} ms, median {r[1]} ms  canvas {await pg.evaluate('E.cv.width+\"x\"+E.cv.height')}",flush=True)
