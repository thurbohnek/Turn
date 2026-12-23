# YTELSE-2 (kopi av t_ytelse_split.py med env TR): fordeling per bilde i ekte løkke: W.step, GAME.draw (JS), HUD (JS), resten av rAF, og intervall mellom bilder.
import asyncio,json,os,sys
import ytelse_cpu
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from t_ytelse_shots import INIT
async def run(pg):
    q=os.environ.get('Q','medium');tr=os.environ.get('TR','sentrum');tm=os.environ.get('TIME','dag');sec=float(os.environ.get('SEC','4'))
    await pg.add_init_script(INIT);await pg.reload();await pg.wait_for_timeout(300)
    await pg.evaluate("__step(30)");await pg.mouse.click(195,400)
    await pg.evaluate(f"W.render&&W.render.setQuality('{q}');W.raceUI.startRace({{t:'{tr}',type:'bane',laps:3,opp:7,time:'{tm}'}})")
    await pg.evaluate("window.__auto=false;__step(7*60)")
    await pg.evaluate("(()=>{const v=W.player.veh;v.driver='ai';if(v.racer)v.racer.aiOn=true})()");await pg.evaluate("__step(%d)"%int(os.environ.get('FRAMES','150')))
    if os.environ.get('DPR'): await pg.evaluate("(()=>{Object.defineProperty(window,'devicePixelRatio',{get:()=>%s,configurable:true});E.resize()})()"%os.environ['DPR'])
    if os.environ.get('AUDIO')=='0': await pg.evaluate("E.A&&E.A.ctx&&E.A.ctx.suspend()")
    if os.environ.get('FLUSH'): await pg.evaluate("window.FLUSH=1")
    await pg.evaluate("__live()");await pg.wait_for_timeout(500)
    await pg.evaluate('''(()=>{const S=window.SPL={step:0,draw:0,hud:0,upd:0,n:0,flush:0,cb:0};const now=()=>performance.now();
     const st=W.step;W.step=function(dt){const t=now();st(dt);S.step+=now()-t};
     const gd=GAME.draw;GAME.draw=function(c){const t=now();gd.call(GAME,c);S.draw+=now()-t};
     const gh=GAME.hud;let started=false;GAME.hud=function(c){const t=now();gh.call(GAME,c);S.hud+=now()-t;if(!started&&window.FLUSH){started=true;const f=()=>{requestAnimationFrame(f);const t=now();E.ctx.getImageData(0,0,1,1);S.flush+=now()-t};requestAnimationFrame(f)}};
     const gu=GAME.update;GAME.update=function(a,b){const t=now();gu.call(GAME,a,b);S.upd+=now()-t;S.n++};})()''')
    for w in range(int(os.environ.get('WIN','3'))):
        await pg.evaluate("(()=>{for(const k in SPL)SPL[k]=0;window._t0=performance.now()})()")
        c0=ytelse_cpu.snap()
        await pg.wait_for_timeout(int(sec*1000))
        c1=ytelse_cpu.snap()
        r=await pg.evaluate("(()=>{const S=SPL,n=S.n||1,T=(performance.now()-_t0)/n;return {fps:+(1000/T).toFixed(1),intervall:+T.toFixed(1),update:+(S.upd/n).toFixed(1),step:+(S.step/n).toFixed(1),drawJS:+(S.draw/n).toFixed(1),hudJS:+(S.hud/n).toFixed(1),flush:+(S.flush/n).toFixed(1)}})()")
        n=await pg.evaluate("SPL.n")
        cpu=ytelse_cpu.diff(c0,c1)
        r['cpu_hoved_ms']=round(cpu.get(('renderer','HOVEDTRÅD'),0)/max(1,n),1)
        r['cpu_lyd_ms']=round(cpu.get(('renderer','AudioOutputDevi'),0)/max(1,n),1)
        r['cpu_alt_ms']=round(sum(cpu.values())/max(1,n),1)
        print('vindu',w,json.dumps(r),flush=True)
        if os.environ.get('CPUDET'): print('   ',sorted([(round(v/max(1,n),1),k) for k,v in cpu.items()],reverse=True)[:12])
    keys=[k for k in os.environ.get('KEYS','').split(';') if k]
    if keys:
        from t_ytelse_ab import HOOK
        await pg.evaluate(HOOK)
        M="new Promise(r=>{const t0=performance.now();let n=0;(function f(t){n++;if(t-t0<%d)requestAnimationFrame(f);else r((t-t0)/n)})(t0)})"
        for k in keys:
            on=[];off=[]
            for rep in range(3):
                await pg.evaluate("OFF.clear()");on.append(await pg.evaluate(M%1500))
                await pg.evaluate(f"OFF.clear();'{k}'.split(',').forEach(x=>OFF.add(x))");off.append(await pg.evaluate(M%1500))
            await pg.evaluate("OFF.clear()")
            a=sum(on)/3;b=sum(off)/3
            print(f"  {k:36s} med {a:5.1f} ms  uten {b:5.1f} ms  sparer {a-b:5.1f} ms",flush=True)
