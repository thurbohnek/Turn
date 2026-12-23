# QA-3 – uavhengig spilltest etter fiksrunde 2 og YTELSE-2 (23.12.2026)

**Testbygg:** `python3 build.py out/qa3.html`. Det er byte-identisk med `index.html` på commit 0523d5d.

**Oppsett:**
- Headless Chrome, dpr 2, berøring.
- Stående 390×780 og liggende 844×390.
- Load 1–2 på 2 kjerner.
- fps er målt alene, uten andre tester samtidig.

**Endringer:** ingen i `src/`, og ingen commit.

**Nye verktøy** (`tools/`):
- `t_qa3_speed.py`: fart, felt, utspinn, tilbakestillinger, kø i første sving og sakte film, per bane i hurtigsimulering.
  - Env: `QA_MODE` pek/knapp, `AGGR`.
- `t_qa3_feel.py`: sanntid. Skjermbildeserier, framoverblikk, bilstørrelse i px, svingvarsel og fps.
  - Env: `TAG` p/l, `NITRO=1`.
- `t_qa3_nitro.py`: nitro holdt inne og «hamret», med tastatur og med berøring.
- `t_qa3_career.py`: ny spiller med startbilen kjører C og B. Bot pek eller knapp.
- `t_qa3_matrix.py`: 22 kombinasjoner av drift, tid, utslag og sprint, inkludert Ringveien.
- `t_qa3_bar.py`: sperringer og løse rekvisitter i kjørebanen, før og etter løp.
- `t_qa3_sprint.py` og `t_qa3_sprintshot.py`: krasj og vrak ved sprintmål.
- `t_qa3_audio.py`: kopi av `t_fiks2fx_audio.py` med egne filnavn.
- `t_qa3_benk.py`: lyttebenken.
- `t_qa3_city.py`: byversjonen og Ringveien.
- fps er målt med `tools/t_fiks2fx_fps.py` (CFGS=on,on, SEC=5) over 10 baner × dag/natt × auto/medium. Rådata: `shots/qa3_fps_run.txt`.

**Konsollfeil: ingen fra spillet** i noen kjøring, verken i racingbygget, bybygget eller lyttebenken. Det eneste er den blokkerte Google-fonten (`ERR_FAILED`). `QA.errs` var tom overalt.

---

## 1. Fartsfølelse

### Tall per bane (pek-bot, Spire, 2 runder, 5 AI; `shots/qa3_speed_pek_spire.json`)
| Bane | Snitt km/t | Topp | > 150 km/t | > 200 km/t | < 60 km/t | s mellom svinger (median / min) | QA-2 snitt / > 150 |
|---|---|---|---|---|---|---|---|
| Elvekaia | **149** | 251 | **51 %** | 27 % | 3 % | 19,1 / 18,9 | 106–109 / 19–31 % |
| Sentrumsringen | 132 | 227 | 36 % | 10 % | 13 % | 20,8 / 19,7 | 79 / 0 % |
| Ringveien | **153** | 249 | **56 %** | 27 % | 11 % | 14,7 / 13,8 | – |
| Broløkka | 126 | 243 | 30 % | 8 % | 7 % | 9,9 / 8,4 | 95 / 8 % |
| Fem broer (sprint) | 123 | 237 | 37 % | 12 % | 12 % | 8,4 / 6,8 | 85 / 0 % |
| Villaveien | 95* | 246 | 16 % | 5 % | 19 % | 10,1 / 5,0 | 80 / 1 % |
| Stålverksløkka | 108 | 212 | 23 % | 1 % | 13 % | 11,2 / 9,0 | 85 / 0 % |
| Skogsrally | 107 | 184 | 15 % | 0 % | 11 % | 8,0 / 7,4 | 79 / 0 % |
| Storbyløypa | 134 | 228 | 35 % | 4 % | 5 % | 11,1 / 9,3 | 88 / 3 % |

