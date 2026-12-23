import json
async def run(pg):
    await pg.mouse.click(195,300);await pg.wait_for_timeout(1500)
    print('meny',json.dumps(await pg.evaluate('W.sfx._state().music')))
    await pg.evaluate('''window._ev={};const m=W.mods.find(m=>m.name==='audio');const f=m.update;window._at=[];m.update=function(dt){const t=performance.now();f.call(this,dt);_at.push(performance.now()-t);for(const e of W.events)_ev[e.type]=(_ev[e.type]||0)+0}; 
      const oe=W.event;W.event=function(t){_ev[t]=(_ev[t]||0)+1;return oe.apply(this,arguments)};
      W.raceUI.loading={ev:{t:'sentrum',type:'bane',laps:2,opp:7,prize:0},t:0}''')
    lv=[]
    for i in range(14):
        await pg.wait_for_timeout(1000)
        if i==4: await pg.keyboard.down('KeyW')
        if i==9: await pg.keyboard.down('ShiftLeft')
        if i==11: await pg.keyboard.up('ShiftLeft')
        lv.append(await pg.evaluate('(()=>{const a=W.sfx.analyser();const d=new Float32Array(a.fftSize);a.getFloatTimeDomainData(d);let m=0,s=0;for(const x of d){m=Math.max(m,Math.abs(x));s+=x*x}return [+m.toFixed(2),+(20*Math.log10(Math.sqrt(s/d.length)+1e-9)).toFixed(1)]})()'))
    await pg.keyboard.up('KeyW')
    await pg.screenshot(path='/home/claude/turn/shots/lyd_race.png')
    st=await pg.evaluate('W.sfx._state()')
    print('nivå per sekund [peak, rmsdB]:',lv)
    print('state',json.dumps({k:st[k] for k in ['ai','crowd','music','env','shots']}))
    print('motor',json.dumps(st['engine']))
    print('hendelser',await pg.evaluate('JSON.stringify(_ev)'))
    r=await pg.evaluate('(()=>{const a=_at.slice(30).sort((x,y)=>x-y);return{n:a.length,median:a[a.length>>1],p95:a[Math.floor(a.length*.95)],avg:a.reduce((x,y)=>x+y,0)/a.length}})()')
    print('JS ms/bilde',json.dumps(r), 'racers', await pg.evaluate('(W.racers||[]).length'))
