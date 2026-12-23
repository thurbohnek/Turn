# FIKS-LYD: hele flyten med nivå per buss (AnalyserNode på motor-, verdens-, musikk- og UI-bussen og utgangen).
# meny → nedtelling med gass (launch control) → løp → pause → videre → målgang → resultat → pall → meny.
# NB: analysatorene trekker grafen selv, så denne testen sier ingenting om CPU (se t_fikslyd_cpu.py / t_fikslyd_bench.py).
import sys,os,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from qa_lib import *
M="""(()=>{const S=W.sfx._S(),ac=S.ac;if(!window.__A){window.__A={};for(const [k,n] of [['motor',S.engGate],['verden',S.wLP],['musikk',S.musG],['ui',S.bus.ui],['ut',S.out]]){const a=ac.createAnalyser();a.fftSize=4096;n.connect(a);__A[k]=a}}
 const r={};for(const k in __A){const a=__A[k],b=new Float32Array(a.fftSize);a.getFloatTimeDomainData(b);let s=0;for(const x of b)s+=x*x;r[k]=+(10*Math.log10(s/b.length+1e-12)).toFixed(1)}
 const a=__A.ut,f=new Float32Array(a.frequencyBinCount);a.getFloatFrequencyData(f);let num=0,den=0;for(let i=1;i<f.length;i++){const m=Math.pow(10,f[i]/20);num+=m*i*ac.sampleRate/a.fftSize;den+=m}r.tp=Math.round(num/(den||1));r.scene=W.sfx.scene;return r})()"""
async def meas(pg,label,n=4,gap=250):
    rs=[]
    for i in range(n): rs.append(await pg.evaluate(M));await pg.wait_for_timeout(gap)
    agg={k:max(r[k] for r in rs) for k in ['motor','verden','musikk','ui','ut']};agg['tp']=int(sum(r['tp'] for r in rs)/n);agg['scene']=rs[-1]['scene']
    st=await J(pg,"W.sfx._state().gates");log(f'[{label}] maks dB',agg,'porter',st);return agg
async def run(pg):
    await pg.wait_for_timeout(600);await inject(pg);await pg.touchscreen.tap(195,300);await pg.wait_for_timeout(1500)
    await pg.evaluate("W.render&&W.render.setQuality('%s')"%os.environ.get('Q','medium'))
    await meas(pg,'hovedmeny')
    await pg.evaluate("W.raceUI.startRace({t:W.raceUI.TRACKS[0].id,type:'bane',laps:1,opp:%s,time:'dag',quick:true})"%os.environ.get('OPP','3'))
    await pg.wait_for_timeout(1200);await meas(pg,'intro',3)
    await pg.keyboard.down('KeyW');await pg.wait_for_timeout(1200);await meas(pg,'nedtelling med gass (launch control)',3,200)
    await pg.wait_for_timeout(2500);await meas(pg,'løp')
    await pg.keyboard.press('Escape');await pg.wait_for_timeout(250);await meas(pg,'pause 0,25–1 s',3,250)
    await pg.wait_for_timeout(2000);await meas(pg,'pause +3 s',3)
    await pg.keyboard.up('KeyW');await pg.keyboard.press('Escape');await pg.wait_for_timeout(150);await meas(pg,'videre 0,15–0,9 s',3,250)
    await pg.evaluate("(()=>{const v=W.player.veh;v.driver='ai';if(v.racer)v.racer.aiOn=true})()")
    log('venter på målgang …')
    for i in range(120):
        st=await pg.evaluate("W.race.state")
        if st in ('finish','done'): break
        await pg.wait_for_timeout(500)
    log('race.state',st,'plass',await pg.evaluate("W.race.player&&W.race.player.place"))
    await meas(pg,'målgang 0–1,2 s',4,300);await meas(pg,'målgang 1,2–2,4 s',4,300)
    await wait_scr(pg,['results'],40);await pg.wait_for_timeout(500);await meas(pg,'resultat',3)
    b=await J(pg,"QA.find('VIS PALLEN')")
    if b:
        await pg.touchscreen.tap(b['x'],b['y']);await pg.wait_for_timeout(300);await meas(pg,'pall 0,3–1,5 s (fanfare)',4,300);await pg.wait_for_timeout(1500);await meas(pg,'pall +3 s (pall-tema)',3)
        log('tema',await J(pg,"W.sfx.music.theme"))
    else: log('ingen pallplass – hopper over pallen')
    for lbl in ['FORTSETT','TIL MENYEN','MENY']:
        if await J(pg,f"QA.find({json.dumps(lbl)})"): await tap(pg,lbl,800);break
    else: await pg.keyboard.press('Enter');await pg.wait_for_timeout(800)
    log('scr',await scr(pg),'player.veh',await J(pg,"!!W.player.veh"))
    await meas(pg,'meny etter løp');await pg.wait_for_timeout(3000);await meas(pg,'meny etter løp +4 s',3)
