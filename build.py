import sys,os
ROOT=os.path.dirname(os.path.abspath(__file__))
TPL='''<!DOCTYPE html>
<html lang="no"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<meta name="theme-color" content="#05060c">
<title>{title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
<style>html,body{{margin:0;height:100%;background:#05060c;overflow:hidden;overscroll-behavior:none;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}}canvas{{display:block;position:fixed;inset:0;touch-action:none}}</style>
</head><body><canvas id="c"></canvas>
{libs}<script>
{engine}
{game}
</script></body></html>'''
mods=['fx','audio','vehicles','racers','destruction','render','race']
title='Sving – gatekamp'
for a in sys.argv[1:]:
    if a.startswith('--mods='): mods=[m for m in a[7:].split(',') if m]
    if a.startswith('--title='): title=a[8:]
out=sys.argv[1] if len(sys.argv)>1 and not sys.argv[1].startswith('--') else 'index.html'
libs='<script>'+open(os.path.join(ROOT,'node_modules/planck/dist/planck.min.js')).read()+'</script>\n'
game=open(os.path.join(ROOT,'src/core.js')).read()+'\n'
for m in mods:
    f=os.path.join(ROOT,'src',f'{m}.js')
    if os.path.exists(f): game+=f'\n/* ==== modul: {m} ==== */\n'+open(f).read()+'\n'
game+='\nE.run(GAME);\n'
os.makedirs(os.path.dirname(out) or '.',exist_ok=True)
open(out,'w').write(TPL.format(title=title,libs=libs,engine=open(os.path.join(ROOT,'src/engine.js')).read(),game=game))
print('built',out,'mods',[m for m in mods if os.path.exists(os.path.join(ROOT,'src',m+'.js'))])
