# QA-2 – uavhengig spilltest etter fartsrunden (23.12.2026)

Testbygg: `python3 build.py out/qa2.html` (samme moduler og størrelse som `index.html` 05:41). Headless Chrome, stående 390×780 og liggende 844×390 (dpr 2, berøring). Ingen kode i `src/` er endret.
Maskinen var stort sett ledig (load 0,5–2,5) under fps-målingene.

**Nye verktøy** (`tools/`):
- `t_qa2_speed.py`: fart per bane, hurtigsimulering med pek-bot og Spire, 2 runder, 5 AI → `shots/qa2_speed_pek_spire.json`.
- `t_qa2_feel.py`: sanntid, tid fra trykk i menyen til KJØR, framoverblikk i meter og sekunder, fartslinjer og risting, bildeserier `shots/qa2_<bane>_NN.png`, tid fra målgang til resultat.
- `t_qa2_audio.py`: nivå per buss og ducking hvert 0,25 s gjennom et helt løp, og `W.sfx`-kall med argumenter.
- `t_qa2_nitro.py`: nitro holdt inne.
- `t_qa2_matrix.py`: 21 kombinasjoner, Elvekaia er med, og krasjmaterialene telles.
- `t_qa2_career.py`: karriere med pause, fortsett og avslutt.
- `t_qa2_flow.py`: intro, pause, avslutt, start på nytt, garasje.
- `t_qa2_load.py`: oppstart.

Jeg kjørte også de gamle skriptene `t_qa_stuck`, `t_qa_land`, `t_qa_audio`, `t_qa_fps_drift` og `t_fikslyd_flyt` på nytt.

**Konsollfeil: ingen** fra spillet i noen kjøring. Den eneste er Google-fonten, som test.py blokkerer med vilje.

---

## 1. Er det som QA fant sist, rettet?

| # | Status | Bevis |
|---|---|---|
| P1-1 Eksplosjonsløkke | **rettet** | `t_qa_stuck`: Stål natt og Storby sprint ga 0 eksplosjoner og 0 `wrecked`, bare 1–2 vanlige tilbakestillinger. `t_qa2_matrix`: alle 21 kombinasjoner ble fullført med 0 `wrecked`. Storby-sprint tok 55,7 s (før 378 s). |
| P1-2 Lyd fryser i pause | **rettet** | `t_fikslyd_flyt`: i pause er motor- og verdensbussen −64 dB etter 0,25 s og −120 dB etter 3 s. Bare dempet musikk er igjen (−24 dB), og scenen er `pause`. Løpstiden står stille i pause (10,436 s før og etter 1,5 s). |
| P1-3 Bil på AI i menyen | **rettet** | Etter løp og etter AVSLUTT LØPET er `player.veh` = null, `racers` = 0, og motor- og verdensbussen er −120 dB i menyen. |
| P1-4 Drift-prøven og karrierelåsen | **rettet** (for drift) | Gårdstunet med Spire: knapp-boten fikk 8 315 poeng (bronse), tastatur 13 300 (bronse) og pek 63 181 (gull). Drift og tid er merket «Valgfri». Se likevel ny P1-B: karrieren kan fortsatt stoppe i løp 1. |
| P1-5 HUD dekker framoverblikket | **delvis** | Toppstripa er nå 58 px, og bunnen er 220 px. Kameraet legger bilen i det frie feltet (`qa2_kaia_*.png`). Kjører man **på tvers** i stående modus, ser man likevel bare 45–64 m (≈1,3 s) fram i 120–160 km/t (se P2-A). |
| P2-1 Krasj er alltid «metal» | **delvis** | Fordelingen i 21 løp: metal 503, bil 201, mur 47, betong 44, gjerde 43, tre 37, glass 4, `concrete` 2, plast 1, `undefined` 1, **dekk 0**. Metall er fortsatt 57 %, og dekkstabler gir aldri `dekk`. |
| P2-2 Speedometeret under tommelen | **rettet** | Den digitale måleren står over knappene til høyre (`qa2_kaia_07.png`). |
| P2-3 Innstillinger i liggende modus | **rettet** | To kolonner, og alt er innenfor skjermen (`qa2_l_02_innst.png`). |
| P2-4 Resultat i liggende modus | **rettet** | Premien står fritt (`qa2_l_06_res.png`). |
| P2-5 Garasjen | **rettet** | Garasjegulv, stripe for saldoen og «Standard → Gatetrim +4 aks.» (`qa2_strip_gar.png`). En liten overlapp er igjen, se P3. |
| P2-6 Bygningsnavn i menyene | **delvis** | Hoved-, karriere- og hurtigløpsmenyen er rene. «MAT» skinner gjennom på **pauseskjermen** (`qa2_p_pause.png`) og på resultatet i liggende modus (`qa2_l_06_res.png`). |
| P2-7 AI-balanse (Bolt vinner) | **ikke rettet** | I alle 13 løp i `t_qa2_matrix` der en AI vant, var vinneren en **Bolt Rallye R4** (13 av 13). Spilleren vant de 2 andre. Karrieren og hurtigløpet viser det samme: Bolt tok 1. og 2. plass. `W.carStats`: Bolt har kraft 3,75 og grep 6,1, mot Spires 3,25 og 5,6. |
| P2-8 Lite penger | **rettet** | 6. plass i karriereløp 1 ga 670 kr, slik at man hadde 3 670 kr. Det holdt til motortrim til 2 500 kr. |
| P2-9 fps natt og eksplosjoner | **rettet** | Sanntid, 8 biler: Sentrum dag 55,4 fps (verste 5 s-vindu 48,8), Sentrum natt 56,2 (49,8; Auto satte kvaliteten til «lav»), Stål natt 58,2 (54,5). Feel-løpene: 56,6–58 fps, p95 16,8 ms. |
| P2-10 Pallen | ikke testet på nytt | Jeg fikk ingen pallplass i sanntid. Se FIKS-LØPs `fiks_lop_p_maal*.png`. |

