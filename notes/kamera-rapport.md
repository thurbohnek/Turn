# KAMERA – rapport (runde 7)

**Endret:** `src/core.js`, `src/race.js`, `src/render.js`, `src/fx.js` (ikke engine.js), `tools/qa_help.js` (pek-boten, se under), `notes/race-api.md` (seksjon KAMERA).
**Ingen commit, `index.html` er ikke bygget på nytt.** Testbygg: `tools/kamera_build.sh out/x.html` (mine filer + vehicles/racers fra 8b37f90, så RESPONS ikke blandes inn; `LATEST=1` tar alt fra src/).

## 1. Følgekamera som roterer med bilen (standard i løp)
- `W.cam.r` (skjermrotasjon). Hjelpere i core.js: `W.camSet`, `W.toScreen/toWorld/inView` (roterte), `W.camMat` (verden → skjermjustert lag), `W.camApply` (full verdenstransform), `W.layerBlit` (blit av skjermjusterte lag inn i hvilken som helst transform; blir akseparallell og billig når rotasjonene er like).
- Mål for retningen: nesa blandet med fartsretningen (30 % nese, 0 % når sladden er > 63°), så sladd vises som bil på skrå. Kritisk dempet fjær (K 5,4) med framkobling av svingraten (lite etterslep i lange svinger), tak på vinkelfart (3,4 rad/s) og vinkelakselerasjon (32 rad/s²): ingen rykk ved krasj. Rygging: følger nesa. Spinn i lav fart: holder retningen. Etter reset/respawn: maks 1,7 rad/s i 1,6 s («finner rolig igjen»). Bruker sanntid (`rdt`), så sakte film påvirker ikke.
- Plassering: bilen 62 % → 74 % ned i stående etter fart (målt y = 554 av 780 ≈ 71 % i fart), 70 % → 84 % i liggende. I svinger skyves bilen litt mot yttersida (etter kameraets svingrate), men aldri inn under fartsmåleren (`safe.cx1`).
- Zoom: fram er alltid opp, så framoverblikket regnes langs skjermens loddakse. Stående: **bil 17–18,5 px og 1,92–2,06 s framoverblikk ved 190–210 km/t** (målt). Liggende: korte aksen er fram → bil 13–15 px, ~1,35–1,5 s (gulv `minLookL` 1,35). Ærlig: liggende er et kompromiss; der er «Nord opp» et godt valg.
- Menyer, garasje, pall og panorering: nord opp (glir dit). Startpanoreringen roterer mykt inn bak bilen. Målgangsklippet holder vinkelen.
- Roterer riktig: bakke, fliser/skjermlag (skyggelag på høy, myke partikler, flammer, dekkrøykens skyggemaske), lyskart (punktlys, frontlyskjegler, bloom/refleks, små lys, dagslys), vinduslys, lysstriper over bilene, lens flare, baklysstriper, varmeflimmer (GL), solside-gradienter, nitrokanter (fartsretning i skjermrom). Skygger ligger i verden (sola følger verden). Navnelapper står rett på skjermen. Tekst på portaler, autovernskilt og gjerder snus så den kan leses.
- HUD, minikart og knapper roteres ikke. Utsnittet (`W.cam.view`) er AABB av det roterte skjermrektangelet; `W.inView` er nøyaktig.
- Innstilling: Innstillinger → KAMERA «Følger bilen» / «Nord opp» (lagres i `sving_settings.cam`). Også i pausemenyen (bare stående; liggende pause er full).
- Bybygget: uendret nord opp (følgekamera bare i løp). `t_fiks3lop_city.py`: kjører i byen og rundt Ringveien uten feil, 56,9 fps.

