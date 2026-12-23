# FIKS-LYD: spekter per krasjmateriale (OfflineAudioContext). Henter lydbufferen og analyserer i numpy:
# nivå, spektraltyngdepunkt, energi per bånd, spektral flathet (tone vs. støy), varighet og antall anslag.
# Spekteret er A-veid (slik øret hører det). Sjekker at alle materialer er tydelig forskjellige (avstand i trekkrom).
import json,numpy as np,itertools
MATS=['betong','dekk','gjerde','kjegle','glass','tre','metall']
GET="""async(o)=>{const r=await W.sfx._offline(o);return Array.from(r.buf.getChannelData(0))}"""
BANDS=[(20,150),(150,600),(600,2000),(2000,6000),(6000,20000)]
def feats(x,sr=44100):
    x=np.asarray(x,dtype=np.float64);pk=np.max(np.abs(x))+1e-12
    env=np.convolve(np.abs(x),np.ones(441)/441,'same');i0=np.argmax(env>pk*.05);idx=np.where(env>env.max()*.01)[0];dur=(idx[-1]-i0)/sr if len(idx) else 0
    seg=x[i0:i0+int(sr*.6)];N=4096;P=np.zeros(N//2+1);w=np.hanning(N)
    for s in range(0,max(1,len(seg)-N),N//4):
        fr=seg[s:s+N]
        if len(fr)<N: fr=np.pad(fr,(0,N-len(fr)))
        P+=np.abs(np.fft.rfft(fr*w))**2
    f=np.fft.rfftfreq(N,1/sr)
    f2=f**2;A=(12194**2*f2**2)/((f2+20.6**2)*np.sqrt((f2+107.7**2)*(f2+737.9**2))*(f2+12194**2)+1e-30);P=P*A**2   # A-veiing (hørt styrke)
    tot=P[1:].sum()+1e-20
    cen=(f*P).sum()/tot;bands=[P[(f>=a)&(f<b)].sum()/tot for a,b in BANDS]
    m=(f>100)&(f<12000);flat=np.exp(np.mean(np.log(P[m]+1e-20)))/(np.mean(P[m])+1e-20)
    # anslag: topper i 5 ms-envelopen
    e=np.convolve(np.abs(x),np.ones(220)/220,'same')[::110];on=0
    for k in range(2,len(e)-1):
        if e[k]>e[k-1]*1.6 and e[k]>e.max()*.08 and e[k]>=e[k+1]: on+=1
    rms=np.sqrt(np.mean(seg**2))+1e-12
    return dict(peak=round(float(pk),3),rmsDb=round(20*np.log10(rms),1),centroid=int(cen),bands=[round(100*b,1) for b in bands],flat=round(float(flat),3),dur=round(float(dur),2),onsets=on)
def vec(F):return np.array([np.log2(F['centroid']/500)]+[b/25 for b in F['bands']]+[F['flat']*3,F['dur']*2,min(F['onsets'],8)/4])
async def run(pg):
    await pg.wait_for_timeout(600);await pg.touchscreen.tap(195,300);await pg.wait_for_timeout(800)
    for imp in [2500,12000]:
        print(f'--- impuls {imp} N·s')
        R={}
        for m in MATS:
            fs=[]
            for rep in range(3):
                x=await pg.evaluate(GET,dict(scenario='crash',mat=m,imp=imp,sec=2,static=True))
                fs.append(feats(x))
            F=fs[0];F['centroid']=int(np.median([q['centroid'] for q in fs]));R[m]=F
            F['bands']=[float(b) for b in F['bands']];print(f'{m:8s} topp {F["peak"]:.2f} rms {F["rmsDb"]:6.1f} dB  tyngdep. {F["centroid"]:5d} Hz  bånd% {F["bands"]}  flathet {F["flat"]:.2f}  varighet {F["dur"]:.2f} s  anslag {F["onsets"]}')
        V={m:vec(R[m]) for m in MATS};D=[(float(np.linalg.norm(V[a]-V[b])),a,b) for a,b in itertools.combinations(MATS,2)]
        D.sort();print('  nærmeste par:',', '.join(f'{a}–{b} {d:.2f}' for d,a,b in D[:4]),' | minste avstand',round(D[0][0],2))
