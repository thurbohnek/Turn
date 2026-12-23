import os
H=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'bil_help.js')).read()
import importlib.util
spec=importlib.util.spec_from_file_location('m',os.path.join(os.path.dirname(os.path.abspath(__file__)),'t_bil_ai.py'));m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
async def run(pg):
    await pg.wait_for_timeout(600)
    await pg.mouse.click(195,700)
    await pg.wait_for_timeout(800)
    await pg.evaluate(H)
    await pg.evaluate(m.SETUP)
    # spilleren som racer (AI-styrt testfører) slik at kameraet følger feltet; motoren går normalt (rAF)
    await pg.evaluate('''(()=>{E.hit=0;const v=W.racers[7];v.driver='player';v.racer.player=true;W.player.veh=v;W.player.mode='car';W.keys.KeyW=true;W.setZoom(1);
      window.FR={n:0,t0:performance.now(),worst:0,last:performance.now()};const f=()=>{const t=performance.now();FR.worst=Math.max(FR.worst,t-FR.last);FR.last=t;FR.n++;requestAnimationFrame(f)};requestAnimationFrame(f)})()''')
    await pg.wait_for_timeout(3000)
    await pg.evaluate('FR.n=0;FR.t0=performance.now();FR.worst=0')
    await pg.wait_for_timeout(8000)
    r=await pg.evaluate('({fps:FR.n/((performance.now()-FR.t0)/1000),worst:FR.worst,cars:W.vehicles.length,racers:W.racers.length,parts:E.parts.length})')
    print('FPS',r)
    await pg.screenshot(path='shots/bil_fps.png')
