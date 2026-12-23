# YTELSE-2: CDP CPU-profil i ekte løkke (selvtid per funksjon, toppliste). env TR, TIME, Q, SEC, TOP
import asyncio,os,sys,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from t_ytelse_shots import INIT
async def run(pg):
    q=os.environ.get('Q','medium');tm=os.environ.get('TIME','dag');tr=os.environ.get('TR','sentrum');sec=float(os.environ.get('SEC','5'))
    await pg.add_init_script(INIT);await pg.reload();await pg.wait_for_timeout(300)
    await pg.evaluate("__step(30)");await pg.mouse.click(195,400)
    await pg.evaluate(f"W.render&&W.render.setQuality('{q}');W.raceUI.startRace({{t:'{tr}',type:'bane',laps:3,opp:7,time:'{tm}',quick:true}})")
    await pg.evaluate("window.__auto=false;__step(7*60)")
    await pg.evaluate("(()=>{const v=W.player.veh;v.driver='ai';if(v.racer)v.racer.aiOn=true})()");await pg.evaluate("__step(%s)"%os.environ.get('FRAMES','300'))
    await pg.evaluate("__live()");await pg.wait_for_timeout(1000)
    cdp=await pg.context.new_cdp_session(pg)
    await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{'interval':200});await cdp.send('Profiler.start')
    await pg.wait_for_timeout(int(sec*1000))
    p=(await cdp.send('Profiler.stop'))['profile']
    nodes={n['id']:n for n in p['nodes']};dt={}
    tot=0
    for s,d in zip(p['samples'],p['timeDeltas']):
        dt[s]=dt.get(s,0)+d;tot+=d
    agg={}
    for i,t in dt.items():
        cf=nodes[i]['callFrame'];k=f"{cf['functionName'] or '(anon)'}:{cf['lineNumber']}"
        agg[k]=agg.get(k,0)+t
    par={}
    for n in p['nodes']:
        for ch in n.get('children',[]): par[ch]=n['id']
    nat={}
    for i,t in dt.items():
        cf=nodes[i]['callFrame']
        if cf['lineNumber']==-1 and cf['functionName'] not in('(program)','(idle)','(garbage collector)','(root)'):
            pi=par.get(i);pf=nodes[pi]['callFrame'] if pi else {'functionName':'?','lineNumber':0}
            k=f"{cf['functionName']} <- {pf['functionName']}:{pf['lineNumber']}";nat[k]=nat.get(k,0)+t
    print('total ms',round(tot/1000))
    for k,v in sorted(agg.items(),key=lambda x:-x[1])[:int(os.environ.get('TOP','40'))]:
        print(f"  {v/tot*100:5.1f}%  {k}")
    print('--- native per kaller')
    for k,v in sorted(nat.items(),key=lambda x:-x[1])[:int(os.environ.get('TOP','40'))]:
        print(f"  {v/tot*100:5.1f}%  {k}")
