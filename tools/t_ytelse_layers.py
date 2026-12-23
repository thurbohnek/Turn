# YTELSE: kost per tegnelag inkl. rasterisering. Simulering fryses, lyd stoppes; før og etter hvert lag tvinges
# rasterisering ut med getImageData(0,0,1,1), slik at hvert lags tid = JS + raster. env Q, TIME, N, NITRO, WAIT, SHOT
import asyncio,json,os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
INST='''(()=>{const c=E.ctx;window.LT={};const fl=()=>c.getImageData(0,0,1,1);
 const wrap=(obj,name,key)=>{const f=obj[name];if(!f||f._lt)return;const g=function(){fl();const t=__real();const r=f.apply(this,arguments);fl();LT[key]=(LT[key]||0)+__real()-t;return r};g._lt=1;g._grafikk=f._grafikk;g._base=f._base;obj[name]=g};
 const hooks=['drawGround','drawDecal','drawLow','drawMid','drawHigh','drawLight','drawScreen'];
 for(const m of W.mods)for(const h of hooks)wrap(m,h,m.name+'.'+h);
 for(const k of['drawGround','drawRiver','drawSignals','drawBuildings','drawMinimap','drawControls','drawZoomBtns'])wrap(W,k,'W.'+k);
 wrap(E,'drawParts','E.drawParts');
 window.frameOnce=()=>{c.setTransform(E.dpr,0,0,E.dpr,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';fl();let t=__real();
  c.save();c.fillStyle='#1d2a1b';c.fillRect(0,0,E.W,E.H);fl();LT['bg fill']=(LT['bg fill']||0)+__real()-t;GAME.draw(c);c.restore();
  t=__real();if(E.vig)c.drawImage(E.vig,0,0,E.W,E.H);fl();LT['E.vig']=(LT['E.vig']||0)+__real()-t;
  t=__real();GAME.hud(c);fl();LT['GAME.hud(total)']=(LT['GAME.hud(total)']||0)+__real()-t};
})()'''
async def setup(pg,q,tm):
    # deterministisk scene: virtuell klokke + seedet Math.random (samme som t_ytelse_shots), spillerbilen kjører med gass
    from t_ytelse_shots import INIT
    await pg.add_init_script(INIT);await pg.reload();await pg.wait_for_timeout(300)
    await pg.evaluate("__step(30)");await pg.mouse.click(195,400)
    await pg.evaluate(f"W.render&&W.render.setQuality('{q}');W.raceUI.startRace({{t:W.raceUI.TRACKS[0].id,type:'bane',laps:3,opp:7,time:'{tm}'}})")
    await pg.evaluate("window.__auto=false;__step(7*60)")
    await pg.keyboard.down('KeyW');await pg.evaluate("__step(%d)"%int(os.environ.get('FRAMES','150')))
    if os.environ.get('NITRO'): await pg.keyboard.down('ShiftLeft');await pg.evaluate("__step(40)")
    await pg.evaluate("__step(2)")
    if os.environ.get('SHOT'): await pg.screenshot(path=os.environ['SHOT'])
    if os.environ.get('DPR'): await pg.evaluate("(()=>{Object.defineProperty(window,'devicePixelRatio',{get:()=>%s,configurable:true});E.resize()})()"%os.environ['DPR']);await pg.wait_for_timeout(200)
    await pg.evaluate("window._L0=W.lights.slice();E.A&&E.A.ctx&&E.A.ctx.suspend()");await pg.wait_for_timeout(300)
async def run(pg):
    q=os.environ.get('Q','medium');tm=os.environ.get('TIME','dag');N=int(os.environ.get('N','12'))
    await setup(pg,q,tm)
    tot=await pg.evaluate('''(n)=>{const c=E.ctx,ts=[];for(let i=0;i<n;i++){W.lights.length=0;for(const l of _L0)W.lights.push(l);const t=__real();c.setTransform(E.dpr,0,0,E.dpr,0,0);c.save();GAME.draw(c);c.restore();if(E.vig)c.drawImage(E.vig,0,0,E.W,E.H);GAME.hud(c);c.getImageData(0,0,1,1);ts.push(__real()-t)}ts.sort((a,b)=>a-b);return [ts[0],ts[n>>1]]}''',N)
    await pg.evaluate(INST)
    r=await pg.evaluate('''(n)=>{for(let i=0;i<n;i++){if(i===2)for(const k in LT)LT[k]=0;W.lights.length=0;for(const l of _L0)W.lights.push(l);frameOnce()}const o={};for(const k in LT)o[k]=+(LT[k]/(n-2)).toFixed(2);return o}''',N)
    s=sum(v for k,v in r.items() if k!='GAME.hud(total)')
    st=await pg.evaluate("JSON.stringify({bloomTiles:W.render.stats.bloomTiles,lights:W.lights.length,dpr:E.dpr})")
    print(st)
    print(f"HELE BILDET (uten oppdeling): min {tot[0]:.1f} ms, median {tot[1]:.1f} ms   | sum lag {s:.1f} ms  q={q} t={tm}")
    for k,v in sorted(r.items(),key=lambda x:-x[1]):
        if v>=.05: print(f"  {v:7.2f} {k}")
