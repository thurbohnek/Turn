# YTELSE: sammenlign to sett skjermbilder (før/etter). python3 t_ytelse_cmp.py TAG_A TAG_B [Q]
import sys,os
from PIL import Image,ImageChops
d='/home/claude/turn/shots/ytelse';a,b=sys.argv[1],sys.argv[2];q=sys.argv[3] if len(sys.argv)>3 else 'medium'
for n in ['dag','skumring','natt','nitro','nattnitro','krasj']:
    pa=f'{d}/ytelse_{a}_{q}_{n}.png';pb=f'{d}/ytelse_{b}_{q}_{n}.png'
    if not(os.path.exists(pa) and os.path.exists(pb)):continue
    A=Image.open(pa).convert('RGB');B=Image.open(pb).convert('RGB')
    if A.size!=B.size: B=B.resize(A.size)
    D=ImageChops.difference(A,B).convert('L');h=D.histogram();tot=sum(h)
    big=sum(h[16:])/tot;mean=sum(i*v for i,v in enumerate(h))/tot
    print(f"{n:10s} middel {mean:5.2f}  andel>15: {100*big:5.2f}%  maks {max(i for i,v in enumerate(h) if v)}")
    D.point(lambda v:min(255,v*4)).save(f'{d}/diff_{a}_{b}_{q}_{n}.png')
