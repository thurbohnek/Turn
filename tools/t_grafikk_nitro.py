import asyncio,json,os
async def run(pg):
    await pg.wait_for_timeout(800)
    await pg.mouse.click(195,700)
    await pg.wait_for_timeout(400)
    await pg.evaluate("W.dayLen=1e9;W.setZoom(1.7);W.render.setQuality(window.QQ||'høy');0")
    for clk,name in [(13.2,'dag'),(23.4,'natt')]:
        await pg.evaluate(f"""W.clock={clk};for(const v of W.vehicles)if(v!==W.player.veh)W.remove(v);const v=W.player.veh;v.body.setPosition(planck.Vec2(216-2.3,236));v.body.setAngle(Math.PI/2);v.hp=v.maxHp;
window._run=true;(function f(){{if(!window._run)return;const v=W.player.veh;v.body.setAngle(Math.PI/2);v.body.setAngularVelocity(0);v.body.setLinearVelocity(planck.Vec2(0,16));v.nitroOn=true;W.fx.nitro(v);requestAnimationFrame(f)}})();0""")
        await pg.wait_for_timeout(900)
        await pg.screenshot(path=f'shots/grafikk_nitro_{name}.png')
        await pg.evaluate("window._run=false;W.player.veh.nitroOn=false;W.player.veh.body.setLinearVelocity(planck.Vec2(0,3));W.fx.backfire(W.player.veh,true);0")
        await pg.wait_for_timeout(60)
        await pg.screenshot(path=f'shots/grafikk_backfire_{name}.png')
