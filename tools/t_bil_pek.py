import os
H=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'bil_help.js')).read()
SET='''((car)=>{BT.freeze();W.trafficOff=true;const P=W.player;if(P.veh){P.veh.driver=null;W.remove(P.veh)}for(const v of W.vehicles.slice())W.remove(v);W.flushKills();const T=W.testTrack();
 const g=T.grid[0];const v=W.spawnRacer(car,g.x,g.y,g.a,{player:true,name:'Du'});W.settings.steer='retning';W.assist={abs:true,antispinn:false,stabilitet:true};
 window.PK={laps:[],last:0,hits:0,maxDrift:0};for(let i=0;i<5;i++)W.step(1/60);return !!W.player.veh})'''
DRIVE='''((n)=>{const v=W.player.veh,L=W.prepRaceLine(W.track.line);for(let i=0;i<n;i++){
  const R=v.racer;const j=(R.idx+Math.round((8+v.speed()*.6)/2))%L.N;const tx=L.rx[j],ty=L.ry[j];const dx=tx-v.x,dy=ty-v.y,m=Math.hypot(dx,dy)||1;
  // tommelen peker mot et punkt foran på linja (skjermretning = verdensretning)
  W.input._sx=dx/m;W.input._sy=dy/m;
  W.step(1/60);if(R.lap>PK.last){PK.last=R.lap;PK.laps.push(+W.t.toFixed(1))}if(W.t-(v.hitT||-9)<1/60+.001)PK.hits++;PK.maxDrift=Math.max(PK.maxDrift,Math.abs(v.drift))}
  return [Math.round(v.x),Math.round(v.y),+v.speed().toFixed(1),v.racer.lap,v.racer.respawnN||0,Math.round(v.hp)]})'''
async def run(pg):
    await pg.wait_for_timeout(600)
    await pg.mouse.click(195,700)
    await pg.wait_for_timeout(800)
    await pg.evaluate(H)
    for car in ['spire','hammer','falk','sabel']:
        await pg.evaluate(SET+f'("{car}")')
        for k in range(8): st=await pg.evaluate(DRIVE+'(900)')
        pk=await pg.evaluate('PK')
        L=pk['laps'];print(car,'runder',[round(L[i]-L[i-1],1) for i in range(1,len(L))],'første',L[:1],'treff',pk['hits'],'maks sladd',round(pk['maxDrift'],2),'slutt',st)
