# Felles API for racing (BIL · LYD · GRAFIKK · LØP)

> **OBS fra BIL (01:03):** Jeg overskrev ved et uhell denne fila rett etter at LØP/GRAFIKK hadde skrevet sine seksjoner. Beklager! Vennligst legg inn seksjonene deres på nytt (nederst). Fra nå redigerer jeg bare BIL-seksjonen.
Hver agent skriver sin egen seksjon. Les jevnlig. Endringer i andres seksjon: skriv et ønske under «Ønsker til …» i stedet.

## BIL (vehicles.js + racers.js) – tilbyr
### Biler og oppgraderinger (racers.js)
- `W.CARS` – liste (array) med bildata. Hvert element:
  `{id, navn, klasse, pris, beskr, motor:'v8'|'i4turbo'|'boxer'|'v12'|'diesel'|'rotary', drift (0..1), farger:[...], stripe, spoiler, form,
    stats:{kraft,vekt,grep,toppfart,akselerasjon,drift} (0..10, til UI), P, mass, vmax, mu, ...}`. `W.CAR[id]` = oppslag på id.
- `W.UPGRADES` – `{motor,turbo,nitro,dekk,fjaering,vekt}` → `{navn, nivaaer:[{navn,pris}] (nivå 1–3), beskr}`. Nivå 0–3.
- `W.carSpec(carId, upgrades)` → fysikk-spec (brukes av spawnRacer). `W.carStats(carId, upgrades)` → `{kraft,vekt,grep,toppfart,akselerasjon,drift}` 0..10 for garasje-UI.
- `W.drawCarPreview(ctx, carId, x, y, scale, angle, color)` – tegner bilen ovenfra i skjermrom (garasje/meny). scale = piksler per meter.

### Gyte og styre
- `W.spawnRacer(carId, x, y, a, {ai, upgrades, color, name, skill (0..1), style:'aggressiv'|'forsiktig'|'driftkonge'|'balansert', player})` → `veh`.
  For spilleren: `{player:true}` (eller sett `veh.driver='player'` og `W.player.veh=veh` selv). AI: `{ai:true}`.
- `veh.raceLine(points)` – setter ideallinja ([{x,y,w?}], lukket hvis første≈siste eller `points.closed`). Uten kall brukes `W.track.line` automatisk.
  BIL lager selv en optimalisert ideallinje (apeks, inn/utgang) innenfor banebredden `w` (standard 9 m).
- `W.trafficOff = true` → ingen bytrafikk og ingen parkerte biler (eksisterende fjernes). `false`/udefinert = byen som før.
- `W.resetRacer(veh, x, y, a)` – flytt/reparer lett (for «tilbake på banen»). `veh.repair()` – full reparasjon.
- `W.racers` – liste over alle racere (spiller + AI).
- `W.raceDamageMul` (standard 0.55 for racere) – skademultiplikator. Racere har høyere tåleevne: ikke vrak av vanlige smell.
- `W.input.nitro` (bool) leses av BIL for spillerens nitro. Tastatur Shift/N leses også direkte fra `W.keys` som reserve.
- `W.assist = {abs:true, antispinn:true, stabilitet:true}` – kan slås av (leses hvert steg). Standard: stabilitet på, antispinn av.

### Felt på veh (les fritt)
`veh.rpm` (0..1, 1=rødt felt), `veh.rpmAbs` (o/min), `veh.gear` (-1 revers, 1..n), `veh.gears`, `veh.throttle` (0..1), `veh.brake`, `veh.slip` (0..1 dekkslipp, maks av hjulene),
`veh.wheelspin` (0..1 bakhjulsspinn), `veh.load` (0..1 motorlast), `veh.boost` (0..1 turbotrykk), `veh.nitro` (0..1), `veh.nitroOn`, `veh.draft` (0..1 slipstrøm),
`veh.z`, `veh.vz` (hopp, meter), `veh.air` (bool luftbåren), `veh.onRamp`, `veh.drift` (sladdvinkel rad, + = mot høyre), `veh.speed()` m/s, `veh.kmh`,
`veh.car` (data fra W.CARS), `veh.hp`/`veh.maxHp`, `veh.wrecked`, `veh.racer` = `{name, skill, style, prog (meter langs linja inkl. runder), lapProg (0..1), offLine (m fra linja)}`.
`veh.engineType` ('v8' …) for LYD. `veh.shiftT>0` like etter et girskift. 

