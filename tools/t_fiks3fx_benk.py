# FIKS3-FX (kopi av t_qa3_benk.py, eget skjermbilde): lyttebenken (out/lydbenk.html fra tools/build_lydbenk.py). Trykker alle knapper, måler toppnivå og nitro-bass, skjermbilde.
# Bruk: python3 tools/test.py out/lydbenk.html tools/t_qa3_benk.py 1100 900
import json
LVL = '(()=>{const a=W.sfx.analyser();const d=new Float32Array(a.fftSize);a.getFloatTimeDomainData(d);let m=0,s=0;for(const x of d){m=Math.max(m,Math.abs(x));s+=x*x}return [+m.toFixed(3),+(10*Math.log10(s/d.length+1e-12)).toFixed(1)]})()'
BASS = '(()=>{const a=W.sfx.analyser(),ac=W.sfx._S().ac;const f=new Float32Array(a.frequencyBinCount);a.getFloatFrequencyData(f);const bw=ac.sampleRate/a.fftSize;let s=0;for(let i=1;i*bw<150;i++)s+=Math.pow(10,f[i]/10);return +(10*Math.log10(s+1e-12)).toFixed(1)})()'
async def run(pg):
    await pg.mouse.click(400, 300); await pg.wait_for_timeout(500)
    out = {}
    async def m(k, w):
        await pg.wait_for_timeout(w); out[k] = await pg.evaluate(LVL)
    await pg.click('#drive'); await m('akselerer', 2500)
    out['bass_uten_nitro'] = await pg.evaluate(BASS)
    await pg.click('#nitro'); await m('nitro', 700); out['bass_nitro'] = await pg.evaluate(BASS)
    await pg.wait_for_timeout(1500)
    await pg.click('#lift'); await m('slipp', 600)
    for b in await pg.query_selector_all('#types button'):
        t = await b.get_attribute('data-t'); await b.click(); await pg.click('#drive'); await m('motor_' + str(t), 1200)
    await pg.click('#lift'); await pg.wait_for_timeout(1200)
    await pg.click('#pass'); await m('forbikjøring', 1500)
    for sel in ['#whoosh', '#passr', '#nitroH', '#cheer', '#fw', '#cd']:
        h = await pg.query_selector(sel)
        if h:
            try: await h.click(); await m(sel, 900)
            except Exception as e: out[sel] = 'feil ' + str(e)[:60]
        else: out[sel] = 'mangler'
    for b in await pg.query_selector_all('#crash button'): await b.click(); await pg.wait_for_timeout(200)
    await m('krasj', 100)
    for b in await pg.query_selector_all('#themes button'):
        t = await b.get_attribute('data-m'); await b.click(); await m('musikk_' + str(t), 1500)
    for b in await pg.query_selector_all('#ui button'): await b.click()
    await m('ui', 400)
    await pg.screenshot(path='/home/claude/turn/shots/fiks3_fx_lydbenk.png', full_page=True)
    print(json.dumps(out, ensure_ascii=False))
    print('knapper uten handling?', await pg.evaluate("[...document.querySelectorAll('button')].length"))
