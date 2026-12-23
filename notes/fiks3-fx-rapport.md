# FIKS3-FX – rapport (fx.js, render.js, audio.js)

**Grunnlag:** QA-3 fant at farten er høy i tall, men ikke syns og høres nok (P2-E, P2-F og P2-G).

**Endret:** bare `src/fx.js`, `src/render.js` og `src/audio.js`. I tillegg kommer nye testverktøy i `tools/` og notater. Det er ingen commit, `index.html` er ikke bygd på nytt, og `CHANGES-CLAUDE.md` er ikke rørt, siden jeg bare eier tre filer. Avtalene står i `notes/race-api.md` under «FIKS3-FX».

**Testbygg:** `tools/fiks3fx_build.py`.
- `SNAP=1 ORIG=1` gir «før», som er byte-identisk med `index.html` på 0a072a4.
- `SNAP=1` gir mine filer fra `src/` og de andres filer fra 0a072a4.
- Uten flagg brukes alt fra `src/`.

**Konsollfeil: ingen fra spillet**, verken i racingbygget fra siste `src/` (`out/fiks3fx_src.html`), i bybygget (`out/fiks3fx_city.html`, `t_fiks3fx_city.py`) eller i lyttebenken. Det eneste er den blokkerte Google-fonten.

> **Viktig om målingene:** maskinen hadde last 5–12 på 2 kjerner gjennom hele økta, fra 2–3 Chrome-instanser som andre agenter kjørte. fps i sanntid var 7–34 for både før- og etter-bygget, så tallene er ubrukelige. fps-målet er derfor **ikke bekreftet i sanntid**. Ytelsen er i stedet målt som kostnad per del i frosset bilde, med A/B vekslet flere ganger i samme side (se punkt 3).

---

## 1. Motorlyd (P2-E)

### Hvorfor nitro i løp bare ga +2 til +5,6 dB
Det er tre årsaker:
1. **Selve målingen.** Analysatoren i `t_qa3_audio.py` har standard `smoothingTimeConstant` 0,8 og leses hvert 0,25 s. Da henger nivået ~1 s etter. Et nitrostøt på 2–3 s måles derfor mest i stigningen, og medianen over alle nitroprøver blir lav.
   - Med glattingen av (`SM=0` i `t_fiks3fx_audio.py`) og regnet per støt ga **før**-bygget faktisk +12 dB bass.
2. **Motoren steg bare +0,8 dB, og utgangen ±0 dB.** Kompressoren i miksen (−14 dB, 4:1) presset løftet ned, og musikken ga ikke plass.
3. **Etterforsterkningen etter forvrengeren** (`.7/(.6+.18·drv)`) regnet med nitro-andelen av driven og spiste ~2,4 dB av løftet. I full last og høyt turtall er forvrengeren dessuten mettet, så sub-laget forsvant i metningen.

Lyttebenken kjører med lavere last og turtall og dukker ikke musikken. Derfor ga den mer.

### Endringer (audio.js)
- **Miks:** `MIXK` er satt til `{musikk:1.0, motor:1.0}`, mot 1,33 og 0,89 før.
- **Motoren stiger med farten:**
  - nivået går fra ×0,6 ved ≤45 km/t til ×1,26 ved 205 km/t;
  - det blir mer drive og lysere filter;
  - innsuget er ~+5 dB og stiger med farten.
- **Nye lag etter forvrengeren:**
  - lastavhengig *knurr*: brun støy som slippes i takt med tenningen;
  - *eksosbrøl*: sagtann på tenningsfrekvensen/2 gjennom egen metning, som stiger med last, fart og nitro.
- **Gass-slipp:** først et stort smell, så 3–8 smell (før 2–6), og etterknitring i ~2,5 s også i høyt gir (rpm > 0,35). Smellene er ~+3 dB.
- **Girskift: «bvaap»** (`bvaap()`). Ved oppgiring kommer en kort rå sagtann som faller i tone, med filtersveip og dunk, i tillegg til det gamle kuttet. Ved nedgiring kommer et mellomgass-blipp.
- **Nitro-brøl:**
  - ren sub (sinus + firkant ½ tenningsfrekvens, oktavert under 75 Hz) og pulserende dyp støy, begge *etter* forvrengeren;
  - motoren +4 dB (×1,6);
  - etterforsterkningen regnes uten nitro-andelen;
  - musikken senkes −4,4 dB mens nitro står på.
