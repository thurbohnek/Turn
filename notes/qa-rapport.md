# QA – uavhengig spilltest av «Sving – gatekamp» (23.12.2026)

Testet bygget `index.html` (python3 build.py, mods fx, audio, vehicles, racers, destruction, render, race) i headless Chrome.
Stående 390×780 og liggende 844×390 (dpr 2, berøring). Ingen kode i `src/` er endret.

**Verktøy** (alle i `tools/`):
- `qa_help.js` og `qa_lib.py`: logger tekst og knapper, `W.sfx`-kall med argumenter, `W.event`, slowmo og bildetid. Har også en «menneskelig» bot som kjører med ekte pekerhendelser: tommel med pek-og-kjør, GASS/BREMS/NITRO/HÅNDBR.-knapper eller tastatur. Boten følger `W.track.line` med reaksjonstid og støy sideveis.
- `t_qa_career.py`: ny spiller, karriere i sanntid, stående (tittel → meny → løp → resultat → pall → garasje → kjøp → neste løp).
- `t_qa_land.py`: liggende skjerm (innstillinger, garasje, hurtigløp, nattløp med knappe-bot, resultat).
- `t_qa_matrix.py`: 16 kombinasjoner av baner, alle fem løpstyper og dag/skumring/natt i hurtigsimulering → `shots/qa_matrix_pek.txt`.
- `t_qa_audio.py`: måler RMS og spektraltyngdepunkt på lydutgangen i hver fase (meny, nedtelling, løp, nitro, pause, resultat, meny etter løp).
- `t_qa_stuck.py`: finner hvor bilene setter seg fast. `t_qa_fps_drift.py` og `t_qa_drift2.py`: fps i sanntid og drift-prøven.

Skjermbilder ligger i `shots/qa_*.png` og logger i `shots/qa_*.txt` / `*.json`. Konsollfeil: **ingen** fra spillet i noen kjøring. Den eneste feilen er Google-fonten, som test.py blokkerer med vilje.

---

## P1 – må fikses

### P1-1 Kjedeeksplosjon og evig vrak-løkke på østkanten (Stålverksløkka, Storbyløypa)
- **Repro:** Hurtigløp → Stålverksløkka (natt) eller Storbyløypa (bane/sprint) → kjør normalt. Etter ca. 20–40 s står hele feltet fast rundt (648, 536). Det er midt på strekningen langs kartkanten x = W.SIZE.
  Eksplosjoner, `wrecked`, `reset`, eksplosjon igjen: bilene settes tilbake rett inn i bålet. `t_qa_stuck.py` målte 6 eksplosjoner/vrak på 0,6 s.
- **Tall** (`qa_matrix_pek.txt`): Storby-sprint tok 378 s (normalt ca. 100 s), spilleren sto fast i 119 s, 54 tilbakestillinger og 140 krasj. Stål natt: spilleren sto fast i 40 s, 10 vrak og 22 slowmo-kall. Stål utslag: spilleren ble slått ut fordi han satt fast.
- **Skjermbilde:** `shots/qa_stuck_stal_0.png` (brennende biler og bygningsrusk, «Sitter du fast? Tilbakestiller …»).
- **Eier:** LØP (`race.js`: ruta går langs kartkanten og forbi eksplosive rekvisitter fra `W.propSpots` i industrien, som tønner og pumper. Fjern dem langs banen i `cityOff()`). BIL (`racers.js`: `resetRacer` bør hoppe forbi brann og vrak og gi lengre spøkelsestid). Destruction/rusk som sperrer veien.

### P1-2 Lyden fryser i pausemenyen
- **Repro:** Løp → hold gass/nitro → Esc eller ⏸. Utgangen holder seg på −11 dB med samme spekter som i full fart (tyngdepunkt ca. 3200 Hz) i over 4 s. Motor og nitro durer videre, og musikken stopper ikke opp.
- **Årsak:** `audio.js` oppdateres bare fra `W.mods.update`, og `GAME.update` hopper over `W.step` når `scr==='pause'`.
- **Data:** `shots/qa_audio_log.txt`. **Eier:** LYD (demp eller suspender på `W.raceUI.scr==='pause'` / `RS.paused`) eller LØP (kall en `W.sfx.pause(true)`).