\* Pek-boten kjører Villaveien dårlig. Knapp-boten med nitro (`AGGR=2.2`) fikk 142 km/t og 40 % over 150 km/t der.

Knapp-boten med standard `aggr` topper på nøyaktig 180 km/t, men det er en grense i botens egen bremselogikk (`vlim·1,08`), ikke i spillet.

**Konklusjon på tall:**
- Fiksrunde 2 har løst fart som *tall*. Snittet økte med 30–60 %, og tida over 150 km/t gikk fra 0–8 % til 15–56 %. Toppfarten ligger på 210–250 km/t på 8 av 9 baner.
- Elvekaia, Sentrum og Ringveien har nå **rettstrekker på 15–21 s mellom svingene**. Det er fart, men også lange perioder med bare gass. Rytmen er «lang rett – én sving – lang rett», ikke flyt.

### Sanntid, stående (`shots/qa3_feel_p_log.txt`, bilder `shots/qa3_p_<bane>_NN.png`, samlebilder `qa3_strip_p_*.png`)
| Bane | km/t median | Framoverblikk median | > 150 km/t: m / s (min) | Bil i px, > 150 km/t | fps |
|---|---|---|---|---|---|
| Elvekaia | 131 | 2,2 s | 104 m / 1,91 s (1,56) | 14 | 57 |
| Sentrum | 131 | 2,17 s | 104 m / 1,88 s (1,57) | 14 | 56 |
| Ringveien | 143 | 2,2 s | 110 m / 2,12 s (1,85) | 14 | 59 |
| Broløkka | 147 | 2,15 s | 116 m / 2,12 s (1,95) | 14 | 56 |
| Villaveien | 141 | 2,1 s | 104 m / 1,86 s (1,53) | 14 | 58 |
| Storby | 148 | 2,11 s | 104 m / 1,98 s (1,58) | 14 | 58 |

**Liggende modus** (`qa3_feel_l_log.txt`, knapp-bot med nitro):
- Framoverblikket er 2,05–2,16 s på de fleste banene.
- **Ringveien: 1,39 s over 150 km/t (69 m, minimum 1,38 s), og Storby: 1,57 s.** Det gjelder når man kjører langs den korte skjermaksen.

**Hva bildene viser:**
- **Effektene er der, men syns lite i full skjermstørrelse.** Utsnittet i `shots/qa3_crop_bil.png` viser utsmurt gul midtstripe, hvite vindstriper, kjølvann og etterbilder ved 208 km/t. På hele telefonskjermen (`qa3_p_kaia_09.png` ved 209 km/t) er bildet likevel ganske rolig: det domineres av statisk by eller elv, og de bevegelige delene er tynne streker.
- **Auto-kvalitet havner på «lav» i stående modus** (q=lav i nesten alle målinger). Spilleren får derfor den reduserte effektmengden: 40 bakkestriper og 14 vindlinjer mot 60/22 på medium.
- **Bilen er for liten.** Den er 13–14 CSS-px ved over 150 km/t (4,1 m × zoom 3,32), altså ≈ 3,5 % av skjermbredden. Den står helt ut mot kanten (x ≈ 44 px), og AI-bilene ser like ut. I flere bilder må man lete etter sin egen bil, også på 2x-skjermbilder. Navnelappene til AI-ene («4 Tor», «3 Ingrid») ligger oppå bilene (`qa3_crop_bil.png`).
- **Ringveien i fart er mest tomt gress** (`qa3_strip_p_ring.png`). Det er få referanser som farer forbi, så 200 km/t ser rolig ut.
- **Nitro syns godt i liggende modus** (`qa3_strip_l_nitro.png`): blå kantglød, lang blå og hvit flamme og blå vindstriper. Det er det klareste «nå går det fort»-øyeblikket i spillet.
- **Svingvarselet virker og er lett å lese** (`qa3_p_kaia_09.png`: «›› 80 m» i oransje).
  - Det står i 12–29 % av prøvene i sanntid, og avstanden telles ned (130 → 90 → 55 → 15 m).
  - Chevron-skiltene ved svingen syns også.
