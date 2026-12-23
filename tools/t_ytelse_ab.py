# YTELSE: A/B – slå av ett tegnelag om gangen i samme økt (spillerbilen på AI). env Q, TIME, KEYS (kommaseparert), SEC
import asyncio,json,os
HOOK='''(()=>{window.OFF=new Set();const hooks=['drawGround','drawDecal','drawLow','drawMid','drawHigh','drawLight','drawScreen','update'];
for(const m of W.mods)for(const h of hooks)if(m[h]&&!m[h]._ab){const f=m[h],k=m.name+'.'+h;m[h]=function(c){if(OFF.has(k))return;return f.apply(this,arguments)};m[h]._ab=1}
for(const k of['drawGround','drawRiver','drawSignals','drawBuildings','drawMinimap','drawControls']){const f=W[k];if(f._ab)continue;W[k]=function(c){if(OFF.has('W.'+k))return;return f.apply(this,arguments)};W[k]._ab=1;W[k]._grafikk=f._grafikk;W[k]._base=f._base}
const dp=E.drawParts;E.drawParts=function(c){if(OFF.has('E.drawParts'))return;return dp(c)};
const gd=GAME.draw;GAME.draw=function(c){if(OFF.has('GAME.draw')){c.fillStyle='#222';c.fillRect(0,0,E.W,E.H);return}return gd.call(GAME,c)};
const gh=GAME.hud;GAME.hud=function(c){if(OFF.has('GAME.hud'))return;return gh.call(GAME,c)};
const v=E.vig;Object.defineProperty(E,'vig',{get(){return OFF.has('E.vig')?null:v},set(x){}});
})()'''
MEAS="new Promise(r=>{const ft=[];let l=performance.now(),t0=l;(function f(t){ft.push(t-l);l=t;if(t-t0<%d)requestAnimationFrame(f);else{ft.shift();const a=ft.sort((x,y)=>x-y);r({fps:+(a.length/(a.reduce((p,c)=>p+c,0)/1000)).toFixed(1),med:+a[a.length>>1].toFixed(1)})}})(l)})"
async def run(pg):
    q=os.environ.get('Q','medium');tm=os.environ.get('TIME','dag');sec=float(os.environ.get('SEC','3'))
    keys=[k for k in os.environ.get('KEYS','').split(';') if k]
    await pg.wait_for_timeout(800);await pg.mouse.click(195,400);await pg.wait_for_timeout(400)
    await pg.evaluate(f"W.render&&W.render.setQuality('{q}');W.raceUI.startRace({{t:W.raceUI.TRACKS[0].id,type:'bane',laps:9,opp:7,time:'{tm}'}})")
    await pg.wait_for_timeout(7500)
    await pg.evaluate("(()=>{const v=W.player.veh;v.driver='ai';if(v.racer)v.racer.aiOn=true})()")
    await pg.evaluate(HOOK)
    if os.environ.get('FREEZE'): await pg.wait_for_timeout(2500);await pg.evaluate("E.baseTs=0.0001")
    await pg.wait_for_timeout(1500)
    base=await pg.evaluate(MEAS%(sec*1000))
    print(f"{'BASE':40s} {base}")
    for k in keys:
        await pg.evaluate(f"OFF.clear();'{k}'.split(',').forEach(x=>OFF.add(x))")
        r=await pg.evaluate(MEAS%(sec*1000))
        await pg.evaluate("OFF.clear()")
        print(f"{k:40s} {r}",flush=True)
    r=await pg.evaluate(MEAS%(sec*1000));print(f"{'BASE2':40s} {r}")