### P1-3 Den gamle racerbilen kjører videre på AI etter løpet, og motor, krasj og glass høres i menyene
- **Repro:** Fullfør et løp → FORTSETT → hurtigløp- eller karrieremenyen. `W.player.veh` finnes fortsatt med `driver:'ai'`. I menyen måles −11 til −12 dB med motorspekter (tyngdepunkt ca. 2500 Hz mot ca. 1000 Hz før første løp). På 4 s kom 22 `crash`-, 11 `glass`- og 21 `scrape`-kall: bilen raser rundt i menybyen med trafikk.
- **Eier:** LØP (`leaveRace()`: fjern racerne og sett `W.player.veh=null` før `menuWorld()`).

### P1-4 Drift-prøven går ikke an å vinne, og karrieren låses i klasse C
- **Repro:** Karriere C → løp 3 Gårdstunet (drift, mål 9 000 / 16 000 / 26 000). Med startbilen Spire GTi (forhjulstrekk, drift-stat 0) og kjørehjelp på (standard) blir poengsummen **0** med alle tre kontrollmetodene (pek, knapper med håndbrekk og tastatur). Sladdvinkelen kom aldri over 0,06 rad, mens terskelen i `updDrift` er 0,22.
  Med kjørehjelp av: 110 poeng. Sabel S15 med hjelp: 207 poeng. Altså 1–2 % av bronsemålet.
- Neste løp låses bare opp med pallplass (`eventUnlocked`). Spilleren blir dermed stående på løp 3 av 5 i klasse C. En ny spiller har bare råd til Trofast og kan ikke bruke klasse B-biler i C.
- **Data:** `t_qa_drift2.py`, `t_qa_fps_drift.py`. **Eier:** LØP (`driftGoals`/`CAREER.C[2].goal` kalibrert mot autopilot; poengformelen og terskelen). BIL (stabilitetshjelpen tar knekken på sladden; `W.assist.stabilitet` bør løsnes i drift-modus). Vurder også at drift-løpet ikke skal stoppe karrieren.

### P1-5 Toppen av skjermen er dekket av HUD i stående modus, så man ser ikke framover
- **Repro:** Et hvilket som helst løp på 390×780 der man kjører nordover (`shots/qa_p_04_intro3.png`, `qa_p_lop1_2.png`).
  Plasseringspanelet, rivallista, pause/zoom og minikartet dekker nesten den øverste tredjedelen (y 20–420 av 780 px i CSS). Speedometer og knapper dekker den nederste fjerdedelen. Bilen står midt på skjermen, så synsfeltet framover mot nord er ca. 150 px, altså under ett kvartal.
  Kameraets framoverblikk tar ikke hensyn til hvor HUD-en ligger.
- **Eier:** LØP (`drawRaceHUD`: gjør toppfeltet kompakt, flytt rivallista og del ut skjermen. `W.camDirector`: forskyv bilen mot den siden som er fri for HUD, eller zoom mer ut i stående modus).

---

## P2 – bør fikses