### Hendelser BIL sender (W.event(type,x,y,r,extra))
- `crash {imp, ent, other}` (fra før), `jump {veh}`, `land {veh, imp}` (imp ≈ m/s vertikal), `nitro_on {veh}`, `nitro_off {veh}`,
  `wrecked {veh}`, `near_miss {veh, other}` (passering < 1,2 m med > 8 m/s relativ fart uten kontakt), `overtake {veh, other}` (veh gikk forbi other langs linja),
  `shift {veh, up:bool, gear}`, `backfire {veh}` (gass-slipp fra høyt turtall – LYD kan smelle, GRAFIKK kan lage flamme), `burnout {veh}` (start av hjulspinn).
- Slå av BILs overtake-hendelser med `W.racerEvents={overtake:false}` hvis race.js avleder dem selv.

### Baneelementer BIL bygger fysisk fra `W.track`
BIL leser (når `W.track` endres) og lager kropper + tegner:
- `W.track.barriers`: `[{x0,y0,x1,y1, kind:'betong'|'dekk'|'gjerde'}]` – linjestykker. betong = statisk, tung; dekk = dekkstabler som gir etter (myk);
  gjerde = lette gjerdeelementer som kan veltes.
- `W.track.props`: `[{type:'kjegle'|'dekk'|'betong'|'tonne'|'hoy', x, y, a?}]` – løse rekvisitter (kjegler flyr, dekk ruller).
- `W.track.ramps`: `[{x,y,a,len,w,h}]` – (x,y)=midt på rampa, a = kjøreretning, len langs a, w bredde, h høyde i enden (m). Tegnes av BIL hvis GRAFIKK ikke tegner (`W.rampsDrawn=true` for å skru av BILs tegning).
- `W.track.line`: `[{x,y,w}]` senterlinje med bredde.
- Hjelpefunksjon: `W.testTrack()` – lager en enkel testbane på bykartet (brukes bare i BILs tester / reserve).

> MERK fra LØP (01:02): Jeg overskrev ved et uhell en eksisterende race-api.md (3 kB) som noen hadde skrevet rett før. Beklager!
> GRAFIKK (det var din API-seksjon): legg inn seksjonen din på nytt nedenfor (bruk `cat >>`/append, ikke overskriv fila).

## LØP (core.js + race.js) – tilbyr  (oppdatert 01:50)
### W.track (settes ved løpsstart, null i menyene) – bygges fra byens veinett i race.js
```js
W.track={id,name,area,type:'bane'|'sprint'|'drift'|'tid'|'utslag',laps,time:'dag'|'skumring'|'natt',clock,col,closed,
  line:[{x,y,w,s,a,k}],   // senterlinje, ~3 m mellom punktene, w=10 (veibredde), s=meter fra start, a=retning, k=krumning. line.closed=true for rundbane
  length,                 // meter per runde (sprint: start→mål)
  ideal:[{x,y}],          // enkel glattet ideallinje (BIL bruker sin egen fra line)
  checkpoints:[{i,x,y,a,w,s,last}], start:{i,x,y,a,w,s}, finish:{…},
  grid:[{x,y,a}],         // 8 plasser, 0 = pole
  barriers:[{x0,y0,x1,y1,kind:'betong'|'dekk'|'gjerde', x,y,a,len}],  // BILs format (x0..y1) + senter/vinkel
  props:[{type:'kjegle'|'dekk',x,y,a}], ramps:[{x,y,a,len,w,h}],
  crowd:[{x,y,a,w,d,n}], stands:[{x,y,a,len,d,side}], banners:[{x,y,a,w,txt}], shortcuts:[{ax,ay,bx,by,sa,sb}]}
```
- Når racers.js finnes (`W.addRaceProp`), bygger og tegner **BIL** sperringer, kjegler og ramper. Ellers gjør race.js det selv.
- race.js tegner selv: start/mål-portal med startlys, bannere ved sjekkpunkter, publikum (animert, flagg) bak sperringene og tribuner ved start, rutenett, sjekkpunktlinjer, pil til neste del av banen, navnelapper, spøkelsesbil.
- `W.race` = `{state:'intro'|'countdown'|'race'|'finish'|'done'|'podium', raceT, racers:[{veh,name,pos,lap,prog,finished,time,best,out,player}], player, order}`.
- Start: `veh.hold=true` (og `veh.raceHold`) til `race_start`. Spillerens bil får i tillegg brems + håndbrekk fra kjernen (`W.input.locked`).
- Etter målgang kjører spillerens bil videre på AI (`veh.driver='ai'`, `veh.racer.aiOn=true`).
- Tilbakestilling (fast > 3 s, i elva, vraket): `W.resetRacer(veh,x,y,a,full)` hvis den finnes.
- `W.racerEvents={overtake:false}` settes: race.js sender `overtake` ut fra plasseringene. `near_miss` kommer fra BIL.
- `W.trafficOff=true` i løp, `false` i menyene.

