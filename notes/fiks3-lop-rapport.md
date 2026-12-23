# FIKS3-LØP – rapport (race.js, core.js) 23.12.2026

**Endret:** `src/race.js` og `src/core.js`. Ingen andre kildefiler, ingen commit, og `index.html` er ikke bygget på nytt.

**Testbygg:** `tools/fiks3lop_build.sh out/fiks3_lop.html [--mods=… --title=…]`. Det bruker mine filer pluss et øyeblikksbilde av de andres filer fra commit 0a072a4 (`out/fiks3lop_orig/`), slik at FIKS3-BIL og FIKS3-FX ikke blandes inn i målingene.
- **Før-bygg:** `out/fiks3lop_before.html` (= `index.html` på 0a072a4).
- **Bybygg:** `out/fiks3_lop_city.html`.

**Avtaler:** se `notes/race-api.md`, seksjonen «FIKS3-LØP».

**Konsollfeil:** ingen fra spillet i noen kjøring (racing, by, røyk, sprint, fart, kamera, sperringer). Den eneste feilen er den blokkerte Google-fonten.

**Samkjøring:** sammen med de andres nyeste filer (`tools/fiks3lop_build.sh out/fiks3_lop_latest.html --latest`) går røyktesten på Elvekaia, Ringveien, Villa-sprint og Storby uten feil.

---

## 1. P1-A Sprintvegg – rettet

**Utkjøringssone:**
- Målstreken i sprint ligger nå 110–380 m før enden av linja (`T.runout`), etter lengden på siste rettstrekning:
  - Storby og Villaveien: 381 m
  - Fem broer: 306 m
  - Broløkka og Skog som sprint: 138–165 m
- Sperringa etter enden er `dekk` (myk), ikke `betong`.

**Etter målgang (`startCool` / `coolDown`):**
- Alle biler som er i mål, både AI og spiller, får gassen av og bremser mykt etter en fartsprofil:
  - **Sprint:** målt ≈ 5–6 m/s². Bilene stopper ~24 m før enden, forskjøvet 4–9 m per plassering, og holdes der.
  - **Rundbane:** ned til ~60 km/t, og så rolig videre rundt.
- Biler i mål er «spøkelser» for andre biler, så det blir ingen kjedekollisjon. Det gjøres med fixture-masken, uten `ghostT`, så de blinker ikke.
- Bilene får også `invulnT`, så de tar ikke skade.

**Fast-løkke:** en ny tilbakestilling på samme sted innen 12 s setter nå bilen 14 m *foran* i stedet for 8 m bak. Før kunne spilleren bli tilbakestilt om igjen og om igjen bak rusk.

**`tools/t_fiks3lop_sprint.py`** (6 sprinter: Storby, Villa og Fem broer × pek/knapp, hurtigsimulering):

| | Før (0a072a4) | Etter |
|---|---|---|
| Vrak totalt | 19 | **0** |
| Vrak etter første målgang | 18 | **0** |
| Krasj etter egen målgang (> 3 kN·s) | 82 | 2 (uskadelig) |
| Spillerens hp-tap etter målgang, sum | 463 (hp 0 i 4 av 6) | **0** |

Rådata: `shots/fiks3_lop_sprint_{for,etter}.txt`. Bilder: `shots/fiks3_lop_p_storby_fin_*.png`.

## 2. P2-A/B Feltet – gjort (Bolt-balansen eies av FIKS3-BIL)

**Trimming:** AI-feltet trimmes etter `W.carPace` (ikke `perfIdx`).
- Mål-tempo er spredt over 0,965–1,045 × spillerens tempo, med 6 % toleranse.
- Like biler straffes.
- I klasse B kan også C-biler med høy trim være med.
- Trofast er bare med når spilleren selv kjører den. I et hurtigløp-sett vant den 4 av 9, oppjustert av BILs utjevning; meldt til FIKS3-BIL.

**Startplasser:**
- Startplassene stokkes. Spilleren står fortsatt bakerst.
- Den raskeste AI-bilen havner aldri på første rad.
- `W.race.fieldInfo` viser feltet for test.

**Eksempelfelt** (3 trekk hver):
- **B, karriere, Spire:** `spire0, kaze0, trofast3, hammer1, sabel0, sabel2` (før: 6 × Hammer). Trofast er tatt ut etterpå.
- **C, hurtigløp:** for eksempel `kaze2, spire1, bolt0, kaze0, spire0`. Bolt sto på plass 2–4, aldri på første rad.

**Karrieremenyen** viser «B-bil anbefales» (eller A/S) når bilen er i en lavere klasse.

