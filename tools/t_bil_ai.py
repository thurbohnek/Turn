import json,os
H=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'bil_help.js')).read()
SETUP='''(()=>{BT.freeze();W.trafficOff=true;const P=W.player;if(P.veh){P.veh.driver=null;W.remove(P.veh)}P.veh=null;P.mode='none';
 for(const v of W.vehicles.slice())W.remove(v);W.flushKills();const T=W.testTrack();const cars=W.CARS.map(c=>c.id);const N=W.RACER_NAMES;
 window.LAPS={};for(let k=0;k<8;k++){const g=T.grid[k];const v=W.spawnRacer(cars[k],g.x,g.y,g.a,{ai:true,name:N[k][0],style:N[k][1],skill:.55+.06*k});LAPS[v.id]={name:N[k][0],car:cars[k],laps:[],last:0}}
 for(let i=0;i<10;i++)W.step(1/60);return W.racers.length})()'''
STEP='''((n)=>{for(let i=0;i<n;i++){W.step(1/60);for(const v of W.racers){const L=LAPS[v.id];if(!L)continue;if(v.racer.lap>L.last){L.last=v.racer.lap;L.laps.push(+W.t.toFixed(2))}}
 const lead=W.racers.slice().sort((a,b)=>b.racer.prog-a.racer.prog)[0];if(lead){W.player.x=lead.x;W.player.y=lead.y}}
 return W.racers.map(v=>[v.car.id,v.racer.lap,+v.racer.prog.toFixed(0),+v.speed().toFixed(1),v.racer.respawnN||0,Math.round(v.hp),v.wrecked])})'''
async def run(pg):
    await pg.wait_for_timeout(600)
    await pg.mouse.click(195,700)
    await pg.wait_for_timeout(800)
    await pg.evaluate(H)
    print('racers',await pg.evaluate(SETUP))
    os.makedirs('shots',exist_ok=True)
    for seg in range(36):
        st=await pg.evaluate(STEP+'(300)')
        if seg%6==0: print(round((seg+1)*5),'s',st)
        if seg in (1,3,8,20):
            await pg.wait_for_timeout(120)
            await pg.screenshot(path=f'shots/bil_ai_{seg}.png')
    laps=await pg.evaluate('LAPS')
    for k,v in laps.items():
        L=v['laps'];lt=[round(L[i]-L[i-1],1) for i in range(1,len(L))]
        print(v['car'],v['name'],'runder',len(L),'rundetider',lt)
    ev=await pg.evaluate('(()=>{const c={};for(const e of W.events)c[e.type]=(c[e.type]||0)+1;return c})()')
    print('events last 3s',ev)
