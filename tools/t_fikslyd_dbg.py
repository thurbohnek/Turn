import json
M="""(()=>{const S=W.sfx._S(),ac=S.ac;if(!window.__A){window.__A={};for(const [k,n] of [['mus',S.musG],['world',S.wLP],['rv',S.rvRet],['ui',S.bus.ui],['out',S.out]]){const a=ac.createAnalyser();a.fftSize=4096;n.connect(a);__A[k]=a}}
 const r={};for(const k in __A){const a=__A[k],b=new Float32Array(a.fftSize);a.getFloatTimeDomainData(b);let s=0;for(const x of b)s+=x*x;const f=new Float32Array(a.frequencyBinCount);a.getFloatFrequencyData(f);let num=0,den=0;for(let i=1;i<f.length;i++){const m=Math.pow(10,f[i]/20);num+=m*i*ac.sampleRate/a.fftSize;den+=m}r[k]=[+(10*Math.log10(s/b.length+1e-12)).toFixed(1),Math.round(num/(den||1))]}return JSON.stringify(r)})()"""
async def run(pg):
    await pg.wait_for_timeout(800);await pg.touchscreen.tap(195,300);await pg.wait_for_timeout(1200)
    await pg.evaluate("W.raceUI.startRace({t:W.raceUI.TRACKS[0].id,type:'bane',laps:1,opp:5,time:'dag',quick:true})")
    await pg.keyboard.down('KeyW');await pg.wait_for_timeout(6000)
    for i in range(2): print('løp',await pg.evaluate(M));await pg.wait_for_timeout(300)
    await pg.keyboard.press('Escape');await pg.wait_for_timeout(1000)
    for i in range(4): print('pause',await pg.evaluate(M));await pg.wait_for_timeout(300)
    print(await pg.evaluate("JSON.stringify(W.sfx._state().music)"))
