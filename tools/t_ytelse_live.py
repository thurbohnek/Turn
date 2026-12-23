# YTELSE: fps i ekte løkke fra en deterministisk startscene (virtuell klokke fram til målestart, så ekte tid).
# env Q, TIME, FRAMES (bilder kjørt før måling), SEC, FREEZE=1 (frys simuleringen), NITRO, AUDIO=0 (stopp lyd), DPR
import asyncio,json,os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from t_ytelse_shots import INIT
MEAS="new Promise(r=>{const ft=[];let l=performance.now(),t0=l;(function f(t){ft.push(t-l);l=t;if(t-t0<%d)requestAnimationFrame(f);else{ft.shift();const a=ft.sort((x,y)=>x-y);r({fps:+(a.length/(a.reduce((p,c)=>p+c,0)/1000)).toFixed(1),med:+a[a.length>>1].toFixed(1),p90:+a[Math.floor(a.length*.9)].toFixed(1),n:a.length})}})(l)})"
async def run(pg):
    q=os.environ.get('Q','medium');tm=os.environ.get('TIME','dag');sec=float(os.environ.get('SEC','5'))
    await pg.add_init_script(INIT);await pg.reload();await pg.wait_for_timeout(300)
    await pg.evaluate("__step(30)");await pg.mouse.click(195,400)
    await pg.evaluate(f"W.render&&W.render.setQuality('{q}');W.raceUI.startRace({{t:W.raceUI.TRACKS[0].id,type:'bane',laps:3,opp:7,time:'{tm}'}})")
    await pg.evaluate("window.__auto=false;__step(7*60)")
    await pg.evaluate("(()=>{const v=W.player.veh;v.driver='ai';if(v.racer)v.racer.aiOn=true})()");await pg.evaluate("__step(%d)"%int(os.environ.get('FRAMES','150')))
    if os.environ.get('NITRO'): await pg.keyboard.down('ShiftLeft');await pg.evaluate("__step(20)")
    if os.environ.get('DPR'): await pg.evaluate("(()=>{Object.defineProperty(window,'devicePixelRatio',{get:()=>%s,configurable:true});E.resize()})()"%os.environ['DPR'])
    if os.environ.get('FREEZE'): await pg.evaluate("E.baseTs=0.00001;E.ts=0.00001")
    if os.environ.get('AUDIO')=='0': await pg.evaluate("E.A&&E.A.ctx&&E.A.ctx.suspend()")
    await pg.evaluate("__live()");await pg.wait_for_timeout(1000)
    for w in range(int(os.environ.get('WIN','1'))-1):
        r=await pg.evaluate(MEAS%(sec*1000));print('  vindu',w+1,json.dumps(r),flush=True)
    r=await pg.evaluate(MEAS%(sec*1000))
    info=await pg.evaluate("JSON.stringify({q:W.render&&W.render.quality,dpr:E.dpr,kmh:Math.round(W.player.veh.kmh),state:W.race.state})")
    print('LIVE',q,tm,'freeze' if os.environ.get('FREEZE') else 'sim',json.dumps(r),info,flush=True)
    keys=[k for k in os.environ.get('KEYS','').split(';') if k]
    if keys:
        from t_ytelse_ab import HOOK
        await pg.evaluate(HOOK)
        for k in keys:
            await pg.evaluate(f"OFF.clear();'{k}'.split(',').forEach(x=>OFF.add(x))")
            r2=await pg.evaluate(MEAS%(sec*1000))
            print(f"   uten {k:40s} {json.dumps(r2)}",flush=True)
        await pg.evaluate("OFF.clear()");r2=await pg.evaluate(MEAS%(sec*1000));print(f"   {'BASE2':45s} {json.dumps(r2)}")
