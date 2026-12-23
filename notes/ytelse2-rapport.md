# YTELSE-2 – rapport (etter fiksrunde 2, c0554f7)

Endret: `src/render.js`, `src/fx.js`, `src/destruction.js` (+ nytt `index.html`). Ingen endring i spillmekanikk, baner, kamera eller balanse. Ingen commit.

## Hva som faktisk kostet (målt, ikke gjettet)
- **Kameraet zoomer mye lenger ut i fart nå** (z ≈ 2,5–3 px/m ved 190–200 km/t mot ~4–10 før; framoverblikk 2,1 s). Utsnittet dekker 150×300 m, så alt som tegnes per verdensflate (vinduer, dekkstabler, trær, lys, skygger) blir 2–4 ganger så mye. Det er hovedårsaken. Fartseffektene i render.js (striper, kjølvann, etterbilder, flimmer) koster til sammen bare ~0,3–0,5 ms, og HUD/svingvarsel ~1 ms (som før).
- **`closePath` er O(stilengde) i Chrome** (kvadratisk over mange delstier). Skyggesveipet (render.js `sweep`) laget hundrevis av delstier med `closePath` i én sti → **~2,3 ms per bilde** i sentrum (12,8 % av all CPU på hovedtråden i CDP-profilen). Benk: 1000 delstier 5,4 ms med closePath mot 0,1 ms uten.
- **Natt: lys.** I bykjernen er det 400–500 lys i bildet (mest vinduslys). Lyskartet i fx.js koster ~10 ms: oppbygging 3,5 (én drawImage per lys), multiply-blit 3,4, små glød 2,9 og bloom-sprites 0,8.
- **Bloom-feil:** blitten av bloom i render.js lå ved et uhell inne i en `//`-kommentar fra FIKS-LØP (9a3913c). Bloom har derfor ikke vært synlig siden da, men den ble likevel beregnet (~2 ms om natta).
- Kostmodell i headless (programvare-raster på hovedtråden, ~15 ms raster + ~7 ms JS per bilde i storby natt):
  - én liten sirkel eller sti koster 2–4 µs, `fillRect` source-over ~0,7 µs og drawImage 4–10 µs;
  - skalert eller subpiksel fullskjerm-blit koster 2,5–3 ms, heltallsjustert 1:1 bare 0,3 ms;
  - **å samle mange former i én sti er tregere** (bekreftet), og det samme gjelder strukne striper med drawImage i stedet for mange `fillRect`.

## Endringer
1. **render.js `sweep`**: ingen `closePath`, siden `fill()` lukker delstiene selv. Resultatet er pikselidentisk.
2. **render.js `sweepHull`**: skyggen av hele bygninger og av biler tegnes som én konveks sekskant (innhyllingen av grunnflate og topp) i stedet for 3–4 delstier. Avviket er ≤2/255. Skadde celler og murer bruker den gamle formen. Bryter: `W.render.hull`.
3. **fx.js lyskart**: små lys (≤16 px) «splattes» i JS. Samme profil som `lightSpr` legges additivt i en Int32-buffer og skrives med én `putImageData`. Store lys og frontlyskjegler tegnes som før. Avviket er ≤3/255. Bryter: `W.fx._splat.S.splat`.
4. **render.js bloom** (etter lederens beslutning): blitten virker igjen og tegnes bare på 'høy', også når auto lander på 'høy'. På medium og lav blir bloom verken beregnet eller vist, altså samme bilde som spilleren har sett siden 9a3913c. Overstyring: `W.render.bloomBlit=true/false` (null = etter kvalitet). Emissiv-lagget bruker JS-splat når B1 er svart.
5. **destruction.js og render.js (vinduslys)**: utsnittsmarginen for bygninger er endret fra 30 m til en eksakt margin, `W.viewMargin`. Perspektivet skyver taket utover fra kameraet, så en bygning med grunnflaten utenfor bildet kan aldri synes. Resultatet er pikselidentisk, men gevinsten er liten, fordi Skia forkaster tegning utenfor lerretet billig. Bryter: `W.DS.cull`.

Visuell kontroll: `tools/t_ytelse2_pix.py` tegner samme frosne bilde med A/B-bryter, med seedet `Math.random` og nullstilte lys. Bilder ligger i `shots/ytelse2/` (`lm*`, `hull_*`, `cull_*`, `hoybloom_*`).

