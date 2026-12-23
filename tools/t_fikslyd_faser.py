# FIKS-LYD: kopi av t_qa_audio.py (QA) med egen logg (shots/fikslyd_faser.txt) og scene i loggen.
# QA: lyd i praksis. Måler utgangsnivå (RMS) og spektraltyngdepunkt via en analysator koblet parallelt med destinasjonen,
# i meny, nedtelling, løp, pause, resultater og meny etter løp. Logger også W.sfx-kall per fase.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *

INIT = """(()=>{const oc=AudioNode.prototype.connect;window.__an=null;
AudioNode.prototype.connect=function(d){const r=oc.apply(this,arguments);try{if(d instanceof AudioDestinationNode){const ctx=this.context;if(!window.__an||window.__an.context!==ctx){window.__an=ctx.createAnalyser();window.__an.fftSize=4096}oc.call(this,window.__an)}}catch(e){}return r}})()"""

MEAS = """(()=>{const a=window.__an;if(!a)return{none:true};const N=a.fftSize,b=new Float32Array(N);a.getFloatTimeDomainData(b);let s=0,pk=0;for(const x of b){s+=x*x;pk=Math.max(pk,Math.abs(x))}
 const f=new Float32Array(a.frequencyBinCount);a.getFloatFrequencyData(f);let num=0,den=0;for(let i=1;i<f.length;i++){const m=Math.pow(10,f[i]/20);num+=m*i*a.context.sampleRate/N;den+=m}
 return{rms_db:+(10*Math.log10(s/N+1e-12)).toFixed(1),peak:+pk.toFixed(3),centroid:Math.round(num/(den||1)),ctx:a.context.state}})()"""

async def meas(pg, label, n=4):
    vals = []
    for i in range(n):
        vals.append(await J(pg, MEAS)); await pg.wait_for_timeout(250)
    sfx = await J(pg, "QA.sfx"); await pg.evaluate("QA.sfx={}")
    log(f'[{label}]', vals, 'sfx-kall:', {k: v for k, v in sfx.items() if k not in ('music.setIntensity',)})

async def run(pg):
    await pg.add_init_script(INIT)
    await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1500)
    await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(1500); await pg.evaluate("QA.wrapSfx();QA.sfx={}")
    await meas(pg, 'hovedmeny')
    await tap(pg, 'GARASJE', 1500); await meas(pg, 'garasje'); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(500)
    await pg.evaluate("W.raceUI.startRace({t:'sentrum',type:'bane',laps:1,opp:5,time:'dag',quick:true})")
    await pg.wait_for_timeout(600); await meas(pg, 'intro/nedtelling', 3)
    await pg.keyboard.down('KeyW'); await pg.wait_for_timeout(300); await meas(pg, 'nedtelling m/gass', 3)
    await pg.wait_for_timeout(2500); await meas(pg, 'løp full gass', 4)
    await pg.keyboard.down('ShiftLeft'); await pg.wait_for_timeout(400); await meas(pg, 'nitro', 3); await pg.keyboard.up('ShiftLeft')
    await pg.keyboard.up('KeyW'); await pg.wait_for_timeout(600); await meas(pg, 'gass slipp', 3)
    await pg.keyboard.down('KeyW'); await pg.wait_for_timeout(1500)
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
    log('scr', await scr(pg), await J(pg,'W.sfx.scene'))
    await meas(pg, 'PAUSE 0-1 s', 4); await pg.wait_for_timeout(3000); await meas(pg, 'PAUSE etter 4 s', 4)
    await pg.keyboard.up('KeyW')
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(800); await meas(pg, 'tilbake i løp (sluppet gass)', 3)
    # fullfør med bot
    await pg.evaluate("QA.startBot('tast',{noise:.6})")
    for i in range(40):
        await sim(pg, 150)
        if await scr(pg) == 'results': break
    await pg.evaluate("QA.stopBot()"); await pg.wait_for_timeout(1500)
    await meas(pg, 'resultat', 4)
    await pg.wait_for_timeout(3000); await meas(pg, 'resultat +3 s', 3)
    await pg.keyboard.press('Enter'); await pg.wait_for_timeout(1500)
    log('scr', await scr(pg), 'player.veh finnes:', await J(pg, "!!(W.player.veh&&!W.player.veh._dead)"), await J(pg, "W.player.veh?{rpm:W.player.veh.rpm,thr:W.player.veh.throttle,driver:W.player.veh.driver}:null"))
    await meas(pg, 'meny etter løp', 4)
    await pg.wait_for_timeout(4000); await meas(pg, 'meny etter løp +4 s', 3)
    log('state', await J(pg, "W.sfx._state&&W.sfx._state()"))
    open('shots/fikslyd_faser.txt', 'w').write('\n'.join(LOG))
