# LØP – rapport (core.js + race.js)

## Laget
- **race.js** (ny, ~800 linjer): 8 baner bygd fra veinettet (Sentrumsringen, Broløkka, Fem broer, Villaveien, Stålverksløkka, Skogsrally, Gårdstunet, Storbyløypa m/snarvei), dag/skumring/natt.
  Sperringer på alle sidegater (betong/dekk/gjerde, BIL bygger dem fysisk når racers.js finnes), publikum bak sperringene og tribuner ved start (animert, flagg, jubel etter nærhet),
  start/mål-portal med startlys, bannere ved sjekkpunkter, kjegler/dekk i svinger, 2 ramper per bane, rutenett, sjekkpunktlinjer, pil langs banen, navnelapper, lys langs banen om natta.
- Løpslogikk: intro → nedtelling 3-2-1 → KJØR, runder/sjekkpunkter, plassering via progresjon, rundetider, beste runde + delta per sjekkpunkt, feil vei, auto-tilbakestilling (fast 3 s, elva, vrak; R-tast / pausemeny).
  Typer: bane, sprint (bremser etter mål), drift-prøve (vinkel × fart × tid, kombo-multiplikator, tapt ved krasj), tidskjøring (spøkelsesbil lagret i localStorage, medaljetider), utslagsløp (sistemann ute hver runde, bilen fjernes).
  Fotofinish, målgang i sakte film med sirklende kamera, fyrverkeri, resultattavle, premiepenger, pall med konfetti.
- Karriere: klasse C/B/A/S med 5/5/5/4 løp, låses opp etter pallplass, finale låser opp neste klasse + bonus. Garasje: BILs 8 biler (klasse etter pris), kjøp, trimming 0–3 (BILs priser), 16 lakkfarger, forhåndsvisning med W.drawCarPreview.
  Hurtigløp (bane, type, tid på døgnet, runder, motstandere). Innstillinger: styring, kjørehjelp (→ W.assist), lyd/musikk (→ W.sfx.setVolume), grafikk auto/høy/medium/lav (→ W.render.setQuality). Lagring i localStorage (nøkkel sving_race).
- HUD: plassering, runde, tid, beste, delta, nærmeste motstandere med tidsgap, minikart med bane/motstandere/neste sjekkpunkt, speedometer m/turtall, gir, nitrobue, skade, pause/zoom-knapper, drift-kombo, meldinger.
  Kontroller: GASS/BREMS/HÅNDBR./NITRO (med fyllnivå), pek-og-kjør venstre. Stående og liggende skjerm.
- **core.js**: `W.camDirector` (fart-zoom, framoverblikk, punch/shake/slowmo/focus, filmatisk start/mål/pall/meny, lytter på hendelser, blurBoost ved nitro), `W.input.nitro`/`locked`, løpskontroller i `W.ctrlRects`, Shift/N nitro.

## Testet (tools/t_lop_*.py, skjermbilder shots/lop_*.png)
Hele flyten i hurtigsimulering: bane, sprint, utslag, tidskjøring, drift, karriere (klikk → løp → resultat → pall → karriere med 3. plass og neste løp låst opp). Ingen konsollfeil (bare blokkert Google Fonts).

## Kjente svakheter
- **Ytelse**: maskinen har 2 kjerner og høy last fra alle agentene → 12–20 fps i headless, så ≥55 fps kunne ikke måles. LØP bruker ~1,2 ms tegning + ~1,4 ms HUD per bilde;
  render.drawLight (GRAFIKK) tok ~20 ms på 'høy' i profilen. Bør måles på nytt når maskinen er ledig / på ekte mobil.
- Drift-målene og medaljetidene er kalibrert mot autopilot, ikke mot menneskelig kjøring.
- AI tar ikke snarveien. Ingen reprise. Kartgenereringen er ikke endret (ingen bredere veier/havnepromenade).
- Bilene på pallen står på bakkenivå (ikke løftet opp på blokkene).
