# RESPONS – rapport (vehicles.js + racers.js), runde 7

Oppdrag: Ørjan syntes spillet var «litt for tungt» og ville ha mer kraft («umfp») i gassen og styringen. Bilen skal føles kvikk og direkte uten å bli ustabil.

**Testbygg:** `tools/respons_build.sh ut.html [snap|latest]`.
- Bygget bruker mine filer og de andres filer fra commit 8b37f90 (`out/resp_snap`), så KAMERAs arbeid underveis ikke påvirker målingene.
- Med `BASE=1` brukes mine originale filer (`out/resp_orig`). Det er før-målingen.
- Sluttbygg: `out/respons_v9.html` (snap). `out/respons_latest.html` er bygd med alle agentenes nyeste filer, også KAMERAs.

**Konsollfeil:** ingen fra spillet i noen kjøring. Den eneste meldingen er den blokkerte Google-fonten.

**Nye verktøy:**
- `tools/respons_pad.js` og `t_respons_pad.py`: «testplate». Bilen kjører alene uten kollisjoner, med fast asfaltgrep og spillerens hjelpere på. Måler gass, brems, styring og 90°-sving.
- `t_respons_launch.py`: start i løp.
- `t_respons_ratt.py`: rattet i et ekte løp, gjennom KAMERAs `W.wheel`.
- `t_respons_drift.py`: bare drift-kombinasjonene fra `t_qa3_matrix`.

## Endringer
Alt gjelder bare racerbiler (`S.race`). Bybilene er uendret.

### Gass
- **Spark fra lav fart:** et direkte dytt på 2,4 m/s² (`W.kickPush`) ved full gass fra stillestående. Det fader ut mot 94 km/t (`W.kickV` 26 m/s).
- **Ekstra spark når gassen trykkes inn:** fra nesten sluppet (< 0,3 → > 0,6) under ca. 110 km/t kommer 1,8 m/s² (`W.thrKickA`), som faller av på 0,4 s. Nesa løfter seg samtidig. Nytt felt: `veh.thrKick`.
- **Nesten ikke turbohull:**
  - Trykket bygger seg opp fra lavere turtall og ca. 3 × raskere (`W.turboRise` 0,1).
  - Grunneffekten uten trykk er 0,92 (var 0,78).
  - Effekten på fullt trykk er som før, så toppfarten er uendret.
- **Girskift:** skiftet tar 0,045 s (var 0,07), og bilen beholder 50 % drivkraft under skiftet (var 20 %). Knapp: `W.shiftK`.
- **Mindre luftmotstand i lav og middels fart:** 72 % ved lav fart, full fra 60 % av toppfarten (toppfarten er uendret). Rullemotstanden er senket fra 0,012 til 0,0095.
- **Grep +5 %** (`W.SPEEDK.mu` 1,28 → 1,34). Det gir kraftigere start, nedbremsing og sving for alle biler.

### Styring
- **Raskere styreservo** for knapper, tastatur, pek og AI: 8 rad/s (var 4,2), og retur mot midten ×1,6 (var ×1,5).
- **Analogt ratt og vipping** (avtalt med KAMERA i race-api.md):
  - Når `W.input.steerMode` er `'ratt'` eller `'vipp'`, leses `W.input.steerA` direkte. Utslaget blir `steerA × steerLimA(fart)`.
  - Taket ligger like over vinkelen som gir fullt sidegrep i farten, så hele rattets vandring er nyttig og bilen blir ikke nervøs i høy fart.
  - Glattingen er 35 ms for ratt og 60 ms for vipping. Det er den eneste filtreringen.
  - A/D/piler tar over som knappestyring.
  - Nytt felt: `veh.steerIn`.
- **Lavere effektiv giretreghet** for dekkreftene:
  - Faktor 0,78 opp til 72 km/t, og den glir mot 0,9 ved 144 km/t (`W.yawAgile` / `W.yawAgileHi`).
  - Den virker bare når sladdvinkelen er liten (< 0,1 rad, borte ved 0,25 rad), og ikke i drift-modus.
  - Box2D-tregheten er uendret, så kollisjoner har samme vekt og rotasjon som før.

### AI, balanse og drift
- AI-en bruker samme fysikk. AI-ens vinkelretting er hevet fra 7 til 9 (`W.aiSlipK`).
- `W.PACE` nivå 0 er målt på nytt med `t_fiks3bil_pace.py` (6 baner). Endringene er under 1,5 % per bil.
  - Nivå 3 er skalert med samme forhold som før og er ikke målt.
- **Drift-modus:** sparket skaleres med `1 − driftK`. Uten det dyttet sparket bilen ut av sladden. Giretreghetsforsterkningen er av i drift-modus.

## Tall før → etter
Spire nivå 0. Testplate, med mindre annet står.

