window.BT={
 freeze(){E.hit=1e9},
 open(){W.trafficOff=true;for(const b of W.buildings)if(b.body){W.pl.destroyBody(b.body);b.body=null}const P=W.player;if(P.veh){P.veh.driver=null;W.remove(P.veh)}P.veh=null;P.mode='none';P.x=-3000;P.y=-3000;
  for(const v of W.vehicles.slice())W.remove(v);W.flushKills();for(let i=0;i<5;i++)W.step(1/60)},
 car(id,x,y,a,up){const v=W.spawnRacer(id,x,y,a||0,{upgrades:up||{}});v.driver='test';v.ctrl={throttle:0,brake:0,steer:0,hand:false};v.surfT=1e9;v.surfMu=1;v.surfRR=1;v.surfDrag=0;v.surfBump=0;return v},
 steps(n,fn){for(let i=0;i<n;i++){if(fn&&fn(i)===false)return i;W.step(1/60)}return n},
 accel(id,up){BT.open();const v=BT.car(id,20,400,0,up);let t=0,t100=null,t200=null,x0=v.x,dist=0,top=0,px=v.x;
  v.ctrl={throttle:1,brake:0,steer:0,hand:false};
  BT.steps(60*70,i=>{t=i/60;const s=v.speed()*3.6;if(t100==null&&s>=100)t100=t;if(t200==null&&s>=200)t200=t;top=Math.max(top,s);dist+=v.x-px;px=v.x;
   if(v.x>620){const lv=v.body.getLinearVelocity();v.body.setPosition(PL.Vec2(20,400));v.body.setAngle(0);v.body.setAngularVelocity(0);v.body.setLinearVelocity(PL.Vec2(lv.x,0));px=20}
   v.ctrl.steer=-v.a*3;});
  const rt=v.rpm,g=v.gear;W.remove(v);W.flushKills();return{id,t100,t200,top:Math.round(top),gear:g}},
 brake(id,up){BT.open();const v=BT.car(id,20,400,0,up);v.body.setLinearVelocity(PL.Vec2(27.78,0));v.gear=3;BT.steps(5);const x0=v.x;v.ctrl={throttle:0,brake:1,steer:0,hand:false};let n=BT.steps(60*10,i=>{if(v.speed()<.3)return false});const d=v.x-x0;W.remove(v);W.flushKills();return{id,d:+d.toFixed(1),t:+(n/60).toFixed(2)}},
 skid(id,up){BT.open();const R=45,cx=320,cy=470;const v=BT.car(id,cx+R,cy,Math.PI/2,up);let vt=10,maxv=0,ok=0,lat=0;v.body.setLinearVelocity(PL.Vec2(0,10));
  BT.steps(60*60,i=>{const dx=v.x-cx,dy=v.y-cy,r=Math.hypot(dx,dy),ang=Math.atan2(dy,dx),la=ang+.25,tx=cx+Math.cos(la)*R,ty=cy+Math.sin(la)*R,a=v.body.getAngle(),fx=Math.cos(a),fy=Math.sin(a),lx=(tx-v.x)*fx+(ty-v.y)*fy,ly=-(tx-v.x)*fy+(ty-v.y)*fx,al=Math.atan2(ly,lx);
   v.ctrl.steer=Math.max(-1,Math.min(1,Math.atan(2*v.spec.wb*Math.sin(al)/Math.hypot(lx,ly))/v.spec.steer));const sp=v.speed();v.ctrl.throttle=Math.max(0,Math.min(1,(vt-sp)*.5+.3));v.ctrl.brake=0;
   if(i%60===0)vt+=.25;if(Math.abs(r-R)<2.5&&Math.abs(v.drift)<.15){if(sp>maxv){maxv=sp;lat=sp*sp/R/9.81}}if(Math.abs(r-R)>8)return false});
  W.remove(v);W.flushKills();return{id,vmax:+maxv.toFixed(1),latg:+lat.toFixed(2)}},
 drift(id,up){BT.open();const v=BT.car(id,60,420,0,up);v.body.setLinearVelocity(PL.Vec2(22,0));v.gear=3;let maxA=0,spun=false,hold=0,t=0;
  BT.steps(60*6,i=>{t=i/60;v.ctrl.hand=t<.35;v.ctrl.throttle=t<.35?.3:.85;// motstyr for å holde vinkelen rundt .6
   const d=v.drift;let st=t<.35?1:Math.max(-1,Math.min(1,-(d-(-.6))*-1.8+(-d)*1.2));if(t>=.35)st=Math.max(-1,Math.min(1,(-d)*1.4-.3));v.ctrl.steer=t<.35?1:st;
   if(Math.abs(d)>maxA)maxA=Math.abs(d);if(Math.abs(d)>.35&&v.speed()>6)hold+=1/60;if(Math.abs(d)>1.6)spun=true});
  W.remove(v);W.flushKills();return{id,maxDrift:+maxA.toFixed(2),driftTime:+hold.toFixed(2),spun}}
};
