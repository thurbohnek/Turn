# FIKS-LØP – rapport (race.js, core.js, én linje i render.js)

Bygg: `python3 build.py out/fikslop.html` (index.html er ikke bygget på nytt av meg). Ingen konsollfeil i noen kjøring (bare den blokkerte Google-fonten).

## P1
- **P1-1 Eksplosjonsløkka – årsak funnet og fjernet.** Drivstofftankene på raffineriet (kvartal 8,7) var plassert utenfor kvartalet: den andre tankkolonnen sto midt i veien langs østkanten (x ≈ 636–654, y 516–556), altså nøyaktig ved (648, 536). Bilene rev tankene → tank smalt → vrak → reset inn i bålet. core.js holder nå tankene innenfor kvartalet (samme antall rng-kall, så resten av byen er uendret).
  I tillegg: `defuse()` i race.js fjerner eksplosive rekvisitter innen 26 m (+halv banebredde) fra banelinja og faste rekvisitter som står inne i kjørebanen, avvæpner resten, setter `blown=true` på alle tanker og `W.raceNoExplode=true` (FIKS-BIL bruker flagget). `t_qa_stuck.py`: 0 eksplosjoner/vrak på Stål og Storby (før: 6 på 0,6 s). `t_qa_matrix.py`: alle 16 kombinasjoner fullført, 0 `wrecked`, Storby-sprint 53 s (før 378 s).
- **P1-3 Bil på AI etter løpet.** Årsaken var at `leaveRace` satte `raceMode=false` før `menuWorld`, så byen aldri ble nullstilt. Ny `clearRace()`: fjerner alle racerbiler, `W.player.veh=null`, `W.player.mode='meny'` (ellers gyter vehicles.js en ny personbil), `W.sfx.stopAll()`, hendelsen `race_leave`, og menyen bygger byen på nytt. Målt: `player.veh` = null i menyen, ingen motor-/krasj-/glasskall der (`t_qa_audio.py`).
  Pause: `W.sfx.pause(true/false)` + hendelsen `pause{on}` (FIKS-LYD eier selve dempingen).
- **P1-4 Drift.** Stabilitetshjelpen er av i drift-løp, `W.driftAssist=true` (FIKS-BIL har laget drift-assist), terskel 0,22 → 0,10 rad, poeng ×10, mål `lengde × runder × 5 / 12 / 25`. Målt 2 runder Gårdstunet med Spire: håndbrekk-knapp-bot 12 751 (bronse 8 300), tastatur 25 761 (sølv 19 900), pek-og-kjør 56 453 (gull 41 400). Før: 0 poeng.
  Karrieren låses aldri: drift og tidskjøring er merket «Valgfri», og neste løp åpnes når de er kjørt én gang (uansett medalje), eller med pallplass i løpet før.
- **P1-5 HUD i stående modus.** Ny kompakt toppstripe (50 px: plassering, runde/tid, beste/delta, pause), et lite minikart under lydknappen og zoom-knapper under det. Rivaler (▲ foran/▼ bak med tidsgap) vises i én tynn linje først etter første sjekkpunkt. Farten vises som en digital måler over knappene til høyre (stående), altså utenfor tommelfeltet. I liggende modus står en rund måler til venstre for knappene, og minikartet står oppe til venstre.
  Kamera (core.js): race.js oppgir HUD-feltene (`camDirector.safe`), og bilen midtstilles i det frie feltet og skyves bakover etter fart og retning (framoverblikk 0,55–0,85 s, begrenset av feltet). Zoomer ut til 0,46 × ved ~150 km/t.

## Fart («Går alt for tregt»)
- **Baner med flyt.** Hjørnene er ekte sirkelbuer med radius 14 m (var en bezier med en topp på ca. 10 m), og banen er 11 m bred i svingene, så ideallinja kan kutte over fortauskanten (murer og bygninger står ≥ 8,4 m fra krysset). Rutene er forenklet med færre 90°-svinger etter hverandre: Sentrum 8→6 hjørner, Broløkka 8→4, Villa 8→6, Stål 6→4, Skog 6→4 og Storby 12→8 (snarveien er fjernet).
- **Ny bane «Elvekaia»** (motorvei langs elva, 2 × 648 m rettstrekning og to broer, 1 416 m). Pek-boten med Spire har 32–33 m/s i snitt per runde, og toppfarten er over 200 km/t. Banen er med i karrieren (C, B, A og S) og i hurtigløp.
- **Kamera og effekter:** fartslinjer fra ~90 km/t, uskarphet og lett risting over ~150 km/t, kraftigere rykk ved nitro. Sakte film har nedkjøling (krasj 6 s, hopp 5 s, nesten-kollisjon 6 s), og kameraet hopper ikke lenger til andres vrak.
- **Tempo:** KJØR kommer etter ≈ 2,9 s (intro 0,5 s + 3 × 0,8 s), og et trykk hopper over introen. Resultatet kommer 3,6 s etter målgang (2,6 s i drift og tid). Perfekt start (BIL) vises på turtallsmåleren.
- **Tidsmål:** medaljetidene bygger på målt PAR per bane (Spire, pek-bot, etter BILs fartsøkning) og skaleres etter ytelsen til bilen man kjører: gull 0,97 × PAR, sølv 1,05 ×, bronse 1,15 ×.

