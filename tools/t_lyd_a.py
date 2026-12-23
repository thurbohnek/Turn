import json,asyncio
AN='''
async (o)=>{const r=await W.sfx._offline(o);const b=r.buf,L=b.getChannelData(0),Rr=b.getChannelData(1);let pk=0,ss=0,clip=0;
for(let i=0;i<L.length;i++){const a=Math.max(Math.abs(L[i]),Math.abs(Rr[i]));if(a>pk)pk=a;if(a>.995)clip++;ss+=L[i]*L[i]}
const rms=Math.sqrt(ss/L.length);
// spektrum: snitt av 2048-FFT over vinduer
const N=2048,bands=[[20,120],[120,400],[400,1500],[1500,5000],[5000,16000]],be=bands.map(()=>0);let cen=0,ctot=0;
function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}}
 for(let len=2;len<=n;len<<=1){const a=-2*Math.PI/len,wr=Math.cos(a),wi=Math.sin(a);for(let i=0;i<n;i+=len){let cr=1,ci=0;for(let j=0;j<len/2;j++){const ur=re[i+j],ui=im[i+j],vr=re[i+j+len/2]*cr-im[i+j+len/2]*ci,vi=re[i+j+len/2]*ci+im[i+j+len/2]*cr;re[i+j]=ur+vr;im[i+j]=ui+vi;re[i+j+len/2]=ur-vr;im[i+j+len/2]=ui-vi;const t=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=t}}}}
for(let s=0;s+N<L.length;s+=N*4){const re=new Float64Array(N),im=new Float64Array(N);for(let i=0;i<N;i++)re[i]=L[s+i]*(0.5-0.5*Math.cos(2*Math.PI*i/N));fft(re,im);
 for(let k=1;k<N/2;k++){const f=k*b.sampleRate/N,p=re[k]*re[k]+im[k]*im[k];cen+=f*p;ctot+=p;bands.forEach((bd,i)=>{if(f>=bd[0]&&f<bd[1])be[i]+=p})}}
const tot=be.reduce((a,b)=>a+b,0)||1;
return {sec:o.sec,ms:Math.round(r.ms),peak:+pk.toFixed(3),rmsDb:+(20*Math.log10(rms+1e-9)).toFixed(1),clip,centroid:Math.round(cen/(ctot||1)),bands:be.map(x=>+(x/tot*100).toFixed(1))}}
'''
async def run(pg):
    await pg.mouse.click(195,300)
    await pg.wait_for_timeout(1500)
    await pg.keyboard.down('KeyW');await pg.wait_for_timeout(2500);await pg.keyboard.up('KeyW')
    await pg.keyboard.down('Space');await pg.keyboard.down('KeyA');await pg.wait_for_timeout(800);await pg.keyboard.up('Space');await pg.keyboard.up('KeyA')
    print('state',json.dumps(await pg.evaluate('W.sfx._state()'))[:600])
    print('ctx',await pg.evaluate('W.sfx.ctx&&W.sfx.ctx.state'))
    lvl=await pg.evaluate('(()=>{const a=W.sfx.analyser();if(!a)return null;const d=new Float32Array(a.fftSize);a.getFloatTimeDomainData(d);let m=0;for(const x of d)m=Math.max(m,Math.abs(x));return m})()')
    print('live analyser peak',lvl)
    res={}
    for o in [dict(scenario='engine',type=t,sec=4) for t in ['v8','i4turbo','boxer','v12','diesel','rotary']]+[dict(scenario='engine',type='v8',sec=4,nitro=True)]+[
              dict(scenario='crash',mat=m,sec=2) for m in ['metal','stone','tire','cone','glass']]+[dict(scenario='explosion',sec=4),dict(scenario='countdown',sec=3),dict(scenario='cheer',sec=3),dict(scenario='fireworks',sec=4),dict(scenario='ui',sec=3.5),
              dict(scenario='music',theme='meny',I=.5,sec=6),dict(scenario='music',theme='løp',I=.2,sec=6),dict(scenario='music',theme='løp',I=1,sec=6),dict(scenario='music',theme='pall',sec=6),dict(scenario='race',ai=5,type='v8',sec=6)]:
        r=await pg.evaluate(AN,o)
        print(json.dumps({k:o[k] for k in o if k!='sec'}),'->',json.dumps(r))
