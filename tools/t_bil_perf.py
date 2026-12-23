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
    await pg.evaluate('''(()=>{E.hit=0;const v=W.racers[7];v.driver='player';v.racer.player=true;W.player.veh=v;W.player.mode='car';W.keys.KeyW=true;W.setZoom(1);
     window.PF={};const wrap=(o,k,name)=>{const f=o[k];if(!f)return;o[k]=function(){const t=performance.now();const r=f.apply(this,arguments);const d=performance.now()-t;const p=PF[name]||(PF[name]={t:0,n:0});p.t+=d;p.n++;return r}};
     wrap(GAME,'update','GAME.update');wrap(GAME,'draw','GAME.draw');wrap(GAME,'hud','GAME.hud');
     for(const md of W.mods)for(const k of['update','postStep','drawGround','drawDecal','drawLow','drawMid','drawHigh','drawLight','drawScreen'])wrap(md,k,md.name+'.'+k);
     wrap(W,'drawBuildings','core.drawBuildings');wrap(W,'drawGround','core.drawGround')})()''')
    await pg.wait_for_timeout(6000)
    r=await pg.evaluate('Object.entries(PF).map(([k,p])=>[k,+(p.t/Math.max(1,PF["GAME.draw"].n)).toFixed(2),p.n]).sort((a,b)=>b[1]-a[1])')
    for x in r: print(x)
