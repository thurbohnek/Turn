# FIKS3-FX: mikrobenk for lyskart-blit i Skia (programvare): skalert/1:1, multiply/source-over/copy, glatting av/på, oppløsning
import os, json
B = r"""(()=>{const dpr=+%s,W=390,H=780,cw=Math.round(W*dpr),ch=Math.round(H*dpr);const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const M=mk(cw,ch),c=M.getContext('2d');for(let i=0;i<400;i++){c.fillStyle='hsl('+(i*37%%360)+',50%%,50%%)';c.fillRect(Math.random()*cw,Math.random()*ch,40,40)}
 const mkL=(s)=>{const w=Math.ceil((W+48)*s),h=Math.ceil((H+48)*s),L=mk(w,h),x=L.getContext('2d');x.fillStyle='rgb(30,40,84)';x.fillRect(0,0,w,h);for(let i=0;i<300;i++){const g=x.createRadialGradient(0,0,0,0,0,10);x.fillStyle='rgba(255,200,120,.5)';x.beginPath();x.arc(Math.random()*w,Math.random()*h,3+Math.random()*8,0,7);x.fill()}return L};
 const L5=mkL(.5),L33=mkL(1/3),L25=mkL(.25),FULL=mk(cw,ch),T=mk(cw,ch);FULL.getContext('2d').drawImage(L5,-24*.5*dpr*2,-24*.5*dpr*2,cw+48*dpr,ch+48*dpr);
 const fl=()=>c.getImageData(0,0,1,1);const R={};
 const run=(n,f)=>{for(let i=0;i<3;i++)f();fl();const t=performance.now();for(let i=0;i<12;i++){f();fl()}R[n]=+((performance.now()-t)/12).toFixed(2)};
 c.setTransform(dpr,0,0,dpr,0,0);
 const sc=(L,op,sm)=>()=>{c.imageSmoothingEnabled=sm!==false;c.globalCompositeOperation=op;c.drawImage(L,-24,-24,W+48,H+48);c.globalCompositeOperation='source-over';c.imageSmoothingEnabled=true};
 run('skalert multiply LS.5',sc(L5,'multiply'));run('skalert multiply LS.33',sc(L33,'multiply'));run('skalert multiply LS.25',sc(L25,'multiply'));
 run('skalert multiply nærmeste',sc(L5,'multiply',false));run('skalert source-over',sc(L5,'source-over'));run('skalert copy til T',()=>{const x=T.getContext('2d');x.globalCompositeOperation='copy';x.setTransform(dpr,0,0,dpr,0,0);x.drawImage(L5,-24,-24,W+48,H+48)});
 c.setTransform(1,0,0,1,0,0);run('1:1 multiply',()=>{c.globalCompositeOperation='multiply';c.drawImage(FULL,0,0);c.globalCompositeOperation='source-over'});run('1:1 source-over',()=>{c.drawImage(FULL,0,0)});
 run('fillRect multiply',()=>{c.globalCompositeOperation='multiply';c.fillStyle='rgb(30,40,84)';c.fillRect(0,0,cw,ch);c.globalCompositeOperation='source-over'});
 run('putImageData halv',()=>{const x=L5.getContext('2d');const id=x.getImageData(0,0,L5.width,L5.height);x.putImageData(id,0,0)});
 return JSON.stringify({cw,ch,R})})()"""
async def run(pg):
    for d in os.environ.get('DPR', '1.25,1.5').split(','):
        print(d, await pg.evaluate(B % d))
