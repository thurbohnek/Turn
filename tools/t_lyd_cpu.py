import json
exec(open('/home/claude/turn/tools/t_lyd_a.py').read().split('async def run')[0])
async def run(pg):
    await pg.mouse.click(195,300)
    await pg.wait_for_timeout(1200)
    await pg.evaluate('''(()=>{const P=W.player.veh;for(let i=0;i<7;i++){const v=W.spawnVehicle(i%2?'sportsbil':'personbil',P.x+Math.cos(P.a)*(6+i*5),P.y+Math.sin(P.a)*(6+i*5)+(i%2?2:-2),P.a,{ai:true});v.car={engine:['v8','i4turbo','boxer','v12','diesel','rotary','v8'][i]};}
     const m=W.mods.find(m=>m.name==='audio');const f=m.update;window._at=[];m.update=function(dt){const t=performance.now();f.call(this,dt);_at.push(performance.now()-t)}})()''')
    await pg.keyboard.down('KeyW');await pg.wait_for_timeout(4000);await pg.keyboard.up('KeyW');await pg.wait_for_timeout(1000)
    r=await pg.evaluate('(()=>{const a=_at.slice(30).sort((x,y)=>x-y);return{n:a.length,median:a[a.length>>1],p95:a[Math.floor(a.length*.95)],max:a[a.length-1],avg:a.reduce((x,y)=>x+y,0)/a.length}})()')
    print('JS per bilde (ms):',json.dumps(r))
    print('state',json.dumps(await pg.evaluate('W.sfx._state()'))[:400])
    for o in [dict(scenario='race',ai=5,type='v8',sec=10,static=True),dict(scenario='engine',type='v8',sec=10,static=True),dict(scenario='music',theme='løp',I=1,sec=10,static=True),dict(scenario='race',ai=5,type='v8',sec=6)]:
        r=await pg.evaluate(AN,o);print(json.dumps(o),'->',json.dumps(r))
