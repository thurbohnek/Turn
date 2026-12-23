# FIKS3-BIL: feltbalanse og AI-stabilitet i mange simulerte hurtigløp (hurtigsimulering, 30 Hz).
# Stokker startrekkefølgen selv (alle biler, også spilleren) hvis F_SHUF=1.
# Rapporterer per løp: vinnerbil/fører/startplass, spillerens plass, AI-utspinn (som QA-3: vinkel mellom bil og fart > 60° over 25 km/t),
# AI-tilbakestillinger (respawn/reset), bil-mot-bil-krasj, og samlet vinnerfordeling.
# Env: F_N (runder over banene), F_TR (baner, komma; standard alle bane/sprint), F_BOT pek|knapp, F_CAR (spire), F_UP (nivå 0..3 på alt),
#      F_CLS (klasse for feltet, f.eks. B), F_SHUF (1), F_LAPS (2), F_TAG, F_PHYS=1 (mål fysikktid per steg)
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
N = int(os.environ.get('F_N', '1'))
TR = [t for t in os.environ.get('F_TR', '').split(',') if t]
BOT = os.environ.get('F_BOT', 'knapp')
CAR = os.environ.get('F_CAR', 'spire')
UP = int(os.environ.get('F_UP', '0'))
CLS = os.environ.get('F_CLS', '')
SHUF = os.environ.get('F_SHUF', '1') == '1'
LAPS = int(os.environ.get('F_LAPS', '2'))
TAG = os.environ.get('F_TAG', 'x')
AGGR = os.environ.get('AGGR', '1')

HOOK = """(()=>{window.F3={ccL:[],why:[],spinW:[],spin:{},spinOn:{},resp:{},cc:0,ccP:0,phys:[],n:0};
 if(!window.__f3h){window.__f3h=1;const oe=W.event;W.event=function(t,x,y,r,o){try{const RS=W.race;
  if(t==='respawn'&&o&&o.veh&&o.veh.racer&&!o.veh.racer.player&&RS.state==='race'&&!(o.veh._lr&&o.veh._lr.finished)){const n=o.veh.racer.name;F3.resp[n]=(F3.resp[n]||0)+1;const v=o.veh;F3.why.push([v.car.id,+RS.raceT.toFixed(1),Math.round(v.x),Math.round(v.y),v.wrecked?'vrak':v.inWater?'vann':(v.racer.offT>3?'utenfor':v.racer.stuckN>=3?'fast':'race.js'),Math.round(v.hp),v._f3c||null,+(v.racer.oc||0).toFixed(1)])}
  if(t==='crash'&&o&&o.ent&&o.ent.racer){o.ent._f3c=[+RS.raceT.toFixed(1),o.other?(o.other.kind||'')+'/'+(o.other.type||o.other.bk||(o.other.racer?(o.other.racer.player?'DU':'ai'):'')):'?',Math.round(o.imp||0)]}
  if(t==='crash'&&o&&o.ent&&o.ent.racer&&o.other&&o.other.racer&&RS.state==='race'){F3.cc++;if(o.ent===W.player.veh||o.other===W.player.veh)F3.ccP++;else if(F3.ccL.length<40)F3.ccL.push([+RS.raceT.toFixed(1),Math.round(x),Math.round(y),Math.round(o.imp||0),Math.round(o.ent.speed()*3.6)])}}catch(e){}return oe.apply(this,arguments)}}
 window.F3step=function(){const RS=W.race;if(RS.state!=='race')return;F3.n++;
  for(const r of RS.racers){if(r.player||r.finished||r.out||!r.veh||!r.veh.body)continue;const v=r.veh,nm=r.name,lv=v.body.getLinearVelocity(),sp=Math.hypot(lv.x,lv.y);
   const ang=Math.abs(E.angDiff(v.a,Math.atan2(lv.y,lv.x)));const on=sp>7&&ang>1.05&&ang<2.6;if(on&&!F3.spinOn[nm]){F3.spin[nm]=(F3.spin[nm]||0)+1;const L=W.track.line;let ch=false;F3.spinW.push([v.car.id,+RS.raceT.toFixed(1),Math.round(v.x),Math.round(v.y),W.t-(v.hitT||-9)<1.5?'treff':'egen',Math.round(sp)])}F3.spinOn[nm]=on}}})()"""
