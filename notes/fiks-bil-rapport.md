# FIKS-BIL – rapport (vehicles.js + racers.js), runde 4

Alle tall er målt i headless Chrome med testbygg `out/fiks_bil.html` (`tools/fiksbil_build.sh`: mine filer + siste syntaktisk gyldige versjon av de andres). Ingen konsollfeil i noen kjøring; den eneste feilen er Google-fonten som test.py blokkerer.

## 0. «Mer fart» (topprioritet fra lederen)
- Global skala `W.SPEEDK` i racers.js: toppfart ×1,42, effekt ×1,75, trekkraft ×1,3, grep ×1,28, arkade-downforce (0,0012·masse), kortere lave gir (`gexp` 0,9), 30 % raskere girskift, nitro ×1,45 og toppfart med nitro ×1,22, nitro fylles 2,2× raskere. Luftmotstanden er ≈ 35 % lavere i forhold til effekten.
- Spire fikk mer effekt (195 kW), trekkraft 1,08 og mer vekt på framhjulene (ekte forhjulstrekker). Trofast er tonet ned (125 kW) så den fortsatt er tregest.
- Bremsehjelpen ser 1–4 punkter fram (før opptil 12) med 10 % margin, så den bremser ikke unødvendig tidlig.
- Tall før/etter står i race-api.md. Kort: Spire 0–100 7,7 → 4,6 s (med antispinn), topp 216 → 282 km/t. Falk 0–100 2,3 s og topp 351 km/t. Rundetider ≈ 27–30 % kortere (Sentrum 46 → 34 s). Snittfarten på en runde er 90–110 km/t.
- BILs testbane (`t_bil_ai.py`, 1130 m): Falk 42 s, Bolt/Nordlys 46,5, Spire 48, Hammer 48,7, Sabel 48–52, Kaze 51–56, Trofast 54. Før var tidene 50–71 s.

## 1. P1-1 Eksplosjonsløkke
- **Årsak**: drivstofftankene på raffineriet sto i veien. FIKS-LØP har rettet kartet og avvæpner eksplosiver langs banene.
- **Vern i vehicles.js** (gjelder racere når `W.raceNoExplode` er sann eller `W.track` finnes):
  - Racere tennes aldri av brann eller eksplosjon.
  - En eksplosjon kan ikke ta en racer under 25 % hp, og den river ikke av hjul eller punkterer dekk.
  - Racere får bare 45 % av eksplosjonsdyttet.
  - En racer med hp 0 brenner i 1,2–1,8 s og gir et lite smell (kraft 0,6) uten brann på bakken. Det kan ikke skade andre racere nok til å vrake dem, så en kjedereaksjon er umulig.
  - Vrak gir ikke lenger sekundærsmell, og det tennes ikke bakkebrann i løp.
- **Trygg tilbakestilling** (`W.resetRacer`, racers.js) søker bakover langs banelinja i 4 m steg (opptil ~150 m) og prøver tre spor (0 og ±2,4 m). Den unngår brann, brennende rekvisitter, eksplosiver (også de som er i ferd med å smelle), vrak, brennende bygninger, tanker, vann, bygninger, ferske eksplosjoner og alle biler innen 6,5 m.
  - Etterpå får bilen 3 s spøkelsesmodus (kolliderer verken med biler eller rusk) og 3 s udødelighet (`veh.invulnT`).
  - race.js trenger ingen endring.
- **Verifisert**:
  - `t_qa_stuck.py`: ingen eksplosjoner eller løkker på Stål og Storby.
  - Stresstest `t_fiksbil_reset.py`: 8 biler med hp 8 og en tankeksplosjon (kraft 4,2) midt i feltet, pluss bakkebranner. Det ga 1–2 små racer-smell og ingen kjede. Etter 20 s var ingen biler vraket, ingen hadde hp 0, og ingen satt fast.
  - Når en bil tilbakestilles rett inn i brannen, havner den 11–12 m fra flammene og over 7 m fra andre biler.
  - Skjermbilder: `shots/fiks_bil_reset_*.png`.

## 2. P1-4 Drift-modus
- Modusen er aktiv når `W.driftAssist===true` eller `W.track.type==='drift'`, og bare for spilleren. Den erstatter stabilitetshjelpen.
- **Starte sladden**: håndbrekk, eller kraftig styring over 10 m/s. Håndbrekket låser ikke bakhjulene i drift-modus, det kutter bare grepet, så farten ikke dør.
- **I sladden**:
  - Bakgrepet kuttes med 40 %.
  - Vinkelhold styrer giringen mot en målvinkel: 0,34 rad + 0,42 · «styring inn i svingen» + 0,12 · gass, maks 0,85.
  - Motstyring eller å peke rett fram avslutter sladden. Pek-og-kjør motstyrer derfor av seg selv.
  - «Carving» lar fartsvektoren følge bilens rotasjon.
  - Fartshold med gass gir mindre for bakhjulstrekkere.
- Alt kan justeres med `W.driftTune`. Felt: `veh.driftAng` og `veh.driftOn`.
- **Måling** (Gårdstunet, 1 runde, `t_fiksbil_drift.py`, tid i sladd > 0,22 rad):
  - Spire: pek 16–22 s av 41–51 s, knapper 9–24 s, tastatur 10 s. Snittvinkel 0,3–0,47 rad, lengste sladd 6–6,6 s, ingen spinn. Før var maksvinkelen 0,06 rad og poengsummen 0.
  - Sabel: 18–35 s. Hammer: 24–28 s, snittvinkel ≈ 0,5 rad.
  - Tabell og forslag til poengkalibrering står i race-api.md. Skjermbilder: `shots/fiks_bil_drift_*.png`.
