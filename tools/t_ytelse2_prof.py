# YTELSE-2: profil i ekte løkke. Deterministisk oppvarming (virtuell klokke, seedet Math.random), spillerbil på AI, så sanntid.
# 1) fps/p95 uten instrumentering  2) JS-tid per del (update/step/draw/hud)  3) MODE=raster: JS+raster per tegnekrok (getImageData 1 px før/etter)
# env TR (bane-id, standard sentrum), TIME, Q, SEC, MODE (fps|raster|both), FRAMES (oppvarming etter start), NITRO
import asyncio,os,sys,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from t_ytelse_shots import INIT
MEAS="new Promise(r=>{const ft=[];let l=performance.now(),t0=l;(function f(t){ft.push(t-l);l=t;if(t-t0<%d)requestAnimationFrame(f);else{ft.shift();const a=ft.slice().sort((x,y)=>x-y),m=a.reduce((p,c)=>p+c,0)/a.length;r({fps:+(1000/m).toFixed(1),p50:+a[a.length>>1].toFixed(1),p95:+a[Math.floor(a.length*.95)].toFixed(1),max:+a[a.length-1].toFixed(1),n:a.length})}})(l)})"
WRAP='''(()=>{const c=E.ctx;window.LT={};window.LX={};window.LN=0;window.FL=%d;const fl=()=>{if(FL)c.getImageData(0,0,1,1)},now=()=>performance.now();
 const wrap=(obj,name,key)=>{const f=obj[name];if(!f||f._y2)return;const g=function(){fl();const t=now();const r=f.apply(this,arguments);fl();const d=now()-t;LT[key]=(LT[key]||0)+d;if(d>(LX[key]||0))LX[key]=d;return r};g._y2=1;g._grafikk=f._grafikk;g._base=f._base;obj[name]=g};
 for(const m of W.mods)for(const h of['drawGround','drawDecal','drawLow','drawMid','drawHigh','drawLight','drawScreen','update'])wrap(m,h,m.name+'.'+h);
 for(const k of['drawGround','drawRiver','drawHighway','drawSignals','drawBuildings','drawMinimap','drawControls','drawZoomBtns','step'])wrap(W,k,'W.'+k);wrap(E,'drawParts','E.drawParts');wrap(E,'drawVig','E.drawVig');
 const gd=GAME.draw;GAME.draw=function(c){LN++;fl();const t=now();const r=gd.call(GAME,c);fl();const d=now()-t;LT['=GAME.draw']=(LT['=GAME.draw']||0)+d;return r};
 const gh=GAME.hud;GAME.hud=function(c){fl();const t=now();const r=gh.call(GAME,c);fl();const d=now()-t;LT['=GAME.hud']=(LT['=GAME.hud']||0)+d;return r};
 const gu=GAME.update;GAME.update=function(a,b){const t=now();const r=gu.call(GAME,a,b);LT['=GAME.update']=(LT['=GAME.update']||0)+now()-t;return r};})()'''
