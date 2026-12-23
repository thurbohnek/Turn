# YTELSE – rapport

## Resultat (headless Chrome, SwiftShader, 390×780 @2x, Sentrumsringen, 8 biler)
Målt med `tools/t_ytelse_fps.py` (klikk tittelskjerm, startRace, vent 7 s, hold W, mål 6 s). Maskinen ble startet på nytt underveis
og er raskere enn ved lederens første måling, så «før» er målt på nytt med det opprinnelige bygget (`out/perf/race0.html`, kopi av kilden i `out/perf/src_orig/`).

| kvalitet | før dag | før natt | etter dag | etter natt |
|---|---|---|---|---|
| auto (→ medium) | – | – | **59,5** | **56,2** (auto går ned til lav) |
| medium | 20,3 | 17,7 | **59,7** (15 s: 57,6) | 35,6–38,9 |
| medium skumring | – | – | 51,3 | |
| lav | 31,2 | 21,3 | 59,0 | 55,7 |
| høy | 13,9 | 12,1 | 21,0 | 15,9 |

Hovedtråd per bilde (medium, dag, ekte løkke): ~12 ms CPU (før: ~45–55 ms). Lydtråden: ~6 ms/bilde.
«Høy» bruker terskel-bloom med tilbakelesing av hele lerretet og WebGL-pass – ment for ekte GPU; auto velger aldri høy ved programvare-GL.

## Hva som faktisk kostet
- JS var bare 10–15 ms. Resten var **programvare-rasterisering** av Canvas2D (raster ved commit på hovedtråden).
- Syntetisk (780×1560): skalert fullskjerm-`drawImage` 9,6 ms (source-over) / 14 ms (lighter, multiply); 1:1 ≈ 2–3,7 ms; små stier ≈ 4 µs stk, små fillRect ≈ 1 µs, rotert sprite ≈ 22 µs.
- Bildet hadde 4–6 oppskalerte fullskjermlag: vignett, skyggelag, mykt partikkellag (eksos/dekkrøyk, opptil 3×), bloom-blit, lyskart (natt), dekal-chunker.
- Publikum (~400 AA-stier), HUD (minikartets lange banestrek, AA-avrundede kort, buer) og vinduer var de største «mange små»-postene.
- Lyd: Web Audio-tråden brukte 30–80 % av en kjerne (2 kjerner totalt) – merkbar konkurranse, ikke endret (LYDs område; se under).

## Endringer
- **engine.js**: `E.tiles(T)` – skitne fliser for lavoppløste lag (viskes og blittes bare der det er tegnet; testet pikselidentisk med hel blit). Vignetten lages i full lerretsoppløsning og tegnes 1:1 bare i kantbåndene (`E.drawVig`, `E.ellRects`). `E.dprMax`/`E.setDprMax`.
- **render.js**: dpr-tak per kvalitet (høy 2, medium 1,5, lav 1,25 – settes i `render-pre.update`). Medium tegner skygger direkte i én sti (som lav) – kantene blir skarpe i stedet for myke, ellers likt. Skyggelaget (høy) og bloom-B1 blitter bare skitne fliser (bloom-margin 10 px i B1, fliser 8 px). Skyggefargen fylles direkte (ingen source-in-pass). Nitro-/mørk vignett i full oppløsning 1:1, bare kantbånd.
- **fx.js**: myke partikkellag (eksos, støv, dekkrøyk, røyk, flammer) med skitne fliser; skyggemasken på dekkrøyk klippes til innholdet. Dekal-chunker husker hvilke 4 m-celler som har innhold og tegner bare dem.
- **core.js**: ingen fullskjerm-bakgrunnsfyll; gress bare når utsnittet går utenfor byen; fortau som ramme i stedet for fullt kvartal under kvartalsfyllet.
- **race.js**: `cached()` – statiske HUD-biter rasteriseres én gang i full oppløsning og tegnes 1:1 (kort, ikonknapper, berøringsknapper, speedometerbakgrunn; tømmes når webfonten lastes). Minikartets statiske del bufres. Publikum bufres per blokk/tribune i eget lerret med fliser og tegnes på nytt hvert 3. bilde (forskjøvet) eller ved zoomendring > 8 % – perspektivforskyvning mellom oppdateringer < 0,5 px, animasjon i 20 Hz.
- **audio.js**: bare et feilsøkingshåndtak `W.sfx._S()` (lydgrafen) brukt til målinger.
- Forkastet: samle mange små former i én sti (publikum, vinduer) – målbart tregere i programvare-Skia (stor bbox).

## Utseende
Deterministiske skjermbilder (virtuell klokke, seedet Math.random) før/etter: `shots/ytelse/ytelse_{for,etter}_medium_{dag,skumring,natt,nitro,nattnitro,krasj}.png`, side om side i `shots/ytelse/sbs_*.png`.
Likt bortsett fra: dpr 1,5 på medium (litt mykere kanter), skarpere skyggekanter på medium, dekkrøyk mørknes ikke lenger i bygningsskygge på medium. Motstandernavn/røykplassering varierer med tilfeldighet. Ingen konsollfeil (bare den blokkerte Google Fonts-forespørselen i testmiljøet).

## Gjenstår / forslag
- Natt medium ~36–39 fps: lyskartet (bygging ~4 ms + multiply-blit ~3 ms) og bloom nesten fullskjerm (~4 ms). Auto går ned til lav om natta (≈56 fps). Mulig: lavere LS for lyskart på medium, eller bake vignetten inn i lyskartet.
- Lyd: tre konvolvere (2,2 s musikk-hall m.fl.), to kompressorer og alltid-på musikk-oscillatorer. Å koble fra lag med gain 0 og korte ned musikk-hallen vil frigjøre CPU (anbefales for LYD; ikke gjort for å bevare lyden).
- W.step er nå bare 1–2 ms her; sammenslåing av sperringskropper i planck ble ikke nødvendig.

## Verktøy (tools/)
`t_ytelse_fps.py` (lederens oppsett), `t_ytelse_split.py` (JS-fordeling + CPU per tråd fra /proc, `CPUDET=1`), `t_ytelse_liveraster.py` (raster per lag i ekte løkke), `t_ytelse_shots.py` + `t_ytelse_cmp.py` (deterministiske skjermbilder og diff), `t_ytelse_live.py`, `t_ytelse_layers.py`, `t_ytelse_hook.py`, `t_ytelse_dpr.py`, `t_ytelse_trace*.py`, `t_ytelse_prof*.py`, `ytelse_cpu.py`.
