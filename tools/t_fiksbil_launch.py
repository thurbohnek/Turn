import json,os,sys
H=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'bil_help.js')).read()
CARS=os.environ.get('FB_CARS','spire,trofast').split(',')
async def run(pg):
    await pg.wait_for_timeout(600); await pg.mouse.click(195,700); await pg.wait_for_timeout(800)
    await pg.evaluate(H); await pg.evaluate('BT.freeze()')
    await pg.evaluate('window.FB_TCS='+os.environ.get('FB_TCS','0'))
    for id in CARS:
        r=await pg.evaluate("""(id)=>{BT.open();const v=BT.car(id,20,400,0,{});if(window.FB_TCS)v.spec.tcs=true;v.ctrl={throttle:1,brake:0,steer:0,hand:false};const out=[];
          BT.steps(60*8,i=>{v.ctrl.steer=-v.a*3;if(i%30===0)out.push([+(i/60).toFixed(1),Math.round(v.speed()*3.6),v.gear,+v.wheelspin.toFixed(2),+v.slip.toFixed(2)])});W.remove(v);W.flushKills();return out}""",id)
        print(id,r)
