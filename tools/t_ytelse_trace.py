# YTELSE: Chrome-tracing under løp, oppsummerer tid per tråd og hendelse. env Q, TIME, PRE
import asyncio,json,os,collections
async def run(pg):
    q=os.environ.get('Q','medium');tm=os.environ.get('TIME','dag');pre=os.environ.get('PRE','')
    await pg.wait_for_timeout(800);await pg.mouse.click(195,400);await pg.wait_for_timeout(400)
    await pg.evaluate(f"W.render&&W.render.setQuality('{q}');W.raceUI.startRace({{t:W.raceUI.TRACKS[0].id,type:'bane',laps:3,opp:7,time:'{tm}'}})")
    await pg.wait_for_timeout(7000);await pg.keyboard.down('KeyW');await pg.wait_for_timeout(1000)
    if pre: await pg.evaluate(pre)
    b=pg.context.browser
    await b.start_tracing(page=pg,path='/tmp/trace.json',categories=os.environ.get('CATS','devtools.timeline,disabled-by-default-devtools.timeline,toplevel,gpu,cc,viz,blink,skia,v8,renderer.scheduler,benchmark').split(','))
    await pg.wait_for_timeout(3000)
    await b.stop_tracing()
    d=json.load(open('/tmp/trace.json'));ev=d['traceEvents'] if isinstance(d,dict) else d
    tn={};pn={}
    for e in ev:
        if e.get('ph')=='M' and e.get('name')=='thread_name': tn[(e['pid'],e['tid'])]=e['args']['name']
        if e.get('ph')=='M' and e.get('name')=='process_name': pn[e['pid']]=e['args']['name']
    agg=collections.Counter();thr=collections.Counter()
    for e in ev:
        if e.get('ph')=='X' and 'dur' in e:
            k=(pn.get(e['pid'],e['pid']),tn.get((e['pid'],e['tid']),e['tid']))
            agg[(k,e['name'])]+=e['dur']
            if e['name'] in ('ThreadControllerImpl::RunTask','RunTask','ThreadPool_RunTask'): thr[k]+=e['dur']
    print('RunTask per tråd (ms over 3 s):')
    for k,v in thr.most_common(12): print(f"  {v/1000:8.1f} {k}")
    print('Topp hendelser:')
    for (k,n),v in agg.most_common(60): print(f"  {v/1000:8.1f} {k[1]:<22} {n}")