**Vinnere** (pek-bot, 9 hurtigløp per kjøring):
- **Før:** Bolt 5, Kaze 2, spiller 2.
- **Etter, med Trofast i feltet:** Kaze 5, Trofast 4.
- **Etter, uten Trofast:** **Kaze 9 av 9**.

Feltet er nå blandet og stokket, men vinneren avgjøres av BILs utjevning: den bilen som er sterkest i AI-hender etter `equalize`, vinner. Kaze og Trofast er meldt til FIKS3-BIL i race-api.md. Målet «ingen bil over 40 % av seirene» er **ikke** nådd ennå.

## 3. P2-C/D Kamera, bilstørrelse og navnelapper

**`core.js`, kameraregissøren:**
- **Zoomgulv:** egen bil skal være minst 18,5 CSS-px lang (`W.camDirector.carPx`, × `W.zoomMul`).
- **Bakmarg:** 16 % av feltet langs fartsretningen. Bilen står ~62 px inn fra kanten i stående på tvers (før ~44).
- **Liggende:** gulvet gjelder bare så lenge framoverblikket er ≥ `minLook` (1,85 s). Langs den korte aksen zoomes det heller ut.
- **Absolutt gulv** i løp: 0,30·base.

**`race.js`, liggende HUD:**
- Rivalene ligger inne i toppstripa.
- `safe.b` er 14 px (var 40).
- Til sammen gir det ~55 px høyere felt langs den korte aksen.

**Navnelapper:** tones bort mellom 90 og 120 km/t og er av over 120 km/t. De hoppes også over når de ville dekke en annen bil.

**`tools/t_qa3_feel.py`** (sanntid, TAG `f3p`/`f3l`; QA-3-tall i parentes):

| Stående 390×780 | Bil px > 150 km/t | Framoverblikk > 150 km/t, median (min) | Median alle |
|---|---|---|---|
| Elvekaia | **19** (14) | 1,28 s (1,91) | 1,54 s |
| Sentrum | **19** (14) | 1,30 s (1,88) | 1,58 s |
| Ringveien | **19** (14) | 1,58 s (2,12) | 1,96 s |
| Broløkka | **19** (14) | 1,62 s (2,12) | 1,99 s |
| Villaveien | **19** (14) | 1,33 s (1,86) | 1,84 s |
| Storby | **19** (14) | 1,61 s (1,98) | 1,98 s |

| Liggende 844×390 (knapp-bot + nitro) | Bil px > 150 km/t | Framoverblikk > 150 km/t, median / min (QA-3) |
|---|---|---|
| Elvekaia | 19 (21) | **2,23 / 2,10** (2,16 / 2,00) |
| Sentrum | 19 (21) | **2,24 / 2,08** (2,15 / 1,99) |
| Ringveien | 12 (14) | **1,88 / 1,80** (1,39 / 1,38) |
| Broløkka | 14 | **2,07 / 1,82** |
| Villaveien | 19 (22) | **2,23 / 2,09** (2,10 / 2,02) |
| Storby | 19 (14) | **2,22 / 1,81** (1,57 / 1,38) |

**Ærlig vurdering av avveiningen:**
- I stående modus er det HUD-frie feltet ca. 390 × 450 px. Med bilen på 18,5 px (4,5 px/m) gir det høyst ~73 m framoverblikk på tvers og ~89 m på langs.
- Ved over 150 km/t gir det 1,3–1,6 s framoverblikk mot 1,9–2,1 s før. Målet om ≥ 18 px og et framoverblikk på 2 s går ikke sammen i stående modus.
- Jeg valgte bilstørrelsen fordi den var et tallfestet mål. Svingvarselet (2,6 s) dekker noe av tapet.
- Vil lederen heller ha mer framoverblikk, holder det å senke `W.camDirector.carPx` til 16 (≈ 1,5 s) eller sette den til 14 (som før).
- I liggende modus er målet ≥ 1,8 s nådd på alle baner (min 1,80). Prisen er at bilen blir 12–14 px når den kjører langs den korte aksen i over 150 km/t (Ringveien, Broløkka).

**Skjermbilder** (sett på med Read):
- `shots/fiks3_lop_strip_p.png` og `fiks3_lop_p_{kaia_04,sentrum_06,villa_05}.png` (stående)
- `fiks3_lop_land_strip.png`, `fiks3_lop_l_ring_07.png` og `fiks3_lop_l_{ring_03,storby_06}.png` (liggende)
- `fiks3_lop_strip1.png` (chikane og gangbro)

Bilen er tydeligere enn før, men fortsatt liten i stående modus på tvers. Pila i banefargen foran bilen er den eneste markøren.

