# FIKS2-FX: testbygg med mine filer (fx, render, audio) fra src/ og de andre modulene fra et fungerende øyeblikksbilde
# (out/fiks2fx/snap/) når SNAP=1, slik at halvferdige endringer hos de andre agentene ikke stopper testene.
import os, sys, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = sys.argv[1] if len(sys.argv) > 1 else 'out/fiks2fx.html'
snap = os.environ.get('SNAP') == '1'
tpl = open(os.path.join(ROOT, 'build.py')).read()
mine = {'fx', 'render', 'audio'}
def src(m):
    if snap and m not in mine: return open(os.path.join(ROOT, 'out/fiks2fx/snap', m + '.js')).read()
    return open(os.path.join(ROOT, 'src', m + '.js')).read()
ns = {}
ns['__file__'] = os.path.join(ROOT, 'build.py'); exec(tpl.split("mods=['fx'")[0], ns)
TPL = ns['TPL']
mods = ['fx', 'audio', 'vehicles', 'racers', 'destruction', 'render', 'race']
libs = '<script>' + open(os.path.join(ROOT, 'node_modules/planck/dist/planck.min.js')).read() + '</script>\n'
game = src('core') + '\n'
for m in mods: game += f'\n/* ==== modul: {m} ==== */\n' + src(m) + '\n'
game += '\nE.run(GAME);\n'
open(os.path.join(ROOT, out), 'w').write(TPL.format(title='Sving – gatekamp', libs=libs, engine=open(os.path.join(ROOT, 'src/engine.js')).read(), game=game))
print('built', out, 'snap' if snap else 'src')
