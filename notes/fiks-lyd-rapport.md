# FIKS-LYD – rapport (src/audio.js)

Bare `src/audio.js` er endret i kildekoden. Egne verktøy: `tools/t_fikslyd_{faser,flyt,cpu,bench,mat,off,dbg}.py`. `tools/build_lydbenk.py` har fått knapper for tre, metall, perfekt start, publikumsbølge og pall-fanfare. Ingen commit.

## P1-2 Lyden fryser i pause → rettet
- audio.js velger nå **scene selv**, i sin egen tikk hvert 40. ms, uavhengig av W.step. Scenene er `race`, `pause`, `menu`, `post` (resultat) og `podium`. Kilden er `W.raceUI.scr`, `W.race.paused` og `W.sfx.pause(on)` (FIKS-LØP kaller den). Står W.step stille i mer enn 0,3 s, regnes det også som pause.
- I pause tones verdensbussen (motor, nitro, dekk, vind, publikum og AI) ned med tc 0,05, altså stille på ~0,15 s. Deretter kobles hele verdensgrafen fra. Musikken får lavpass på 650 Hz (også romklangsendingen) og senkes 8 dB. Når spillet fortsetter, tones alt opp igjen på ~0,7 s.
- Målt live (AnalyserNode per buss, `t_fikslyd_flyt.py`): verdensbussen ligger på −16 dB i løp, −71 dB etter 0,25 s pause, og −120 dB (helt stille) fra ~0,6 s. Den er tilbake på −19 dB 0,15 s etter at spillet fortsetter. Offline (`t_fikslyd_off.py`, pause-scenario): utgangen går fra −8,6 dB → −17,5 dB (bare den dempede musikken er igjen).
- I menyer spilles meny-temaet (automatisk eller via LØP). I pause fortsetter løpstemaet, men dempet.

## P1-3 Ingen bil- eller krasjlyd i menyene → rettet
- I racingbygget lyttes det bare på `W.racers` og `W.player.veh`, og bare mens `W.track && W.raceMode`. I scenen `menu` er verdensbussen avkoblet, og `crash`, `glass`, `scrape`, `tire`, `explosion` og `play(...)` ignoreres. Lydene blir ikke engang laget.
- Stemmer for biler med `_dead` slippes. `engineFor`-håndtak for døde biler ryddes hvert sekund. `W.sfx.stopAll()` og hendelsen `race_leave` gjør verden stille med en gang.
- Målt: hovedmenyen og menyen etter et løp har motor- og verdensbussen på **−120 dB**. Der hørtes før −11 dB motorspekter og 22 krasj på 4 s.

## P2 Krasjmaterialer
Godtar `bil, metal, metall, betong, concrete, mur, dekk, rubber, gjerde, kjegle, plastic, glass, tre, wood, soft` og flere (se race-api). Lydene er laget på nytt med «kornkjeder»: mange korte lyder i én kilde → filter → gain, i stedet for 3 noder per korn.

A-veid spekter, 12 000 N·s (`t_fikslyd_mat.py`):

| materiale | tyngdepunkt | spektral flathet | karakter |
|---|---|---|---|
| betong | 3 000 Hz | **0,42** (støy) | dyp dunk + grus-knas |
| dekk | 170 Hz | 0,00 | gummi-thump med vaklende tone og sprett, ingen diskant |
| gjerde | 2 500 Hz | 0,04 (tonal) | stolpedunk, rasling i nettingen, klirr og vibrerende plate |
| kjegle | 650 Hz | 0,00 | hul plast-«pokk» + sprett, ingen bass |
| glass | 5 150 Hz | 0,09 | knas i diskanten + skår som faller |
| tre | 2 000 Hz | 0,19 | knekk, «tokk», splinter og knirk |
| metall | 2 300 Hz | 0,04 | tung dunk, knusing og ringende plater |

Minste avstand mellom to materialer i trekkrommet (tyngdepunkt, bånd, flathet, varighet, anslag) er 1,3–1,4. Før var betong og metall nesten like (0,74).

## CPU
- Grepene:
  - **Porter**: stille delgrafer kobles fra utgangen, og Web Audio regner da ikke på dem. Det gjelder spillermotoren, hver AI-stemme, dekk og vind, andre bilers dekk og skrap, publikum, hvert musikklag (sendingene går nå etter laggainen), musikken når den er stoppet, ekkoet og hele verden i pause og meny.
  - **Én delt konvolver** (1,25 s, mono inn) + slapback-ekko for gatekløfta, i stedet for 3 konvolvere (0,8, 1,5 og 2,2 s).
  - **Én kompressor** i stedet for to.
  - **AI-stemme** med 4 noder i stedet for 6.
  - **Jubel** med ~20 noder i stedet for ~150.
