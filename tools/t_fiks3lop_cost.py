# FIKS3-LØP: tegnekost i et fryst, likt øyeblikk for før/etter-bygg (uavhengig av belastningen på maskinen):
# spillerbilen og AI-ene settes på et punkt, spillerfarten settes til KMH (standard 200) langs banen, kameraet oppdateres 150 ganger uten fysikk,
# så tegnes bildet 30 ganger (GAME.draw + vignett + HUD, flush med getImageData). Teller canvas-kall per bilde (deterministisk) og ms (min/median).
# Env: SPOTS (bane:tid:kval:s, komma), KMH. Stående 390×780@2x som standard.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
OPS = """(()=>{if(window.__ops)return;window.__ops={n:0,on:false};const P=CanvasRenderingContext2D.prototype;for(const k of['fill','stroke','fillRect','strokeRect','drawImage','fillText','arc','lineTo','moveTo','ellipse','putImageData','clip'])
 {const o=P[k];P[k]=function(){if(__ops.on)__ops.n++;return o.apply(this,arguments)}}})()"""
DRAW = """(()=>{const c=E.ctx,G=GAME,T=[];let ops=0;for(let k=0;k<30;k++){W.lights.length=0;const t0=performance.now();__ops.n=0;__ops.on=true;c.setTransform(E.dpr,0,0,E.dpr,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';
 c.save();G.draw(c);c.restore();if(E.vig&&!E.noVig)E.drawVig(c);G.hud(c);__ops.on=false;ops=__ops.n;c.getImageData(0,0,1,1);T.push(performance.now()-t0)}T.sort((a,b)=>a-b);
 return{ops,lys:W.lights.length,med:+T[15].toFixed(1),min:+T[0].toFixed(1),q:W.render&&W.render.quality,z:+W.cam.z.toFixed(2),carpx:Math.round(W.player.veh.car.len*W.cam.z),areal_m2:Math.round(E.W*E.H/W.cam.z/W.cam.z)}})()"""
async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg); await pg.evaluate(OPS)
    vw = await pg.evaluate("E.W"); vh = await pg.evaluate("E.H")
    await pg.touchscreen.tap(vw/2, vh*.4); await pg.wait_for_timeout(600)
    kmh = float(os.environ.get('KMH', '200'))
    for spot in os.environ.get('SPOTS', 'sentrum:dag:medium:900,kaia:dag:medium:300,ring:natt:medium:1300,ring:dag:medium:300,storby:natt:lav:400,broer:natt:medium:300').split(','):
        tid, tm, q, s = spot.split(':'); s = float(s)
        await pg.evaluate(f"W.render&&W.render.setQuality('{q}');W.raceUI.startRace({{t:'{tid}',type:'bane',laps:3,opp:7,time:'{tm}',quick:true}})")
        await sim(pg, 120)
        await pg.evaluate(f"""(()=>{{const T=W.track,p=W.raceUI.ptAtS(T,{s}),v=W.player.veh,sp={kmh}/3.6;v.body.setTransform(PL.Vec2(p.x,p.y),p.a);v.x=p.x;v.y=p.y;v.a=p.a;v.body.setLinearVelocity(PL.Vec2(Math.cos(p.a)*sp,Math.sin(p.a)*sp));
          for(const o of W.race.racers)if(!o.player&&o.veh.body){{const q=W.raceUI.ptAtS(T,{s}+15+o.id*12);o.veh.body.setTransform(PL.Vec2(q.x,q.y),q.a);o.veh.x=q.x;o.veh.y=q.y;o.veh.a=q.a}}
          const P=W.player;P.x=p.x;P.y=p.y;P.vx=Math.cos(p.a)*sp;P.vy=Math.sin(p.a)*sp;const cd=W.camDirector;cd.cin=null;cd.focusT=0;cd.pzT=0;cd.hd=p.a;cd.spdZ=.55;cd.lastSp=sp;
          const c=E.ctx;c.setTransform(E.dpr,0,0,E.dpr,0,0);GAME.hud(c);for(let i=0;i<150;i++){{P.x=p.x;P.y=p.y;cd.update(1/30)}}}})()""")
        r = await J(pg, DRAW)
        log(spot, json.dumps(r))
        await pg.evaluate("W.raceUI.leaveRace()"); await sim(pg, 5)
    log('feil', await J(pg, "QA.errs"))