- **Masterkompressor:** −13 dB / 3,5:1 (før −14 / 4:1), og etterforsterkningen er 1,28 (før 1,35).
- **Test:** `W.sfx._offline({scenario:'cruise', type, speed, rpm, nitro, n0, n1, raw})`.

### Målt (Elvekaia og Sentrum, helt løp, pek-bot, nitro hvert 9. s)
| | før | etter |
|---|---|---|
| musikk minus motor, median, Elvekaia (QA-verktøyet) | +1,1 dB | **−4,0 dB** (motor 4 dB over) |
| musikk minus motor, median, Elvekaia (SM=0) | +0,6 dB | **−4,7 dB** |
| musikk minus motor, median, Sentrum | +0,5 dB | **−3,8 dB** |
| motor-buss 60–100 → >160 km/t, Elvekaia | −18,8 → −16,5 (+2,3 dB) | −20,6 → −14,0 (**+6,6 dB**) |
| nitro per støt, SM=0 (median av 5–7 støt): bass / motor / ut | +12,1 / +0,8 / ±0 dB | **+15,6 / +7,6 / +1,4 dB** |
| nitro, QA-verktøyets median (glattet): bass / motor | +5,3 / +0,8 dB | +6,0 til +7,0 / +3,6 til +4,0 dB |
| lyttebenken: bass med/uten nitro | +9,7 dB (QA-3) | **+13 til +20 dB** |

- QA-verktøyets nitrotall er fortsatt lave på grunn av glattingen. For nitro bør `t_fiks3fx_audio.py` med `SM=0` brukes, som gir tall per støt.
- **Lyttebenken** (`python3 tools/build_lydbenk.py`, `t_fiks3fx_benk.py`):
  - alle 64 knapper virker, og det er 0 feil;
  - toppnivået er 0,60–0,95 (før 0,59–0,90);
  - den myke klipperen tar toppene.
- Offline (`t_fiks3fx_eng.py RAW=1`, uten kompressor): 80 → 200 km/t gir +4,1 til +4,4 dB RMS. Nitro gir +12 til +16 dB bass og +5 til +7 dB RMS for i4turbo og V8.
- **Ikke lyttet til av et menneske.** Nivåene er målt, men klangen (bvaap, knurr, brøl) bør høres i lyttebenken og på telefon.

## 2. Fartseffekter også på «lav» (P2-G)

### Endringer (render.js)
- **«Fartsrus» på alle nivåer:** to mørke kantbånd fulle av forhåndstegnede streker.
  - Båndene ligger langs de to kantene som er parallelle med farten. De er 13 % av høyden ved vannrett fart og 16 % av bredden ved loddrett.
  - De **legges i kanten av det HUD-frie feltet** (`W.camDirector.safe`), ikke bak HUD-en.
  - Teksturen rulles mot farten og tegnes **1:1** med heltallsforskyvning: 2–4 `drawImage` per bilde, ingen skalert blit.
  - I tillegg kommer 5–8 store, myke streker (8–16 px, 220–540 px lange) i midtfeltet.
  - Ved nitro blir de blå.
- **Mengden på lav er hevet** til medium-nivå: 60 bakkestriper og 22 vindlinjer (før 40/14). Vindlinjene er lengre og tykkere.
- **Veimerkingen er minst ~1,4 px bred** i fart. Midtstripa var under 1 px ved 200 km/t og er nå en tydelig gul strek.
- **Spillerens kjølvann** er ~50 % lengre og lysere, med to virvelstriper fra hjørnene.
- **Kantglød ved nitro** var allerede 1:1 på alle nivåer og er uendret.

### Bilder (full størrelse, lest med Read)
- `shots/fiks3_fx_sbs_p_lav.png`: stående, lav, ~180 km/t, før og etter.
  - Før: to–tre tynne streker, ellers en rolig by.
  - Etter: to tydelige strekbånd under topp-HUD-en og over knappene, store streker over elva, og gul utsmurt midtstripe.
