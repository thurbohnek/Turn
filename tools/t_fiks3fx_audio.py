# QA-3: kopi av t_fiks2fx_audio.py med egne filnavn (shots/fiks3fx_audio_*).
# FIKS2-FX (kopi av QA-2s t_qa2_audio.py, utvidet): lyd i løp. Nivå per buss (motor, verden, musikk, ui, ut) hvert 0,25 s i et helt løp med pek-bot (sanntid),
# musikk-ducking (musDuck.gain, duckT), andel tid musikken er dukket, W.sfx-kall per type med argumenter. Også pause og meny.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
M = """(()=>{const S=W.sfx._S(),ac=S.ac;if(!window.__A){window.__A={};for(const [k,n] of [['motor',S.engGate],['verden',S.wLP],['musikk',S.musG],['ui',S.bus.ui],['ut',S.out||S.pre]]){const a=ac.createAnalyser();a.fftSize=2048;a.smoothingTimeConstant=+(window.__SM==null?.8:window.__SM);n.connect(a);__A[k]=a}}
 const r={};for(const k in __A){const a=__A[k],b=new Float32Array(a.fftSize);a.getFloatTimeDomainData(b);let s=0;for(const x of b)s+=x*x;r[k]=+(10*Math.log10(s/b.length+1e-12)).toFixed(1)}
 {const a=__A.motor,f=new Float32Array(a.frequencyBinCount);a.getFloatFrequencyData(f);const bw=ac.sampleRate/a.fftSize;let s=0;for(let i=1;i*bw<150;i++)s+=Math.pow(10,f[i]/10);r.bass=+(10*Math.log10(s+1e-12)).toFixed(1)}r.nit=!!(W.player.veh&&W.player.veh.nitroOn);r.passN=S.passN||0;r.duckN=S.duckN||0;r.duck=+S.musDuck.gain.value.toFixed(2);r.duckT=+S.duckT.toFixed(2);r.musG=+S.musG.gain.value.toFixed(2);r.scene=W.sfx.scene;r.I=W.sfx.music&&W.sfx.music.intensity!=null?W.sfx.music.intensity:null;
 const v=W.player.veh;r.kmh=v&&v.body?Math.round(v.speed()*3.6):0;r.st=W.race&&W.race.state;return r})()"""

async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.evaluate("window.__SM=%s" % os.environ.get('SM', '0.8'))
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(1500); await pg.evaluate("QA.wrapSfx();QA.sfx={};QA.sfxArgs={}")
    menu = []
    for i in range(8): menu.append(await J(pg, M)); await pg.wait_for_timeout(250)
    log('[meny]', {k: max(r[k] for r in menu) for k in ['motor', 'verden', 'musikk', 'ui', 'ut']})
    tid = os.environ.get('QA_T', 'sentrum'); NOISE = os.environ.get('NOISE', '1.2')
    await pg.evaluate(f"W.raceUI.startRace({{t:'{tid}',type:'bane',laps:1,opp:5,time:'dag',quick:true}})")
    await pg.evaluate("QA.startBot('pek',{noise:"+NOISE+"});QA.sfx={};QA.sfxArgs={}")
    rows = []; t0 = time.time()
    while time.time() - t0 < 140:
        r = await J(pg, M); rows.append(r)
        ph = (time.time() - t0) % 9
        await pg.evaluate("QA.key('ShiftLeft',%s)" % ('true' if 6 < ph < 8.5 else 'false'))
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
    for lo, hi in [(0, 60), (60, 100), (100, 130), (130, 160), (160, 400)]:
        b = [r for r in race if lo <= r['kmh'] < hi]
        if b: log(f'[fart {lo}-{hi} km/t] n={len(b)} verden median', sorted(r['verden'] for r in b)[len(b)//2], 'motor', sorted(r['motor'] for r in b)[len(b)//2], 'musikk', sorted(r['musikk'] for r in b)[len(b)//2])
    nn = [r for r in race if r['nit']]; nf = [r for r in race if not r['nit'] and r['kmh'] > 80]
    if nn and nf: log('[nitro] motor-bass <150 Hz median med/uten nitro', sorted(r['bass'] for r in nn)[len(nn)//2], sorted(r['bass'] for r in nf)[len(nf)//2], 'motor', sorted(r['motor'] for r in nn)[len(nn)//2], sorted(r['motor'] for r in nf)[len(nf)//2])
    # nitro per støt: gjennomsnitt av prøvene ≥ 0,5 s inn i støtet mot prøvene 1–3 s før støtet (samme fartsområde)
    st=[];i=0
    while i < len(race):
        if race[i]['nit'] and (i==0 or not race[i-1]['nit']):
            j=i
            while j < len(race) and race[j]['nit']: j+=1
            inn=race[i+2:j]; ut=[r for r in race[max(0,i-12):max(0,i-4)] if not r['nit']]
            if inn and ut: st.append((round(sum(r['bass'] for r in inn)/len(inn)-sum(r['bass'] for r in ut)/len(ut),1), round(sum(r['motor'] for r in inn)/len(inn)-sum(r['motor'] for r in ut)/len(ut),1), round(sum(r['ut'] for r in inn)/len(inn)-sum(r['ut'] for r in ut)/len(ut),1)))
            i=j
        else: i+=1
    if st: log('[nitro per støt] (bass, motor, ut) dB mot 1–3 s før', st, 'median bass', sorted(x[0] for x in st)[len(st)//2], 'motor', sorted(x[1] for x in st)[len(st)//2])
    log('[løp] passeringssus', race[-1]['passN'], 'duckinger', race[-1]['duckN'], 'løpstid s', round(len(race)*.27))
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
    open(f'shots/fiks3fx_audio_{os.environ.get("TAG","x")}_{tid}.json', 'w').write(json.dumps(rows))
    open(f'shots/fiks3fx_audio_log_{os.environ.get("TAG","x")}_{tid}.txt', 'w').write('\n'.join(LOG))
