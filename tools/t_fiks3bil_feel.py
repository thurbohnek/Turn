# FIKS3-BIL: spillerens kjøring alene (bot), per bil: rundetider, utspinn, tilbakestillinger, krasj, og fartsfølelse-felt (slipFx, pitch, boostKick).
# Env: B_CARS, B_TRACKS, B_BOT (knapp), AGGR (1.5), B_EVAL (JS før start, f.eks. W.exitSlide=0), B_LV
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
CARS = os.environ.get('B_CARS', 'spire,hammer').split(',')
TR = os.environ.get('B_TRACKS', 'sentrum,stal,villa').split(',')
async def run(pg):
    await pg.wait_for_timeout(1000); await inject(pg)
    for _ in range(10):
        await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(300)
        if await scr(pg) == 'main': break
    for car in CARS:
        for tid in TR:
            lv = int(os.environ.get('B_LV', '0'))
            await pg.evaluate(f"(()=>{{const S=W.raceUI.save;const l={lv};S.owned['{car}']={{up:{{motor:l,turbo:l,nitro:l,dekk:l,fjaering:l,vekt:l}},col:'#3dd6ff'}};S.car='{car}';S.unlocked={{C:true,B:true,A:true,S:true}}}})()")
            await pg.evaluate(f"W.raceUI.startRace({{t:'{tid}',type:'bane',laps:2,opp:0,time:'dag',quick:true}})")
            if os.environ.get('B_EVAL'): await pg.evaluate(os.environ['B_EVAL'])
            await pg.evaluate(f"QA.startBot('{os.environ.get('B_BOT','knapp')}',{{noise:1.2,aggr:{os.environ.get('AGGR','1.5')}}})")
            r = await J(pg, """(()=>{const v=()=>W.player.veh;let sp=0,spOn=false,cr=0,crW=0,resp=0,sf=0,sfn=0,pmax=0,pmin=0,bk=0,ex=0,nit=0,t0=performance.now(),st=0;const oe=W.event;
              W.event=function(t,x,y,rr,o){if(o&&o.veh===v()){if(t==='respawn')resp++;if(t==='nitro_on')nit++}if(t==='crash'&&o&&o.ent===v()&&(o.imp||0)>3000){cr++;if(!(o.other&&o.other.racer))crW++}return oe.apply(this,arguments)};
              for(let i=0;i<30*240;i++){E.rt+=1/30;if(QA.bot)QA.botStep();GAME.update(1/30,1/30);const V=v();if(!V||!V.body)continue;if(W.race.state==='race'){st++;const lv=V.body.getLinearVelocity(),s2=Math.hypot(lv.x,lv.y),a=Math.abs(E.angDiff(V.a,Math.atan2(lv.y,lv.x)));const on=s2>7&&a>1.05&&a<2.6;if(on&&!spOn)sp++;spOn=on;
                sf+=V.slipFx||0;sfn++;pmax=Math.max(pmax,V.pitch||0);pmin=Math.min(pmin,V.pitch||0);bk=Math.max(bk,V.boostKick||0);if((V.exitK||0)>.02)ex++}const rr=W.race.racers[0];if(rr.finished||W.raceUI.scr!=='race')break}
              W.event=oe;const rr=W.race.racers[0];return{laps:(rr.laps||[]).map(x=>+(+x).toFixed(2)),time:rr.time,spin:sp,crash:cr,crashWall:crW,resp,slipFx:+(sf/Math.max(1,sfn)).toFixed(3),pitch:[+pmin.toFixed(3),+pmax.toFixed(3)],boostKick:bk,exitT:+(ex/30).toFixed(1),nitro:nit}})()""")
            log(car, tid, json.dumps(r))
            await pg.evaluate("QA.stopBot();W.raceUI.leaveRace()"); await sim(pg, 5)
