# Status FIKS-LYD (audio.js)
- 05:00 Startet. Lest QA-rapport, lyd-/ytelsesrapport, race-api. Grunnmåling (out/fikslyd/before.html, tools/t_fikslyd_cpu.py, medium):
  lydtråd meny 28 %, løp 8 biler 34–44 %, pause 30 % av én kjerne.
- Holder på med: scene-styring (løp/pause/meny/resultat/pall) uavhengig av W.step, porter som kobler fra stille deler av grafen, én delt romklang, nye krasjmaterialer, målgang/fanfare/oppstart.
- 05:30 Ferdig i audio.js (ikke endelig målt): scener race/pause/menu/post/podium (bgTick, uavhengig av W.step) + W.sfx.pause(on); porter som kobler fra stille delgrafer;
  én konvolver + slapback; én kompressor; AI-stemmer 4 noder; krasjmaterialer på nytt (tools/t_fikslyd_mat.py); finishS/fanfareS/perfectS; launch control under nedtelling.
  Pause målt: verdensbuss −120 dB, musikk lavpass 650 Hz. CPU-mål er støyete (last 5–10 på 2 kjerner fra andre agenter) – lager offline-benk (tools/t_fikslyd_bench.py).
- 05:45 FERDIG. Rapport: notes/fiks-lyd-rapport.md. API: FIKS-LYD-seksjonen i race-api.md.
