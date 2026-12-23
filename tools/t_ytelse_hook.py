# YTELSE: mikrobenk for enkeltlag i frosset deterministisk scene: kall laget N ganger (med verdenstransform), tving raster, min/median.
# env HOOKS=race.drawMid,W.drawBuildings,... (mod.krok eller W.funksjon eller GAME.hud/E.vig), N, Q, TIME, FRAMES, DPR
import asyncio,os,sys,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from t_ytelse_layers import setup
JS='''([key,n])=>{const c=E.ctx;let f;const [a,b]=key.split('.');
 if(a==='W')f=()=>W[b](c);else if(key==='GAME.hud')f=()=>GAME.hud(c);else if(key==='GAME.draw')f=()=>GAME.draw(c);else if(key==='E.vig')f=()=>E.drawVig(c);else{const m=W.mods.find(m=>m.name===a);f=()=>m[b](c)}
 const world=!(key==='GAME.hud'||key==='GAME.draw'||key==='E.vig'||b==='drawLight'||b==='drawScreen');const ts=[];
 for(let i=0;i<n;i++){W.lights.length=0;for(const l of _L0)W.lights.push(l);c.setTransform(E.dpr,0,0,E.dpr,0,0);c.getImageData(0,0,1,1);const t=__real();c.save();
  if(world){const z=W.cam.z;c.translate(E.W/2,E.H/2);c.scale(z,z);c.translate(-W.cam.x,-W.cam.y)}f();c.restore();c.getImageData(0,0,1,1);ts.push(__real()-t)}
 ts.sort((x,y)=>x-y);return [+ts[0].toFixed(2),+ts[n>>1].toFixed(2)]}'''
async def run(pg):
    await setup(pg,os.environ.get('Q','medium'),os.environ.get('TIME','dag'))
    n=int(os.environ.get('N','25'))
    for k in os.environ.get('HOOKS','GAME.draw,GAME.hud').split(','):
        r=await pg.evaluate(JS,[k,n]);print(f"  {k:28s} min {r[0]:6.2f}  median {r[1]:6.2f} ms",flush=True)
