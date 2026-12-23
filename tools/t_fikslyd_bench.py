# FIKS-LYD: deterministisk CPU-mål. Renderer hele lydgrafen i OfflineAudioContext (10 s) flere ganger og tar minste tid.
# Prosent = rendertid / lydlengde = andel av én kjerne. Robust mot andre prosesser (minimum av N forsøk).
import json,os
SC=[('løp: spillermotor+5 AI+verden+musikk',dict(scenario='race',ai=5,type='v8',sec=10,static=True)),
    ('bare musikk (løp, I=0.9)',dict(scenario='music',theme='løp',I=.9,sec=10,static=True)),
    ('bare musikk (meny, I=0.4)',dict(scenario='music',theme='meny',I=.4,sec=10,static=True)),
    ('tom graf',dict(scenario='none',sec=10,static=True))]
JS="""async(o)=>{const r=await W.sfx._offline(o);return r.ms}"""
async def run(pg):
    await pg.wait_for_timeout(600);await pg.touchscreen.tap(195,300);await pg.wait_for_timeout(800)
    n=int(os.environ.get('N','5'))
    for name,o in SC:
        ts=[]
        for i in range(n): ts.append(await pg.evaluate(JS,o))
        print(f'{name:40s} min {min(ts)/100:5.1f} %  median {sorted(ts)[n//2]/100:5.1f} %',flush=True)