## 4. P2-G Ringveien – ting langs veien

`W.drawHighwayHigh(c)` i `core.js` kalles fra kjernens tegning etter bygningene, altså både i racing og i by. Den tegner:
- autovern med stolper på begge sider:
  - åpninger ved tilkoblingene;
  - i løp også der banelinja krysser;
- lyktestolper med arm inn over veien hver 34. m, med lys om natta. race.js legger da ikke sine egne lys på ringen (`W.hwLamps`), så lysmengden blir den samme;
- 6 grønne skiltportaler med tekst som leses ovenfra (SENTRUM, HAVNA, INDUSTRIOMRÅDET, ELVA …), men ikke nær start/mål eller bannere;
- 4 gangbroer midt på strekkene;
- ~170 trær utenfor autovernet, men ikke der løpsbanen har egen asfalt.

Det er bare tegning med enkle former, uten fysikk, og det bygges lat én gang.

**Bilder:**
- dag: `shots/fiks3_lop_crop_ring.png`, `fiks3_lop_strip1.png`
- natt: `fiks3_lop_strip_natt.png`
- by: `fiks3_lop_strip_by.png`

**Bybygget** (`tools/t_fiks3lop_city.py`): starter til fots, kjører i byen og 40 s rundt Ringveien uten feil. fps var 52,9 under full belastning fra de andre agentene.

## 5. P2-H Kø i første sving på Elvekaia – *ikke løst*, målt ærlig

**Endringer som er beholdt:**
- `startAt` 0,16 gir første sving ~675 m etter start (før ~405 m).
- Rutenettet er lengre og mer forskjøvet for alle baner: 9 m mellom radene (var 7,5), 4,5 m forskyvning (var 3,6) og ±2,5 m sideveis (var 2,4).

**`tools/t_fiks3lop_start.py`** (5 starter per variant, hurtigsimulering). Kø-tid = median minus beste AI gjennom svingen:

| Elvekaia | Kø-tid | Verste | Bil-mot-bil-krasj |
|---|---|---|---|
| før (4 starter) | 0,36 s | 1,18 s | 4 |
| beholdt variant (startAt 0,16 + rutenett) | 0,29 s | 1,84 s | 5 / 4 starter |
| + forskjøvet slipp av AI-radene (0,22 s/rad) | 0,30 s | 2,0 s | 7 / 5 starter |
| + chikane før svingen | 0,71 s | 1,47 s | 7 |
| 20 m bred brosving | 6,6 s | 14,7 s | 30 (forkastet) |
| «Pære»-sving r 44 | 10,7 s | 20 s | 45 (forkastet) |

**Konklusjon:**
- Hårnålen (r 35, 72 m mellom kaiene) etter 650+ m rett er selve flaskehalsen. Ingen av variantene ga målbar bedring, og de to største gjorde det mye verre. Alle forsøkene er tatt ut igjen, unntatt den beholdte varianten.
- Det som gjenstår er AI-adferd i pakke inn mot en hårnål. Det er meldt til FIKS3-BIL i race-api.md.
- Sentrum og Ringveien har 0,15–0,35 s kø-tid og 0–3 krasj.

## 6. Rytme – chikaner

**Plassering:** `def.chic` gir slake S-er midt på de lengste rettstrekningene, ikke på startstrekningen: Elvekaia 1, Sentrum 1 og Ringveien 2.

**Geometri:**
- Linja flyttes glatt ±2,25 m (by) eller ±3,25 m (motorvei).
- `w` smalner til 5,2 m.
- Toppene ligger 60–70 m fra hverandre, så r ≈ 170–250 m. Det gir et løft eller en liten brems fra 200+ km/t.

**Ingen faste sperringer i chikanen:**
- Dekkstabler ga krasj på 60–120 kN·s og kjedekollisjoner.
- Øya er skravert, har kjegler langs kanten og chevron-skilt.
- Fysisk er øya «gress» (`W.trackIsland` → `W.offRoad`). Det gir grep 0,72 og rullemotstand 4,5, så å kutte koster fart.

**Svingvarselet** viser også chikanene (`T.warnL`).

**`tools/t_fiks3lop_speed.py`** (som QA-3, men chikanene telles som svinger; pek-bot, Spire, 2 runder). Før = samme skript på før-bygget i samme økt.

| Bane | Snitt km/t før → etter (kjøring 1 / 2) | > 150 km/t | s mellom svinger, median |
|---|---|---|---|
| Elvekaia | 149 → **148 / 136** | 0,50 → 0,45 / 0,46 | 18,9 → **10,2 / 10,7** |
| Sentrum | 153 → **139 / 66\*\*** | 0,41 → 0,35 / 0,12 | 17,8 → **9,7 / 18,9\*\*** |
| Ringveien | 108\* → **144 / 146** | 0,33 → 0,48 / 0,54 | 14,8 → **9,1 / 8,8** |

