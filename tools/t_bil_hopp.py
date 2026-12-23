import os
H=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'bil_help.js')).read()
async def run(pg):
    await pg.wait_for_timeout(600)
    await pg.mouse.click(195,700)
    await pg.wait_for_timeout(800)
    await pg.evaluate(H)
    for sp in [12,20,30]:
        r=await pg.evaluate('''((sp)=>{BT.freeze();BT.open();W.testTrack();const v=BT.car('bolt',190,217.5,0);v.body.setLinearVelocity(PL.Vec2(sp,0));v.gear=3;v.ctrl.throttle=.6;let zmax=0,air=0,land=null,jump=false;
          BT.steps(60*4,i=>{zmax=Math.max(zmax,v.z);if(v.air)air+=1/60;for(const e of W.events){if(e.veh===v&&e.type==='land'&&!land)land=+e.imp.toFixed(1);if(e.veh===v&&e.type==='jump')jump=true}});const res={sp,zmax:+zmax.toFixed(2),air:+air.toFixed(2),jump,land,hp:Math.round(v.hp)};W.remove(v);W.flushKills();return res})'''+f'({sp})')
        print(r)
