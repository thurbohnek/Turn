# FIKS2-LØP – rapport (race.js, core.js) 23.12.2026

Mål: «Går alt for tregt… Mer fart». Alle tall er målt med QA-2s metode (pek-bot med Spire, hurtigsimulering, 2 runder, 5 AI).
- **Før**: `tools/t_qa2_speed.py` på `out/fiks2lop_before.html`, dvs. gamle race.js/core.js og dagens andre moduler, med samme biler.
- **Etter**: `tools/t_fiks2lop_speed.py`, en kopi av QA-skriptet. Den eneste forskjellen er at svingene hentes fra `W.track.corners`, så de vide svingene på ringen også telles.
- **Rådata**: `shots/qa2_speed_pek_spire_for_fiks2lop.json` (før) og `shots/fiks2_lop_speed_pek_spire_etter.json` (etter). Loggene ligger i `out/fiks2lop_speed_*.log`.

## 1. Raske baner
**Ringveien i bykartet (core.js)** er en motorvei rundt hele byen:
- Den går 45 m utenfor ytterveiene, er 12 m bred og har hjørneradius 80 m.
- 32 tilkoblinger går fra de ytre nodene ut til ringen.
- To motorveibroer går over elva, med rekkverk på yttersiden.
- Verdensveggene er flyttet fra 40 til 115 m, og elva er tegnet helt ut til dem.
- Ringen virker også i byversjonen: jeg kjørte i 133 km/t over broa uten å havne i vannet (`shots/fiks2_lop_by_ringvei.png`).
- Ny API: `W.highway`, `W.onHighway`, `W.offRoad` og en bro-krok i `W.groundHooks`.

**Banene (race.js)** defineres nå med punkter i meter og radius per hjørne:
- Bykryss har r 20. Det er det største bygningene tåler, siden de står ≥ 10 m fra krysset.
- Tilkoblingene til ringen har r 35–40, Sentrum har en halvsirkel med r 72, og ringhjørnene har r 80.
- Biter av banen utenfor byen får egen asfalt og egne brobiter over elva (`W.trackRoad`), med rekkverk på begge sider.
- Sperringer legges nå geometrisk:
  - sidegater i alle kryss banen går gjennom
  - tilkoblinger banen passerer
  - ringen der banen forlater den
- Dekkvegger står på yttersiden av alle svingene utenfor byen. Uten dem kjørte boten 40–65 m ut på gresset.
- Ny bane: **Ringveien**. Elvekaia har nå brosvinger ute på ringen.

| Bane | Lengde før → etter | Snitt km/t før → etter | Topp km/t før → etter | > 150 km/t før → etter | < 60 km/t før → etter | s mellom svinger (median) før → etter |
|---|---|---|---|---|---|---|
| Elvekaia | 1416 → 1704 | 110 → **143** | 212 → 240 | 24 → **49 %** | 26 → 7 % | 6,2 → 19,7 |
| Sentrumsringen | 828 → 1642 | 81 → **149** | 151 → 242 | 1 → **37 %** | 14 → 10 % | 5,9 → 18,2 |
| Ringveien (ny) | – → 2815 | – → **142** | – → 241 | – → **48 %** | – → 13 % | – → 14,6 |
| Broløkka | 984 → 1983 | 96 → **131** | 190 → 243 | 10 → **38 %** | 22 → 7 % | 7,6 → 9,0 |
| Fem broer (sprint) | 1389 → 3144 | 79 → **123** | 141 → 243 | 0 → **36 %** | 20 → 11 % | 8,0 → 8,3 |
| Villaveien | 972 → 1751 | 87 → **128** | 169 → 230 | 3 → **31 %** | 15 → 10 % | 6,0 → 6,1* |
| Stålverksløkka | 840 → 1543 | 86 → **112** | 152 → 194 | 1 → **22 %** | 28 → 13 % | 8,5 → 11,5 |
| Skogsrally | 696 → 1111 | 87 → 109 | 151 → 184 | 1 → 16 % | 18 → 11 % | 6,7 → 8,1 |
| Storbyløypa | 1679 → 2183 | 92 → **114** | 175 → 238 | 8 → **31 %** | 16 → 20 % | 8,1 → 16,0 |
| Gårdstunet (drift, uendret) | 828 | 71 → 54** | 163 → 140 | 2 → 0 % | 29 → 58 % | 6,5 → 8,7 |

