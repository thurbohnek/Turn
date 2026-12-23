# YTELSE: CPU-profil (CDP Profiler) av hovedtråden under løp. env Q, TIME, OUT
import asyncio,json,os,collections
async def run(pg):
    q=os.environ.get('Q','medium');tm=os.environ.get('TIME','dag')
    await pg.wait_for_timeout(800);await pg.mouse.click(195,400);await pg.wait_for_timeout(400)
    await pg.evaluate(f"W.render&&W.render.setQuality('{q}');W.raceUI.startRace({{t:W.raceUI.TRACKS[0].id,type:'bane',laps:3,opp:7,time:'{tm}'}})")
    await pg.wait_for_timeout(7000);await pg.keyboard.down('KeyW');await pg.wait_for_timeout(1000)
    cdp=await pg.context.new_cdp_session(pg)
    await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{'interval':200})
    await cdp.send('Profiler.start');await pg.wait_for_timeout(4000)
    p=(await cdp.send('Profiler.stop'))['profile']
    nodes={n['id']:n for n in p['nodes']}
    cnt=collections.Counter(p['samples']);tot=len(p['samples'])
    self_=collections.Counter()
    for nid,c in cnt.items():
        n=nodes[nid];cf=n['callFrame'];self_[(cf['functionName'] or '(anon)')+':'+str(cf['lineNumber'])]+=c
    print('TOTAL samples',tot)
    for k,v in self_.most_common(40): print(f"{100*v/tot:5.1f}% {k}")