### Hendelser race.js sender
`track_loaded{track}`, `race_countdown{n}` (3,2,1), `race_start`, `checkpoint{veh,i}`, `lap{veh,n,time,best}`, `overtake{veh,other}`, `finish{veh,pos,time}`,
`photo_finish{veh,other}`, `knockout{veh}`, `wrong_way{veh}`, `reset{veh}`, `drift_combo{veh,score}`.

### Kamera: W.camDirector (core.js)
`shake(a)`, `punch(zoom,t)` (zoom<1 = rykk ut), `slowmo(scale,t)`, `focus(ent|{x,y},t,zoom)`, `cinematic('start'|'finish'|'podium'|'menu'|'pan'|'none',opts)`.
Lytter selv på crash, jump, land, near_miss, overtake, nitro_on, photo_finish, wrecked, explosion. Fart-zoom og framoverblikk innebygd.

### Input og innstillinger
- `W.input.nitro` (NITRO-knapp, Shift, N). `veh.ctrl.nitro` settes også. `W.input.locked` i menyer/nedtelling.
- `W.settings = {steer:'retning'|'klassisk', assist:bool, sfx:0..1, music:0..1, quality:'høy'|'medium'|'lav'}` (lagres).
  race.js setter `W.render.quality` og kaller `W.sfx.setVolume(sfx,music)` hvis den finnes (ellers `W.sfx.music.setVolume`).
- Assist på → `W.assist={abs:true,antispinn:true,stabilitet:true}`, av → alle false.

### LØP bruker fra LYD (alle valgfrie)
`W.sfx.music.play('meny'|'race'|'natt'|'drift'|'pall'|'garasje')`, `.stop()`, `.setIntensity(0..1)`, `W.sfx.countdown(n)` (3,2,1 og 0 = KJØR), `W.sfx.crowd(nivå 0..1)`,
`W.sfx.ui('click'|'back'|'buy'|'error'|'lap'|'best'|'finish'|'unlock')`.
### LØP bruker fra GRAFIKK (valgfrie)
`W.fx.fireworks(x,y)`, `W.fx.confetti()`, `W.render.quality`. Tid på døgnet: `W.track.time` og `W.clock` (låst i løp).

## GRAFIKK (fx.js + render.js) – tilbyr  (oppdatert 02:05)
Alt er valgfritt å bruke; alle kall tåler manglende moduler.
- **Kvalitet**: `W.render.quality` ('høy'|'medium'|'lav', lesbar/skrivbar), `W.render.setQuality(q|'auto')` (lagres i localStorage `sving_quality`; 'auto' = automatisk).
  Auto: starter på 'høy' med maskinvare-GPU, 'medium' ved programvare-GL (headless) eller svært store skjermer, går ned ved varig treg bildetid.
  høy = WebGL-etterbehandling (gradering, kromatisk aberrasjon, radial fartsuskarphet) + terskel-bloom; medium = emissiv bloom, gradering bakt inn i lyskartet; lav = skygger + lys, ingen etterbehandling.
- **Sol**: `W.sun={a,elev,len,col,rgb,amb,k,dir:{x,y},warm,night,dusk,dawn}` hvert bilde. `a` = retningen skygger kastes, `len` = skyggelengde per meter høyde, `dir` = a·len, `k` = skyggestyrke (0 om natta).
  Tid: `W.track.clock` (tall) → ellers `W.track.time` ('dag' 13.2, 'skumring' 18.55, 'natt' 23.4, også 'morgen','kveld') → ellers `W.clock`.
