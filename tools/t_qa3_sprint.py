# QA-3: sprint-målgang. Kjører sprintene (pek-bot) og logger hver 'wrecked'/'crash' med avstand til målpunktet (siste linjepunkt),
# tid relativt til egen målgang, og hp/fart for alle biler rundt målgang. Mistanke: betongsperringa 3 m etter mål knuser bilene.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
HOOK = """(()=>{window.__sp={ev:[]};const oe=W.event;W.event=function(t,x,y,r,o){try{if(t==='wrecked'||(t==='crash'&&o&&o.imp>4000)||t==='finish'){const L=W.track.line,e=L[L.length-1];const v=o&&(o.veh||o.ent);
 __sp.ev.push({t,rt:+W.race.raceT.toFixed(2),dEnd:+Math.hypot(x-e.x,y-e.y).toFixed(1),who:v&&v.racer?(v.racer.player?'DU':v.racer.name):(v&&v.kind)||'?',oth:o&&o.other?(o.other.kind||o.other.bk||'?')+'/'+(o.other.bk||o.other.mat||''):'',imp:o&&o.imp?Math.round(o.imp):null,kmh:v&&v.body?Math.round(v.speed()*3.6):null,hp:v&&v.hp!=null?Math.round(v.hp):null})}}catch(e){}return oe.apply(this,arguments)}})()"""
async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(600)
    await pg.evaluate(HOOK)
    for tid in ['storby', 'villa', 'femBroer']:
        for mode in ['pek', 'knapp']:
            await pg.evaluate("__sp.ev=[]")
            await pg.evaluate(f"W.raceUI.startRace({{t:'{tid}',type:'sprint',opp:5,time:'dag',quick:true}})")
            await pg.evaluate(f"QA.startBot('{mode}',{{noise:1.0,aggr:2}})")
            t0 = time.time()
            while time.time() - t0 < 200:
                await sim(pg, 60)
                s = await J(pg, "[W.race.state,W.raceUI.scr]")
                if s[1] in ('results', 'podium') or s[0] == 'done': break
            ev = await J(pg, "__sp.ev")
            fin = [e for e in ev if e['t'] == 'finish']; wr = [e for e in ev if e['t'] == 'wrecked']; cr = [e for e in ev if e['t'] == 'crash' and e['dEnd'] < 25]
            hp = await J(pg, "W.race.racers.map(r=>[r.player?'DU':r.name,r.veh?Math.round(r.veh.hp):null,r.finished])")
            log(json.dumps({'bane': tid, 'bot': mode, 'målganger': len(fin), 'vrak': len(wr), 'vrak_<25m_fra_mål': sum(1 for e in wr if e['dEnd'] < 25), 'krasj_<25m_fra_mål': len(cr),
                            'eks_vrak': wr[:4], 'eks_krasj': cr[:4], 'hp_slutt': hp}, ensure_ascii=False))
            await pg.evaluate("QA.stopBot();W.raceUI.leaveRace()"); await sim(pg, 5)