---

## 2. Fartsfølelse (det viktigste for Ørjan)

### Tall per bane (pek-bot med Spire, 2 runder, `qa2_speed_pek_spire.json`)
| Bane | Lengde | Svinger/runde | Snitt km/t | Topp km/t | Andel > 150 km/t | Andel < 60 km/t | Svingfart | s mellom svinger (median / min) |
|---|---|---|---|---|---|---|---|---|
| Sentrumsringen | 828 | 6 | 79 | 145 | 0 % | 16 % | 64 | 6,1 / 3,3 |
| Broløkka | 984 | 4 | 95 | 177 | 8 % | 21 % | 63 | 7,0 / 5,6 |
| Fem broer | 1389 | 8 | 85 | 145 | 0 % | 16 % | 77 | 8,4 / 5,8 |
| Villaveien | 972 | 6 | 80 | 163 | 1 % | 28 % | 64 | 6,3 / 3,7 |
| Stålverksløkka | 840 | 4 | 85 | 145 | 0 % | 24 % | 59 | 8,3 / 7,5 |
| Skogsrally | 696 | 4 | 79 | 144 | 0 % | 17 % | 63 | 6,9 / 6,2 |
| Gårdstunet | 828 | 6 | 75 | 163 | 1 % | 21 % | 64 | 5,9 / 3,2 |
| Storbyløypa | 1679 | 8 | 88 | 165 | 3 % | 23 % | 60 | 8,1 / 5,6 |
| **Elvekaia** | 1416 | 4 | **106–109** | **211–216** | **19–31 %** | 19–25 % | 68 | 6,7–9,4 / 3,4 (maks 17,6) |

- **Akselerasjonen er god.** Fra start var farten 87 km/t etter 4,0 s og 158 km/t etter 8,0 s (Elvekaia, sanntid). Girskiftene kommer ofte.
- **Toppfarten brukes nesten aldri.** På 8 av 9 baner flater farten ut på 145–177 km/t, og man ligger over 150 km/t i 0–8 % av tida. Rettstrekningene er rundt 140 m, så man rekker å komme opp i ca. 145 km/t før man må bremse ned til 60–65 km/t i hver 90°-sving, altså hvert 6.–8. sekund. **Elvekaia er den eneste banen som føles rask**, med 19–31 % av tida over 150 km/t.
- **Fra trykk til KJØR:** 3,08 s fra START LØPET til KJØR. Med trykk på skjermen tar det **1,25 s**. Fra målgang til resultatskjermen tar det 3,4–3,8 s. Oppstart til tittel og hovedmeny tar 0,4 s. AVSLUTT LØPET går rett til menyen. Ingen ventetid føles treg.
- **Kameraets framoverblikk** (`t_qa2_feel`, framover til det HUD-frie feltet):
  - Elvekaia: median 52 m / 1,36 s. Over 120 km/t er det 64 m / **1,31 s**, og minimum 45 m.
  - Sentrum: 40 m / 1,84 s. Over 120 km/t er det 59 m / 1,59 s.
  - Storby: over 120 km/t er det 56 m / 1,53 s, og minimum **32 m**.
  - Bilen skyves riktig bakover (x ≈ 99 av 390 px når den kjører østover). I stående modus er skjermen likevel bare 390 px bred, så ved 158 km/t på tvers ser man ca. 60 m fram. Synsfeltet er 66×132 m.