- **Kameraet** holder 2,0–2,2 s framoverblikk opp til ca. 190 km/t. Over det blir zoomen stående på gulvet (`core.js:399`, `zt ≥ base·0,34` = 3,32 px/m), og blikket faller til **1,78–1,85 s ved 205–211 km/t**.

**Ærlig vurdering:** Farten er nå reell, og nitro og svingvarsel er gode. Men et stillbilde i 200 km/t sier fortsatt «rolig utsikt over en by», ikke «gåsehud». Dette er mest et kamera- og komposisjonsproblem, ikke et effektproblem:
- bilen er liten og står helt i kanten;
- 70 % av skjermen er bakgrunn på tvers av kjøreretningen;
- effektene er tynne;
- auto-kvaliteten skrur effektene ned.

---

## 2. Regresjonssjekk av fiksrunde 2

| Område | Status | Bevis |
|---|---|---|
| Nitro med tom tank, holdt inne | **rettet** | `t_qa3_nitro`: holdt i 20 s gir 1 `nitro_on` både med tastatur og berøring (QA-2: 2,4 per s). Rykket ved full tank kommer 1 gang. |
| Nitro «hamret» (trykk 3 ganger/s) | P3 | 22–31 `nitro_on` og 47–66 vibrasjoner på 20 s. Hver gang tanken når 25 % igjen, gir neste trykk en kort tenning (`racers.js:290-292`). Kamerarykket er begrenset (10–16 på 20 s). Ufarlig, men gir blafring. |
| AI som spinner ut eller tilbakestilles | **bedre, ikke null** | 27 hurtigløp: i snitt 1,1 utspinn-episoder og 1,3 `respawn` per løp, høyst 6 utspinn (Storby, knapp). FIKS2-BIL lovet 0 tilbakestillinger, men det holder ikke på alle baner. Sprintene skiller seg ut, se P1-A. |
| Kø i første sving | **delvis** | Tid mellom første og siste AI gjennom første sving: **Elvekaia 3,2–5,7 s** (r 38, ca. 13 s etter start), alle andre baner 1,6–2,7 s. Bil mot bil-krasj de første 20 s: 0–2. |
| Dekkvegger og sperringer i kjørebanen | **ok** | `t_qa3_bar`: 0 av 605–1442 sperreblokker innenfor banekanten på alle 10 banene. Kjeglene står med vilje 0,6 m inn ved apex. Etter et løp ligger 0–5 kjegler inne i banen, og 1 i midtfeltet (Elvekaia). |
| Sakte film for ofte | **rettet** | Hurtigsimulering: 1 per løp i 20 av 27 løp (målgangen), høyst 4. Sanntid: 0–1 per løp (QA-2: 7–8). |
| Navneskilt | **delvis** | Bare de 3 nærmeste vises, og de er gjennomsiktige. De ligger likevel oppå AI-bilene i fart (`race.js:618-623`, `qa3_crop_bil.png`). |
| Svingvarsel | **virker** | Se over. Fargene gul/oransje/rød og 1–3 chevroner stemmer med radius. |
| Karrierelås | **ingen lås** | Startbilen Spire: pek-boten gikk gjennom alle 6 C-løpene (plass 2, 5, 5, 4, 4, 4), og **klasse B ble åpnet** via «topp 5 i alle». Knapp-boten fikk 3, 3, 3, 4, 4, 5 og åpnet også B. Se P2-B for B-klassen. |
| Hurtigløp på alle baner | **ok** | 9 bane- og sprintløp × 3 boter + 22 kombinasjoner (drift på 6 baner, tid på 6, utslag på 4, sprint, Ringveien) ble fullført uten feil og uten softlock. |
| Drift og tidskjøring | **ok** | Drift: Ringveien gull, Villaveien sølv, Elvekaia sølv, Gårdstunet bronse, Sentrum 3 603 poeng (ingen medalje), Skog 0 (boten driftet ikke). Tid: bronse på Ringveien, Skog, Elvekaia og Sentrum, men ingen medalje på Stål og Broløkka. |

