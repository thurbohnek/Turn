# YTELSE-2: A/B i frosset bilde (E.baseTs≈0, tegning fortsetter) på et gitt sted i løpet. Måler bildeintervall og JS+raster per krok.
# env TR, TIME, Q, FRAMES (oppvarming etter start, bestemmer stedet), SEC, VAR: 'navn=js-uttrykk;navn2=…' (base måles mellom hver), RESET: js som nullstiller
import asyncio,os,sys,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from t_ytelse_shots import INIT
from t_ytelse2_prof import WRAP,MEAS
async def run(pg):
    q=os.environ.get('Q','medium');tm=os.environ.get('TIME','dag');tr=os.environ.get('TR','sentrum');sec=float(os.environ.get('SEC','2'))
    await pg.add_init_script(INIT);await pg.reload();await pg.wait_for_timeout(300)
    await pg.evaluate("__step(30)");await pg.mouse.click(195,400)
    await pg.evaluate(f"W.render&&W.render.setQuality('{q}');W.raceUI.startRace({{t:'{tr}',type:'bane',laps:3,opp:7,time:'{tm}',quick:true}})")
    await pg.evaluate("window.__auto=false;__step(7*60)")
    await pg.evaluate("(()=>{const v=W.player.veh;v.driver='ai';if(v.racer)v.racer.aiOn=true})()");await pg.evaluate("__step(%s)"%os.environ.get('FRAMES','300'))
    await pg.evaluate("E.A&&E.A.ctx&&E.A.ctx.suspend&&E.A.ctx.suspend()")
    await pg.evaluate("__live()");await pg.wait_for_timeout(300);await pg.evaluate("E.baseTs=0.00001;E.ts=0.00001")
    await pg.wait_for_timeout(1500)
    print('sted',await pg.evaluate("JSON.stringify({x:W.player.x|0,y:W.player.y|0,z:+W.cam.z.toFixed(2),q:W.render.quality,kmh:Math.round(Math.hypot(W.player.vx,W.player.vy)*3.6)})"))
    if os.environ.get('SITES'):
        # tell tegneoperasjoner per kallsted (funksjon:linje) over noen bilder
        r=await pg.evaluate('''new Promise(res=>{const P=CanvasRenderingContext2D.prototype;const S={};let on=!%s;if(!on){const gh=GAME.hud;GAME.hud=function(c){on=true;try{return gh.call(this,c)}finally{on=false}}}const ops=(%s);
         for(const o of ops){const f=P[o];P[o]=function(){if(on){const st=new Error().stack.split('\\n')[2]||'';const m=st.match(/at (\\S+) .*:(\\d+):\\d+\\)?$/)||st.match(/:(\\d+):\\d+/);const k=o+' '+(m?(m[1]+':'+(m[2]||'')):st.trim());S[k]=(S[k]||0)+1}return f.apply(this,arguments)}}
         let n=0;const f=()=>{n++;if(n<20)requestAnimationFrame(f);else{on=false;const o=Object.entries(S).map(([k,v])=>[k,Math.round(v/20)]).sort((a,b)=>b[1]-a[1]).slice(0,40);res(JSON.stringify(o))}};requestAnimationFrame(f)})'''%('true' if os.environ.get('HUDONLY') else 'false',json.dumps(os.environ.get('SITEOPS','fill,stroke,fillRect,strokeRect,drawImage,fillText,clearRect,putImageData').split(','))))
        for k,v in json.loads(r): print(f"  {v:6d} {k}")
        return
    if os.environ.get('OPS'):
        # tell tegneoperasjoner (fill/stroke/fillRect/drawImage/fillText/…) per krok
        r=await pg.evaluate('''new Promise(res=>{const P=CanvasRenderingContext2D.prototype;window.OPC=0;window.OPK={};const ops=['fill','stroke','fillRect','strokeRect','drawImage','fillText','strokeText','clearRect','putImageData'];
         for(const o of ops){const f=P[o];P[o]=function(){OPC++;OPK[o]=(OPK[o]||0)+1;return f.apply(this,arguments)}}
         const C={},wrap=(obj,name,key)=>{const f=obj[name];if(!f)return;obj[name]=function(){const a=OPC;const r=f.apply(this,arguments);C[key]=(C[key]||0)+OPC-a;return r}};
         for(const m of W.mods)for(const h of['drawGround','drawDecal','drawLow','drawMid','drawHigh','drawLight','drawScreen'])wrap(m,h,m.name+'.'+h);
         for(const k of['drawGround','drawRiver','drawHighway','drawSignals','drawBuildings'])wrap(W,k,'W.'+k);wrap(E,'drawParts','E.drawParts');wrap(GAME,'hud','=GAME.hud');wrap(GAME,'draw','=GAME.draw');
         let n=0;const t0=OPC;const f=()=>{n++;if(n<60)requestAnimationFrame(f);else{const o={};for(const k in C)o[k]=Math.round(C[k]/n);const ok={};for(const k in OPK)ok[k]=Math.round(OPK[k]/n);res(JSON.stringify({tot:Math.round((OPC-t0)/n),per:o,kind:ok}))}};requestAnimationFrame(f)})''')
        d=json.loads(r);print('OPS per bilde',d['tot'],d['kind'])
        for k,v in sorted(d['per'].items(),key=lambda x:-x[1]):
            if v>=5: print(f"  {v:6d} {k}")
        return
    await pg.evaluate(WRAP%1)
    keys=os.environ.get('KEYS','=GAME.draw,=GAME.hud,fx.drawLight,render.drawLight,render-pre.drawLow,W.drawBuildings,destruction.drawMid,W.drawGround,race.drawMid,vehicles.drawHigh,racers.drawLow,E.drawVig').split(',')
    async def meas(name):
        await pg.evaluate("for(const k in LT)LT[k]=0;LN=0")
        await pg.wait_for_timeout(int(sec*1000))
        r=await pg.evaluate("(()=>{const o={};for(const k in LT)o[k]=+(LT[k]/LN).toFixed(2);return o})()")
        print(f"{name:14s}",' '.join(f"{k.split('.')[-1][:10]}={r.get(k,0):.2f}" for k in keys),flush=True)
        if os.environ.get('PRINT'): print('   ',await pg.evaluate(os.environ['PRINT']))
        return r
    await meas('BASE')
    for v in [x for x in os.environ.get('VAR','').split(';') if x.strip()]:
        n,e=v.split('=',1)
        await pg.evaluate(e);await pg.wait_for_timeout(200)
        await meas(n)
        await pg.evaluate(os.environ.get('RESET','0'));await pg.wait_for_timeout(200)
        await meas('base')
