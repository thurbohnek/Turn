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
    # rutenett på nært hold
    await pg.evaluate('(()=>{const g=W.track.grid;W.player.x=g[3].x;W.player.y=g[3].y;W.cam.x=g[3].x;W.cam.y=g[3].y;W.setZoom(1.25)})()')
    await pg.wait_for_timeout(700)
    await pg.screenshot(path='shots/bil_grid.png')
    # forhåndsvisning av alle bilene (garasje)
    await pg.evaluate('''(()=>{const c=document.createElement('canvas');c.width=780;c.height=1560;c.id='pv';c.style.cssText='position:fixed;left:0;top:0;width:390px;height:780px;z-index:9;background:#1b1f27';document.body.appendChild(c);const x=c.getContext('2d');x.scale(2,2);
     W.CARS.forEach((car,i)=>{const cx=i%2?290:100,cy=90+Math.floor(i/2)*185;W.drawCarPreview(x,car.id,cx,cy,30,-Math.PI/2,car.farger[0]);x.fillStyle='#fff';x.font='700 13px sans-serif';x.textAlign='center';x.fillText(car.navn,cx,cy+88);x.fillStyle='#9ab';x.font='11px sans-serif';x.fillText(car.klasse+' · '+car.motor,cx,cy+102)})})()''')
    await pg.wait_for_timeout(200)
    await pg.screenshot(path='shots/bil_garasje.png')
    await pg.evaluate('document.getElementById("pv").remove()')
    # løp i gang: følg teten
    await pg.evaluate('W.setZoom(.8)')
    for k in range(4):
        await pg.evaluate(m.STEP+'(150)')
        await pg.wait_for_timeout(400)
        await pg.screenshot(path=f'shots/bil_race_{k}.png')