---

## 3. Lyd

**Elvekaia og Sentrum, sanntid** (`shots/qa3_audio_*_run.txt`):

| | Elvekaia | Sentrum |
|---|---|---|
| Musikk median | −15,8 dB | −16,6 dB |
| Motor median | −16,6 dB | −17,0 dB |
| Musikk minus motor | +1,2 dB | +0,8 dB |

- **Ducking:** dukket 0 % av tida (QA-2: 39 %). Rettet.
- **Motoren stiger nesten ikke med farten:**
  - motor-bussen ligger på −19 dB ved 60–100 km/t og −16,5 dB over 160 km/t;
  - vind og vei stiger 4 dB (−18,3 → −14,0).

  Over 160 km/t ligger musikken over motoren.
- **Doppler-sus:** 5 per løp, og det fungerer.
- **Nitro i løp:**
  - basshevingen under 150 Hz er +5,6 dB på Elvekaia og bare +2,1 dB i Sentrum;
  - motor-bussen stiger bare +0,7 til +1,4 dB.
- **Lyttebenken** (`out/lydbenk.html` bygd med `tools/build_lydbenk.py`, `t_qa3_benk.py`, `shots/qa3_lydbenk.png`):
  - Alle 64 knapper virker, og det kommer ingen konsollfeil.
  - Nitro gir +9,7 dB bass i benken.
  - Alle 7 motortypene, forbikjøring, krasj, nedtelling, fyrverkeri og alle 6 musikktemaene gir lyd. Toppnivået er 0,59–0,90, altså ingen klipping.

**Vurdering:** Miksen er ryddig, og musikken bærer. Men for «gåsehud» skal motoren ligge foran. Nitro høres i dag ut som «litt mer bass», ikke som et brøl (se P2-E).

---

## 4. Ytelse (`t_fiks2fx_fps.py`, 390×780 @2x, 8 biler)

To 5-sekundersvinduer per måling: det første ved ca. 180–210 km/t (maks utzoom), det andre ved ca. 90–150 km/t.

| Bane | Dag auto | Dag medium | Natt auto (→ lav) | Natt medium |
|---|---|---|---|---|
| Elvekaia | 59 / 58 | **46** / 56 | **39 / 47** | **33 / 43** |
| Sentrum | **47** / 59 | **42** / 54 | **32 / 47** | **31** / 50 |
| Ringveien | 56 / 53 | 58 / 55 | 50 / 46 | **41 / 36** |
| Broløkka | 56 / 60 | 52 / 59 | **41** / 55 | **36** / 54 |
| Fem broer | 59 / 58 | 58 / 55 | 56 / 55 | 52 / 45 |
| Villaveien | 55 / 59 | 59 / 60 | 50 / 59 | 45 / 55 |
| Stål | 58 / 60 | 58 / 60 | 54 / 58 | 48 / 57 |
| Skog | 59 / 60 | 60 / 59 | 56 / 58 | 53 / 55 |
| Gårdstunet | 55 / 57 | 59 / 57 | 48 / 54 | 44 / 52 |
| Storby | 57 / 60 | 57 / 58 | **43** / 54 | **38** / 49 |

- **Dag:** ≥55 fps på 7 av 10 baner på auto. Unntakene er **Sentrum (47 fps ved 183 km/t)** og Elvekaia og Sentrum på medium (42–46) i høy fart. p95 er 33 ms i disse vinduene.
- **Natt:** 31–43 fps i høy fart på 5 baner, **også på auto, som allerede har gått ned til «lav»**.
- Fallet følger utzoomen: i lav fart er det 47–59 fps.

---

