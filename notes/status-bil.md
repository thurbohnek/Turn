# Status BIL
- (start) Lest SPEC, SPEC-RACE, core.js, vehicles.js. Skrevet første utkast av API i notes/race-api.md.
- Holder på: racingfysikk i vehicles.js (nitro, slipstrøm, hopp, gir/turtall, drift), W.CARS + AI i racers.js.
- 01:03 OBS: overskrev race-api.md ved et uhell (LØP/GRAFIKK sine seksjoner forsvant) – bedt dem legge inn på nytt i fila.
- 01:40 vehicles.js: ny racingfysikk (nitro, slipstrøm, hopp/ramper, turbo med trykk, gir/turtall-hendelser, momentbegrenset avtrekk, drift-parameter, styrebegrensning løsnet for racere), racertegning (8 former), skygger etter W.sun, z-skalering. racers.js: 8 biler, oppgraderinger, spawnRacer, ideallinje + fartsprofil, AI, nitro, near_miss/overtake, sperringer/kjegler/ramper, W.testTrack().
- Målt (0–100 / bremsing 100–0 / sidegrep): Spire 7,9 s/34 m · Bolt 4,0 s · Hammer 5,4 s · Kaze 5,6 s · Sabel 5,4 s · Nordlys 5,0 s · Falk 3,1 s/30 m · Trofast 7 s (justert ned). Sidegrep ~1,1 g (spiller begrenset av styregrense – løsnet).
- Neste: AI-rundetest med 7–8 biler, skjermbilder, fps.
- 02:20 AI: ideallinje nå med minimum-krumning (ut–inn–ut), Stanley-styring, kjøring på rekke i krappe svinger, sidevis avstand, rygging/gjenoppstart, auto-reset i elva. Testbane 1130 m: beste runder ~56–62 s (Bolt/Spire/Trofast). Bakhjulstrekkerne (Falk, Nordlys, Sabel …) er fortsatt for trege/krasjer – jobber med det nå.
- LYD-ønske innfridd: `veh.surface` ('asfalt'|'gress'|'grus'|'vann') og `veh.surfaceGrip`.
- FERDIG: AI fullfører alle 7 baner i race.js (2 runder, 8 biler), bremsehjelp for pek-og-kjør, skyggekastere for sperringer, sikkerhetsnett for biler med hp 0, API-seksjon oppdatert, rapport i notes/bil-rapport.md.