- `shots/fiks3_fx_sbs_l_natt.png`: liggende, natt, før og etter.
- Seriene ligger i `shots/fiks3_fx_{for,etter,ny}_{p,l}_{lav,dag,natt}_NN.png`. Liggende med nitro: `fiks3_fx_ny_l_dag_03.png`.

**Min vurdering:**
- Nå sier stillbildet «fart» også på lav, særlig i liggende modus og om natta.
- Om dagen i stående modus er det klart bedre, men bilen står fortsatt helt ute i venstre kant (x ≈ 44 px). Det er kamera og LØP.

**Kostnad:** fartsrusen koster ~0,8–1,4 ms (headless under last ~5, mest rasterisering). Den er redusert etter målingen med tynnere bånd og færre streker. Alle fartslagene til sammen er ~1,5–2,3 ms.

**Brytere:** `W.render.speedFx.rush / rushBand / rushStreak / goose`.

## 3. Nattfps (P2-F)

### Endringer
| Tiltak | Fil | Målt effekt (frosset bilde, Storbyløypa natt 185 km/t, z 3,32, under last) |
|---|---|---|
| Lyskartet skaleres opp med **nærmeste nabo** på lav og medium (`imageSmoothingEnabled=false`). 'høy' beholder bilineær. | fx.js | Multiply-blit 3,9–4,2 → 1,8–1,9 ms. Mikrobenk: skalert multiply 13,0 → 4,7 ms. Lavere oppløsning i lyskartet hjalp **ikke** (12,0–12,6 ms ved LS 0,25–0,33): kostnaden er bilineær sampling per målpiksel. |
| **Motorvignetten bakt inn i lyskartet** (grå radial multiply i lyskartoppløsning). `E.noVig` settes når lyskartet er aktivt. | render.js `bakeLM` + fx.js | `E.drawVig` 1,2–2,6 → 0 ms. Det nye bakesteget koster ~0,1 ms. |
| **Færre vinduslys langt ute:** render-laget annethvert vindu ved z < 3,6, litt sterkere. Små lysglød (vinduer, r ≤ 3, a ≤ 0,4) hver 2. ved z < 4,2 og hver 3. ved z < 3,6, med sterkere glød. | render.js, fx.js | Vindusrektangler 543 → 319. Små glød 1,9 → 0,8–1,3 ms. |
| **Frontlyskjegler og store lys med én `drawImage`** av en forhåndsdoblet sprite i stedet for to `lighter`-strøk. Det gir samme sum når 2·s < 255. | fx.js | A/B: −2,4 til −5 ms under last. |
| Prøvd og forkastet: større JS-splat (r ≤ 40 px) | – | Ingen gevinst. |
| Prøvd og satt AV som standard: `W.render.nightDpr=true` (medium tegner i 1,25 om natta) | render.js | Bare 5–10 %. Nattkostnaden er per operasjon, ikke per piksel. |

**Samlet**, med A/B vekslet 3 ganger i samme frosne bilde (`t_ytelse2_ab.py`, alle gamle brytere mot nye):
- Medium: `fx.drawLight` 18,0–25,6 → **12,5–15,9 ms**, og `E.drawVig` 2,0–2,6 → **0**.
- Lav: 18,9–30,7 → 13,3–19,2 ms.
- Hele tegningen ble ~10–20 % billigere.
- Når lasten var lavere (draw ≈ 21–25 ms), sto lyset i fx.js og render.js for ~8–9 ms. **Resten, 13–19 ms, ligger i andres moduler**: bygninger, bakke, biler og ødeleggelse ved z ≈ 3,3.

**Status mot målet ≥50 fps natt:** ikke bekreftet i sanntid på grunn av lasten. Ut fra delmålingene tror jeg ikke 50 fps nås på Storby og Sentrum om natta med bare mine endringer:
- jeg anslår ~2–4 ms spart per bilde uten last, altså fra 31–38 til ~35–44 fps;
- fartsrusen legger ~0,8 ms tilbake.

Den største spaken er zoomgulvet (LØP, `core.js`). Kostnaden følger 1/z².

**Synlig endring:** nærmeste nabo gir svake trappetrinn på 2 CSS-px i lysglorien, som syns i forstørrelse (`shots/fiks3_fx_natt_lys_utsnitt.png`). I full størrelse er det lite (`fiks3_fx_natt_lys_sbs.png`, gammel til venstre og ny til høyre). Det blir også litt færre tente vinduer i høy fart. Avviket i hele bildet: snitt 5,2/255, og 6,7 % av pikslene > 24.

