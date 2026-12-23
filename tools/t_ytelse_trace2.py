# YTELSE: tracing av ekte løkke fra deterministisk startscene. Skriver hovedtrådens fordeling per bilde.
import asyncio,json,os,sys,collections
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from t_ytelse_shots import INIT
async def run(pg):
    q=os.environ.get('Q','medium');tm=os.environ.get('TIME','dag')
    await pg.add_init_script(INIT);await pg.reload();await pg.wait_for_timeout(300)
    await pg.evaluate("__step(30)");await pg.mouse.click(195,400)
    await pg.evaluate(f"W.render&&W.render.setQuality('{q}');W.raceUI.startRace({{t:W.raceUI.TRACKS[0].id,type:'bane',laps:3,opp:7,time:'{tm}'}})")
    await pg.evaluate("window.__auto=false;__step(7*60)")
    await pg.evaluate("(()=>{const v=W.player.veh;v.driver='ai';if(v.racer)v.racer.aiOn=true})()");await pg.evaluate("__step(%d)"%int(os.environ.get('FRAMES','150')))
    if os.environ.get('DPR'): await pg.evaluate("(()=>{Object.defineProperty(window,'devicePixelRatio',{get:()=>%s,configurable:true});E.resize()})()"%os.environ['DPR'])
    if os.environ.get('AUDIO')=='0': await pg.evaluate("E.A&&E.A.ctx&&E.A.ctx.suspend()")
    await pg.evaluate("__live()");await pg.wait_for_timeout(1000)
    b=pg.context.browser
    await b.start_tracing(page=pg,path='/tmp/trace2.json',categories=['devtools.timeline','toplevel','blink','cc','v8','disabled-by-default-devtools.timeline','benchmark','gpu','viz'])
    await pg.wait_for_timeout(3000)
    await b.stop_tracing()
    d=json.load(open('/tmp/trace2.json'));ev=d['traceEvents'] if isinstance(d,dict) else d
    tn={}
    for e in ev:
        if e.get('ph')=='M' and e.get('name')=='thread_name': tn[(e['pid'],e['tid'])]=e['args']['name']
    agg=collections.Counter()
    for e in ev:
        if e.get('ph')=='X' and 'dur' in e: agg[(tn.get((e['pid'],e['tid'])),e['name'])]+=e['dur']
    nf=sum(1 for e in ev if e.get('name')=='FireAnimationFrame' and e.get('ph')=='X')
    print('bilder',nf,'på 3 s')
    for k in [('CrRendererMain','ThreadControllerImpl::RunTask'),('CrRendererMain','ProxyMain::BeginMainFrame'),('CrRendererMain','FireAnimationFrame'),('CrRendererMain','Commit'),('CrRendererMain','MajorGC'),('CrRendererMain','MinorGC'),('AudioOutputDevice','AudioOutputDevice::FireRenderCallback'),('VizCompositorThread','ThreadControllerImpl::RunTask'),('Compositor','ThreadControllerImpl::RunTask'),('ThreadPoolForegroundWorker','ThreadPool_RunTask')]:
        print(f"  {agg[k]/1000:8.1f} ms  ({agg[k]/1000/max(1,nf):6.1f}/bilde)  {k[0]} {k[1]}")
