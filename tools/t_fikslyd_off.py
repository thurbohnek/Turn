# FIKS-LYD: OfflineAudioContext-nivåer for nye lyder (launch control, perfekt start, målgang, fanfare) og regresjon for motorer/musikk/pause.
import json
exec(open('/home/claude/turn/tools/t_lyd_a.py').read().split('async def run')[0])
async def run(pg):
    await pg.wait_for_timeout(600);await pg.touchscreen.tap(195,300);await pg.wait_for_timeout(800)
    L=[dict(scenario='launch',type=t,sec=5) for t in ['v8','i4turbo','rotary']]+[dict(scenario='perfect',sec=2),dict(scenario='finish',pos=1,sec=5),dict(scenario='finish',pos=3,sec=5),dict(scenario='finish',pos=6,sec=3),dict(scenario='fanfare',sec=4),
       dict(scenario='engine',type='v8',sec=4),dict(scenario='engine',type='diesel',sec=4),dict(scenario='music',theme='løp',I=1,sec=6),dict(scenario='music',theme='meny',I=.4,sec=6),dict(scenario='race',ai=5,type='v8',sec=6),dict(scenario='cheer',sec=3),dict(scenario='countdown',sec=3)]
    for o in L:
        r=await pg.evaluate(AN,o);print(json.dumps({k:o[k] for k in o if k!='sec'},ensure_ascii=False),'->',json.dumps({k:r[k] for k in ['peak','rmsDb','clip','centroid','bands']}))
    # pause midt i løp: nivå før/under/etter (1 s vinduer)
    r=await pg.evaluate("""async()=>{const r=await W.sfx._offline({scenario:'pause',type:'v8',sec:5,at:1.5,resume:3.2});const L=r.buf.getChannelData(0),sr=r.buf.sampleRate;const w=(a,b)=>{let s=0;for(let i=Math.floor(a*sr);i<b*sr;i++)s+=L[i]*L[i];return +(10*Math.log10(s/((b-a)*sr)+1e-12)).toFixed(1)};return {før:w(.5,1.5),'pause 0-0,15 s':w(1.5,1.65),'pause 0,3-1,7 s':w(1.8,3.2),'videre 0-0,3 s':w(3.2,3.5),'videre 0,8-1,8 s':w(4,5)}}""")
    print('pause-scenario (dB RMS):',json.dumps(r,ensure_ascii=False))