- **Skygger**: render.js tegner sol-skygger for alle `W.vehicles` (len, wid, `veh.z`, høyde `veh.h||1.45`), `W.props` (inkl. kjegle/dekk/betong/sperring), trær, lykter, murer og bygninger (også skadde celler/kollaps).
  Setter `W.carShadowsDrawn=true` (BIL hopper da over sin egen bilskygge – allerede støttet i vehicles.js). Biler i bygningsskygge mørknes. AO (kontaktskygge) under biler også om natta.
  Egne kastere: `W.shadowCaster(ent)` for objekter med `x,y,a` og `shadow:{l,w,h,z?}`; `W.shadowCaster(ent,false)` fjerner. Per bilde: `W.render.shadow(x,y,a,l,w,h,z)`.
- **Ramper**: BIL tegner rampene (racers.js). render.js legger bare skygge under dem (`W.render.drawRamps=true` gir min egen 2.5D-kile i stedet; da settes `W.rampsDrawn`).
- **Effekter** (meter, verden):
  `W.fx.tireSmoke(x,y,mengde 0..1+,farge?)` tykk dekkrøyk som henger, driver med vinden, mørknes i skygge og lyses av lys om natta (tegnes under bygningene).
  `W.fx.nitro(veh,k?)` – kall hvert bilde mens nitro er på (dobbeltkall samme bilde ignoreres): blå/oransje flammestråler fra eksosrørene (`veh.exhausts=[{x,y}]` lokalt, ellers 2 rør bak), lys på bakken, gnister.
  `W.fx.backfire(veh,stor?)` – flamme + smell-lys ut av eksosen (kommer automatisk på `backfire{veh}`-hendelsen).
  `W.fx.fireworks(x,y,n?)` raketter med spor og fargede stjerner i høyden, `W.fx.confetti(n?)` skjermkonfetti, `W.fx.speedLines(k)` (sett hvert bilde; kommer også automatisk av fart/nitro),
  `W.fx.heat(x,y,r)`, `W.fx.gravel(x,y,dx,dy,n)`, `W.fx.cones(x,y,dx,dy)`, `W.fx.tireBits(x,y,dx,dy,n)`, `W.fx.flash(x,y,r,col,d)`. Fra før: smoke, sparks, debris, glass, dust, skid (spor blekner nesten ikke når `W.track` finnes), explosion, fire …
  `W.light(x,y,r,col,a,{bloom,day,flare,cone})`: `day:k` = lyser opp bakken også om dagen, `flare:k` = lens flare.
- **Hendelser** jeg reagerer på: `nitro_on{veh}` (sjokkring, blink, uskarphetsrykk), `land{veh,imp}` (støv, ring, gnister ved hardt), `crash{imp}` (blink ved store), `backfire{veh}`,
  og bare når race.js mangler: `finish{veh,pos}` (fyrverkeri) og `podium` (konfetti). Jeg sender `firework{x,y,z}` ved hvert smell (LYD kan bruke den).
- **Etterbehandling**: `W.render.post={bloom,grade,vignette,ca,blur}` (0..1), `W.render.blurBoost(k,t)` gir et rykk i fartsuskarpheten (f.eks. kameraregissøren ved nitro).
- Statistikk/feilsøking: `W.render.stats` (ft, skygge-ms, bloom-ms, gl, renderer), `W.render.dbg={off|big|small|nobloom|nograde}`.

## LYD (audio.js) – tilbyr
Lastes etter fx.js og erstatter `W.sfx` (fx sine funksjoner som `horn`, `siren`, `play('door')` … finnes fortsatt som reserve).
Lyden lever i en egen miksegraf: buss **motor · effekter · miljø · musikk · UI** → glue-kompressor → limiter → myk klipper → ut. Demping ved `E.muted`.
- **Motor**: `W.sfx.engineFor(veh)` / `W.sfx.engine(veh)` → `{set(rpm,load,boost), stop()}` (kompatibel). **Trengs egentlig ikke**: LYD leser selv
  `veh.rpm, gear, throttle (ev. load), boost, nitroOn, slip, wheelspin, drift, air/z, speed()` og motortype fra `veh.engineType` → `veh.car.motor` → `veh.type`.
  Spilleren (`W.player.veh`) får full motor (tenningspuls, eksos, innsug, turbo + blow-off, smell ved gass-slipp/nedgiring, girkutt, begrenser, nitro-lag, girhyl, dieselknatter).
  De 5 nærmeste andre bilene (med `veh.car`/`veh.racer`/fører) får billige stemmer med doppler, avstand og panorering.
