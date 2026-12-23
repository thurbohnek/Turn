import asyncio,json,os
CFG=json.loads(os.environ.get('CFG','[["off","W.render.dbg={off:1}"],["lav","W.render.dbg={};W.render.setQuality(\'lav\')"]]'))
CLK=os.environ.get('CLK','13')
async def run(pg):
    await pg.wait_for_timeout(800)
    await pg.mouse.click(195,700)
    await pg.wait_for_timeout(500)
    await pg.evaluate(f"W.clock={CLK};W.dayLen=1e9;0")
    await pg.wait_for_timeout(1500)
    await pg.evaluate("E.baseTs=0.0001;0")
    res={}
    for rep in range(3):
        for name,js in CFG:
            await pg.evaluate(js+';0')
            await pg.wait_for_timeout(300)
            r=await pg.evaluate("""()=>new Promise(res=>{let n=0,t0=performance.now(),cpu=0;function f(t){n++;if(t-t0<1500)requestAnimationFrame(f);else res(n*1000/(t-t0))}requestAnimationFrame(f)})""")
            res.setdefault(name,[]).append(round(r,1))
    print(json.dumps(res))
    print(await pg.evaluate("W.render.setQuality('auto');JSON.stringify(W.render.stats)"))
