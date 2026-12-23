import json
async def run(pg):
    await pg.mouse.click(400,300);await pg.wait_for_timeout(500)
    async def lvl():
        return await pg.evaluate('(()=>{const a=W.sfx.analyser();const d=new Float32Array(a.fftSize);a.getFloatTimeDomainData(d);let m=0;for(const x of d)m=Math.max(m,Math.abs(x));return +m.toFixed(3)})()')
    out={}
    await pg.click('#drive');await pg.wait_for_timeout(2500);out['drive']=await lvl()
    await pg.click('#lift');await pg.wait_for_timeout(600);out['lift']=await lvl()
    for t in ['i4turbo','boxer','v12','diesel','rotary']:
        await pg.click(f'#types button[data-t="{t}"]');await pg.click('#drive');await pg.wait_for_timeout(1200);out[t]=await lvl()
    await pg.click('#lift');await pg.wait_for_timeout(1500)
    await pg.click('#pass');await pg.wait_for_timeout(2500);out['pass']=await lvl()
    for b in await pg.query_selector_all('#crash button'): await b.click();await pg.wait_for_timeout(250)
    out['crash']=await lvl()
    await pg.click('#cd');await pg.wait_for_timeout(3300);out['cd']=await lvl()
    await pg.click('#themes button[data-m="løp"]');await pg.wait_for_timeout(2000);out['music']=await lvl()
    for b in await pg.query_selector_all('#ui button'): await b.click()
    await pg.wait_for_timeout(500)
    await pg.screenshot(path='/home/claude/turn/shots/lyd_benk.png',full_page=True)
    print(json.dumps(out)); print(json.dumps(await pg.evaluate('W.sfx._state()'))[:500])