- **Til FIKS-LØP**: poengsummen svinger voldsomt med samme mengde sladd (305 mot 33 000 for Spire/pek i to like kjøringer), fordi et krasj nuller hele komboen. Vurder å «banke» deler av komboen jevnlig.

## 3. P2 Krasjmateriale
- `matOf` sender nå norske navn som LYDs tabell kjenner:
  - `bil` for bil mot bil.
  - `betong`, `dekk` og `gjerde` ut fra sperringstypen.
  - `kjegle`, `glass` (busskur), `tre`, `metal` (stolper, skilt, containere), `mur` (destruction), `soft` og `plast`.
- En landing sender `dekk` når `W.sfx.land` mangler.
- Målt i 3 løp: bil 23, metal 65 (lyktestolper og skilt som knekker, landinger, fallende stolper), mur 10, betong, gjerde og tre.

## 4. P2 AI-balanse og nærkamp
- **Årsak til Bolt-dominansen**: fartsprofilen brukte `mu·loose`. Det ga Bolt 12 % ekstra svinggrep i AI-planen, mens `loose` ikke brukes i fysikken. Feilen er fjernet.
- Fartsprofilen bruker nå hele grepet (`W.aiGrip` 1,0, før 0,9) med bremsing på 0,78 g. Grunnfarten `W.aiBase` er 0,97.
- **Usynlig gummistrikk på motorkraften** (`veh.powerMul`):
  - Opptil +20 % når bilen ligger bak spilleren og −14 % når den ligger foran. Svingfarten endres bare ±3,5 %.
  - Strikken trappes inn over de første 8 s.
- **Utjevning mot spillerens bil** (`W.aiEqualize` 0,7): AI-biler får motorkraft etter fartsindeksen (kraft/vekt, grep og firehjulstrekk), begrenset til 0,72–1,35.
- **Startfase** (11 s eller 380 m):
  - Bilene går fra startrutenettet til én rekke på 3,5 s.
  - 50 % lengre følgeavstand.
  - Ingen blokkering og få forbikjøringer.
- **Hele løpet**:
  - Brems ut fra tid til kollisjon når bilen foran bremser.
  - Forbikjøring settes ikke i gang midt i en krapp sving.
  - Bilene holder avstand til en bil foran også under en forbikjøring hvis de ligger i samme spor.
- **Resultat** (`t_fiksbil_race.py`, 12 løp på 6 baner, pek-bot med Spire som starter bakerst):

  | | Før (QA) | Nå |
  |---|---|---|
  | Vinnere | Bolt 9/12 | spilleren 5, Spire-AI 3, Bolt 2, Trofast 2 |
  | Krasj i sving 1 per løp (bare AI mot AI) | – | 0,58 |
  | Spredning ved mål | – | 0,4–5,7 s i 11 av 12 løp (ett løp 12,7 s) |

  De fleste krasjene i sving 1 skyldes boten, som kjører rett inn i feltet.
- Data: `shots/fiks_bil_race_slutt.txt` og `.json`. Skjermbilde av klyngen ved første sving: `shots/fiks_bil_stal_dag_2.png`.

## 5. Gjenstående fra bil-rapporten
- **Trofast** er målt på nytt: 0–100 5,2 s, 0–200 24 s, topp 230 km/t, 100–0 35 m. Den er tregest på banen.
- **Hammer som driftkonge**: 48,7 s på testbanen (midt i feltet, var tregest), og ingen spinn i drift-prøven.
- **Ruse i nedtellingen** (vehicles.js gjorde dette fra før, og core.js slipper gassen gjennom). I tillegg:
  - **Perfekt start** gir `perfect_start{veh,rpm,player}` med 1,3 s +35 % kraft og +0,15 nitro. Det krever turtall 0,62–0,82 når holdet slippes, som tilsvarer gass ≈ 0,6–0,85. `veh.startZone` gir sonen.
  - Full gass hele veien gir ≈ 0,90 og verken bonus eller straff.
  - Over 0,94 får man `bad_start` med 0,45 s på 80 % kraft.
  - AI-førere får perfekt start med sannsynlighet 25 % + 50 % · ferdighet.
  - Verifisert med `t_fiksbil_start.py`: gass 0,7 gir perfekt start, gass 0, 0,5 og 1 gir ingen bonus.

## 6. Ytelse
- JS-kost for BILs deler med 8 biler (`t_fiksbil_cost.py`) er ≈ 0,7 ms per fysikksteg. Det er det samme som før endringene (original 0,74 ms, nå 0,76 ms).
- **≥ 55 fps er ikke bekreftet**. Sanntidsmålingen (`t_fiksbil_fps.py`) ga bare 25–39 fps fordi maskinen hadde load 7–8 på 2 kjerner (flere agenter kjørte Chrome samtidig). Lederen bør måle på nytt med `python3 tools/test.py out/fiks_bil.html tools/t_fiksbil_fps.py` når maskinen er ledig.

## Avtaler og ønsker
- **FIKS-LØP**:
  - Kameraet bør se lenger fram nå som farten er høyere.
  - Tegn gjerne startsonen på turtallsmåleren (`veh.startZone`) og vis «PERFEKT START!» på `perfect_start`.
  - Kalibrer drift-poengene etter tabellen i race-api.md.
- **FIKS-LYD**: godta `metall` som alias, lag `W.sfx.land`, og gjerne en lyd for `perfect_start` og `bad_start`.
- **Testverktøy**: `tools/t_fiksbil_{diag,reset,race,ai,drift,start,mat,fps,cost,launch}.py`, `tools/fiksbil_build.sh` og `tools/fiksbil_phys_sum.py`.
- Originalfilene ligger i `out/fiksbil_orig/`.