## 5. Byversjonen
- **Bygget:** `python3 build.py out/city.html --mods=fx,vehicles,destruction,people,weapons,arsenal,economy --title="Sving – byen lever"` (808 kB).
- **`t_qa3_city.py`:**
  - Spilleren starter til fots, går til nærmeste bil og trykker F, og da er man i bilen.
  - Kjøring i byen fungerer: 92 km/t etter 6 s.
  - Bilen kjørte så **40 s rundt Ringveien**: 119 km/t maks, ingen vann, «road» hele veien og 60 fps.
  - **0 konsollfeil.**
  - Bilder: `shots/qa3_by_*.png` og `qa3_strip_by.png`.
- Byen har `W.highway` med 4 strekk og 4 buer på r 80.

---

## 6. Funn, prioritert

### P1 – må fikses

**P1-A Sprintmålet er en betongvegg 3 m etter streken. Feltet kjører inn i den i 200–250 km/t og blir til vrak.**
- **Repro:** hurtigløp → Villaveien, Storby eller Fem broer → sprint → kjør i mål.
- **Måling** (`t_qa3_sprint.py`, 6 sprinter):
  - Lederen krysser mål i ca. 250 km/t og står i 32 km/t med halv hp i neste bilde. Den har truffet `barrier/betong` 2,7–3,0 m etter siste linjepunkt med impuls 46–54 kN·s.
  - Bilene bak smeller inn i lederen og veggen.
  - Det ble **2–5 vrak per sprint, alle innenfor 25 m fra mål**.
  - **Spillerens bil endte med hp 0–40 i 5 av 6 sprinter, og ble vrak i 3.**
  - Hurtigsimuleringen ga det samme: Storby-sprint 6 `wrecked` og 6 `respawn`, og Villaveien 4 `respawn`.
- **Følge:** målgangen i en sprint, som skulle være høydepunktet, blir en kjedekollisjon med spillerens bil som vrak.
- **Årsak:** `race.js:186`. For åpne baner legges `betong` på tvers `p ± a·3` m forbi første og siste linjepunkt.
- **Forslag (LØP):** legg målsperringa ≥ 150 m etter mål med en utkjøringssone, eller gjør den myk eller ikke-fysisk til alle er i mål. La i tillegg biler som har fullført, bremse automatisk (autopilot etter `finish`). Det er sannsynligvis også årsaken til spillerens tid på 138,7 s mot 79,5 s i karriereløp C4 (første forsøk).

### P2 – bør fikses