| | Før | Etter |
|---|---|---|
| 0–100 km/t | 3,77 s | **3,17 s** |
| 0–100 km/t i løp (Elvekaia, fra KJØR) | 3,78 s | **3,20 s** |
| 60–200 km/t | 6,70 s | 6,35 s |
| 100–200 km/t | 5,18 s | 5,00 s |
| 0–250 km/t | 14,45 s | 13,53 s |
| Akselerasjon de første 0,1 s | 0,71 g | **1,01 g** |
| Rulling uten gass ved 60 / 120 / 200 km/t | 0,022 / 0,054 / 0,132 g | 0,016 / 0,045 / 0,129 g |
| Brems 100 → 0 km/t | 2,03 s / 28,1 m (1,39 g) | 1,97 s / 27,2 m (1,44 g) |
| Brems 200 → 0 km/t | 3,85 s / 102,6 m | 3,72 s / 98,8 m |
| Tid til 90 % styreutslag, fullt utslag, 40 / 120 km/t (knapp/pek) | 0,133 / 0,067 s | **0,067 / 0,033 s** |
| Retur til midten | 0,05–0,083 s | 0,033–0,05 s |
| Giring ved 120 km/t, halvt / fullt utslag | 0,444 / 0,455 rad/s | **0,523 / 0,524 rad/s** (+18 %) |
| Giring ved 80 km/t, halvt utslag | 0,665 rad/s | 0,693 rad/s |
| Sideakselerasjon (v·ω) ved 80 / 120 km/t | 1,51 / 1,49 g | 1,58 / 1,77 g |
| Tid til 63 % av giringen, 40 km/t | 0,15–0,18 s | 0,13–0,15 s |
| 90°-sving med fullt utslag ved 50 / 80 / 120 km/t | 1,65 / 2,35 / 3,17 s | 1,60 / 2,27 / 3,03 s |

- **Ratt i løp** (`t_respons_ratt.py` med KAMERAs `core.js`): utslaget kommer fram til styrevinkelen, og 90 % av vinkelen er nådd etter ca. 0,07 s.
- **Ratt på testplata:** halvt ratt gir 77–90 % av giringen med fullt ratt. Fullt ratt gir like mye giring som knappestyring.
- **Rundetider:**
  - AI-Spire alene, flygende runde: Sentrum 36,1 → 35,5 s, Villa 37,1 → 36,3 s, Stål 38,3 → 36,8 s, Skog 29,9 → 28,8 s, Broløkka 44,3 → 43,3 s. Det er 1,5–3,7 % raskere.
  - Spillerboten (knapp, løpstid median): −0,6 til −7 % på de fleste baner. Stål er +1 %, og Broløkka −16 % (der satt boten fast sjeldnere).
- **Fysikktid per steg** (felttest, 6 biler, målt alene): vehicles 0,088 ms + racers 0,063 ms. Før-bygget målte 0,119 + 0,095 ms i samme test. Tallene svinger med CPU-last, men det er ingen merkbar økning.

### AI-stabilitet og feltbalanse
Kilde: `t_fiks3bil_field`, knapp-bot med aggr 1,5, hurtigløp på 9 baner, startrekkefølgen stokket.

| | Løp | AI-utspinn per løp | AI-reset per løp | Spilleren på pallen | Snittplass | Vinnere |
|---|---|---|---|---|---|---|
| Før | 36 | 0,33 | 0,39 | 4 (11 %) | 5,0 | Bolt 21, Kaze 11, spiller 3, Spire 1 |
| Etter (v9, sluttversjon) | 36 | **0,08** | **0,22** | 4 (11 %) | 5,03 | Bolt 19, Kaze 13, spiller 3, Spire 1 |

- Mellomversjonen uten demping i høy fart og i sladd ga 0,53 utspinn per løp. Det var for mye, og det er derfor dempingen kom inn.
- **Med pek-boten** (`t_qa3_speed`):
  - Før, 27 løp: utspinn 0,52 og reset 0,35 per løp, pall 6.
  - Etter, 18 løp: utspinn 0,72 og reset 0,39 per løp, pall 4, snittplass 4,67 (før 4,59).
  - Pek-boten kjører inn i AI-bilene, så utspinnene der er mest treff. Utvalget er lite, og spredningen mellom kjøringer er stor (0,44–0,67 for samme bygg).
- **Drift:** pek-boten, 6 drift-løp × 2 kjøringer.
  - Før: 5 medaljer av 12, 2 gull.
  - Etter: 5 av 12, 1 gull (Gårdstunet). Drift-løp kan fortsatt vinnes.
  - Spredningen er enorm: Elvekaia ga 0–57 000 poeng på samme bygg.
- Hvem som vinner, har ikke endret seg. Bolt og Kaze er fortsatt sterkest i C med knapp-bot. Pallandelen for en middels bot er uendret, men lav: 11 % med knapp-boten i dette oppsettet. FIKS3 målte 26 % med eldre race.js.

## Ikke løst eller usikkert
1. **Svingtiden er grepbegrenset.** Styringen er nå raskere til fullt utslag og gir mer giring tidlig, men 90°-svingen er bare 3–4 % raskere (+5 % grep). Mer «svingevne» enn det krever mer grep, og det endrer banebalansen.
2. **Kaze og andre bakhjulsbiler** kan fortsatt slide ut ved full gass på grensen i over 120 km/t på testplata. Det gjør de like mye som før. I løp fanger stabilitetshjelpen det.
3. **Kollisjonene** har uendret Box2D-masse og treghet, og forsterkningen er av i store sladder. Jeg har ikke vurdert subjektivt hvordan de føles. Det bør testes på mobil.
4. **Pallandelen** for en middels spiller er lav, men den var det også før denne runden. Knappene er `W.aiBase` og `W.rbSlow`.
5. **`W.PACE` nivå 3** er ikke målt på nytt.
6. **`CHANGES-CLAUDE.md`** er ikke oppdatert (lederen gjør det). Ingen commit.

## Til KAMERA
- `steerA` virker ende til ende, og glattingen ligger bare hos meg. Legg ikke på mer glatting i `core.js` hvis rattet skal føles direkte.
- `veh.thrKick` (1 → 0) kan brukes til et lite kamerarykk når gassen trykkes inn.
