# Status LØP
- 2026-12-23: Startet på nytt etter omstart. notes/race-api.md skrevet. Jobber med core.js (kameraregissør, nitro-input, HUD-kroker) og race.js.
- 01:50 race.js skrevet (baner ×8, løpslogikk, karriere, garasje, menyer, HUD, pall). core.js: W.camDirector, nitro-input, løpskontroller. Tilpasset BILs API (W.CARS, spawnRacer, hold, resetRacer, sperringer bygges av BIL). Neste: bygg og test i headless.
- 02:15 Hele løpsflyten virker i hurtigsimulering: bane, sprint, utslag (eliminering), tidskjøring (spøkelse, medaljer), drift (poeng). Resultater, premier, rekorder og lagring OK. Menyer: hoved, karriere, hurtigløp, garasje (BILs drawCarPreview), innstillinger, pause, pall.
  Ytelse: maskinen har 2 kjerner og høy last fra alle agentene → 12–20 fps i headless; mine deler bruker ~1,2 ms tegning + ~1,4 ms HUD per bilde. render.drawLight (GRAFIKK) ~20 ms per bilde på 'høy'.
  Neste: kameraregissør-finjustering i sanntid, liggende skjerm, karrierelåsing, rapport.
- 02:40 Ferdig med runden: liggende skjerm, pall (side om side), lydtema/UI-lyder etter LYDs API, GRAFIKKs konfetti/blurBoost, lederens tittel-fiks (how-linjene brutt). Rapport i notes/lop-rapport.md.
