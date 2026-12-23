# FIKS-BIL: diagnose av eksplosjonsløkka (hva smeller først, hva står rundt (648,536))
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(800)
    await pg.evaluate("""(()=>{const oe=W.explode;W.explode=function(x,y,p,src){if(!W.pl.isLocked())(QA.boom=QA.boom||[]).push([+W.t.toFixed(2),Math.round(x),Math.round(y),p,src?(src.kind+':'+(src.type||'')+(src.racer?':'+src.car.id+':hp'+Math.round(src.hp):'')):'-']);return oe.apply(this,arguments)}})()""")
    await pg.evaluate("W.raceUI.startRace({t:'stal',type:'bane',laps:2,opp:5,time:'natt',quick:true})")
    await pg.evaluate("QA.startBot('pek',{noise:1.2})")
    for i in range(50):
        await sim(pg, 30)
    log('boom', await J(pg, "QA.boom"))
    log('near', await J(pg, "W.VK.props.filter(p=>Math.hypot(p.x-648,p.y-536)<40).map(p=>[p.type,Math.round(p.x),Math.round(p.y),p.state,!!p.explosive])"))
    log('bld', await J(pg, "W.buildingsNear(648,536,30).map(b=>[b.type,b.x0,b.y0,b.x1,b.y1,Math.round(b.hp),b.burning])"))
    log('line', await J(pg, "W.track.line.filter(p=>Math.hypot(p.x-648,p.y-536)<30).map(p=>[Math.round(p.x),Math.round(p.y),p.w])"))
    log('fires', await J(pg, "W.VK.fires.map(f=>[Math.round(f.x),Math.round(f.y),+f.life.toFixed(1)])"))
    await shot(pg,'../shots/fiks_bil_diag')
