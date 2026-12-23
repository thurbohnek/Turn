# GRAFIKK – rapport (fx.js + render.js)

## Laget
**render.js (ny)**
- **Sol**: `W.sun` fra tid på døgnet (`W.track.clock` → `W.track.time` → `W.clock`). Sola går øst→sør→vest, solhøyde gir skyggelengde (maks 5,2 m per meter høyde), varm farge ved lav sol, ingen skygger om natta.
- **Skygger** i ett lavoppløst lag (myk kant), tegnet under bilene: bygninger (også skadde celler og kollaps via destruction.js-data), runde tanker, murer, biler (sveipet fra `veh.z` til `z+h`, så hoppende biler får skygge som forskyves), rekvisitter/sperringer/kjegler/dekk, trær (stamme + krone), lykter, skilt, signalmaster, ramper og registrerte kastere (`W.shadowCaster`, `W.render.shadow`).
  Biler som står i bygningsskygge mørknes (3 prøvepunkter). Kontaktskygge (AO) under bilene, også om natta. Kald blå skygge om dagen, fiolett i skumringen. `W.carShadowsDrawn=true` → BIL dropper sin egen skygge.
- **Lys etter mørket**: opplyste vinduer (samme rutenett som destruction.js) additivt, lens flare (anamorfe striper, ringer, «ghosts» gjennom skjermsentrum) for sterke lys/nitro/eksplosjoner/fyrverkeri, frontlysstriper.
- **Etterbehandling**: bloom i tre skalaer samlet til én fullskjermblit (medium: emissiv fra lyskildene, ingen tilbakelesing; høy: terskel x⁴/x⁸ fra bildet + emissiv), vignett og varm solside bakt inn i lyskartet (gratis), fargegradering per tid på døgnet, blå nitro-vignett, fartsuskarphet.
  **WebGL-pass** på 'høy' (gradering lift/gain/metning/kontrast, kromatisk aberrasjon, radial fartsuskarphet med 6 tapper, skarp midt). Programvare-GL (SwiftShader/llvmpipe) oppdages og hoppes over; tap av kontekst faller tilbake til 2D.
- **Kvalitet**: `W.render.quality` / `setQuality('høy'|'medium'|'lav'|'auto')`, lagres. Auto: høy på ekte GPU, medium på programvare-GL/svært store skjermer, går ned ved varig >21 ms bildetid, prøver forsiktig opp igjen. 'lav' tegner skyggene rett på lerretet (ingen offscreen-lag).
- **Skjermrom**: fartslinjer (kileformede striper ved kantene – bevisst ikke regnaktige), konfetti.
- Innpakning av `W.drawBuildings`: bilskygging + dekkrøyk før, destruction.js sin tegning urørt.

**fx.js (utvidet)**
- Nye partikkeltyper: dekkrøyk (henger 3,5–8 s, driver med vinden, mørknes i bygningsskygge via skyggemasken, lyses av lyskartet om natta), nitroflamme (blå rampe), fyrverkeristjerner.
- `tireSmoke`, `nitro` (flammestråler blå kjerne/oransje kant fra eksosrørene + partikler + gnister + lys på bakken; dobbeltkall per bilde ignoreres), `backfire`, `fireworks` (raketter med spor → kule/ring/tofarget utbrudd i høyden med perspektiv, lysblink og `firework`-hendelse), `confetti`, `speedLines`, `heat`, `gravel`, `cones`, `tireBits`, `flash`, `ambient`.
- Hendelser: `nitro_on` (sjokkring, blink, uskarphetsrykk), `land` (støv, ring, gnister), `crash` (blink ved store), `backfire`; `finish`/`podium` bare når race.js mangler (LØP kaller selv).
- Lys: `W.light(...,{day:k})` lyser opp bakken også om dagen (nitro, smell, eksplosjoner); glød for små lys (baklys, bremselys, signaler); hvit kjerne/refleks foran frontlys; gylden time gir varmere omgivelseslys.
- Grus-/gressstøv bak racere utenfor asfalten automatisk. Bremsespor og svimerker blekner nesten ikke når `W.track` finnes, og flere dekalbiter holdes i minnet (84).
- fx sin gamle lydmotor står stille når audio.js eier `W.sfx` (sparer CPU, ingen dobbel ambiens).

## Målinger (headless Chrome, llvmpipe, 390×780 @2x)
- Frosset scene (simulering stoppet), stille maskin: dag **av ≈ lav ≈ medium ≈ 60 fps**, høy ≈ 40 (tilbakelesing av lerretet i programvare). Natt medium ≈ 41 før innbakingen av vignett/gradering i lyskartet.
- Med full last fra andre agenter (load 5–8 på 2 kjerner) er alle tall støy: race-bygget går på 3–12 fps også med render.js helt av (`W.render.dbg={off:1}`), og W.step (fysikk/AI) er største post (~16 ms/bilde i profil). render-pre.drawLow ≈ 1–6 ms (rasterisering av skyggelaget i programvare).
- Auto velger 'medium' i headless. På ekte GPU er alle lagene billige.

## Kjente svakheter / videre
- Skygger faller ikke på tak/vegger på lavere naboer (bare på bakken og biler).
- Vinduslys om natta hopper over bygninger med skade under 75 % hp (bruker ikke celle-sprekker).
- fps-målet ≥55 med 8 biler kunne ikke bekreftes i race-bygget pga. maskinlast; render-delen alene er målt nær gratis på medium/lav om dagen.
- Testskript: `tools/t_grafikk_shots.py`, `t_grafikk_nitro.py`, `t_grafikk_race.py` (env TR/Q), `t_grafikk_ab.py` (A/B fps med frosset scene, env CFG/CLK), `t_grafikk_fps.py`. Skjermbilder `shots/grafikk_*.png`.
