# QA-3: fartsfølelse i sanntid. Skjermbildeserie per bane (shots/qa3_<TAG>_<bane>_NN.png) i fart, framoverblikk (m og s
# i HUD-fritt felt), bilens størrelse i px, zoom, fartseffekt-tilstand, svingvarsel i HUD, navneskilt, fps.
# Bruk: test.py out/qa3.html tools/t_qa3_feel.py 390 780   (env TAG=p|l, QA_TRACKS, N=antall bilder, GAP ms, WARM ms, NITRO=1 knapp-bot)
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
TAG = os.environ.get('TAG', 'p')
N = int(os.environ.get('N', '10')); GAP = int(os.environ.get('GAP', '500')); WARM = int(os.environ.get('WARM', '5000'))
LOOK = """(()=>{const v=W.player.veh,RS=W.race;if(!v||!v.body)return null;const z=W.cam.z,lv=v.body.getLinearVelocity(),sp=Math.hypot(lv.x,lv.y);
 const sx=(v.x-W.cam.x)*z+E.W/2,sy=(v.y-W.cam.y)*z+E.H/2;const S=W.camDirector.safe||{t:0,b:0,l:0,r:0};
 let ux=Math.cos(v.a),uy=Math.sin(v.a);if(sp>2){ux=lv.x/sp;uy=lv.y/sp}
 const ray=(x0,y0,x1,y1)=>{let t=1e9;if(ux>1e-6)t=Math.min(t,(x1-sx)/ux);if(ux<-1e-6)t=Math.min(t,(x0-sx)/ux);if(uy>1e-6)t=Math.min(t,(y1-sy)/uy);if(uy<-1e-6)t=Math.min(t,(y0-sy)/uy);return Math.max(0,t)};
 const pxSafe=ray(S.l,S.t,E.W-S.r,E.H-S.b);const warn=(QA.lastTxt||[]).filter(t=>/^\\d+ m$/.test(t.s)).map(t=>t.s+'@'+t.a.toFixed(2));
 const tags=(QA.lastTxt||[]).filter(t=>t.y>S.t&&t.y<E.H-S.b&&t.a>.05&&/[A-ZÆØÅ][a-zæøå]+/.test(t.s)&&t.h<14).length;
 const ss=W.render&&W.render.speedState?W.render.speedState():null;
 return{t:+RS.raceT.toFixed(1),kmh:Math.round(sp*3.6),z:+z.toFixed(2),carpx:Math.round((v.car&&v.car.len||4.2)*z),scr:[Math.round(sx),Math.round(sy)],
  fwd_m:Math.round(pxSafe/z),fwd_s:sp>3?+((pxSafe/z)/sp).toFixed(2):null,view:[Math.round(E.W/z),Math.round(E.H/z)],nitro:!!v.nitroOn,tank:+(v.nitro||0).toFixed(2),
  sx:+(E.sx||0).toFixed(1),sy:+(E.sy||0).toFixed(1),warn,tags,ss,pos:(RS.racers.find(r=>r.player)||{}).pos,q:W.render&&W.render.quality}})()"""

async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    vw = await pg.evaluate("E.W"); vh = await pg.evaluate("E.H")
    for _ in range(10):
        await pg.touchscreen.tap(vw/2, vh*.4); await pg.wait_for_timeout(300)
        if await scr(pg) == 'main': break
    await pg.evaluate("QA.wrapSfx()")
    mode = 'knapp' if os.environ.get('NITRO') else 'pek'
    for tid in os.environ.get('QA_TRACKS', 'kaia,sentrum,ring,broer,femBroer,villa,stal,skog,storby').split(','):
        typ = 'sprint' if tid == 'femBroer' else 'bane'
        await pg.evaluate(f"W.raceUI.startRace({{t:'{tid}',type:'{typ}',laps:1,opp:5,time:'{os.environ.get('TIME','dag')}',quick:true}})")
        await pg.evaluate(f"QA.startBot('{mode}',{{noise:.8}});QA.ft=[];QA.ev={{}};QA.slow=[]")
        t0 = time.time()
        while time.time() - t0 < 15 and await pg.evaluate("W.race.state") != 'race': await pg.wait_for_timeout(50)
        await pg.wait_for_timeout(WARM)
        rows = []
        for k in range(N):
            rows.append(await J(pg, LOOK))
            await pg.screenshot(path=f'shots/qa3_{TAG}_{tid}_{k:02d}.png')
            await pg.wait_for_timeout(GAP)
        allL = []; t0 = time.time()
        while time.time() - t0 < float(os.environ.get('REST', '25')):
            L = await J(pg, LOOK)
            if L and await pg.evaluate("W.race.state") == 'race': allL.append(L)
            else: break
            await pg.wait_for_timeout(300)
        for L in rows: log(TAG, tid, json.dumps(L, ensure_ascii=False))
        A = [x for x in rows + allL if x]
        fast = [x for x in A if x['kmh'] > 150]
        def med(a): a = sorted(a); return a[len(a)//2] if a else None
        log(f'[{TAG} {tid}] n={len(A)} km/t median {med([x["kmh"] for x in A])}; framoverblikk median {med([x["fwd_s"] for x in A if x["fwd_s"]])} s; >150 km/t: n={len(fast)} {med([x["fwd_m"] for x in fast])} m / {med([x["fwd_s"] for x in fast])} s, min {min([x["fwd_s"] for x in fast]) if fast else None} s; '
            f'bil px median {med([x["carpx"] for x in A])} (>150: {med([x["carpx"] for x in fast])}, min {min([x["carpx"] for x in A]) if A else None}); zoom {med([x["z"] for x in A])}; navneskilt i feltet median {med([x["tags"] for x in A])}; '
            f'svingvarsel synlig {sum(1 for x in A if x["warn"])}/{len(A)}')
        log(f'[{TAG} {tid}] fps', await J(pg, "QA.ftStats(3000)"), 'slowmo', await J(pg, "(QA.slow||[])"), 'ev', await J(pg, "QA.ev"), 'QA-feil', await J(pg, "QA.errs"))
        await pg.evaluate("QA.stopBot();W.raceUI.leaveRace()"); await pg.wait_for_timeout(700)
    open(f'shots/qa3_feel_{TAG}_log.txt', 'w').write('\n'.join(LOG))