## 2. Ratt
- Halvgjennomsiktig ratt nede til venstre (R 44–62 px), roterer med utslaget, gul bue viser utslaget, fjærer tilbake når du slipper (~150 ms til 0).
- Dra rundt felgen: fullt ved 105°. Dra sideveis fra navet eller utenfor felgen: fullt ved 65 px. Dødsone 3,5 %, kurve ^1,3. Grepssone romslig rundt rattet, ikke over HUD.
- Innstillinger → STYRING: **Ratt** (ny standard, også for lagrede innstillinger én gang) / **Knapper** (◀ ▶ nede til venstre) / **Pek** (pek-og-kjør, nå riktig med roterende kamera) / **Vipp** (deviceorientation; iOS-tillatelse ved trykk på valget).
- Grensesnitt mot RESPONS: `W.input.steerA`, `W.input.steerMode`, `veh.ctrl.steerA` (se race-api.md).
- Test med ekte berøring (CDP, multitouch gass + ratt, `tools/t_kamera_ratt.py`): rotasjon 15°→0,06, 45°→0,31, 90°→0,81, 105°→1; sideveis 10 px→0,07, 33 px→0,40, 50 px→0,70, 65 px→1; slipp rattet med gassen holdt: 50 ms −0,46, 100 ms −0,09, 200 ms 0, gassen blir stående på; tastatur D gir 1 (digitalt); knapper venstre/høyre og skli mellom dem virker; vipp (simulert) gamma 12°→0,31, 25°→0,83. Ingen overlapp med knappene i stående eller liggende (bilder).
- **Vipp er ikke prøvd på ekte telefon.** Fortegnet bygger på W3C-definisjonen av beta/gamma og `screen.orientation.angle`; kan være speilvendt på noen enheter.

## 3. «Tungt»
- Posisjonen er låst til bilen (null etterslep), zoomen demper raskere i følgemodus (3,2 mot 2,2).
- Kamerarykk (fjær i skjermrom, bilen glipper ~10–15 px fram og tilbake) + kort zoompuls (0,94) ved full gass fra under 50 km/t, større rykk ved nitro og «perfekt start».

## 4. Ytelse
- Funn (fryst bilde, samme sted, vekselvis, `tools/t_kamera_cost.py`): nøyaktig 90°-rotasjon koster omtrent som 0°, men skrå rotasjon (+1,5°) koster **+30–40 %** (fillRect og drawImage blir stier/affin sampling i Skia; mest bygningenes vinduer i destruction.js og bakken).
- Tiltak: «magnet» mot nærmeste 90°-steg (±0,6° helt rett, glir mykt ut til ±2,5°, ikke synlig), nøyaktige 0/±1 i matrisen, skjermjusterte lag med akseparallell blit, fotgjengerfelt som én sti når kameraet står skrått. Andel bilder med skrått kamera: 17–35 % (svinger).
- Sanntid (`tools/kamera_ab.sh`, medium, pek-bot, før = index.html på 8b37f90). **Maskinen hadde last 2–5 på 2 kjerner (RESPONS testet samtidig), så tallene er støyete (±15 %).** Siste runde (`shots/kamera_ab4.txt`):

| | før | følg | nord |
|---|---|---|---|
| sentrum dag stående | 35,1 | 33,7 | 35,8 |
| storby natt stående | 30,3 | 28,5 | 48,5* |
| ring dag stående | 59,4 | 58,5 | 58,7 |
| sentrum dag liggende | 56,3 | 48,8 | 56,1 |
| storby natt liggende | 43,6 | 44,4 | 47,6 |
| ring dag liggende | 55,9 | 58,4 | 59,4 |
  (*støy). Forrige runde (`kamera_ab3.txt`) ga følg −1 % til −14 % mot før. Samlet: ca. 0–10 % fall, verst ~13 % i sentrum liggende. Målt på nytt på rolig maskin bør gjøres.
- Resten av kostnaden i svinger er destruction.js-vinduene (+~2 ms) – foreslått løsning i race-api.md. Kompromiss om nødvendig: `W.camDirector.snap` kan ikke gjøres bredere uten at det synes; alternativt «Nord opp» på svake telefoner.

## Verifisering
- Bilder: `shots/kamera_look_*` (rett strekke), `kamera_ring_*` (sving), `kamera_sving_hoy.png` (skumring, høy kvalitet, skyggelag rotert), `kamera_sladd.png` (bilen på skrå), `kamera_krasj.png`, `kamera_natt_*`, `kamera_liggende_*`, `kamera_ratt_*` (ratt 90°, −105°, knapper), `kamera_meny_{p,l}.png`, `kamera_pause_p.png`.
- `t_fiks3lop_smoke.py` (alle 11 baner/typer): ingen feil. Bybygget ingen feil. Eneste konsollfeil: blokkert Google-font.

