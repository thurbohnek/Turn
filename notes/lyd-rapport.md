# LYD – rapport (audio.js)

## Laget
- `src/audio.js` (lastes etter fx.js, erstatter `W.sfx`, men fx sine `horn/siren/play(...)` brukes fortsatt for ting LYD ikke har).
- Lyttebenk: `out/lydbenk.html` (bygges med `python3 tools/build_lydbenk.py`): motorer, akselerasjon gjennom girene, gass-slipp, nitro, forbikjøring med doppler,
  dekk/drift/underlag, krasj per materiale, nedtelling, publikum, fyrverkeri, musikk med intensitet, UI-lyder, volum per buss og nivåmåler.
- Tester: `tools/t_lyd_a.py` (OfflineAudioContext-analyse), `tools/t_lyd_cpu.py` (CPU), `tools/t_lyd_full.py` (helt løp), `tools/t_lyd_benk.py`.

## Hvordan det låter (design)
- **Motorer**: én PeriodicWave per motortype på grunnfrekvensen turtall/120 med tenningsfrekvens, halv orden (V8-buldring, boxer-«wub») og ujevne underharmoniske,
  kryssfade på/av-last, eksospulser (støy som slippes i takt med tenningen), waveshaper-brøl, to faste eksosresonanser, innsug, kam-tomgang, turtallsbegrenser (stotter),
  girkutt, turbo-plystring og -sus med spool, blow-off (flagrende «tu-tu-tu» på firesylindret turbo), smell og poff ved gass-slipp og nedgiring, nitro med sub-lag og sus,
  girhyl (rally/V12), dieselknatter. Typer: `v8, i4turbo, boxer, v12, diesel, rotary` (+ `i4` for vanlige biler). Spekteret skiller dem tydelig
  (tyngdepunkt: diesel ~210 Hz, boxer ~310, V8 ~440, wankel ~730, V12 ~1140 Hz).
- **AI-biler**: de 5 nærmeste får billige stemmer med doppler, avstandsfilter og panorering.
- **Dekk og verden**: hyl som følger slipp (mer tonalt ved drift), hjulspinn-kvitring, skrubb, grus/gress, veibane og rumling, vind etter fart, landingsdunk.
- **Krasj**: metall, betong, dekkstabel, kjegle, gjerde, glass, tre; eksplosjon med lydforsinkelse etter avstand. Store smell dukker musikken.
- **Løp**: pip 3-2-1 og sterk GO-akkord, publikumsbrus etter nærhet til `W.track.crowd/stands`, klapp og plystring, jubel, fyrverkeri (også automatisk for `W.fx.fireworks`), whoosh ved nesten-kollisjon og forbikjøring, jingler (runde, siste runde, seier).
- **Musikk**: temaene meny, garasje, løp (172 BPM drum & bass), natt, drift og pall. Lagene skrus opp etter intensitet, med stigende overganger ved 0,5 og 0,8, sidechain mot kicken og ducking mot motor og krasj.
  Temaet velges automatisk etter `W.raceUI.scr` (meny, garasje, pall), og pall-temaet kommer 2,2 s etter spillerens målgang.
- **Miks**: busser for motor, effekter, miljø, musikk og UI → glue-kompressor → limiter → myk klipper. Romklangen glir mellom «åpent» og «gatekløft» etter bygningene rundt kameraet, og sakte film demper verdenslyden.
  Lyden låses opp ved første berøring og pauses når fanen skjules. Demping følger `E.muted`.

## Målinger (headless Chrome, denne VM-en)
- JS per bilde (frame()) i helt løp med 8 biler: median 0,2 ms, snitt 0,47 ms, p95 ~2 ms.
- DSP: hele grafen (spillermotor + 5 AI + verden + musikk + 3 konvolvere) rendres offline 10 s på ~1–2,2 s, altså ~10–22 % av én kjerne her.
  Ingen nye noder per bilde for vedvarende lyder; engangslyder er begrenset til 48 samtidige.
- Nivå: motorsveip −10 dBFS RMS, helt løp −9 til −10 dBFS RMS med topp 0,89, ingen klipping. Musikk alene −12 til −22 dBFS.
- Ingen konsollfeil fra audio.js. Eneste feil i testene er Google-fonten som test.py blokkerer med vilje.

## Kjente svakheter / videre
- Lyden er bare målt, ikke lyttet til av et menneske. Lytt i lydbenken og juster `EP`-profilene (res, dr0/dr1, half) etter smak.
- På svake mobiler kan musikkhallen (konvolver 2,2 s) og AI-stemmene reduseres. Det finnes ikke noe eget kvalitetsflagg ennå (forslag: koble til `W.render.quality`).
- Underlag: BIL sender ikke `veh.surface` ennå, så grus og gress gir bare rumling hvis feltet kommer.
- Under tidligere testkjøring kom det feil fra destruction.js (`wallLOD` setUserData null) og planck TOI. De kom ikke igjen i siste kjøring, men lederen bør holde øye med dem.
