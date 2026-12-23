# FIKS3-FX: før/etter i to sider SAMTIDIG (samme last fra andre prosesser): begge fryses på samme sted i løpet (E.baseTs≈0),
# og tegnekostnaden per bilde (GAME.draw + E.drawVig + HUD, med getImageData-flush) måles i samme vinduer. env B_HTML (andre bygg), TR, TIME, Q, FRAMES, SEC, WIN
import os, sys, json, asyncio
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t_ytelse_shots import INIT
HOOK = '''(()=>{const c=E.ctx,fl=()=>c.getImageData(0,0,1,1),now=()=>performance.now();window.AB={d:0,n:0,l:0,f:0};
 const gd=GAME.draw;GAME.draw=function(x){fl();const t=now();gd.call(GAME,x);fl();AB.d+=now()-t;AB.n++};
 const mv=E.drawVig;E.drawVig=function(x){const t=now();mv.call(E,x);fl();AB.d+=now()-t};
 for(const m of W.mods)if(m.drawLight){const f=m.drawLight;m.drawLight=function(x){fl();const t=now();f.call(this,x);fl();AB.l+=now()-t}}})()'''
async def prep(pg, url):
    await pg.add_init_script(INIT); await pg.goto(url); await pg.wait_for_timeout(300)
    q = os.environ.get('Q', 'medium'); tm = os.environ.get('TIME', 'natt'); tr = os.environ.get('TR', 'storby')
    await pg.evaluate("__step(30)"); await pg.mouse.click(195, 400)
    await pg.evaluate(f"W.render&&W.render.setQuality('{q}');W.raceUI.startRace({{t:'{tr}',type:'bane',laps:3,opp:7,time:'{tm}',quick:true}})")
    await pg.evaluate("window.__auto=false;__step(7*60)")
    await pg.evaluate("(()=>{const v=W.player.veh;v.driver='ai';if(v.racer)v.racer.aiOn=true})()"); await pg.evaluate("__step(%s)" % os.environ.get('FRAMES', '600'))
    await pg.evaluate("E.A&&E.A.ctx&&E.A.ctx.suspend&&E.A.ctx.suspend()")
    await pg.evaluate("__live()"); await pg.wait_for_timeout(300); await pg.evaluate("E.baseTs=0.00001;E.ts=0.00001")
    await pg.wait_for_timeout(800); await pg.evaluate(HOOK)
    return await pg.evaluate("JSON.stringify({x:W.player.x|0,y:W.player.y|0,z:+W.cam.z.toFixed(2),q:W.render.quality,kmh:Math.round(Math.hypot(W.player.vx,W.player.vy)*3.6),lys:W.lights.length})")
async def run(pg):
    pb = await pg.context.new_page()
    a = await prep(pg, pg.url); b = await prep(pb, 'file://' + os.path.abspath(os.environ['B_HTML']))
    print('A', a); print('B', b)
    ra = []; rb = []
    for w in range(int(os.environ.get('WIN', '4'))):
        for p in (pg, pb): await p.evaluate("AB.d=0;AB.n=0;AB.l=0")
        await asyncio.sleep(float(os.environ.get('SEC', '3')))
        x = await pg.evaluate("[AB.d/AB.n,AB.l/AB.n,AB.n]"); y = await pb.evaluate("[AB.d/AB.n,AB.l/AB.n,AB.n]")
        ra.append(x); rb.append(y)
        print(f'vindu {w}: A tegning {x[0]:.1f} ms (lys {x[1]:.1f}, n {x[2]})   B tegning {y[0]:.1f} ms (lys {y[1]:.1f}, n {y[2]})   B/A {y[0]/x[0]:.2f}', flush=True)
    sa = sum(r[0] for r in ra) / len(ra); sb = sum(r[0] for r in rb) / len(rb); la = sum(r[1] for r in ra) / len(ra); lb = sum(r[1] for r in rb) / len(rb)
    print(f'SNITT A {sa:.1f} ms (lys {la:.1f})  B {sb:.1f} ms (lys {lb:.1f})  B/A {sb/sa:.2f}  lys B/A {lb/la:.2f}')
