# Status LYD
- (gjenopptatt etter serverstopp) Leser spesifikasjoner og fx.js. Skriver ny src/audio.js fra bunnen.
- Plan: vedvarende motorgraf (PeriodicWave per motortype + waveshaper + eksosresonanser), turbo/blow-off/smell/begrenser/nitro,
  dekk/vind/grus, krasj per materiale, publikum, nedtelling, UI, prosedyrisk musikk (meny/løp/pall/garasje), buss-miks med limiter.
- 01:xx: src/audio.js v1 ferdig og testet (OfflineAudioContext): 6 motortyper med tydelig ulikt spektrum, krasj per materiale, musikk 6 temaer, ingen klipping. JS-kost ~0,2 ms/bilde med 8 biler.
  LYD-seksjonen i notes/race-api.md skrevet (tilpasset BILs felt og LØPs kall: setVolume(sfx,musikk), ui('lap'/'best'/'finish'), tema 'race'/'natt'/'drift').
- Neste: helbygg-test med race.js, lyttebenk out/lydbenk.html, rapport.
- FERDIG: audio.js, lyttebenk out/lydbenk.html (tools/build_lydbenk.py), rapport notes/lyd-rapport.md. Helt løp testet uten feil fra lyd.