\* På Villaveien ligger de to vide svingene (r 40 og r 80) tett, så medianen teller dem hver for seg. Rettstrekningene er 700 m.
\*\* Driftbanen er ikke lagt om. Boten kjører den svært ujevnt: 71, 79 og 54 km/t i tre kjøringer.

**Mål nådd på 8 av 9 løpsbaner:** snitt ≥ 110 km/t og ≥ 20 % av tida over 150 km/t. Skogsrally ligger på 109 km/t og 16 % og er bevisst den tekniske banen.

**Forbehold om variasjon:** boten varierer mye mellom kjøringer. I mellomrundene gikk enkeltbaner ned til 80–95 km/t når boten kjørte av, og det var før dekkveggene kom.

## 2. Kamera (core.js)
- **Framoverblikk:**
  - Bilen legges bakerst i det HUD-frie feltet mot fartsretningen, som glattes så kameraet ikke svaiper i sladd. Kameraet følger bilen uten etterslep.
  - Zoomen settes så strekningen foran dekker 2,1 s langs skjermens lange akse og 2,3 s på tvers.
  - Målt med `t_fiks2lop_feel.py` (kopi av QA-2s feel-skript, sanntid): median **2,2 s** på Elvekaia, i Sentrum og på Storbyløypa (før 1,31–1,59 s). Over 120 km/t var det minst 66–71 m (før 32–45 m).
  - Stående (`t_fiks2lop_shots.py`): 2,0–2,8 s.
- **Bilstørrelse:** i lav fart zoomes det mer inn (bilen er 26–34 px ved 80–130 km/t på langs). Utzoomen i fart er mindre enn først, slik lederen og FX ba om. På tvers i 200 km/t må bilen likevel være ca. 10–11 px for å holde 2 s.
- **Liggende modus:** 1,8–2,5 s. Den korte aksen (390 px) og minstezoomen gjør at det i 200 km/t på langs og i svingskifter kan gå ned mot 1,8 s.
- **Svingvarsel:**
  - HUD-skilt under toppstripa 2,6 s (minst 45 m) før svingen, med 1–3 chevroner i svingretningen og avstand i meter.
  - Fargen viser hvor krapp svingen er: gul (vid), oransje (middels), rød (krapp).
  - Røde og hvite chevron-skilt står på yttersiden av hver sving, og de blinker om natta. `T.corners` og `T.chev` ligger i race.js.
- **Nitro-rykk:** bare ved `nitro_on` med tank > 0,12, høyst én gang per 2 s.
- **Fartsrisiting:** fartsdrevet `E.trauma` er fjernet, fordi render.js nå eier fartsvibrasjonen. Risting kommer fortsatt ved krasj og landing.

## 3. Sakte film
- **Bare spillerens egne høydepunkter:**
  - egen stor krasj: dv > 18 m/s, høyst hvert 15. s
  - eget hopp: bare over 24 m/s og høyst hvert 30. s
  - eget vrak
  - målgang
  - fotofinish der spilleren er med
- Andres krasj og vrak gir bare litt risting. Nesten-kollisjoner gir bare et lite rykk.
- **Målt:** Sentrum og Storby hadde 1 sakte film per løp (målgangen). Elvekaia hadde 4 (målgang, fotofinish og hopp, før hoppgrensa ble strammet inn). Før var det 7–8 per løp.

## 4. Lesbarhet
- Navneskilt vises bare på de 3 nærmeste AI-bilene innen 60 m.
- Skriften er 10 px og gjennomsiktig (0,34–0,62), og skiltene tones ut med fart og avstand.

