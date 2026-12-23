# FIKS-LYD: CPU per tråd (lydtråden og ev. konvolver-tråder) i meny, løp (8 biler), pause og meny etter løp.
# env Q=medium|lav|høy, SEC=sekunder per vindu, WIN=vinduer per fase (min og median – maskinen deles med andre prosesser)
import os,sys,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import ytelse_cpu
def audio_ms(d,sec):
    a=0;det={}
    for k,v in d.items():
        if k[0]!='renderer':continue
        nm=k[1]
        if nm.startswith('Audio') or 'onvol' in nm or 'Reverb' in nm or 'audio' in nm.lower() or nm.startswith('WebAudio') or nm.startswith('HRTF'):
            a+=v;det[nm]=round(det.get(nm,0)+v/sec/10,1)
    return round(a/sec/10,1),det   # prosent av én kjerne
async def phase(pg,label,sec,n=int(os.environ.get('WIN','3'))):
    ps=[]
    for i in range(n):
        c0=ytelse_cpu.snap();await pg.wait_for_timeout(int(sec*1000));c1=ytelse_cpu.snap()
        p,det=audio_ms(ytelse_cpu.diff(c0,c1),sec);ps.append(p)
    ps.sort();print(f'[{label}] lydtråd min {ps[0]} %  median {ps[len(ps)//2]} % av én kjerne ({n} vinduer à {sec} s)',flush=True)
    return ps[0]
async def run(pg):
    q=os.environ.get('Q','medium');sec=float(os.environ.get('SEC','4'))
    await pg.wait_for_timeout(800);await pg.touchscreen.tap(195,300);await pg.wait_for_timeout(1500)
    await pg.evaluate(f"W.render&&W.render.setQuality('{q}')")
    await phase(pg,'meny',sec)
    await pg.evaluate("W.raceUI.startRace({t:W.raceUI.TRACKS[0].id,type:'bane',laps:3,opp:7,time:'dag',quick:true})")
    await pg.wait_for_timeout(5500)
    await pg.evaluate("(()=>{const v=W.player.veh;v.driver='ai';if(v.racer)v.racer.aiOn=true})()")
    await pg.wait_for_timeout(1000)
    await phase(pg,'løp 8 biler',sec)
    await pg.keyboard.press('Escape');await pg.wait_for_timeout(600)
    await phase(pg,'pause',sec)
    await pg.keyboard.press('Escape');await pg.wait_for_timeout(600)
    await phase(pg,'løp igjen',sec)
