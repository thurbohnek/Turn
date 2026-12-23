# Endringslogg (Claude)

## 2026-12-23
- Fiksrunde etter QA: eksplosjonsløkke (tanker ved raffineriet sto i veien), opprydding etter løp, lyd i pause/meny, drift kan vinnes, kompakt stående HUD og kamera, flytbaner + ny bane Elvekaia, mer fart (toppfart ×1,42, kraft ×1,75), jevnere AI, perfekt start, krasjmaterialer, sterkere målgang og pall-fanfare, lavere lyd-CPU. fps 60 dag og natt (medium) i headless.
- YTELSE: racingbygget fra ~20 til ~59 fps (medium, dag, headless 390×780@2x). Flaskehalsen var programvare-rasterisering av oppskalerte fullskjermlag og mange små stier. Skitne fliser for lavoppløste lag (E.tiles), vignett 1:1, dpr-tak per kvalitet (høy 2 / medium 1,5 / lav 1,25), direkte skygger på medium, bufret HUD/minikart, publikum bufret per blokk (20 Hz), dekal-celler, mindre overtegning i bakken. Se notes/ytelse-rapport.md.
- Swarm runde 1 ferdig: LYD (audio.js), GRAFIKK (render.js, fx.js), LØP (race.js, core.js), BIL (vehicles.js, racers.js). Helbygget starter uten konsollfeil, men gir bare ~11 fps i headless; YTELSE-agent startet.
- La til LICENSE (alle rettigheter forbeholdt, Studio.grane; Planck.js MIT) og OPPGAVER.md (swarm-oppgaveliste med status).
- Repo opprettet med Sving – Byen lever (byversjonen) som utgangspunkt i `src/`. Byggeskript `build.py`, test `tools/test.py`. Racing-ombygging startet (se SPEC-RACE.md).