- **Fartslinjer og risting syns nesten ikke** (`qa2_crop2.png`, 158 km/t). Fartslinjene har alfa på høyst 0,16 ved 158 km/t (`min(.32, kk*.26)`, kk ≈ 0,6). De er hvite med «lighter» oppå lys asfalt, og de stråler ut fra **skjermens midte**, ikke fra bilen, som står ved x ≈ 100. Mesteparten havner under HUD-en. Ristingen (trauma) er 0,07 ved 158 km/t. Et stillbilde i 158 km/t ser ut som et stillbilde i 60 km/t.
- **Bilen er liten i fart.** Ved zoom 4,7 er Spire ca. 16 CSS-px lang, mens navneskiltene til AI-ene er større enn bilene og dominerer bildet.
- **Sakte film** kommer 7–8 ganger per løp på 70–80 s (`t_qa2_career`), altså omtrent hvert 9. sekund. Andres krasj (0,5 i 0,4 s) og nesten-kollisjoner (0,6 i 0,3 s) teller med. For en spiller som vil ha mer fart, er det brems på opplevelsen.

---

## 3. Prioritert liste over nye funn

### P1 – må fikses

**P1-A Nitro «stammer» når man holder knappen inne med tom tank. Hver gang gir det kamerarykk, risting, uskarphet, nitrolyd og vibrasjon.**
- **Repro:**
  1. Start et løp.
  2. Hold N2O (eller Shift) inne til tanken er tom, og fortsett å holde.
- **Måling** (`t_qa2_nitro.py`): med tom tank kom 2,4 `nitro_on`/s, 2,3 kamerarykk/s (`punch(.82,.8)` zoomer ut i 0,8 s) og 2,2 vibrasjoner/s. I et liggende sanntidsløp med knappe-bot kom **281 `nitro_on`** (`qa2_land_run.txt`).
- **Følge:** bildet pumper inn og ut i en uendelig løkke, og nitrolyden og blitsen gjentas.
- **Årsak:** `racers.js` `nitroUpdate` slår på igjen så snart `v.nitro > .02`. Regenereringen tar den over grensa hvert ~0,4 s, og tømmingen slår den av med en gang.
- **Eier:** BIL. Innfør hysterese: krev f.eks. ≥ 0,15 eller at knappen slippes etter at tanken er tom. LØP (`core.js` camDirector) bør i tillegg begrense `nitro_on`-rykket til én gang per 1,5 s.

**P1-B En middels spiller blir stående på karriereløp 1, fordi Bolt-AI vinner alt.**
- **Repro:** ny spiller → KARRIERE → Sentrumsringen → kjør med vanlig pek-og-kjør. Elvekaia låses bare opp med pallplass.
- **Måling:**
  - Pek-boten (sideveis støy, ingen nitro i pek-modus) ble **6. i karriereløp 1 begge gangene** (`qa2_p_05_resultat.png`).
  - I 14 hurtigløp mot AI kom boten på pallen i ca. halvparten, men vant aldri mot Bolt. Bolt vant 13 av 13 løp som en AI vant.
  - Avstanden til vinneren er 7–14 s på 2 runder.
- Boten er ikke et menneske, men tallene viser at feltet ikke er jevnt: det er Bolt og så resten.
- **Eier:** LØP (`startRace`: ingen Bolt i C-løp 1–2, eller like biler; vurder at løp 2 åpnes etter fullført løp 1, som drift og tid). BIL (`aiEqualize` virker ikke nok på Bolt; grepet er ikke utjevnet).

### P2 – bør fikses

