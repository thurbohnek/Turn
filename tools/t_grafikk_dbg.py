import asyncio,json,os
async def run(pg):
    await pg.wait_for_timeout(800)
    await pg.mouse.click(195,700)
    await pg.wait_for_timeout(500)
    await pg.evaluate("W.clock=13;W.dayLen=1e9;W.render&&W.render.setQuality('lav');0")
    for name,js in [('base',''),('nobig','W.render.dbg.big=1'),('nosmall','W.render.dbg.big=0;W.render.dbg.small=1'),('none','W.render.dbg.big=1;W.render.dbg.small=1'),('all','W.render.dbg={}'),('base2','W.render.dbg={}'),('none2','W.render.dbg.big=1;W.render.dbg.small=1')]:
        await pg.evaluate(js+';0')
        await pg.wait_for_timeout(600)
        r=await pg.evaluate("""()=>new Promise(res=>{let n=0,t0=performance.now();function f(t){n++;if(t-t0<2500)requestAnimationFrame(f);else res(n*1000/(t-t0))}requestAnimationFrame(f)})""")
        print(name,round(r,1))