async def run(pg):
    q=os.environ.get('Q','medium');tm=os.environ.get('TIME','dag');tr=os.environ.get('TR','sentrum');sec=float(os.environ.get('SEC','5'));mode=os.environ.get('MODE','both')
    await pg.add_init_script(INIT);await pg.reload();await pg.wait_for_timeout(300)
    await pg.evaluate("__step(30)");await pg.mouse.click(195,400)
    if q!='auto': await pg.evaluate(f"W.render&&W.render.setQuality('{q}')")
    else: await pg.evaluate("W.render&&W.render.setQuality('auto')")
    await pg.evaluate(f"W.raceUI.startRace({{t:'{tr}',type:'bane',laps:3,opp:7,time:'{tm}',quick:true}})")
    await pg.evaluate("window.__auto=false;__step(7*60)")
    await pg.evaluate("(()=>{const v=W.player.veh;v.driver='ai';if(v.racer)v.racer.aiOn=true})()");await pg.evaluate("__step(%s)"%os.environ.get('FRAMES','300'))
    if os.environ.get('NITRO'): await pg.keyboard.down('ShiftLeft')
    await pg.evaluate("__live()");await pg.wait_for_timeout(int(os.environ.get('PRE','1500')))
    info=await pg.evaluate("JSON.stringify({q:W.render&&W.render.quality,kmh:Math.round(Math.hypot(W.player.vx,W.player.vy)*3.6),dpr:E.dpr,W:E.W,H:E.H})")
    if mode=='probe':
        for i in range(int(sec)):
            r=await pg.evaluate('''(()=>{const v=W.cam.view,L=W.lights;let n=0,area=0,cones=0;const byR={};for(const l of L){if(l.x<v.x0-20||l.x>v.x1+20||l.y<v.y0-20||l.y>v.y1+20)continue;n++;if(l.cone)cones++;const k=Math.round(l.r);byR[k]=(byR[k]||0)+1;area+=Math.PI*(l.r*W.cam.z*.5)**2}
             let nb=0;for(const b of W.buildings)if(!(b.x1<v.x0||b.x0>v.x1||b.y1<v.y0||b.y0>v.y1))nb++;
             return JSON.stringify({pos:[W.player.x|0,W.player.y|0],z:+W.cam.z.toFixed(2),lights:L.length,inview:n,cones,byR,lmArea:Math.round(area),lmPx:Math.round((E.W+48)*(E.H+48)/4),bld:nb,props:W.props.length,win:W.render.stats.windows})})()''')
            print(r,flush=True);await pg.wait_for_timeout(1000)
        return
    if mode=='timeline':
        # per bilde: alle kroker med rasterflush fra første sanntidsbilde; skriv ut 1-s-vinduer og gjennomsnitt for tunge bilder
        await pg.evaluate(WRAP%1)
        await pg.evaluate('''(()=>{window.TL=[];let last=performance.now();const f=t=>{const o=Object.assign({},LT);for(const k in LT)LT[k]=0;TL.push({dt:t-last,h:o,x:W.player.x|0,y:W.player.y|0,v:Math.round(Math.hypot(W.player.vx,W.player.vy)*3.6),z:+W.cam.z.toFixed(2)});last=t;requestAnimationFrame(f)};requestAnimationFrame(f)})()''')
        await pg.wait_for_timeout(int(sec*1000))
        tl=await pg.evaluate("TL")
        win=[];cur=[];acc=0
        for fr in tl[1:]:
            cur.append(fr);acc+=fr['dt']
            if acc>=1000: win.append(cur);cur=[];acc=0
        for w in win:
            d=sum(f['dt'] for f in w);hv=[f for f in w if f['dt']>20]
            agg={}
            for f in w:
                for k,v in f['h'].items(): agg[k]=agg.get(k,0)+v/len(w)
            top=sorted([(round(v,1),k) for k,v in agg.items() if not k.startswith('=')],reverse=True)[:6]
            print(f"1s fps {len(w)/d*1000:5.1f} tunge {len(hv):2d} pos {w[0]['x']},{w[0]['y']} v {w[0]['v']} z {w[0]['z']} draw {agg.get('=GAME.draw',0):4.1f} hud {agg.get('=GAME.hud',0):3.1f} upd {agg.get('=GAME.update',0):3.1f} | {top}")
        return
    if mode in('fps','both'):
        for i in range(int(os.environ.get('REP','2'))):
            r=await pg.evaluate(MEAS%(sec*1000));print('FPS',tr,tm,q,json.dumps(r),info,flush=True)
    if mode in('js','raster','both'):
        await pg.evaluate(WRAP%(1 if mode!='js' else 0));await pg.wait_for_timeout(int(sec*1000))
        r=await pg.evaluate("(()=>{const o={},x={};for(const k in LT){o[k]=+(LT[k]/LN).toFixed(2);x[k]=+(LX[k]||0).toFixed(1)}return [LN,o,x]})()")
        print(('RASTER' if mode!='js' else 'JS'),'bilder',r[0])
        for k,v in sorted(r[1].items(),key=lambda x:-x[1]):
            if v>=.1: print(f"  {v:6.2f} ms (maks {r[2].get(k,0):5.1f}) {k}")