| # | Problem | Repro / bevis | Eier |
|---|---|---|---|
| P2-A | **Kort framoverblikk på tvers i stående modus:** 1,3 s (45–64 m) over 120 km/t, minimum 32 m. Svingene kommer brått. | `t_qa2_feel` på Elvekaia og Storby, `qa2_strip_kaia.png` | LØP (core camDirector: zoom mer ut eller legg bilen helt ut mot kanten når farten går på tvers i stående modus. Et stort varsel om neste sving (chevron/pil) 2 s før.) |
| P2-B | **Fartslinjene syns ikke, og de stråler fra skjermens midte og ikke fra bilen.** Ristingen er nesten null. | `qa2_crop2.png`, render.js `drawSpeedLines` | GRAFIKK (alfa 0,35–0,5, sentrum = bilens skjermposisjon motsatt fartsretningen, mørke/lyse striper etter bakgrunnen, gjerne «streaks» på veimerkingen). LØP (trauma ≥ 0,15 fra 150 km/t) |
| P2-C | **Banene holder farten nede:** snitt 75–95 km/t og topp ca. 145 km/t på 8 av 9 baner. Bare Elvekaia bruker toppfarten. | Tabellen over | LØP (flere baner med lange strekk og slake 45°-kurver, f.eks. en Elvekaia-variant i hver bydel. Ta Elvekaia tidlig i karrieren: den er løp 2 i C, men låst.) |
| P2-D | **Musikken pumpes ned av ducking.** Krasj-duckingen (×0,35 = −9 dB) er aktiv **39 % av løpstida**. Musikken ligger på median −24 dB mot motoren på −18 dB, og er under −30 dB 19 % av tida. Den bærer ikke, den hikker. | `t_qa2_audio.py`: `duck` median 0,64, p10 0,27 | LYD (duck bare på spillerens egne store krasj, dybde ≈ 0,6, høyst én gang per 2 s og ingen forlengelse fra `shot`-lyder. Motor-duckingen 0,22 kan bli ≈ 0,12. Musikken bør ligge ca. 3 dB under motoren.) |
| P2-E | **Krasjmaterialet er fortsatt for ofte metall**, `dekk` brukes aldri, og `concrete` og `undefined` lekker ut. | `t_qa2_matrix` (tall i del 1) | BIL (`matOf`: dekkstabler → `dekk`, ingen engelske navn, standard `betong` i stedet for `metal` mot fortauskant og mur) |
| P2-F | **Sakte film for hyppig** for et spill som skal føles raskt: ~8 per løp, også for andres krasj og nesten-kollisjoner. | `t_qa2_career` slowmo-kall | LØP (core camDirector: bare spillerens store krasj, hopp og fotofinish. Nesten-kollisjon = punch uten slowmo.) |
| P2-G | **Bygningsnavn i pause og resultat** («MAT»). | `qa2_p_pause.png`, `qa2_l_06_res.png` | LØP (`W.setSigns(false)` også i pause og resultat) |

### P3 – kan fikses
- AVSLUTT LØPET har ingen bekreftelse, så et feiltrykk koster løpet. Esc på resultatskjermen gjør ingenting. (LØP)
- Hurtigløp: beskrivelsen («…kontortårnene og en rask S-sving») går inn under ›-knappen, og «Rundbane mot motstandere» ligger oppå veistriper uten bakgrunn (`qa2_hurtig.png`). Beskrivelsen av Sentrum nevner en S-sving som er forenklet bort. (LØP)
- Garasjen: kjøpsmeldingen «Motor: Gatetrim montert» dekker bilnavnet og «Klasse C · I BRUK» (tekstsjekk OVERLAPP, `qa2_p_11_lakk.png`). (LØP)
- Drift i hurtigløp utenfor Gårdstunet kan ikke vinnes: Villaveien ga 263 poeng og Elvekaia 5 024 (bronse 7 100). Målet skaleres bare med lengden. (LØP `driftGoals`)
- Enkelte AI-biler står fast i 6,8–7,6 s (Villaveien og Elvekaia, `qa2_speed`). (BIL)
- AI-navneskilt dekker bilene i fart. Vurder å vise bare de nærmeste 2–3, eller tone dem ut over 100 km/t. (LØP)
- `W.sfx.tire` kalles ~57 ganger/s og `music.setIntensity` ~52 ganger/s. Det er billig, men unødvendig. (BIL/LØP)
- Tittelskjermen viser fortsatt ingen bil, ingen fart og ingen lyd før man trykker. (LØP)