SHUFFLE = """(()=>{const RS=W.race,T=W.track,rs=RS.racers;const slots=rs.map(r=>r.startSlot);for(let i=slots.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[slots[i],slots[j]]=[slots[j],slots[i]]}
 rs.forEach((r,k)=>{const g=T.grid[slots[k]],v=r.veh;r.startSlot=slots[k];r.pos=slots[k]+1;r.lane=(slots[k]%2?1:-1)*1.2;v.body.setPosition(PL.Vec2(g.x,g.y));v.body.setAngle(g.a);v.body.setLinearVelocity(PL.Vec2(0,0));v.body.setAngularVelocity(0);v.x=g.x;v.y=g.y;v.a=g.a;
  if(v.racer){v.racer.idx=-1;v.racer.relocate=true;v.racer.first=true}})})()"""

async def run(pg):
    await pg.wait_for_timeout(1000); await inject(pg)
    for _ in range(10):
        await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(300)
        if await scr(pg) == 'main': break
    await pg.evaluate(f"(()=>{{const S=W.raceUI.save;const u={UP},up={{motor:u,turbo:u,nitro:u,dekk:u,fjaering:u,vekt:u}};S.owned['{CAR}']={{up,col:'#3dd6ff'}};S.car='{CAR}';S.unlocked={{C:true,B:true,A:true,S:true}}}})()")
    if os.environ.get('F_PHYS') == '1':
        await pg.evaluate("(()=>{if(window.__f3p)return;window.__f3p=1;const M=W.mods.filter(m=>m.name==='vehicles'||m.name==='racers');for(const m of M){const u=m.update;m.update=function(dt){const t0=performance.now();const r=u.call(this,dt);(window.F3P=window.F3P||{})[m.name]=((F3P[m.name]||0)+performance.now()-t0);F3P.n=(F3P.n||0)+(m.name==='racers'?1:0);return r}}})()")
    ids = await J(pg, "W.raceUI.TRACKS.map(t=>[t.id,t.type])")
    ids = [t for t in ids if t[1] != 'drift' and (not TR or t[0] in TR)]
    out = []; wins = {}; winsD = {}; places = {}; t00 = time.time()
    for rep in range(N):
        for tid, ttype in ids:
            typ = 'sprint' if ttype == 'sprint' else 'bane'
            laps = 1 if typ == 'sprint' else LAPS
            cls = f",cls:'{CLS}'" if CLS else ''
            await pg.evaluate(f"W.raceUI.startRace({{t:'{tid}',type:'{typ}',laps:{laps},opp:5,time:'dag',quick:true{cls}}})")
            if SHUF: await pg.evaluate(SHUFFLE)
            await pg.evaluate(HOOK)
            if os.environ.get('F_EVAL'): await pg.evaluate(os.environ['F_EVAL'])
            await pg.evaluate(f"QA.startBot('{BOT}',{{noise:1.2,aggr:{AGGR}}})")
            t0 = time.time()
            while time.time() - t0 < 200:
                await pg.evaluate("(()=>{for(let i=0;i<150;i++){E.rt+=1/30;if(QA.bot)QA.botStep();GAME.update((1/30)*E.ts,1/30);if(i%3==0)F3step()}})()")
                if await J(pg, "W.race.racers.every(r=>r.finished||r.out)||W.race.state==='done'||W.raceUI.scr==='results'||W.raceUI.scr==='podium'"): break
            r = await J(pg, """(()=>{const RS=W.race;const ord=RS.racers.slice().sort((a,b)=>(a.finished?a.time:1e9+(-(a.lap||0)*1e4-(a.prog||0)))-(b.finished?b.time:1e9+(-(b.lap||0)*1e4-(b.prog||0))));
              return ord.map(r=>({car:r.car.id,lv:(r.up&&r.up.motor)||0,pl:!!r.player,n:r.name.split(' ')[0],slot:r.startSlot,time:r.time!=null?+r.time.toFixed(2):null,skill:+(r.veh&&r.veh.racer?r.veh.racer.skill:0).toFixed(2),style:r.veh&&r.veh.racer?r.veh.racer.style:'',eq:r.veh&&r.veh.racer&&r.veh.racer.eq?+r.veh.racer.eq.s.toFixed(3):null}))})()""")
            f3 = await J(pg, "F3")
            await pg.evaluate("QA.stopBot();W.raceUI.leaveRace&&W.raceUI.leaveRace()"); await sim(pg, 5)
            w = r[0]; key = 'DU' if w['pl'] else w['car']; wins[key] = wins.get(key, 0) + 1
            if not w['pl']: winsD[w['n']] = winsD.get(w['n'], 0) + 1
            pp = [i+1 for i, x in enumerate(r) if x['pl']][0]; places[pp] = places.get(pp, 0) + 1
            pt = [x['time'] for x in r if x['pl']][0]
            gap = round(pt - w['time'], 2) if pt and w['time'] and not w['pl'] else 0
            ns = sum(f3['spin'].values()); nr = sum(f3['resp'].values())
            line = {'bane': tid, 'vinner': key, 'vslot': w['slot'], 'vfører': w['n'], 'du': pp, 'du_slot': [x['slot'] for x in r if x['pl']][0], 'gap_s': gap,
                    'utspinn': ns, 'reset': nr, 'hvorfor_reset': f3['why'], 'spinn_hvor': f3['spinW'], 'spinn_per': f3['spin'], 'reset_per': f3['resp'], 'bil_krasj': f3['cc'], 'ai_ai_krasj': f3['ccL'], 'bil_krasj_du': f3['ccP'],
                    'rekke': [(x['car'], x['lv'], x['slot'], 'DU' if x['pl'] else x['n'], x['style'], x['skill'], x['eq'], x['time']) for x in r]}
            log(json.dumps(line, ensure_ascii=False)); out.append(line)
    n = len(out)
    log('VINNERE (bil)', dict(sorted(wins.items(), key=lambda z: -z[1])), 'av', n)
    log('VINNERE (fører)', dict(sorted(winsD.items(), key=lambda z: -z[1])))
    log('SPILLERENS PLASSER', dict(sorted(places.items())), 'pall', sum(v for p, v in places.items() if p <= 3), '/', n, 'snitt', round(sum(p*v for p, v in places.items())/max(n, 1), 2))
    log('AI utspinn per løp', round(sum(l['utspinn'] for l in out)/max(n, 1), 2), 'reset per løp', round(sum(l['reset'] for l in out)/max(n, 1), 2), 'bil-bil krasj per løp', round(sum(l['bil_krasj'] for l in out)/max(n, 1), 2))
    pb = {}
    for l in out:
        b = pb.setdefault(l['bane'], [0, 0, 0]); b[0] += 1; b[1] += l['utspinn']; b[2] += l['reset']
    log('per bane (n, utspinn/løp, reset/løp)', {k: (v[0], round(v[1]/v[0], 2), round(v[2]/v[0], 2)) for k, v in pb.items()})
    carpos = {}
    for l in out:
        for i, x in enumerate(l['rekke']):
            if x[3] != 'DU': carpos.setdefault(x[0], []).append(i+1)
    log('AI snittplass per bil', {c: (round(sum(v)/len(v), 2), len(v)) for c, v in carpos.items()})
    slotw = {}
    for l in out: slotw[l['vslot']] = slotw.get(l['vslot'], 0) + 1
    log('vinnerens startplass', dict(sorted(slotw.items())))
    if os.environ.get('F_PHYS') == '1':
        p = await J(pg, "window.F3P||{}"); log('fysikk ms/steg', {k: round(v/max(p.get('n', 1), 1), 3) for k, v in p.items() if k != 'n'})
    log('sim-tid', round(time.time() - t00), 's')
    open(f'shots/fiks3_bil_field_{TAG}.json', 'w').write(json.dumps(out, ensure_ascii=False, indent=1))