| # | Problem | Bevis | Årsak / fil | Forslag (eier) |
|---|---|---|---|---|
| P2-A | **Bolt vinner nesten alle hurtigløp.** Av 27 hurtigløp med 3 boter vant Bolt 25, Kaze 1 og spilleren 1. Bolt vant også alle 5 karriereløpene der den var med (C2, C4 ×2, C5 ×2), med 1,5–3 s margin. | `qa3_speed_*.json`, `qa3_career_pek_log.txt` | `race.js:287-288`: Bolt er bare utelatt i karriereløp C0–C1. AI-bil nr. q får trimmål `P0·(1,05 − 0,09·q/n)`, så de første rutene får de sterkeste bilene, og Bolt står som nr. 2 på startlinja (spilleren bakerst, `race.js:283`). `racers.js:259-263`: PACE-utjevningen holder ikke for Bolt. | Stokk rutenettet, ta Bolt ut av samme klasse som Spire i hurtigløp eller gi den PACE ≈ 0,98, og mål vinnerfordelingen på nytt (BIL/LØP). |
| P2-B | **B-klassen med startbilen: 6 like Hammer V8, og spilleren sist med 20–30 s.** Ikke en lås (B1 tid og B3 er åpne, og pengene holder til en Hammer etter 1–2 løp), men et monotont felt. | `qa3_career_*_log.txt`: B0 7./7 to ganger. Knapp-boten stoppet på B4 og B5 (låst). | `race.js:287-291`: bare `hammer` og `sabel` er kandidater i B, og Sabel kommer aldri innenfor ±8 %. | Bland inn C-biler med høy trim i B når spilleren kjører en C-bil, og forklar at «B-bil anbefales» (LØP). |
| P2-C | **Bilen er for liten og står i kanten i fart.** 13–14 CSS-px ved over 150 km/t og x ≈ 44 px. Navnelappene ligger oppå AI-bilene. | `qa3_p_*`, `qa3_crop_bil.png` | `core.js:393/399` (spdZ ≥ 0,55, gulv 0,34·base), `core.js:371` (base = min(W,H)/40). | Tegn spillerens bil 1,3–1,5× større eller med lys kontur eller markør. Plasser bilen ca. 25 % inn fra kanten i stedet for helt ute. Skjul navnelapper over 150 km/t (LØP/GRAFIKK). |
| P2-D | **Framoverblikket faller over ca. 190 km/t:** 1,78–1,85 s i stående modus. I liggende modus, langs den korte aksen, er det **1,38–1,57 s** (Ringveien, Storby). | `qa3_feel_p/l_log.txt` | Zoomgulvet `core.js:399` (3,32 px/m) og liggende `safe` i `race.js:704`. | I liggende modus: legg bilen nærmere bakkanten på den korte aksen, eller la svingvarselet komme 3,5 s før når blikket er under 2 s (LØP). |
| P2-E | **Motoren drukner i fart, og nitro er ikke et brøl.** Musikken ligger +0,8 til +1,2 dB over motoren. Motor-bussen er flat med farten (−19 → −16,5 dB). Nitro i løp gir bare +2 til +5,6 dB bass og +1 dB motor. | `qa3_audio_*_run.txt` | `audio.js:84` `MIXK={musikk:1.33,motor:.89}` | `MIXK.musikk` ≈ 1,05 og `motor` 1,0. Motornivået bør stige med fart og turtall (+4–6 dB fra 80 til 200 km/t). Nitro bør gi +4 dB motor og et eget sus- eller brølsjikt (LYD). |
| P2-F | **fps i høy fart:** natt 31–43 fps på 5 baner (også auto/lav), og dag 42–47 i Sentrum og på Elvekaia (medium). | `qa3_fps_run.txt` | Kostnaden følger 1/z² (YTELSE-2), med lyskartet om natta (`fx.js`). | Hev zoomgulvet til ca. 0,38 (hjelper også P2-C), legg lyskartet i dpr 1 på lav og medium, og bruk forenklede dekkstabler under 2 px (GRAFIKK/LØP). Merk: headless har programvarerendering, så det må måles på en ekte mobil. |
| P2-G | **Stillbildet sier ikke fart.** Auto-kvaliteten lander på «lav» i stående modus, så spilleren får 40 striper og 14 vindlinjer. Ringveien er mest tomt gress. | `qa3_strip_p_ring.png`, `q:'lav'` i feel-loggen | `render.js` speedFx-mengde per kvalitet. Ringveien mangler objekter langs kanten. | Behold vindlinjer og bakkestriper på medium-nivå også på lav, siden de er billige (0,2–0,5 ms). Sett ut lyktestolper, rekkverksstolper og skilt med 15–25 m mellomrom langs ringen (GRAFIKK/LØP). |
| P2-H | **Kø i første sving på Elvekaia:** 3,2–5,7 s spredning gjennom r 38-svingen, mot 1,6–2,7 s ellers. | `qa3_speed_*.json` (første_sving_*) | Krapp sving (r 38) etter en lang rettstrekning og fullt felt (`race.js`, kaia-definisjonen). | Vid ut første sving eller flytt starten (LØP). |

