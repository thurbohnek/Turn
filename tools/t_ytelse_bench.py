# YTELSE: presis tegnekost per lag. Simulering fryses; hele bildet (GAME.draw + vignett + HUD) tegnes N ganger
# i én JS-oppgave med getImageData(0,0,1,1) etter hvert bilde for å tvinge ut rasteriseringen. Median i ms.
# env Q, TIME, KEYS (';'-separert liste, hver ','-separert sett med lag som slås av), N, NITRO=1
import asyncio,json,os
from t_ytelse_ab import HOOK
BENCH='''(n)=>{const c=E.ctx,ts=[];for(let i=0;i<n+2;i++){W.lights.length=0;for(const l of window._L0)W.lights.push(l);const t=performance.now();c.setTransform(E.dpr,0,0,E.dpr,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';
 c.save();GAME.draw(c);c.restore();if(E.vig)c.drawImage(E.vig,0,0,E.W,E.H);GAME.hud(c);c.getImageData(0,0,1,1);ts.push(performance.now()-t)}ts.splice(0,2);ts.sort((a,b)=>a-b);return +ts[ts.length>>1].toFixed(2)}'''
async def run(pg):
    q=os.environ.get('Q','medium');tm=os.environ.get('TIME','dag');N=int(os.environ.get('N','15'))
    keys=[k for k in os.environ.get('KEYS','').split(';') if k]
    await pg.wait_for_timeout(800);await pg.mouse.click(195,400);await pg.wait_for_timeout(400)
    await pg.evaluate(f"W.render&&W.render.setQuality('{q}');W.raceUI.startRace({{t:W.raceUI.TRACKS[0].id,type:'bane',laps:9,opp:7,time:'{tm}'}})")
    await pg.wait_for_timeout(7500)
    await pg.evaluate("(()=>{const v=W.player.veh;v.driver='ai';if(v.racer)v.racer.aiOn=true})()")
    await pg.evaluate(HOOK)
    await pg.wait_for_timeout(int(os.environ.get('WAIT','4000')))
    if os.environ.get('NITRO'): await pg.keyboard.down('ShiftLeft');await pg.wait_for_timeout(300)
    await pg.evaluate("E.baseTs=0.00001")
    await pg.wait_for_timeout(500)
    await pg.evaluate("window._raf=requestAnimationFrame;window.requestAnimationFrame=()=>0") # stopp løkka
    await pg.wait_for_timeout(300)
    await pg.evaluate("window._L0=W.lights.slice()")
    if not os.environ.get('AUDIO'): await pg.evaluate("E.A&&E.A.ctx&&E.A.ctx.suspend()");await pg.wait_for_timeout(300)
    b=await pg.evaluate(f"({BENCH})({N})")
    print(f"{'BASE':44s} {b:7.2f} ms",flush=True)
    for k in keys:
        await pg.evaluate(f"OFF.clear();'{k}'.split(',').forEach(x=>OFF.add(x))")
        r=await pg.evaluate(f"({BENCH})({N})")
        print(f"{k:44s} {r:7.2f} ms  ({r-b:+.2f})",flush=True)
    await pg.evaluate("OFF.clear()")
    b=await pg.evaluate(f"({BENCH})({N})");print(f"{'BASE2':44s} {b:7.2f} ms")
    # JS-kost av W.step
    st=await pg.evaluate("(()=>{E.baseTs=1;const ts=[];for(let i=0;i<30;i++){const t=performance.now();W.step(1/60);ts.push(performance.now()-t)}ts.sort((a,b)=>a-b);return ts[15]})()")
    print('W.step(1/60) median ms',round(st,2))
    if os.environ.get('SHOT'): await pg.screenshot(path=os.environ['SHOT'])