- **Kvalitet** (`W.render.quality`):
  - `lav`: 3 AI-stemmer, ingen musikkromklang, én sagtann per pad-stemme, ingen oversampling
  - `medium`: 5 AI-stemmer
  - `høy`: 6 AI-stemmer
- **Offline-benk** (`t_fikslyd_bench.py`, 10 s, minste tid av 5 forsøk, % av én kjerne):

| | før | etter |
|---|---|---|
| løp (spillermotor + 5 AI + verden + musikk) | 40,6 | **23,8** |
| bare musikk, løp I=0,9 | 31,3 | **9,7** |
| bare musikk, meny | 64,3 | **13,5** |
| tom graf (tomgang) | 42,5 | **9,3** |

- **Live** (`t_fikslyd_cpu.py`, lydtråden, minste vindu, 2 kjøringer, medium):

| | før | etter |
|---|---|---|
| meny | 62–64 | **7–28** |
| løp med 8 biler | 69–70 | **26–57** |
| pause | 28–66 | **7–10** |

- NB: maskinen hadde last 4–10 på 2 kjerner fra de andre agentene under hele målingen, så tallene spriker mye. Offline-tallene er de mest pålitelige. Grunnmålingen QA/YTELSE gjorde uten last var 30–80 %.

## Gåsehud
- **Målgang for spilleren**: først et treff (sub + cymbal). Så følger et 1,3 s crescendo, samtidig med sakte film: stigende støy, sagtenner som glir opp og en trommevirvel. Toppen er en stor akkord, dur ved seier, med cymbal og en seiersmelodi. Deretter kommer en **publikumsbølge** som ruller fra venstre til høyre over ~2 s, og fyrverkerismell som følger GRAFIKKs fyrverkeri (ellers egne). Plass 4 og dårligere får en kort, avdempet jingle. `sting('win')` fra LØP går til samme lyd, så det blir ingen dobbel jingle.
- **Pall-fanfare**: messing med filterstøt, pauker med virvel og cymbal, ~2,4 s. Den kommer på `podium`-hendelsen, på pall-skjermen eller ved `music.play('pall')`. Pall-temaet starter etter fanfaren. Målt: UI-bussen ligger på −13 dB, musikken er dukket til −40 dB og motorene er stille.
- **Nedtelling**: spilleren gasser mens `veh.hold` er satt (rpm > 0,78) → «launch control». Begrenseren stotter på ~11 Hz og eksosen smeller hvert 0,05–0,16 s. Slipper spilleren gassen, kommer en smellserie. Motorbussen går fra −22,5 dB i intro til −15,8 dB med gass.
- **Perfekt start**: `perfect_start` fra BIL gir turbosus, en lys klokkeklang og et dypt dytt. `bad_start` gir hjulspinn-hyl og en dump «bomp». Uten BIL sin `veh.startZone` bruker LYD egen regel.
- **Mer fart**: vind og veisus er skalert for toppfart ×1,42 og stiger jevnt helt til ~100 m/s.
- `W.sfx.land(veh,imp)` finnes nå.

## Verifisert
- `t_fikslyd_flyt.py` kjørt på medium og lav og på `index.html`. Flyten var meny → nedtelling → løp → pause → videre → målgang (plass 1) → resultat → pall → meny.
- `t_fikslyd_off.py`: ingen klipping, toppnivå ≤ 0,95 etter myk klipper (make-up 1,35).
- `t_lyd_benk.py` (lydbenken).
- Ingen konsollfeil fra spillet. Den eneste feilen er Google-fonten, som test.py blokkerer.

## Kjent / videre
- Lyden er bare målt, ikke lyttet til av et menneske. Fanfaren, crescendoet og launch control bør lyttes på i `out/lydbenk.html` (`python3 tools/build_lydbenk.py`).
- CPU bør måles på nytt på en maskin uten last.
- I løp er musikken ofte dukket ned mot −40 dB på grunn av motorducking og krasj (gammel logikk). Vurder mindre ducking hvis musikken skal bære mer.
- `CHANGES-CLAUDE.md` er ikke oppdatert, fordi jeg ikke skulle røre andre filer. Lederen bør logge dette.
