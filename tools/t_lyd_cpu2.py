import json
exec(open('/home/claude/turn/tools/t_lyd_a.py').read().split('async def run')[0])
async def run(pg):
    await pg.mouse.click(195,300);await pg.wait_for_timeout(800)
    for o in [dict(scenario='none',sec=10,static=True),dict(scenario='engine',type='v8',sec=10,static=True),dict(scenario='race',ai=5,type='v8',sec=10,static=True)]:
        r=await pg.evaluate(AN,o);print(json.dumps(o),'->',r['ms'],'ms')
    r=await pg.evaluate('''(async()=>{const ac=new OfflineAudioContext(2,441000,44100);const t0=performance.now();const s=ac.createBufferSource();await ac.startRendering();return performance.now()-t0})()''')
    print('tom kontekst',r)