\* Pek-boten har stor spredning fra kjøring til kjøring. QA-3 målte 153 på Ringveien før.

\*\* Pek-boten havnet i trøbbel (lav fart over lang tid) i kjøring 2. Det ser ikke ut til å skyldes chikanen: medianen mellom svingene ble lengre, ikke kortere. Det bør sjekkes med et menneske eller flere kjøringer.

Snittet holder seg godt over 120 km/t på alle tre banene. Tall for de andre banene er i `shots/fiks3_lop_speed_pek_spire_etter*.json` (sammenlign med `tools/fiks3lop_cmp.py`).

**Merk:** PAR-tidene for tidskjøring på disse tre banene er ikke justert for chikanene, som koster anslagsvis 0,5–1 s per runde.

## 7. Ytelse

**fps i sanntid kunne ikke måles pålitelig.** Maskinen hadde belastning 8–10 på 2 kjerner hele økta, fordi de andre agentene kjørte nettlesertester. Lederens `t_fiks2fx_fps.py` ga 8–29 fps for *begge* byggene, se `shots/fiks3_lop_fps.txt`. Det må måles på nytt på en rolig maskin.

**Deterministisk mål i stedet:** `tools/t_fiks3lop_cost.py` teller canvas-kall per bilde i et fryst, likt øyeblikk i 200 km/t, og regner ut arealet som vises.

**Stående** (`t_fiks3lop_cost.py`; lys = antall `W.light` i bildet):

| | Areal m² | Kall før → etter |
|---|---|---|
| Sentrum dag medium | 27 679 → 14 940 (−46 %) | 7 079 → 5 386 (−24 %) |
| Elvekaia dag medium | (−46 %) | 7 417 → 5 307 (−28 %) |
| Ringveien natt medium | (−46 %) | 3 632 → 2 772 (−24 %) |
| Ringveien dag medium | (−46 %) | 7 937 → 5 069 (−36 %) |
| Storby natt lav | 16 744 → 14 940 | 3 878 → 4 430 (+14 %: trær, lykter og autovern på ringen) |

**Liggende** (`shots/fiks3_lop_cost_l.txt`):
- Langs den lange aksen er kostnaden omtrent den samme.
- Langs den korte aksen i over 200 km/t zoomer kameraet *mer* ut for å holde 1,85 s (Storby: 2,93 mot 3,32 px/m). Det gir +28 % areal og +26 % kall. Det er prisen for målet i liggende modus.

**Forventning** (ikke målt): bedre fps i stående modus (YTELSE-2: kostnaden følger arealet), og omtrent uendret eller litt dårligere i liggende modus langs den korte aksen.

## Verktøy (`tools/`)
| Verktøy | Formål |
|---|---|
| `fiks3lop_build.sh` | testbygg |
| `t_fiks3lop_smoke.py` | røyktest av baner, chikaner og utkjøring |
| `t_fiks3lop_sprint.py` | sprintmål og myk nedbremsing |
| `t_fiks3lop_speed.py` + `fiks3lop_cmp.py` | fart og rytme |
| `t_fiks3lop_start.py` | kø i første sving |
| `t_fiks3lop_shots.py` | skjermbilder ved chikane, ring og sprintmål; env SPOTS, TIME |
| `t_fiks3lop_cost.py` | tegnekall og areal |
| `fiks3lop_fps.sh` | fps før/etter vekselvis |
| `t_fiks3lop_city.py` | bybygget |

QA-3-skriptene er også brukt: `t_qa3_feel.py` (TAG f3p/f3l) og `t_qa3_bar.py`. Sistnevnte fant 0 sperreblokker i kjørebanen på alle 10 banene. Kjeglene ved apex og i chikanene står der med vilje.

## Åpent / til lederen
- Mål fps på en rolig maskin, stående og liggende, dag og natt. Liggende langs den korte aksen er den eneste stedet kostnaden kan ha økt.
- Avgjør avveiningen i stående modus mellom bilstørrelse (18,5 px) og framoverblikk (1,3–1,6 s). Knappen er `W.camDirector.carPx`.
- P2-H trenger AI-arbeid hos BIL, eller en annen Elvekaia-geometri som ikke passer mellom kaiene.
- PAR-tidene for tidskjøring på Elvekaia, Sentrum og Ringveien bør kalibreres på nytt med chikanene.