## Verktøy
`kamera_build.sh`, `kamera_ab.sh`, `kamera_fps.sh`, `t_kamera_fps.py` (kopi av t_fiks2fx_fps + CAM), `t_kamera_look.py`, `t_kamera_shots.py` (sving/sladd/krasj), `t_kamera_ratt.py`, `t_kamera_meny.py`, `t_kamera_cost.py`, `t_kamera_lapcost.py`.

## Til lederen
- `tools/qa_help.js` endret: pek-boten setter `steer='retning'` selv og roterer tommelretningen med `W.cam.r` (ellers ville gamle testskript kjørt i rattsonen).
- Ønsker: audio.js-panorering i skjermrom; destruction.js-vinduer som én sti ved skrått kamera.
- Kjent småting: i pausemenyen skinner fartsmåleren litt gjennom «Nord opp»-brikken.

## Fiks 24.12 (lederen: bilen gled inn over rattet i svinger)
- Sideforskyvning høyst ±15 % av skjermbredden (før ±30 % av feltet), svakere vekt på svingraten (0,3) og sterkere framkobling i rotasjonen (`ffK` 0,65 → 0,85), så rotasjonen tar igjen raskere i lange svinger.
- Stående: bilen 60 % → 66 % ned med farten (før 62 → 74 %).
- Bilen (± halv lengde + 4 px) holdes alltid over toppen av ratt-, styreknapp- og høyreknappsonene den ellers ville overlappe (begge orienteringer).
- Målt med `tools/t_kamera_pos.py` (kombinert bygg fra src/, pek-bot, 2400 bilder ≈ 40 s, bare løpstilstand):

| | skjerm-x min–maks | y min–maks | overlapp ratt/knapper |
|---|---|---|---|
| sentrum stående 390×780 | 137–211 (35–54 %) | 515 (66 %) | 0 |
| ring stående | 137–212 (35–54 %) | 515 (66 %) | 0 |
| sentrum liggende 844×390 | 171–346 (20–41 %) | 219–328 (56–84 %) | 0 |
| ring liggende | 172–404 (20–48 %) | 220–328 (56–84 %) | 0 |

  Liggende: feltets midte er x ≈ 298 (knappene tar høyre side). Bilen løftes (y ned mot 56 %) i lav fart nær rattet, fordi den da er stor (zoomet inn).

## Veifølging 24.12 (Ørjan: «Kamera må følge veien ikke bilen»)
- I løp orienteres følgekameraet etter banen: vektet snitt av banetangenten (`W.track.line[].a`) fra spillerens punkt (`W.race.player.idx`, ellers eget søk) og 25–95 m fram (≈1,2 s, avtagende vekt). Samme fjær/tak som før, framkobling av banens svingrate. Bilen kan stå på skrå, sladde og vingle uten at bildet roterer; feil vei/spinn/langt ute holder banens retning. Gjelder bane, sprint og drift (alle bruker `T.line`); byen uendret. `W.camDirector.road=false` gir gammel bilfølging. 90°-magneten virker (rette strekk står nøyaktig rett).
- Sideplassering: bilens avstand fra banelinja vises (75 %), høyst ±20 % av bredden; aldri over ratt/knapper (samme sperre som før).
- Slalåm på rett strekke (Elvekaia, A/D hvert 0,45 s, `tools/t_kamera_vei.py`): kamerarotasjon snitt 34,5 °/s, p95 94, maks 141 (bilfølging) → **0 / 0 / 0 °/s** (veifølging); bilen står i snitt 7° på skrå på skjermen.
- Gjennom en kjøring (`t_kamera_pos.py`): stående x 158–212 (41–54 %), y 515 (66 %); liggende x 267–311, y 328; 0 overlapp med ratt/knapper; rotasjon snitt 7–10 °/s, maks 40–55 °/s (i svinger).
- fps (medium, pek-bot, index.html → veifølging, to runder): sentrum dag 48,8/53,6 → 53,7/53,7; storby natt 46,2/48,6 → 44,2/51,9 (last ~1,7). Ingen konsollfeil.
- Bilder: `shots/kamera_vei_{sving,sladd,natt,liggende}.png`, `kamera_vei_slalam_{bil,vei}_390.png`.
