import asyncio,json,sys
async def run(pg):
    await pg.wait_for_timeout(1000)
    await pg.mouse.click(195,400)
    await pg.wait_for_timeout(500)
    await pg.evaluate("W.raceUI.startRace({t:'sentrum',type:'bane',laps:2,opp:7})")
    await pg.wait_for_timeout(5000)
    await pg.evaluate("""(()=>{const P=window.PR={};const wrap=(o,k,n)=>{const f=o[k];o[k]=function(){const t=performance.now();const r=f.apply(this,arguments);P[n]=(P[n]||0)+performance.now()-t;return r}};
     wrap(GAME,'update','update');wrap(GAME,'draw','draw');wrap(GAME,'hud','hud');wrap(W,'drawBuildings','buildings');wrap(W,'drawGround','ground');
     for(const m of W.mods)for(const k of ['update','postStep','drawGround','drawDecal','drawLow','drawMid','drawHigh','drawLight','drawScreen'])if(m[k])wrap(m,k,m.name+'.'+k);
     wrap(E,'drawParts','parts');wrap(W.pl,'step','physics');
     window._fc=0;window._t0=performance.now();(function f(){window._fc++;requestAnimationFrame(f)})()})()""")
    await pg.wait_for_timeout(5000)
    r=await pg.evaluate("(()=>{const s=(performance.now()-window._t0);const o={};for(const k in PR)o[k]=+(PR[k]/window._fc).toFixed(2);return JSON.stringify({fps:window._fc/s*1000,ms:o})})()")
    d=json.loads(r);print('fps',d['fps']);[print(k,v) for k,v in sorted(d['ms'].items(),key=lambda x:-x[1]) if v>0.3]
