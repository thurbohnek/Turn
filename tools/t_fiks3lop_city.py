# FIKS3-LØP (kopi av t_qa3_city.py med egne filnavn): byversjonen (out/city.html). Starter, kjører i byen med tastatur, flytter bilen ut på Ringveien og kjører rundt
# (styring mot nærmeste punkt på ringen), over motorveibroene. Logger fart, vann, fps og feil. Bilder shots/fiks3_lop_by_*.png.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import log, J

DRIVE = """window.__drv=function(){const v=W.player.veh;if(!v||!v.body)return;const H=W.highway;let best=null,bd=1e18;
 for(const p of __ring){const d=(p.x-v.x)**2+(p.y-v.y)**2;if(d<bd){bd=d;best=p}}const i=__ring.indexOf(best),tp=__ring[(i+6)%__ring.length];
 const want=Math.atan2(tp.y-v.y,tp.x-v.x),err=E.angDiff(v.a,want);const k=(c,d)=>dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c,key:c,bubbles:true}));
 const L=err<-.08,R=err>.08;if(L!==__drv.L){k('ArrowLeft',L);__drv.L=L}if(R!==__drv.R){k('ArrowRight',R);__drv.R=R}if(!__drv.W){k('KeyW',true);__drv.W=true}}"""

async def run(pg):
    await pg.wait_for_timeout(1500)
    log('har W.highway', await J(pg, "!!W.highway"), 'nøkler', await J(pg, "W.highway?Object.keys(W.highway):null"))
    log('seg0', await J(pg, "W.highway&&W.highway.segs?W.highway.segs.slice(0,2):null"), 'arcs0', await J(pg, "W.highway&&W.highway.arcs?W.highway.arcs.slice(0,1):null"))
    await pg.mouse.click(195, 400); await pg.wait_for_timeout(800)
    await pg.keyboard.press('Enter'); await pg.wait_for_timeout(800)
    log('state', await J(pg, "{mode:W.player.mode,veh:!!W.player.veh,x:W.player.x,y:W.player.y,title:typeof GAME!=='undefined'?GAME.state||null:null}"))
    await pg.screenshot(path='shots/fiks3_lop_by_0_start.png')
    if await J(pg, "W.player.mode") != 'car':
        # gå bort til nærmeste bil og trykk F (som en spiller)
        info = await J(pg, "(()=>{const P=W.player,ped=P.ped;let best=null,bd=1e9;for(const v of W.vehicles){if(!v.body||v._dead||v.kind!=='car')continue;const d=Math.hypot(v.x-P.x,v.y-P.y);if(d<bd){bd=d;best=v}}if(!best||!ped||!ped.body)return {err:'ingen bil/ped',n:W.vehicles.length};const V=ped.body.getPosition().constructor;ped.body.setPosition(new V(best.x+Math.cos(best.a+Math.PI/2)*2.2,best.y+Math.sin(best.a+Math.PI/2)*2.2));return {d:Math.round(bd),type:best.type||best.vtype||null}})()")
        log('nærmeste bil', info)
        await pg.wait_for_timeout(300); await pg.keyboard.press('KeyF'); await pg.wait_for_timeout(1500)
        log('etter F', await J(pg, "{mode:W.player.mode,veh:!!W.player.veh}"))
    # kjør rett fram i byen 6 s
    await pg.keyboard.down('KeyW'); await pg.wait_for_timeout(6000)
    log('by etter 6 s', await J(pg, "{kmh:W.player.veh?Math.round(W.player.veh.speed()*3.6):null,x:Math.round(W.player.x),y:Math.round(W.player.y),hp:W.player.veh&&Math.round(W.player.veh.hp)}"))
    await pg.screenshot(path='shots/fiks3_lop_by_1_by.png'); await pg.keyboard.up('KeyW')
    # ringpunkter: prøv ut fra highway-data, ellers samle fra W.onHighway på et rutenett
    n = await pg.evaluate("""(()=>{const pts=[];const S=W.SIZE||600;for(let a=0;a<Math.PI*2;a+=Math.PI/360){for(let r=S*.3;r<S*1.2;r+=1){const x=S/2+Math.cos(a)*r,y=S/2+Math.sin(a)*r;if(W.onHighway&&W.onHighway(x,y)){let r2=r;while(W.onHighway(S/2+Math.cos(a)*(r2+1),S/2+Math.sin(a)*(r2+1)))r2++;const rm=(r+r2)/2;pts.push({x:S/2+Math.cos(a)*rm,y:S/2+Math.sin(a)*rm});break}}}window.__ring=pts;return pts.length})()""")
    log('ringpunkter', n, await J(pg, "__ring.slice(0,3)"))
    if not n: log('!! fant ikke ringen'); return
    await pg.evaluate("(()=>{const v=W.player.veh,p=__ring[0],q=__ring[6];const V=v.body.getPosition().constructor;v.body.setPosition(new V(p.x,p.y));const a=Math.atan2(q.y-p.y,q.x-p.x);v.body.setAngle(a);v.body.setLinearVelocity(new V(0,0));v.body.setAngularVelocity(0)})()")
    await pg.evaluate(DRIVE + ";__drv.L=__drv.R=__drv.W=false;window.__iv=setInterval(__drv,30);window.__ft=[];let l=performance.now();(function f(n){__ft.push(n-l);l=n;requestAnimationFrame(f)})(l)")
    rows = []; water = 0
    for k in range(40):
        await pg.wait_for_timeout(1000)
        r = await J(pg, "{t:Math.round(performance.now()/1000),kmh:Math.round(W.player.veh.speed()*3.6),x:Math.round(W.player.veh.x),y:Math.round(W.player.veh.y),onHw:!!(W.onHighway&&W.onHighway(W.player.veh.x,W.player.veh.y)),water:!!W.player.veh.inWater,g:W.groundAt?W.groundAt(W.player.veh.x,W.player.veh.y):null,hp:Math.round(W.player.veh.hp),mode:W.player.mode}")
        rows.append(r); water += 1 if r['water'] else 0
        if k in (5, 15, 25, 35): await pg.screenshot(path=f'shots/fiks3_lop_by_ring_{k:02d}.png')
    await pg.evaluate("clearInterval(__iv)")
    for r in rows[::4]: log(r)
    a = sorted(x for x in (await J(pg, "__ft")) if x < 1000)
    log('ring: maks km/t', max(r['kmh'] for r in rows), 'median', sorted(r['kmh'] for r in rows)[len(rows)//2], 'på ringen', sum(r['onHw'] for r in rows), '/', len(rows), 'i vann', water, 'bakke', sorted(set(str(r['g']) for r in rows)))
    log('fps', round(1000 / (sum(a)/len(a)), 1), 'p95', a[int(len(a)*.95)])
