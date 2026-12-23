# YTELSE: JS-profil (CDP Profiler) i ekte løkke fra deterministisk startscene; selvtid og total tid per funksjon.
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
    await pg.evaluate("__live()");await pg.wait_for_timeout(800)
    cdp=await pg.context.new_cdp_session(pg)
    await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{'interval':250})
    await cdp.send('Profiler.start');await pg.wait_for_timeout(4000)
    p=(await cdp.send('Profiler.stop'))['profile']
    nodes={n['id']:n for n in p['nodes']};par={}
    for n in p['nodes']:
        for ch in n.get('children',[]): par[ch]=n['id']
    cnt=collections.Counter(p['samples']);tot=len(p['samples'])
    selfc=collections.Counter();totc=collections.Counter()
    def nm(n):cf=n['callFrame'];return (cf['functionName'] or '(anon)')+':'+str(cf['lineNumber'])
    for nid,c in cnt.items():
        selfc[nm(nodes[nid])]+=c;seen=set();x=nid
        while x is not None:
            k=nm(nodes[x])
            if k not in seen: totc[k]+=c;seen.add(k)
            x=par.get(x)
    print('samples',tot)
    print('--- selvtid');[print(f"{100*v/tot:5.1f}% {k}") for k,v in selfc.most_common(30)]
    print('--- total');[print(f"{100*v/tot:5.1f}% {k}") for k,v in totc.most_common(45)]
