# QA-2: lyd i løp. Nivå per buss (motor, verden, musikk, ui, ut) hvert 0,25 s i et helt løp med pek-bot (sanntid),
# musikk-ducking (musDuck.gain, duckT), andel tid musikken er dukket, W.sfx-kall per type med argumenter. Også pause og meny.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
M = """(()=>{const S=W.sfx._S(),ac=S.ac;if(!window.__A){window.__A={};for(const [k,n] of [['motor',S.engGate],['verden',S.wLP],['musikk',S.musG],['ui',S.bus.ui],['ut',S.out||S.pre]]){const a=ac.createAnalyser();a.fftSize=2048;n.connect(a);__A[k]=a}}
 const r={};for(const k in __A){const a=__A[k],b=new Float32Array(a.fftSize);a.getFloatTimeDomainData(b);let s=0;for(const x of b)s+=x*x;r[k]=+(10*Math.log10(s/b.length+1e-12)).toFixed(1)}
 r.duck=+S.musDuck.gain.value.toFixed(2);r.duckT=+S.duckT.toFixed(2);r.musG=+S.musG.gain.value.toFixed(2);r.scene=W.sfx.scene;r.I=W.sfx.music&&W.sfx.music.intensity!=null?W.sfx.music.intensity:null;
 const v=W.player.veh;r.kmh=v&&v.body?Math.round(v.speed()*3.6):0;r.st=W.race&&W.race.state;return r})()"""

async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(1500); await pg.evaluate("QA.wrapSfx();QA.sfx={};QA.sfxArgs={}")
    menu = []
    for i in range(8): menu.append(await J(pg, M)); await pg.wait_for_timeout(250)
    log('[meny]', {k: max(r[k] for r in menu) for k in ['motor', 'verden', 'musikk', 'ui', 'ut']})
    tid = os.environ.get('QA_T', 'sentrum')
    await pg.evaluate(f"W.raceUI.startRace({{t:'{tid}',type:'bane',laps:1,opp:5,time:'dag',quick:true}})")
    await pg.evaluate("QA.startBot('pek',{noise:1.2});QA.sfx={};QA.sfxArgs={}")
    rows = []; t0 = time.time()
    while time.time() - t0 < 140:
        r = await J(pg, M); rows.append(r)
        if r['st'] in ('finish', 'done'): break
        await pg.wait_for_timeout(250)
    race = [r for r in rows if r['st'] == 'race']
    def stat(k):
        a = sorted(r[k] for r in race); return {'p10': a[len(a)//10], 'median': a[len(a)//2], 'p90': a[len(a)*9//10]}
    log('[løp] prøver', len(race))
    for k in ['motor', 'verden', 'musikk', 'ut', 'duck']: log(f'[løp] {k}', stat(k))
    log('[løp] andel tid musikk dukket (duck<0.5)', round(sum(1 for r in race if r['duck'] < .5)/len(race), 2), ' (duckT>0)', round(sum(1 for r in race if r['duckT'] > 0)/len(race), 2))
    log('[løp] andel tid musikk ≤ -40 dB', round(sum(1 for r in race if r['musikk'] <= -40)/len(race), 2), ' ≤ -30 dB', round(sum(1 for r in race if r['musikk'] <= -30)/len(race), 2))
    log('[løp] musikk minus motor (dB) median', sorted(r['musikk'] - r['motor'] for r in race)[len(race)//2])
    log('[løp] utdrag', race[::12][:15])
    sfx = await J(pg, "QA.sfx"); args = await J(pg, "QA.sfxArgs")
    dur = max(1, race[-1]['kmh'] and len(race) * .25 or 1)
    log('[løp] sfx-kall', sfx)
    log('[løp] sfx-kall per s', {k: round(v / (len(rows) * .27), 1) for k, v in sfx.items()})
    for k in ['crash', 'play', 'ui', 'music.play', 'sting', 'cheer', 'land', 'countdown', 'crowd', 'scrape', 'glass']:
        if k in args: log(f'[args] {k}', args[k])
    # målgang + resultat
    post = []
    for i in range(24): post.append(await J(pg, M)); await pg.wait_for_timeout(250)
    log('[målgang 0-6 s]', [(r['st'], r['musikk'], r['ui'], r['ut'], r['duck']) for r in post[::3]])
    await pg.evaluate("QA.stopBot()")
    log('QA-feil', await J(pg, "QA.errs"))
    open(f'shots/qa2_audio_{tid}.json', 'w').write(json.dumps(rows))
    open(f'shots/qa2_audio_log_{tid}.txt', 'w').write('\n'.join(LOG))