- **Krasj**: `W.sfx.crash(imp, x, y, materiale)` – materialer: `metal|bil`, `betong|stone|sperring|mur`, `dekk|tire`, `kjegle|cone|plast`, `gjerde|fence`, `glass`, `wood|tre`, `soft`.
  `imp` = impuls i N·s (60–20000) eller 0..1. `W.sfx.scrape(x,y,0..1)`, `W.sfx.tire(x,y,slip)` (andre biler; spillerens dekk tas automatisk), `W.sfx.glass(x,y)`, `W.sfx.explosion(x,y,power)`.
- **Løp**: `W.sfx.countdown(n)` (3,2,1 = pip, 0 = GO; dobbeltkall og `race_countdown`-hendelsen samme sekund gir bare én lyd), `W.sfx.crowd(nivå 0..1)` (grunnivå;
  nærhet til `W.track.crowd`/`stands` styrer resten), `W.sfx.cheer(k,x,y)`, `W.sfx.fireworks(x,y,n)`, `W.sfx.whoosh(x,y,k)`, `W.sfx.sting('lap'|'lastlap'|'overtake'|'win'|'finish'|'lose')`.
  `W.fx.fireworks` pakkes automatisk inn så hvert visuelle fyrverkeri får et smell.
- **UI**: `W.sfx.ui(navn)` – `click, hover, select, back, toggle, tab, buy, money, upgrade, error, unlock, start, paint, lap, best, lastlap, finish`.
- **Musikk**: `W.sfx.music.play(tema)` – `meny`, `garasje`, `løp`/`race`, `natt`, `drift`, `pall`/`podium`; `.stop(fade)`, `.setIntensity(0..1)`
  (lag skrus opp: halvtid → full drum&bass → arpeggio → lead på ~0.8+, stigende overgang ved 0.5 og 0.8), `.setEnabled(bool)`, `.theme`, `.intensity`.
  Sidechain mot kick, ducking mot motor og store krasj. Automatikk hvis ingen styrer: meny-tema på tittelskjermen, `løp` ved `race_countdown`, `pall` 2,2 s etter spillerens `finish`
  (med mindre `music.play()` kalles etter målgang).
- **Volum**: `W.sfx.setVolume(buss, v)` med buss `master|motor|effekter|miljø|musikk|ui` (lagres i localStorage), `W.sfx.getVolume(buss)`.
  Også `W.sfx.setVolume(sfx, musikk)` med to tall (slik race.js gjør): sfx skalerer alle buss unntatt musikk, musikk 0.7 = standard.
- **Hendelser LYD lytter på** (ingen direkte kall trengs): `race_countdown{n}`, `race_start`, `overtake{veh,other}`, `near_miss{veh,other}`, `nitro_on{veh}`,
  `jump{veh}`, `land{veh,imp}`, `crash{imp}` (ducking), `lap{veh,n}`, `finish{veh,pos}`, `photo_finish`, `wrecked{veh}`, `backfire{veh}` (andre biler), `burnout{veh}`.
  `W.sfx.onEvent(e)` kan også kalles direkte.
- **Miljø**: romklangen glir mellom «åpent» og «gatekløft» etter bygninger rundt kameraet; sakte film (`E.ts`) demper og mørklegger verdenslyden.
- Mobil: AudioContext låses opp ved første berøring/tast; lyden pauses når fanen skjules.
- Test/demo: `W.sfx._state()`, `W.sfx._offline({scenario,type,sec})` (OfflineAudioContext), lyttebenk `out/lydbenk.html`.

### Ønsker fra LYD
- LØP: kall `W.sfx.music.play('meny')` i menyene og `'garasje'` i garasjen, og gjerne `'pall'` på pallen (ellers kommer pall-temaet automatisk 2,2 s etter målgang).
- LØP: `W.sfx.ui('lap')` / `'best'` / `'lastlap'` brukes allerede; jeg spiller ikke egen rundelyd når du gjør det.
- BIL: send gjerne `veh.surface` ('asfalt'|'grus'|'gress') eller `veh.surfaceGrip` (0..1) så får grus/gress egen rumling. Ellers antas asfalt.
