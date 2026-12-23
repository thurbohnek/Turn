import asyncio,json,sys,os
CLOCK=float(os.environ.get('CLK','13'))
Q=os.environ.get('Q','')
async def run(pg):
    await pg.wait_for_timeout(800)
    await pg.mouse.click(195,700)
    await pg.wait_for_timeout(500)
    await pg.evaluate(f"W.clock={CLOCK};W.dayLen=1e9;"+(f"W.render&&W.render.setQuality('{Q}');" if Q else ""))
    await pg.keyboard.down('KeyW')
    await pg.wait_for_timeout(1500)
    r=await pg.evaluate("""()=>new Promise(res=>{let n=0,t0=performance.now(),mx=0,l=t0;function f(t){n++;mx=Math.max(mx,t-l);l=t;if(t-t0<3000)requestAnimationFrame(f);else res({fps:n*1000/(t-t0),worst:mx,q:W.render&&W.render.quality,veh:W.vehicles.length,st:W.render&&W.render.stats})}requestAnimationFrame(f)})""")
    print(json.dumps(r))
    await pg.screenshot(path='shots/grafikk_fps.png')
    await pg.keyboard.up('KeyW')