| # | Problem | Repro / skjermbilde | Eier |
|---|---|---|---|
| P2-1 | **Alle krasjlyder er «metal».** I 16 løp fikk `W.sfx.crash` materialet `'metal'` i nesten alle kall, også mot betongsperringer, dekkstabler og gjerder (`sfx-argumenter crash` i `qa_matrix_pek.txt`). LYDs materialbank (betong, dekk, gjerde) blir aldri brukt. | `t_qa_matrix.py` | BIL (`vehicles.js`/`racers.js`: send `b.kind`/`mat` for `kind:'barrier'`) |
| P2-2 | **Speedometeret ligger oppå tommelfeltet** for pek-og-kjør (stående). Tommelen dekker farten og giret, og joystick-ringen tegnes over måleren. | `qa_p_lop1_2.png`, `qa_p_lop1_6.png` | LØP (`drawSpeedo`-plassering) |
| P2-3 | **Innstillinger i liggende modus:** GRAFIKK-valgene, tastaturhjelpen og NULLSTILL FREMGANG havner under skjermkanten (y = 401–503 på 390 px høy skjerm). De kan ikke nås, og skjermen kan ikke rulles. | `qa_l_02_innst.png` | LØP (`scrSettings`: to kolonner eller rulling) |
| P2-4 | **Resultat i liggende modus:** premien «+390 kr» dekkes av KJØR IGJEN/FORTSETT. | `qa_l_06_res.png` | LØP (`scrResults`) |
| P2-5 | **Garasjen:** pengesaldoen («1 400 kr») og GARASJE-tittelen tegnes inni og under utstillingssirkelen og er nesten uleselige. Bakgrunnen er en stripete åker (grønn/brun), som ser ut som en feil og ikke som en garasje. Trimmesiden viser ikke navn på nivået (Gatetrim/Sport/Racing), ingen beskrivelse og ingen statistikk før og etter kjøpet. | `qa_p_09_trim.png`, `qa_p_12_biler.png` | LØP (`scrGarage`, `showcaseSpot`) |
| P2-6 | **Byens bygningsnavn skinner gjennom menyene.** «MAT», «KAFÉ» og «BRANN» ligger bak logoen og mellom menyknappene og på tittelskjermen («BRANN» under «TRYKK FOR Å STARTE»). Det ser uferdig ut. | `qa_p_00_tittel.png`, `qa_p_01_hoved.png`, `qa_p_02_karriere.png` | LØP (`menuWorld`, slå av bygningsetiketter) / GRAFIKK |
| P2-7 | **AI-balanse i klasse C:** i alle bane-/sprintløp med Spire vinner Bolt Rallye R4 (0–100 på 4,0 s mot Spires 7,9 s), mens Gamle Trofast blir sist eller havner utenfor. Feltet er todelt: én uslåelig bil og resten lette å kjøre forbi. Pek-boten med støy gikk fra 6. til 2. plass i første sving i første løp, fordi AI-bilene klumper seg og krasjer i sving 1 (`qa_p_lop1_4.png`, `qa_l_lop_2.png`). | `qa_matrix_pek.txt` (i 12 simulerte løp mot motstandere vant Bolt-føreren 9. Spilleren ble 2. i 7 av dem. Bolt vant også begge sanntidsløpene.) | LØP (`startRace`: like biler per klasse, eller AI-bil ≈ spillerens) og BIL (AI i sving 1) |
| P2-8 | **Lite penger for 2.-plass:** 900 kr for 2. plass i første løp. Den billigste trimmen koster 1 800–3 000 kr, og den neste bilen 6 000/18 000 kr. Etter ett løp har man råd til én oppgradering. Progresjonen føles treg, og drift-låsen (P1-4) gjør det verre. | `qa_p_05_resultat.png` | LØP (premier) / BIL (priser) |
| P2-9 | **fps om natta og ved eksplosjoner:** Sanntid med 8 biler: dag 57 fps (p95 17 ms), natt 49 fps (verste 5 s-vindu 41), Stål natt med eksplosjoner 42 fps i snitt. Verste 5 s-vindu der var **23 fps** (p95 67 ms). Kvaliteten sto allerede på «lav». | `t_qa_fps_drift.py` | GRAFIKK (eksplosjoner/brann + lyskart om natta) |
| P2-10 | **Pallen:** bloom og fyrverkeri brenner ut hele venstre del av bildet. Sølvblokken er hvit, så «2» nesten forsvinner, og bilene står flatt (ingen høyde). | `qa_p_06_pall1.png` | GRAFIKK (bloom-tak) / LØP (`startPodium`) |

## P3 – kan fikses