## 4. Lyd – logg og vurdering
- **Nivåer:**
  - Meny: musikk −16 til −18 dB, utgang −10 til −12 dB.
  - Løp: motor median −18 dB, verden −17,5, musikk −24,3 (p10 −32, p90 −17), utgang −11.
  - Pause: verden −120, musikk −24.
  - Målgang: UI-bussen −14 dB (jingle), musikk −16.
- **Lydkall per sekund i løp:**
  - Hyppige: `tire` 57, `music.setIntensity` 52.
  - Middels: `play` 1,7, `scrape` 0,7, `crash` 0,5, `glass` 0,2, `land` 0,2.
  - Engangskall: `countdown` 1 og 0, `crowd` 0,9 og 1, `cheer`, `sting('lose')`.
- `play('click')` kalles gjentatte ganger på samme verdensposisjon (bom eller kjegle?). Det er ufarlig, men verdt å se på.
- **Bærer musikken?** Ikke ennå. Den ligger 6 dB under motoren og blir dukket med 9 dB i nesten 40 % av tida. Musikken oppleves derfor som noe som kommer og går, ikke som et drivende lydspor. Pause, meny og fanfarer fungerer nå riktig.

---

## 5. Gåsehud-vurdering (ærlig)

**Mye bedre enn sist.** De grove feilene er borte (eksplosjonsløkka, lyd i pause og meny, drift-låsen, HUD-rotet), og menyflyten er rask: 1,25–3 s til KJØR og 3,5 s til resultatet. fps holder seg på 55–58. Akselerasjonen er kvikk, og Elvekaia gir for første gang en ekte «nå går det fort»-strekning.

**Men det gir fortsatt ikke gåsehud, og det kommer neppe til å føles «raskt nok» for Ørjan ennå.** Bilene er raskere, men opplevelsen av fart er ikke fulgt med:
1. På 8 av 9 baner kommer man aldri over ca. 145 km/t, fordi det kommer en 90°-sving hvert 6.–8. sekund.
2. Bildet sier ikke «fart»: fartslinjene syns ikke, ristingen er nesten null, bilen er liten, og navneskiltene dominerer.
3. Kjører man på tvers i stående modus, ser man bare 1,3 s fram.
4. Sakte film og musikk-ducking bryter rytmen hele tida.
5. Feltet er Bolt og så resten. Dermed blir det få nærkamper, og en ny spiller kan bli stående på løp 1.

### De 5 viktigste neste stegene
1. **Rett nitro-stammingen (P1-A)** og **feltbalansen og karrierelåsen (P1-B)**. Begge treffer alle spillere i første løp.
2. **Synlig fart (GRAFIKK/LØP):** kraftigere fartslinjer fra bilen, «streaks» i veimerkingen og lyktestolpene, trauma og FOV-pust over 150 km/t, og et nitro-rykk med tydelig flamme og lydbrøl. Tone ned navneskiltene i fart.
3. **Baner med flyt (LØP):** gi hver bydel minst ett langt strekk og slake kurver (45° eller større radius) slik at man kommer over 180 km/t. Gjør Elvekaia tilgjengelig tidlig (i dag er den låst bak pallplass).
4. **Kamera for stående modus (LØP):** mer zoom ut eller kantplassering når man kjører på tvers, og et tydelig varsel om neste sving 2 s før (pil eller chevron-sperringer). Mål: ≥ 2 s framoverblikk over 150 km/t.
5. **Rytme i lyd og kamera (LYD/LØP):** sakte film bare på spillerens egne høydepunkter, krasj-ducking bare på spillerens krasj og grunnere, og musikken løftes ca. 3 dB slik at den bærer løpet.

*Logg-filer:*
- `shots/qa2_speed_run.txt`, `qa2_feel_run.txt` og `qa2_feel_log.txt`.
- `qa2_audio_run.txt`, `qa2_matrix_run.txt` og `qa2_career_run.txt`.
- `qa2_land_run.txt` og `qa2_matrix_pek_spire.json`.

*Skjermbilder:*
- `shots/qa2_*.png`, med samlebilder i `qa2_strip_{kaia,sentrum,intro,gar,meny}.png`.

`CHANGES-CLAUDE.md` er ikke oppdatert (QA endrer ikke kode). Lederen kan føre inn rapporten.