## Før/etter (lederens måling `t_fiks2fx_fps.py`, CFGS=on SEC=6, 390×780@2x, pek-bot)
Maskinen var tregere og mer støyende enn lederens under hele økta (±5 fps fra kjøring til kjøring). «Før» (c0554f7) og «etter» er derfor målt vekselvis i samme periode.

| | før medium | etter medium | før auto | etter auto |
|---|---|---|---|---|
| sentrum dag | 37,8 / 38,0 (p95 50) | **47,7 / 47,1** (p95 33) | 43,8 / 43,2 (→lav) | **50,5 / 47,3** (→lav) |
| storby natt | 38,0 / 27,3 (p95 33–50) | 31,5 / 30,3 (p95 50) | 34,6 / 39,7 (→lav) | 32,9 / 44,4 (→lav) |
| kaia dag | 46,0 / 48,9 | **51,5 / 53,2** | 50,0 / 47,4 | **51,8 / 53,4** |
| ringveien dag | 56,3 / 52,7 | **55,2 / 58,4** (p95 17) | 52,4 / 55,1 | **56,8 / 57,1** (p95 17) |

CPU på hovedtråden per bilde (`t_ytelse2_split.py`, /proc, deterministisk sted, mindre støy):

| | c0ef3a0 (før runden) | c0554f7 | etter |
|---|---|---|---|
| sentrum dag | 12–13 ms | 15–20 ms | 16–20 ms (JS 6,8 → 3,8–4,8) |
| storby natt | 14–18 ms | 30–35 ms | 23–24 ms |

Lederens målvindu (start + 7 s) ligger i de tyngste delene: bykjernen ved høy fart (storby) og overgangen ut mot dekkveggene (sentrum, x 470–600).

## Status mot målet (≥55 fps og p95 ≤25 ms på medium og auto)
- **Ringveien dag**: nådd (55–58, p95 16,8).
- **Kaia dag**: nesten (51–53). På lederens rolige maskin var før-tallet 49,5–51, så det burde nå ligge rundt 55.
- **Sentrum dag**: tydelig bedre (+10 fps her), men ikke nådd. De tyngste sekundene er dekkveggene: 212–243 dekkstabler × 5 operasjoner ≈ 3 ms. I tillegg koster skygger 2,4 ms, biler 1,9 ms, bakke 1,6 ms og bygninger 1,7 ms, alt ved z≈2,6.
- **Storby natt**: ikke nådd (30–44). Gulvet er lyset om natta: multiply-blit 3,4 ms, små glød 2,9 ms og vinduslys-stien 1,7 ms. Til sammen med bykjernen ved z≈2,7 gir det ~20 ms per bilde. Det lar seg ikke løse uten synlige endringer.

## Forslag til lederen (synlige endringer – ikke gjort)
- **Størst effekt:** begrens utzoomingen i fart, for eksempel `zt>=base*.35` i stedet for `.24` i `camDirector`, eller 1,8 s framoverblikk i stedet for 2,1. Kostnaden er nesten proporsjonal med utsnittets areal (1/z²). Dette er LØP sitt område.
- Natt:
  - bak motorvignetten (`E.drawVig`, 1 ms) inn i lyskartet;
  - ta glød (d) for vinduslys bare for hvert andre lys, eller dropp den når z < 3;
  - bygg lyskartet i dpr 1 på medium.
- Dekkstabler: forenklet tegning når radien er under ~2 px (det indre punktet er <1 px).

## Forkastet (målt tregere eller uten effekt)
- Vindusrader som strukket stripe (drawImage): tregere enn mange `fillRect`.
- Én sti for mange former: tregere.
- Kontekst med `alpha:false`: ingen målbar effekt.
- Strammere culling: liten effekt.

## Verktøy (tools/)
- `t_ytelse2_prof.py`: MODE fps, raster, js, timeline og probe. Krokvis JS+raster med `getImageData`-flush, sted og lys.
- `t_ytelse2_ab.py`: frosset bilde, A/B per krok. OPS teller operasjoner, SITES teller kallsteder (SITEOPS, HUDONLY), PRINT.
- `t_ytelse2_cpu.py`: CDP-profil med native-kall per kaller.
- `t_ytelse2_lead.py`: lederens oppsett med 1-s-vinduer og kroker.
- `t_ytelse2_pix.py` / `t_ytelse2_pix2.py`: pikselsammenligning.
- `t_ytelse2_split.py`: CPU per tråd.
- `ytelse2_matrix.sh`: lederens måling over baner og kvaliteter.
- Bygg: `out/ytelse2/{old,new,final}.html`.