- **Symbolet ◐ i «Skumring»** blir et halvt «‹»-tegn i fonten. Bruk et symbol som finnes i fonten. (`qa_l_04_hurtig.png`, LØP)
- **Svart lakk** (#111216) er usynlig mot bakgrunnen i lakkvelgeren. Den trenger en kantlinje. (`qa_p_11_lakk.png`, LØP)
- **Førerstilen «jevn»** i `DRIVERS` finnes ikke hos BIL og faller tilbake til «balansert». Rett navnet. (LØP)
- **Rivallista ved start** viser «−0.4s» mot en bil man står bak i ro. Den kan vente til etter første sjekkpunkt. (`qa_p_04_intro1.png`, LØP)
- **`W.sfx.tire` kalles ca. 70 ganger/s** og `music.setIntensity` hvert bilde. Det er billig ifølge LYD, men kan reduseres (BIL/LØP).
- **Tittelskjermen er motorens generiske.** Den viser ingen bil, ingen fart og ingen lyd før man trykker. Det første inntrykket selger ikke et racingspill. (`qa_p_00_tittel.png`, LØP)
- **Slowmo** er ikke for hyppig i vanlige løp (2–6 per løp). I kaosløpene i P1-1 kom det derimot 16–28 slowmo-kall, og kameraet ble dratt fra spilleren til andres vrak (`focus` på `wrecked`). Begrens slowmo og fokus når det ikke gjelder spilleren. (core.js `camDirector`, LØP)

## Det som fungerer (kort, for å kalibrere)
- Hele flyten fungerer stående og liggende uten konsollfeil: tittel → meny → karriere → løp → resultat → pall → garasje → kjøp → neste løp. Lagringen fungerer.
- Alle fem løpstypene og alle 8 banene fullføres i hurtigsimulering (16/16 kombinasjoner endte i `results`). Ingen bil havnet utenfor kartet, og ingen fikk NaN.
- Pek-og-kjør med bremsehjelp er faktisk kjørbart med tommelen i bånn. Boten holdt seg innenfor banen (maks 4–6 m fra midten), uten tid utenfor.
- Lyden låses opp ved berøring og varierer tydelig mellom tomgang, nedtelling med gass (turtallsbrøl), full gass og nitro (tyngdepunktet stiger fra ca. 2500 til ca. 3300 Hz). Nedtellingspip og musikktemaer skifter riktig (meny → race/natt → meny).
- Natt ser stemningsfull ut, med bremselys, gatelys og vinduer (`qa_l_lop_5.png`).

---

## Gåsehud-vurdering (ærlig)

Spillet har riktig tilbehør, men gir ingen gåsehud ennå. I dag føles det som et kompetent byspill med racingpynt. Grunnene:

1. **Man ser ikke banen.** I stående modus spiser HUD-en framoverblikket, og svingene kommer brått. Fart føles ikke fart når man ikke ser det man raser mot. Banene er rutenett med 90°-kryss hvert 72. meter, så farten ligger mest på 40–90 km/t. Det blir mye bremsing og lite flyt. Toppfarten på over 200 km/t brukes nesten aldri.
2. **Det mangler høydepunkter i løpet.** Det skjer lite mellom start og mål: ingen nærkamper fordi feltet sprekker i sving 1, få nesten-kollisjoner (0–7 per løp) og hopp som knapt merkes. De filmatiske øyeblikkene utløses mest av andres vrak og ikke av spillerens egne prestasjoner.
3. **Lydbildet ødelegges av feil.** Motorlyden er god på papiret, men krasj er alltid metall, motoren durer i pausen og bilen bråker i menyen. Det er slike ting som får et spill til å føles billig.
4. **Kaos uten mening.** Eksplosjonsløkkene på østkanten er det eneste stedet det virkelig smeller, og der er det en feil og ikke et høydepunkt.
5. **Progresjonen stopper i løp 3.** En ny spiller kommer aldri til de kule bilene.

### De 5 viktigste forbedringene
1. **Rett P1-1–P1-4** (eksplosjonsløkka, lyd i pause og meny, drift-låsen). Uten dette tåler spillet ikke en ny spiller.
2. **Kamera og HUD for stående mobil:** samle HUD i to tynne striper, og la kameraet legge bilen i den delen av skjermen som er fri for HUD, med mer framoverblikk (zoom ut ved fart). Varsle neste sving på banen med en stor pil eller chevron-sperringer.
3. **Baner med flyt:** avskårne hjørner, slake kurver, minst én lang rettstrekning med hopp per bane og bredere svinger. Da kommer man opp i 150+ km/t og får bruk for nitro, slipstrøm og driften.
4. **Jevnere felt og nærkamp:** like biler per klasse, AI som holder seg i en flokk (gummistrikk mot spilleren, ikke bare ±7 %) og kjører pent i sving 1. Belønn forbikjøringer og nesten-kollisjoner med lyd og et lite kamerarykk. Da kommer «gåsehud-øyeblikkene» fra spillerens egen kjøring.
5. **Lyd med materiale og tyngde:** riktig materiale per sperring, publikumsbrøl som stiger ved forbikjøring og på siste runde, ducking under pause og meny, og en sterkere målgang (lyd + slowmo + fyrverkeri) for spilleren. Riktig lyd er det som gjør mest for følelsen.
