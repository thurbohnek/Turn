import sys,json
for l in sys.stdin:
  if not l.startswith('{'): print(l.strip());continue
  d=json.loads(l);a=d['accel'];print(a['id'],'0-100',round(a['t100'] or 0,2),'0-200',a['t200'] and round(a['t200'],1),'topp',a['top'],'brems',d['brake']['d'],'sidegrep',d['skid']['latg'],'drift',d['drift'])
