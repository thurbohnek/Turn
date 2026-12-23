# FIKS3-LØP: sammenlign fartsmålinger før/etter (t_qa3_speed / t_fiks3lop_speed). Bruk: python3 tools/fiks3lop_cmp.py før.json etter.json
import json, sys
B = json.load(open(sys.argv[1])); A = json.load(open(sys.argv[2])); b = {r['bane']: r for r in B}
for r in A:
    o = b.get(r['bane'], {}); g = lambda d, x: d.get(x)
    print(f"{r['bane']:9s} snitt {g(o,'snitt_kmh')}->{r['snitt_kmh']}  >150 {g(o,'andel>150')}->{r['andel>150']}  svinger s median {g(o,'s_mellom_svinger_median')}->{r['s_mellom_svinger_median']} (min {r['s_mellom_svinger_min']})  "
          f"1.sving AI-spredning {g(o,'første_sving_AI_spredning_s')}->{r['første_sving_AI_spredning_s']}  krasj20 {g(o,'bil_krasj_første_20s')}->{r['bil_krasj_første_20s']}  vinner {g(o,'vinner')}->{r['vinner']}  plass {g(o,'plass')}->{r['plass']}  resp {sum((r['tilbakestilt'] or {}).values())}  feil {r['errs']}")
