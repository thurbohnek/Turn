import asyncio,json,os
TAG=os.environ.get('TAG','a')
DRIVE="""window._drv=true;(function f(){if(!window._drv)return;const v=W.player.veh;if(v&&v.body){const a=Math.PI/2;v.body.setAngle(a);v.body.setAngularVelocity(0);v.body.setLinearVelocity(planck.Vec2(Math.cos(a)*window._spd,Math.sin(a)*window._spd));
 if(window._nit){v.nitroOn=true;W.fx.nitro(v)}if(window._smk){for(const s of[-1,1])W.fx.tireSmoke(v.x-Math.cos(a)*1.6-Math.sin(a)*.8*s,v.y-Math.sin(a)*1.6+Math.cos(a)*.8*s,.9)}}requestAnimationFrame(f)})();0"""
async def run(pg):
    await pg.wait_for_timeout(800)
    await pg.mouse.click(195,700)
    await pg.wait_for_timeout(400)
    await pg.evaluate("W.dayLen=1e9;W.setZoom(1);window._spd=22;W.render.setQuality(window.QQ||'høy');"+DRIVE)
    for clk,name in [(8.2,'morgen'),(13.2,'middag'),(18.55,'skumring'),(23.4,'natt')]:
        await pg.evaluate(f"W.clock={clk};const v=W.player.veh;v.body.setPosition(planck.Vec2(216-2.3,236));v.hp=v.maxHp;window._nit=false;window._smk=true;window._spd=14;0")
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path=f'shots/grafikk_{TAG}_{name}.png')
        await pg.evaluate("window._nit=true;window._smk=false;window._spd=34;W.event('nitro_on',W.player.x,W.player.y,10,{veh:W.player.veh});0")
        await pg.wait_for_timeout(700)
        await pg.screenshot(path=f'shots/grafikk_{TAG}_{name}_nitro.png')
        await pg.evaluate("window._nit=false;W.player.veh.nitroOn=false;window._spd=10;W.fx.backfire(W.player.veh,true);W.fx.fireworks(W.player.x,W.player.y+10,6);0")
        await pg.wait_for_timeout(1700)
        await pg.screenshot(path=f'shots/grafikk_{TAG}_{name}_fw.png')
    print(await pg.evaluate("JSON.stringify({q:W.render.quality,st:W.render.stats,fx:W.fx.stats()})"))
