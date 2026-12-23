# YTELSE: deterministiske skjermbilder for før/etter-sammenligning. Virtuell klokke (16,67 ms per bilde) og seedet
# Math.random, så simuleringen blir lik uansett hvor fort maskinen tegner. env TAG, Q (kvalitet), SCEN (kommaseparert)
import asyncio,os
INIT='''(()=>{let s=12345;Math.random=function(){s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 let vt=0;const rn=performance.now.bind(performance),rRAF=window.requestAnimationFrame.bind(window);performance.now=()=>vt;window.__vt=()=>vt;window.__real=rn;
 const q=[];window.requestAnimationFrame=cb=>{q.push(cb);return q.length};window.__step=n=>{for(let i=0;i<n;i++){vt+=1000/60;const cbs=q.splice(0);for(const cb of cbs)cb(vt)}};
 window.__live=()=>{window.__auto=false;window.__dead=true;performance.now=rn;window.requestAnimationFrame=rRAF;q.splice(0).forEach(cb=>rRAF(cb))};window.__auto=true;(function tick(){if(window.__dead)return;if(window.__auto)window.__step(1);setTimeout(tick,4)})();})()'''
SC={
 'dag':dict(time='dag'),'skumring':dict(time='skumring'),'natt':dict(time='natt'),
 'nitro':dict(time='dag',nitro=True),'nattnitro':dict(time='natt',nitro=True),'krasj':dict(time='dag',crash=True),
}
async def run(pg):
    tag=os.environ.get('TAG','for');q=os.environ.get('Q','medium');out=os.environ.get('OUT','/home/claude/turn/shots')
    await pg.add_init_script(INIT)
    for name in os.environ.get('SCEN','dag,skumring,natt,nitro,krasj').split(','):
        o=SC[name]
        await pg.reload();await pg.wait_for_timeout(300)
        await pg.evaluate("__step(30)")
        await pg.mouse.click(195,400)
        await pg.evaluate(f"W.render&&W.render.setQuality('{q}');W.raceUI.startRace({{t:W.raceUI.TRACKS[0].id,type:'bane',laps:3,opp:7,time:'{o['time']}'}})")
        await pg.evaluate("window.__auto=false;__step(7*60)")
        await pg.keyboard.down('KeyW')
        if o.get('crash'):
            await pg.evaluate("__step(60)");await pg.keyboard.down('KeyD');await pg.evaluate("__step(100)")
        else:
            await pg.evaluate("__step(150)")
        if o.get('nitro'):
            await pg.keyboard.down('ShiftLeft');await pg.evaluate("__step(40)")
        else: await pg.evaluate("__step(10)")
        await pg.screenshot(path=f"{out}/ytelse_{tag}_{q}_{name}.png")
        await pg.keyboard.up('KeyW');await pg.keyboard.up('KeyD');await pg.keyboard.up('ShiftLeft')
        info=await pg.evaluate("JSON.stringify({x:W.player.x.toFixed(1),y:W.player.y.toFixed(1),kmh:Math.round(W.player.veh.kmh),hp:Math.round(W.player.veh.hp),dpr:E.dpr,cw:E.cv.width})")
        print(name,info,flush=True)