## 5. Karrieren stopper aldri
- **Rekkefølge i C-klassen:** **Elvekaia er løp 1**, Sentrumsringen er løp 2, og begge er åpne fra start.
- **Åpning av løp:** et løp åpnes når ett av de to før det er kjørt med **topp 5**. Drift og tid åpnes ved å kjøre dem én gang.
- **Neste klasse:** åpnes med topp 3 i finalen, eller med topp 5 i alle løpene i klassen. Mesterskapsbonusen er uendret.
- **Låste løp:** et trykk på et låst løp forklarer kravet.
- **Feltet (avtalt med FIKS2-BIL):**
  - Ingen Bolt i de to første C-løpene.
  - AI-bilene velges nå slik at det blir færrest mulig like biler. Før kunne Bolt dukke opp to ganger fordi Trofast ble hoppet over.
  - Selve utjevningen eier BIL.
- **B-klassen:** Ringveien er tatt inn.

## 6. Andre funn
- **Bygningsnavn:** `W.setSigns(false)` slås på i pause, på resultatskjermen og på pallen, og av igjen når løpet fortsetter. Kontrollert: `W.BT.butikk.sign` er null i pause og på resultatet.
- **AVSLUTT LØPET:** krever nå to trykk. Knappen blir rød, viser «TRYKK IGJEN FOR Å AVSLUTTE» og «Løpet og plasseringen går tapt», og bekreftelsen gjelder i 3 s. Esc på resultatskjermen gjør det samme som FORTSETT.
- **Hurtigløp:**
  - Banenavnet skaleres så det får plass.
  - Bydel og lengde står på hver sin linje.
  - Beskrivelsen brytes etter målt bredde, så den ikke havner under ›.
  - Løpstype-teksten har fått mørk bakgrunn.
  - `QA.textIssues` fant 0 feil på alle 10 baner.
- **Garasjen:** meldingen vises over bilen (y 112), ikke over navnet og «Klasse C · I BRUK».
- **Drift i hurtigløp:** målene følger nå svingene (meter i sving + 20 m per sving × runder) og ikke banelengden. Gårdstunet får omtrent de samme målene som før, og de andre banene kan nå vinnes.
- **PAR for tidskjøring** (nye baner): anslått som rundetid = lengde / snittfart × 0,95. Bør måles på nytt med `t_fikslop_calib.py` når BILs fart er låst.

## Verifisering
- **Testskript:**
  - `tools/t_fiks2lop_smoke.py`: alle baner, oversikt og 15 s kjøring.
  - `t_fiks2lop_speed.py`: fart.
  - `t_fiks2lop_feel.py`: framoverblikk i sanntid.
  - `t_fiks2lop_shots.py`: stående (TAG=p) og liggende (TAG=l).
  - `t_fiks2lop_spots.py`: svinger, broer og sperringer.
  - `t_fiks2lop_menus.py`: karriere, hurtigløp, garasje, pause og resultat.
  - `t_fiks2lop_fps.py`: fps.
- **Sperringer og bygninger** sjekket per bane: ingen sperring krysser banen (bortsett fra sprintens start- og målsperring), og ingen bygning står i kjørebanen. En kafé i Fem broer står 0,4 m innenfor ytterkanten av en r 20-sving. Ideallinja går klar.
- **Konsollfeil:** ingen fra spillet. Bare den blokkerte Google-fonten.
- **fps: ikke bekreftet ≥ 55.** Maskinen var hele tida på load 5–11 på 2 kjerner, fordi andre agenter kjørte samtidig. Under samme last ga A/B mot gamle race.js/core.js like tall:
  - Storby natt: 15,2 før mot 15,5 etter
  - Sentrum dag: 22,6 før mot 21,7 etter

  Jeg fant altså ingen tilbakegang, men fps må måles på nytt på en ledig maskin.
- **Skjermbilder:** `shots/fiks2_lop_*.png` (map_, run_, spot_, p_/l_fart_, p_ menyer, feel_, by_ringvei).

## Ikke løst / til andre
- **FIKS2-BIL:**
  - Utenfor byen har gresset fullt grep. Bruk gjerne `W.offRoad(x,y)` i `surfUpdate` (som gress).
  - AI-feltet henger ofte langt etter boten på Elvekaia (kø og kollisjoner i første brosving).
- **Liggende modus:** framoverblikket kan gå ned mot 1,8 s på den korte aksen i 200 km/t.
- `CHANGES-CLAUDE.md` er ikke oppdatert, fordi jeg bare eier race.js og core.js. Lederen bør føre inn endringene.
