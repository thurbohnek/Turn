# FIKS3-LØP: sprintmål (P1-A). 6 sprinter (Storby, Villaveien, Fem broer × pek/knapp-bot) i hurtigsimulering.
# Logger vrak (alle, og etter første målgang), krasj etter egen målgang per bil, spillerens hp ved målgang og 6 s etter resultatet,
# største nedbremsing etter mål (m/s²) og hvor bilene sto stille (meter før linjeslutt).
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
HOOK = """(()=>{window.__sp={ev:[],fin:{},dec:{},hpF:{}};const oe=W.event;W.event=function(t,x,y,r,o){try{const v=o&&(o.veh||o.ent);const nm=v&&v.racer?(v.racer.player?'DU':v.racer.name):null;
 if(t==='finish'&&nm){__sp.fin[nm]=W.race.raceT;__sp.hpF[nm]=Math.round(v.hp)}
 if(t==='wrecked'||(t==='crash'&&o&&o.imp>3000&&nm&&__sp.fin[nm]!=null)||t==='respawn'){__sp.ev.push({t,rt:+W.race.raceT.toFixed(2),who:nm||'?',imp:o&&o.imp?Math.round(o.imp):null,after:nm&&__sp.fin[nm]!=null,anyFin:Object.keys(__sp.fin).length>0})}}catch(e){}return oe.apply(this,arguments)};
 window.__spStep=function(){for(const r of W.race.racers){if(!r.finished||!r.veh||!r.veh.body)continue;const nm=r.player?'DU':r.name,s=r.veh.speed(),d=__sp.dec[nm]||(__sp.dec[nm]={last:s,max:0,stop:null,hpMin:1e9});
  d.max=Math.max(d.max,(d.last-s)*30);d.last=s;d.hpMin=Math.min(d.hpMin,Math.round(r.veh.hp));if(s<.6&&d.stop==null){const L=W.track.line;d.stop=Math.round(L[L.length-1].s-r.s)}}}})()"""
async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(600)
    await pg.evaluate(HOOK)
    tot = {'vrak': 0, 'vrak_etter_mål': 0, 'krasj_etter_mål': 0, 'hp_tap_spiller': 0}
    for tid in os.environ.get('TR', 'storby,villa,femBroer').split(','):
        for mode in os.environ.get('BOTS', 'pek,knapp').split(','):
            await pg.evaluate("__sp.ev=[];__sp.fin={};__sp.dec={};__sp.hpF={}")
            await pg.evaluate(f"W.raceUI.startRace({{t:'{tid}',type:'sprint',opp:5,time:'dag',quick:true}})")
            await pg.evaluate(f"QA.startBot('{mode}',{{noise:1.0,aggr:2}})")
            t0 = time.time()
            while time.time() - t0 < 240:
                await pg.evaluate("(()=>{for(let i=0;i<60;i++){E.rt+=1/30;if(QA.bot)QA.botStep();GAME.update((1/30)*E.ts,1/30);__spStep()}})()")
                s = await J(pg, "[W.race.state,W.raceUI.scr]")
                if s[1] in ('results', 'podium') or s[0] == 'done': break
            for _ in range(6): await pg.evaluate("(()=>{for(let i=0;i<30;i++){E.rt+=1/30;GAME.update((1/30)*E.ts,1/30);__spStep()}})()")
            ev = await J(pg, "__sp.ev"); dec = await J(pg, "__sp.dec"); hpF = await J(pg, "__sp.hpF")
            hp = await J(pg, "W.race.racers.map(r=>[r.player?'DU':r.name,r.veh?Math.round(r.veh.hp):null,r.finished,r.place])")
            wr = [e for e in ev if e['t'] == 'wrecked']; wa = [e for e in wr if e['anyFin']]; ca = [e for e in ev if e['t'] == 'crash' and e['after']]
            du = [h for h in hp if h[0] == 'DU'][0]; loss = (hpF.get('DU', du[1]) or 0) - (du[1] or 0)
            tot['vrak'] += len(wr); tot['vrak_etter_mål'] += len(wa); tot['krasj_etter_mål'] += len(ca); tot['hp_tap_spiller'] += max(0, loss)
            log(json.dumps({'bane': tid, 'bot': mode, 'utkjøring_m': await J(pg, "W.track.runout||0"), 'vrak': len(wr), 'vrak_etter_første_mål': len(wa), 'krasj_etter_egen_mål': len(ca), 'respawn': sum(1 for e in ev if e['t']=='respawn'),
                            'spiller_hp_mål': hpF.get('DU'), 'spiller_hp_slutt': du[1], 'spiller_plass': du[3],
                            'maks_nedbremsing': {k: round(v['max'], 1) for k, v in dec.items()}, 'stopp_m_før_slutt': {k: v['stop'] for k, v in dec.items()}, 'hp_min_etter_mål': {k: v['hpMin'] for k, v in dec.items()}, 'eks': (wr + ca)[:4]}, ensure_ascii=False))
            await pg.evaluate("QA.stopBot();W.raceUI.leaveRace()"); await sim(pg, 5)
    log('SUM', json.dumps(tot, ensure_ascii=False), 'feil', await J(pg, "QA.errs"))
    open('shots/fiks3_lop_sprint_' + os.environ.get('TAG', 'etter') + '.txt', 'w').write('\n'.join(LOG))
