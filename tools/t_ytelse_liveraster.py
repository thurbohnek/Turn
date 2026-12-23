# YTELSE: rasterkost per lag i ekte løkke: før og etter hvert lag tvinges rasterisering (getImageData 1 px), tiden etter = JS + raster for laget.
import asyncio,os,sys,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from t_ytelse_shots import INIT
async def run(pg):
    q=os.environ.get('Q','medium');tm=os.environ.get('TIME','dag')
    await pg.add_init_script(INIT);await pg.reload();await pg.wait_for_timeout(300)
    await pg.evaluate("__step(30)");await pg.mouse.click(195,400)
    await pg.evaluate(f"W.render.setQuality('{q}');W.raceUI.startRace({{t:W.raceUI.TRACKS[0].id,type:'bane',laps:3,opp:7,time:'{tm}'}})")
    await pg.evaluate("window.__auto=false;__step(7*60)")
    await pg.evaluate("(()=>{const v=W.player.veh;v.driver='ai';if(v.racer)v.racer.aiOn=true})()");await pg.evaluate("__step(%s)"%os.environ.get('FRAMES','150'))
    if os.environ.get('NITRO'): await pg.keyboard.down('ShiftLeft')
    await pg.evaluate("E.A&&E.A.ctx&&E.A.ctx.suspend()")
    await pg.evaluate("__live()");await pg.wait_for_timeout(800)
    await pg.evaluate('''(()=>{const c=E.ctx;window.LT={};window.LN=0;const fl=()=>c.getImageData(0,0,1,1),now=()=>performance.now();
 const wrap=(obj,name,key)=>{const f=obj[name];if(!f)return;const g=function(){fl();const t=now();const r=f.apply(this,arguments);fl();LT[key]=(LT[key]||0)+now()-t;return r};g._grafikk=f._grafikk;g._base=f._base;obj[name]=g};
 for(const m of W.mods)for(const h of['drawGround','drawDecal','drawLow','drawMid','drawHigh','drawLight'])wrap(m,h,m.name+'.'+h);
 for(const k of['drawGround','drawRiver','drawSignals','drawBuildings'])wrap(W,k,'W.'+k);wrap(E,'drawParts','E.drawParts');wrap(GAME,'hud','GAME.hud');wrap(E,'drawVig','E.drawVig');
 const gd=GAME.draw;GAME.draw=function(c){LN++;return gd.call(GAME,c)}})()''')
    await pg.wait_for_timeout(4000)
    r=await pg.evaluate("(()=>{const o={};for(const k in LT)o[k]=+(LT[k]/LN).toFixed(2);return [LN,o]})()")
    print('bilder',r[0],'sum',round(sum(r[1].values()),1))
    for k,v in sorted(r[1].items(),key=lambda x:-x[1]):
        if v>=.1: print(f"  {v:6.2f} ms {k}")