### P3 – kan fikses
- Nitro-«hamring» gir en ny kort tenning hver gang tanken når 25 % igjen, med lyd, blink og vibrasjon (`racers.js:290-292`). Vurder at et trykk under 40 % må vare minst 0,3 s.
- En full nitrotank varer ca. 2,5–3 s og fylles på ca. 33 s. Det er riktig for balansen, men gir lite nitro per løp. Vurder å fylle tanken ved forbikjøring eller slipstrøm.
- `W.sfx.tire` kalles 40–52 ganger/s og `music.setIntensity` 38–43 ganger/s. Uendret fra QA-2.
- Rettstrekningene på Elvekaia og Sentrum er 19–21 s mellom svingene. Det gir fart, men lite å gjøre. Et par slake kurver (r 150–250) på rettstrekningen vil gi rytme uten å senke farten.
- Drift på Skog og Sentrum i hurtigløp ga 0 og 3 603 poeng med pek-boten. Uavklart om det er boten eller målene. Bør testes med et menneske.
- Etter et løp ligger 1–5 løse kjegler inne i banen (Elvekaia, Gårdstunet). Det er ufarlig.
- Bygningsskilt («MAT», «KAFÉ», «DRIVSTOFF») er fortsatt på under løpet (`W.setSigns(true)` i `race.js:278`). Det er greit, men de konkurrerer med svingvarselet om oppmerksomheten.

---

## 7. De 5 viktigste neste stegene
1. **Flytt eller fjern betongveggen ved sprintmål** (`race.js:186`) og la bilene bremse automatisk etter målgang (P1-A).
2. **Feltbalanse:** stokk rutenettet, gjør Bolt svakere eller ta den ut av hurtigløp mot Spire, og gi B-klassen et blandet felt. Mål på nytt med `t_qa3_speed.py` (mål: ingen bil over 40 % av seirene) (P2-A, P2-B).
3. **Komposisjon og kamera:** større og tydeligere egen bil, bilen ca. 25 % inn fra kanten, navnelapper av over 150 km/t, høyere zoomgulv. Det gir samtidig bedre fps (P2-C, P2-D, P2-F).
4. **Gjør farten synlig også på «lav»:** fulle vindlinjer og bakkestriper på alle nivåer, og objekter langs Ringveien og de lange rettstrekningene (P2-G).
5. **Lyd for gåsehud:** motoren foran musikken og stigende med farten, og nitro som et ekte brøl, +4 dB motor og eget sjikt (P2-E).

## Sammendrag
Fiksrunde 2 har løst fart **i tall**:
- Snittet er 95–153 km/t, toppen 184–251 km/t og 15–56 % av tida over 150 km/t (QA-2: 75–109 km/t og 0–31 %).
- Nitro-stammingen er borte, sakte film kommer bare ved målgang, ingen sperringer står i banen, og svingvarselet er tydelig.
- Karrieren låser ikke med startbilen. Alle løpstyper på alle baner fullføres.
- Det er null konsollfeil, og byversjonen og lyttebenken virker.

**Men det gir ennå ikke gåsehud**, og det er tre klare grunner:
1. **Sprintmålet er en vegg** som gjør spillerens bil til vrak i de fleste sprinter (P1).
2. **Bolt vinner 25 av 27 hurtigløp**, så nærkampene uteblir.
3. **I 200 km/t er bilen 14 px stor og står i skjermkanten.** Effektene er tynne (auto gir «lav»), motoren ligger under musikken, og nitro er bare litt mer bass.

Farten finnes nå i fysikken. Neste runde må få den fram i bildet og lyden. I tillegg faller fps i høy fart om natta til 31–43.

*Rådata:* `shots/qa3_*_run.txt`, `shots/qa3_speed_*.json`, `shots/qa3_feel_{p,l}_log.txt`, `shots/qa3_career_*_log.txt` og `shots/qa3_fps_run.txt`.

*Bilder:* `shots/qa3_p_*.png`, `qa3_l_*.png`, `qa3_strip_*.png`, `qa3_crop_bil.png`, `qa3_by_*.png`, `qa3_sprintmal_*.png` og `qa3_lydbenk.png`.

`CHANGES-CLAUDE.md` er ikke oppdatert (QA endrer ikke kode).
