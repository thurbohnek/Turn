# YTELSE: CPU-tid per tråd for Chrome-prosessene (fra /proc), for støyfri kostnad per bilde.
import os,glob
HZ=os.sysconf('SC_CLK_TCK')
def snap():
    out={}
    for d in glob.glob('/proc/[0-9]*'):
        try:
            raw=open(d+'/cmdline','rb').read().replace(b'\0',b' ')
            if b'chrome' not in raw and b'headless_shell' not in raw: continue
            typ='browser'
            i=raw.find(b'--type=')
            if i>=0: typ=raw[i+7:].split(b' ')[0].decode()
            for t in glob.glob(d+'/task/*'):
                try:
                    st=open(t+'/stat').read();nm=st[st.index('(')+1:st.rindex(')')];f=st[st.rindex(')')+2:].split()
                    out[(typ,os.path.basename(d),nm,os.path.basename(t))]=(int(f[11])+int(f[12]))*1000/HZ
                except Exception: pass
        except Exception: pass
    return out
def diff(a,b):
    agg={}
    for k,v in b.items():
        d=v-a.get(k,0)
        if d<=0: continue
        key=(k[0],k[2])
        if k[0]=='renderer' and k[3]==k[1]: key=('renderer','HOVEDTRÅD')
        agg[key]=agg.get(key,0)+d
    return agg
