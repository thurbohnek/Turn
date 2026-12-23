# FIKS3-FX: testbygg. Mine filer (fx, render, audio) fra src/ (eller ORIG=1: fra out/fiks3fx/orig = commit 0a072a4),
# de andre fra øyeblikksbildet out/fiks3fx/snap (commit 0a072a4) når SNAP=1, ellers fra src/.
import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = sys.argv[1] if len(sys.argv) > 1 else 'out/fiks3fx.html'
snap = os.environ.get('SNAP') == '1'; orig = os.environ.get('ORIG') == '1'
mine = {'fx', 'render', 'audio'}
def src(m):
    if m in mine and orig: return open(os.path.join(ROOT, 'out/fiks3fx/orig', m + '.js')).read()
    if snap and m not in mine: return open(os.path.join(ROOT, 'out/fiks3fx/snap', m + '.js')).read()
    return open(os.path.join(ROOT, 'src', m + '.js')).read()
ns = {'__file__': os.path.join(ROOT, 'build.py')}; exec(open(os.path.join(ROOT, 'build.py')).read().split("mods=['fx'")[0], ns)
mods = ['fx', 'audio', 'vehicles', 'racers', 'destruction', 'render', 'race']
libs = '<script>' + open(os.path.join(ROOT, 'node_modules/planck/dist/planck.min.js')).read() + '</script>\n'
game = src('core') + '\n'
for m in mods: game += f'\n/* ==== modul: {m} ==== */\n' + src(m) + '\n'
game += '\nE.run(GAME);\n'
open(os.path.join(ROOT, out), 'w').write(ns['TPL'].format(title='Sving – gatekamp', libs=libs, engine=src('engine'), game=game))
print('built', out, 'orig' if orig else 'src', 'snap' if snap else 'latest')