Angres med `W.fx._set('lmSmooth',true)`, `W.fx._set('thin',false)`, `W.render.winThin=false` og `W.render.bakeVig=false`.

## 4. Gåsehud-detaljer
- **Varmeflimmer og eksosrøyk ved full gass** (fx.js `speedFx`):
  - røykpuffer fra eksosrørene ved gass > 0,85 og rpm > 0,45, mest i lav fart og tettest ved start (spilleren 22/s, andre 7/s, ×0,6 på lav);
  - varmeflimmeret fantes fra før.
  - Bilde: `fiks3_fx_gaas_dag_start_roeyk_utsnitt.png`.
- **Gnister når bunnen tar i etter hopp:** ved `land` med k > 0,45 kommer et gnistregn fra understellet i 0,2–0,45 s, med oransje lys, skrapemerke og blink.
  - Bilder: `fiks3_fx_gaas_{dag,natt}_landing_gnister_utsnitt.png`. Hendelsen er utløst med `W.event('land')`, ingen ekte rampe.
- **Lysstriper fra gatelys som glir over bilene om natta** (render.js `drawCarSweeps`, additivt etter lyskartet):
  - et lyst bånd over taket der lyset projiseres på bilens akse, så det glir bakover når bilen passerer en lykt;
  - opptil 10 biler.
  - Bilde: `fiks3_fx_gaas_natt_utsnitt_sbs.png`, første rute («5 Tor»).
- **Kort hvitt blink og trykkbølge ved nitrostart:** helskjermsblink på 0,16 s og to ringer fra bilen (render.js lytter på `nitro_on` for spilleren).
  - Bilder: `fiks3_fx_gaas_dag_nitro_blink.png` / `_boelge.png` og `fiks3_fx_gaas_dag_nitro_sbs.png`.
- **Kostnad:** alt dette er hendelsesstyrt eller noen få sprites. Om dagen er det i praksis bare røyken som koster noe, og den kommer mest i lav fart.

## Verktøy (nye i tools/)
- `fiks3fx_build.py`: testbygg (se over).
- `t_fiks3fx_audio.py`: kopi av `t_qa3_audio.py`. `SM=0` gir uglattet analysator og nitro per støt.
- `t_fiks3fx_eng.py`: offline motorlyd, fart og nitro per motortype (`RAW=1` uten kompressor).
- `t_fiks3fx_benk.py`: lyttebenken med eget skjermbilde.
- `t_fiks3fx_shots.py`: skjermbildeserie (env `Q`, `TIME`, `NITRO`, `KMH`).
- `t_fiks3fx_goose.py`: gåsehud-bilder.
- `t_fiks3fx_city.py`: byversjonen.
- `t_fiks3fx_blit.py`: mikrobenk for blit i Skia.
- `t_fiks3fx_ab2.py`: to sider samtidig. Viste seg å være for støyete.
- `fiks3fx_fps.sh` og `fiks3fx_ab.sh`: fps-matrise og før/etter vekselvis.
- **Testkroker:** `W.fx._lt(flush)` (ms per del av lyskartet), `W.fx._set(k,v)`, `W.render.stats.dl` (vinduer, striper, lysbluss, etterbehandling, fart) og `W.render.stats.sp` (fartslagene).

## Rådata
- **Lyd:** `shots/fiks3fx_audio_*.txt|json`.
- **fps:** `shots/fiks3fx_fps_*.txt`. Disse er ubrukelige på grunn av lasten.
- **Natt-A/B:** står i denne rapporten, kjørt med `t_ytelse2_ab.py` og VAR-bryterne over.

## Til de andre
- **LØP:** zoomgulvet er den viktigste spaken for nattfps. Bilen står fortsatt helt ute i kanten (x ≈ 44 px) i stående modus.
- **LØP:** fartsrusen leser `W.camDirector.safe` (innrykk i px) for å legge båndene innenfor HUD-feltet.
- **BIL:** ingen nye felt trengs. Lyden leser `veh.gear` (for bvaap), `throttle`, `rpm` og `nitroOn`. fx leser `land.imp` og `exhausts`.