## Sterkere målgang
Stor «SEIER!»/«N. PLASS» med tid og bane (banner med glød), blink, sakte film (0,22 i 1,7 s for pallplass), risting, hendelsen `cheer{veh,pos,k}` og `W.sfx.cheer`, konfetti for pallplass og 3–9 fyrverkerier over mållinja. Timeren fryser på slutttiden («I MÅL»). Skjermbilder: `shots/fiks_lop_p_maal*.png`.

## P2
- Speedometeret ligger utenfor tommelfeltet (se P1-5).
- Innstillinger i liggende modus har to kolonner, og alt er innenfor skjermen (`fiks_lop_l_settings.png`). Karrierelista i liggende modus har også to kolonner.
- Resultatskjermen: i liggende modus står lista til venstre og premie og knapper til høyre. I stående modus krymper lista, så premien aldri havner under knappene.
- Garasjen har et eget garasjegulv i stedet for byen (åkeren), og saldo og tittel ligger på en mørk stripe. Trimming viser navnet på nivået, neste nivå og hva det gir (f.eks. «Standard → Gatetrim +4 aks.»). Svart lakk har kantlinje.
- Bygningsnavn: `W.setSigns(false)` i menyene og på tittelskjermen (virker også for destruction.js sin tegning).
- Økonomi: premiene i karrieren er omtrent doblet (C 3 500–7 000, B 6 000–12 000, A 13 000–24 000, S 28 000–50 000), og andel per plass er 1 / 0,68 / 0,5 / 0,34 / 0,25 … Mesterskapsbonusen er 8 000, 15 000 og 25 000. Hurtigløp gir ca. 1,5 × mer. QA-karrieren: 3. plass i første løp ga 1 750 kr, nok til en oppgradering.
- AI i klasse C: hver AI-bil trimmes til samme ytelse som spillerens bil (±5 %, spredning foran–bak). Biler som ikke kommer innenfor ±8 %, tas ikke med (Trofast hang alltid bakerst). Førerstilen «jevn» er rettet til «balansert». I røyktesten ble pek-boten nr. 1, 3, 3, 4, 6 osv.: feltet er jevnt.
- Pallen: `W.render.bloomMul = 0,35` (én linje i render.js), sølvblokken er mørkere og bilene står oppå blokkene (`veh.z`).
- P3: «◐» er fjernet, og rivallista venter til første sjekkpunkt.

## Verifisering
Nye skript: `tools/t_fikslop_smoke.py` (alle 9 baner + leaveRace), `t_fikslop_menus.py` (menyer, TAG=p/l), `t_fikslop_hud.py`, `t_fikslop_finish.py`, `t_fikslop_calib.py` (PAR og drift), `t_fikslop_leave.py`, `t_fikslop_fps.py`.
QA-skriptene `t_qa_stuck`, `t_qa_matrix` (16/16, ingen feil), `t_qa_land`, `t_qa_audio`, `t_qa_career` og `t_qa_fps_drift` har kjørt uten konsollfeil.

## Ikke løst / forbehold
- **fps kunne ikke bekreftes ≥ 55.** Maskinen var tungt lastet (load ≈ 5,5 på 2 kjerner fra andre agenter). Dag lå på 43–49 fps, og den gamle `index.html` målte 48 under samme last. I A/B av natt mot originale core.js/race.js var tallene like (15–30 fps, sterk støy). Natt-ytelsen ligger utenfor mine filer (lyd, lyskart). Bør måles på nytt når maskinen er ledig.
- Drift-målene er kalibrert mot BILs drift-assist slik den var 05:55. Endres assisten, må `driftGoals` måles på nytt med `ONLY=drift tools/t_fikslop_calib.py`.
- `CHANGES-CLAUDE.md` er ikke oppdatert, fordi jeg bare hadde lov til å røre race.js og core.js. Lederen bør føre det inn.
