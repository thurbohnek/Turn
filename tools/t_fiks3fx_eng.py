# FIKS3-FX: motorlyd offline (W.sfx._offline 'cruise'): bass < 150 Hz og RMS uten/med nitro, og nivå mot fart. env TYPE (motortype), RAW=1 (uten kompressor)
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
JS = r"""async (o)=>{const an=(buf,a,b)=>{const d=buf.getChannelData(0),sr=buf.sampleRate,N=4096;let bass=0,tot=0,nw=0;
 for(let s0=Math.floor(a*sr);s0+N<Math.floor(b*sr);s0+=N){nw++;let e=0;for(let i=0;i<N;i++)e+=d[s0+i]*d[s0+i];tot+=e/N;
  for(let k=1;k*sr/N<150;k++){let re=0,im=0;const w=2*Math.PI*k/N;for(let i=0;i<N;i+=2){const x=d[s0+i]*(.5-.5*Math.cos(2*Math.PI*i/N));re+=x*Math.cos(w*i);im-=x*Math.sin(w*i)}bass+=(re*re+im*im)}}
 return{bass:10*Math.log10(bass/nw+1e-12),rms:10*Math.log10(tot/nw+1e-12)}};
 const r={};for(const [k,sp] of [['v80',22],['v130',36],['v200',55.5]]){const x=await W.sfx._offline({scenario:'cruise',type:o.type,sec:3,speed:sp,rpm:.8,nitro:false,raw:o.raw});r[k]=an(x.buf,1,2.8)}
 const y=await W.sfx._offline({scenario:'cruise',type:o.type,sec:4,speed:50,rpm:.86,nitro:true,n0:2,n1:4,raw:o.raw});r.uten=an(y.buf,.8,1.9);r.med=an(y.buf,2.4,3.9);
 for(const k in r)for(const j in r[k])r[k][j]=+r[k][j].toFixed(1);return r}"""
async def run(pg):
    for i in range(100):
        if await pg.evaluate("!!(window.W&&W.sfx&&W.sfx._offline)"): break
        await pg.wait_for_timeout(50)
    for t in os.environ.get('TYPE', 'i4turbo,v8,boxer,v12,rotary,diesel').split(','):
        r = await pg.evaluate(JS, {'type': t, 'raw': os.environ.get('RAW') == '1'})
        print(t, json.dumps(r), 'fart 80→200 rms', round(r['v200']['rms'] - r['v80']['rms'], 1), 'nitro bass', round(r['med']['bass'] - r['uten']['bass'], 1), 'rms', round(r['med']['rms'] - r['uten']['rms'], 1))
