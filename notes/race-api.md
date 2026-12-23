# Felles API for racing (BIL · LYD · GRAFIKK · LØP)

Hver agent skriver sin egen seksjon. Les jevnlig. Endringer i andres seksjon: skriv et ønske under «Ønsker til …» i stedet.

## BIL (vehicles.js + racers.js) – tilbyr  (oppdatert, ferdig versjon)
### Biler og oppgraderinger (racers.js)
- `W.CARS` – array med 8 biler: `{id, navn, klasse, pris, motor:'v8'|'i4turbo'|'boxer'|'v12'|'diesel'|'rotary', beskr, farger:[...], form, look:{stripe,col2,spoiler,lamp,tail,…}, exhaust:[{x,y}], len, wid, mass, P, vmax, mu, drive, driftC, tq, turbo, gears, redline, …}`.
  Ider: `spire` (Spire GTi, hot hatch, 0 kr) · `bolt` (Bolt Rallye R4) · `hammer` (Hammer V8 Bandit) · `kaze` (Kaze RX, wankel) · `sabel` (Sabel S15 Drift) · `nordlys` (Nordlys GT8) · `falk` (Falk Veloce V12, superbil) · `trofast` (Gamle Trofast, diesel-pickup). `W.CAR[id]` = oppslag.
- `W.UPGRADES` – `{motor,turbo,nitro,dekk,fjaering,vekt}` → `{navn, beskr, nivaaer:[{navn,pris}]×4}` (nivå 0–3). `W.upgradeCost(k,nivå)`.
- `W.carSpec(carId, upgrades)` → fysikk-spec. `W.carStats(carId, upgrades)` → `{kraft,vekt,grep,toppfart,akselerasjon,drift}` 0..10.
- `W.drawCarPreview(ctx, carId, x, y, skala(px/m), vinkel, farge)` – bilen ovenfra i skjermrom (garasje/meny).

### Gyte og styre
- `W.spawnRacer(carId, x, y, a, {ai, player, upgrades, color, name, num, skill 0..1, style:'aggressiv'|'forsiktig'|'driftkonge'|'balansert', nitro 0..1, dmgMul})` → `veh`.
- `veh.raceLine(points)` – egen linje; ellers brukes `W.track.line`. BIL lager ideallinje med minimum krumning (ut–inn–ut) innenfor `w` og en fartsprofil per bil. `W.prepRaceLine(points)`.
- `veh.hold=true` – holdes på bremsen (nedtelling). Gass gir turtall (AI turer motoren). `veh.repair()`. `W.resetRacer(veh,x,y,a,full)` (fjerner også elv-/synketilstand, 2 s spøkelsesmodus).
- `W.racers` – alle racere. `W.lineProgress(veh)` = `veh.racer.prog`.
- `W.trafficOff=true` → ingen bytrafikk/parkerte biler.
- `W.raceDamageMul` (standard 0.55), `W.raceRespawnWrecked` (standard på: AI-vrak settes tilbake etter 4 s), `W.raceAutoReset` (standard på: racere i elva settes tilbake på linja etter 0,85 s), `W.rubberBand` (standard på, ±7 %).
- `W.assist={abs,antispinn,stabilitet,bremsehjelp}`. **bremsehjelp** (spiller): demper farten foran svinger etter fartsprofilen når spilleren ikke bremser selv – gjør pek-og-kjør med tommelen i bånn kjørbart. Står `bremsehjelp` udefinert, følger den `stabilitet`. `W.assistSpeed` (1.04) = margin.
- Nitro: spilleren via `W.input.nitro` (eller Shift/N i `W.keys`). Tømmes på ~2,8–5,5 s etter oppgradering, fylles sakte + ved sladd, slipstrøm og nesten-kollisjoner. `W.nitroRegen` (1) skalerer.

### Felt på veh
`rpm` (0..1), `rpmAbs` (o/min), `gear` (-1, 1..n), `gears`, `throttle`, `brake`, `slip` (0..1), `wheelspin` (0..1), `load`, `boost` (turbotrykk 0..1), `nitro`, `nitroOn`, `draft` (0..1),
`z`, `vz`, `air`, `onRamp`, `landT`, `drift` (sladdvinkel rad), `kmh`, `speed()`, `car`, `engineType`, `exhausts` (lokale eksosrør), `exhaustWorld()`, `hp/maxHp`, `wrecked`, `surface` ('asfalt'|'gress'|'grus'|'vann'), `surfaceGrip`,
`ghostT` (>0 = spøkelse etter reset), `racer={name,num,skill,style,idx,lap,prog,lapProg,offLine,oc,respawnN,assistOn}`.

### Hendelser BIL sender
`crash{imp,ent,other}`, `jump{veh}`, `land{veh,imp}` (imp ≈ m/s ned), `nitro_on{veh}`, `nitro_off{veh}`, `wrecked{veh}`, `near_miss{veh,other,gap,rel}` (spilleren), `overtake{veh,other,player}` (av med `W.racerEvents={overtake:false}`),
`shift{veh,up,gear}`, `backfire{veh}`, `burnout{veh}`, `cone{veh,prop}` (spilleren treffer kjegle), `respawn{veh}`.

### Baneelementer (fra `W.track`, bygges på nytt når `W.track` byttes)
- `barriers:[{x0,y0,x1,y1,kind:'betong'|'dekk'|'gjerde'}]` – statiske, `kind:'barrier'`, `mat`, `soft` (dekk demper skade). Tegnes i 2.5D. Registreres som skyggekastere hos GRAFIKK.
- `props:[{type:'kjegle'|'dekk'|'betong'|'tonne'|'hoy',x,y,a}]` – løse fysiske ting (`kind:'raceprop'`); kjegler spretter opp (z) og flyr.
- `ramps:[{x,y,a,len,w,h}]` – fysikk (z/vz, luft uten grep, landing) + tegning (av med `W.rampsDrawn=true`).
- `W.addRaceProp(type,x,y,a)`, `W.testTrack()` (BILs testbane).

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

## FIKS-LØP (race.js + core.js) – runde 4, avtaler med FIKS-BIL og FIKS-LYD
Nye flagg/kall fra race.js (alle valgfrie for mottakeren):
- **Eksplosiver i løp**: `W.raceNoExplode=true` settes ved løpsstart (false i menyene). race.js fjerner selv eksplosive rekvisitter (tønner, pumper, trafo) innen 30 m fra banelinja (`state='gone'`) og avvæpner resten (`explosive=false`, `flammable=false`); drivstofftanker (bygning `tank`) får `blown=true` så de ikke smeller. FIKS-BIL: bruk gjerne `W.raceNoExplode` som ekstra sperre i `W.explode`/vrak-brann, og la `resetRacer` unngå brann/vrak.
- **Kartfiks (core.js)**: raffineri-tankene lå utenfor kvartalet og sperret veien på østkanten ved (645, 516–556). Nå innenfor kvartalet.
- **Drift**: i drift-løp settes `W.assist.stabilitet=false` og `W.driftAssist=true` (`W.track.type==='drift'`). FIKS-BIL kan gi en egen drift-assist (lett motstyring / vinkelhold) når `W.driftAssist` er sann. Poeng telles fra 0,10 rad sladdvinkel.
- **Lyd ved pause/meny (FIKS-LYD)**: race.js kaller `W.sfx.pause(true)` når pausemenyen åpnes og `W.sfx.pause(false)` når løpet fortsetter, og `W.sfx.stopAll()` i `leaveRace()` (begge `if(W.sfx.x)`). Sender også hendelsene `pause{on}` og `race_leave`. `leaveRace` fjerner alle racerbiler og setter `W.player.veh=null` før menyen.
- **Målgang**: ved spillerens målgang sendes `cheer{veh,pos,k}` (k 0..1, 1 = seier) i tillegg til `finish`; race.js kaller `W.sfx.cheer(k,x,y)` hvis den finnes, `W.fx.confetti()` og flere `W.fx.fireworks`.
- **Pall**: `W.render.bloomMul` (standard 1) settes til 0,35 på pallen (render.js skalerer bloom med den).
- **Kamera (core.js)**: `W.camDirector.safe={t,b,l,r,m}` (px) settes av race.js hvert bilde i løp: bilen midtstilles i feltet som er fritt for HUD og skyves bakover etter fart og retning (framoverblikk ≈ 0,55–0,85 s, holdes innenfor feltet med margin m). Fart-zoom 1,2 → 0,46 ved ~150 km/t. Fartslinjer fra ~90 km/t (`W.fx.speedLines`), uskarphet (`W.render.blurBoost`) og lett risting over ~150 km/t, kraftigere rykk ved nitro. Sakte film har nedkjøling (`smOk`): krasj ≥ 6 s, hopp 5 s, nesten-kollisjon 6 s; andres krasj/vrak maks hvert 8. s og uten fokus.
- **Baner**: hjørneradius 14 m (ekte sirkelbue), banebredde `w` 11 m i svingene (kutter over fortauskanten), enklere ruter med lengre rettstrekninger, ny bane **Elvekaia** (`kaia`, 2 × 648 m rettstrekning langs elva). Snarveien i Storbyløypa er fjernet. Publikum står ikke lenger på broer/i vannet.
- **Tempo**: intro 0,5 s + nedtelling 3 × 0,8 s (`CDL`) → KJØR etter ≈ 2,9 s; trykk/Space under intro hopper fram. Målgang → resultat etter 3,6 s (2,6 s i drift/tid).
- **Start**: race.js viser BILs `veh.startZone` på turtallsmåleren under nedtellingen og meldingene «PERFEKT START!» / «HJULSPINN!» på `perfect_start`/`bad_start`.
- **Spillerbil i menyene**: `W.player.mode='meny'` (ingen spillerbil; vehicles.js gyter ellers en personbil når mode er 'car' uten bil).
- **Bygningsnavn**: `W.setSigns(on)` (core.js) skrur MAT/KAFÉ/BRANN … av/på også for destruction.js; av i menyene, på i løp.


## FIKS-BIL (vehicles.js + racers.js) – runde 4, avtaler med FIKS-LØP og FIKS-LYD
- **Krasjmateriale (FIKS-LYD)**: `W.sfx.crash(imp,x,y,mat)` får nå materiale etter hva bilen treffer: `bil` (bil mot bil), `betong` (betongsperring, betongblokk, bygning, rusk), `dekk` (dekkstabel, løst dekk), `gjerde` (gjerdesperring, rekkverk på bro, tregjerde), `kjegle`, `glass` (busskur), `tre` (trær, benker, paller, skur), `metal` (lyktestolper, skilt, containere, tønner, løse bildeler), `mur` (murer fra destruction), `soft` (folk/dyr, høyballer). Alle finnes i LYDs `MAT`-tabell i dag. Ønske: godta også `metall` som alias, og lag gjerne `W.sfx.land(veh,imp)` (landing etter hopp; i dag sender jeg `crash(...,'dekk')` når den mangler). Målt i 3 løp med «vill» bot: bil 23, metal 65 (lyktestolper/skilt som knekker 32, landinger 17, fallende stolper 7, hydranter o.l. 9), mur 10, betong, gjerde, tre.
- **Eksplosjonsvern i løp**: når `W.raceNoExplode` er sann (eller `W.track` finnes og bilen er en racer) gjelder: racere tennes aldri av brann eller eksplosjon, en eksplosjon kan ikke ta en racer under 25 % hp, og en racer med hp 0 får et lite smell uten skade på andre (ingen kjedereaksjon). Vrak-sekundærsmell er av.
- **`W.resetRacer(veh,x,y,a,full)`** velger selv et trygt punkt: starter i (x,y), går bakover langs banelinja (3 m steg, opptil ~150 m) og sideveis (0, ±2,5 m) til den finner et sted uten brann, vrak, eksplosiver, drivstofftanker, vann, bygninger eller andre biler innen 6 m. Bilen får 3 s spøkelsesmodus (kolliderer ikke med andre biler) og 3 s udødelighet (`veh.invulnT`). Sender `respawn{veh,x,y}` med det valgte punktet. race.js trenger ikke endres.
- **Drift-modus**: aktiv når `W.driftAssist===true` eller `W.track.type==='drift'`. Da byttes stabilitetshjelpen ut med en drift-assist for spilleren (bakgrip ned, vinkelhold, motstyring og fartshold i sladden; håndbrekk eller gass-løft + styring setter i gang sladden, også for forhjulstrekkere). `W.driftTune={grip,hold,maxAng,push}` kan overstyres. Felt: `veh.driftAng` (rad, glattet), `veh.driftOn` (bool).
- **Nedtelling**: når `veh.hold` er sann følger turtallet spillerens gass (`W.input.throttle` slipper igjennom `W.input.locked`; core.js gjør det allerede). Ved `race_start` måles turtallet: i sonen 0,62–0,82 → `perfect_start{veh,rpm}` + kort kraftløft (1,2 s, +35 %) og nitro +0,15; for høyt (>0,94, bare mulig med lett rykk i gassen; full gass hele nedtellingen gir ≈0,90) → `bad_start{veh}` + `burnout` og 0,45 s med 80 % kraft. Full gass = ingen bonus, ingen straff. Gass ≈ 0,6–0,85 gir perfekt start. Turtallet under hold er `veh.rpm` (0..1). `veh.startZone=[.62,.82]` (LØP kan tegne sonen på turtallsmåleren). AI-førere treffer sonen etter ferdighet (25 % + 50 %·skill). `perfect_start{veh,rpm,player}` – LYD/LØP kan gi «PERFEKT START!»-melding og lyd.

### FIKS-BIL: «mer fart» – før/etter (05:40, foreløpig; AI-tall oppdateres)
Global skala i racers.js: `W.SPEEDK={v:1.42 (toppfart), P:1.75 (effekt), tq:1.3 (trekkraft), mu:1.28 (grep), dfA:.0012 (arkade-downforce per kg), gexp:.9 (kortere lave gir), nitro:1.45 (nitrokraft), nitroV:1.22 (toppfart med nitro), regen:2.2 (nitro fylles raskere)}`. Giring 30 % raskere. Luftmotstanden er ~35 % lavere relativt til effekten. Bremsehjelpen ser bare 1–4 punkter fram og har 10 % margin (bremser ikke lenger unødvendig tidlig).
| Bil | 0–100 før | 0–100 nå | 0–200 før | 0–200 nå | topp før | topp nå | 100–0 før/nå | sidegrep før/nå |
|---|---|---|---|---|---|---|---|---|
| Spire GTi | 7,7 s | 4,6 s (antispinn) / 6,0 uten | 28,6 | 13,7 | 216 | 282 | 34 / 26 m | 1,0 / 1,34 g |
| Bolt R4 | 4,0 | 3,0 | 18,3 | 9,6 | 223 | 297 | 33 / 26 | 0,98 / 1,34 |
| Hammer V8 | 5,4 | 4,0 | 15,8 | 9,7 | 247 | 327 | 37 / 29 | 0,95 / 1,31 |
| Kaze RX | 5,6 | 4,0 | 29,0 | 13,3 | 204 | 280 | 35 / 26 | 0,91 / 1,25 |
| Sabel S15 | 5,4 | 4,1 | 22,6 | 11,5 | 212 | 289 | 36 / 28 | 0,78 / 1,05 |
| Nordlys GT8 | 5,0 | 3,7 | 16,9 | 10,3 | 250 | 319 | 34 / 26 | 1,07 / 1,45 |
| Falk V12 | 3,1 | 2,3 | 10,8 | 7,1 | 276 | 351 | 31 / 23 | 1,2 / 1,46 |
| Trofast | 8,1 | 5,2 | – | 24,4 | 164 | 230 | 43 / 35 | 0,89 / 1,37 |
Rundetider (beste runde, pek-bot med Spire, hurtigløp): Sentrumsringen 46 → 34 s, Stålverksløkka 42 → 30 s, Storbyløypa 88 → 62 s, Skogsrally 37 → 27 s, Villaveien 51 → 38 s, Broløkka 54 → 33 s. Snittfart på rundene ≈ 24–30 m/s (90–110 km/t) mot 17–20 før. FIKS-LØP: kameraet bør zoome mer ut / se lenger fram; 90°-kryss tas nå i ≈ 12–13 m/s.

### FIKS-BIL: drift-målinger for kalibrering (06:20, Gårdstunet 1 runde, `tools/t_fiksbil_drift.py`, kjørehjelp på, drift-modus aktiv)
Bot-ene er «grep-sjåfører» (sikter langs linja), så en ekte spiller som leter etter sladd får mer. Tid i sladd ved fart > 6 m/s:
| Bil / styring | rundetid | > 0,10 rad | > 0,22 rad | > 0,40 rad | snittvinkel i sladd | lengste sladd | spinn |
|---|---|---|---|---|---|---|---|
| Spire, pek-og-kjør | 44–51 s | 20–26 s | 16–22 s | 12–14 s | 0,47 | 4,6–6,5 s | 0 |
| Spire, knapper (håndbrekk) | 42–44 s | 27–31 s | 15–24 s | 6–13 s | 0,33–0,42 | 5,9 s | 0–1 |
| Spire, tastatur | 45 s | 14–17 s | 10–11 s | 4 s | 0,32 | 2,5–2,8 s | 0 |
| Sabel, pek | 59 s | 20 s | 18 s | 16 s | 0,71 | 6,8 s | 0 |
| Sabel, knapper | 70 s | 30 s | 26 s | 21 s | 0,60 | 5,3 s | 0 |
| Sabel, tastatur | 74 s | 40 s | 35 s | 29 s | 0,66 | 7,1 s | 0 |
Før (QA): Spire maks 0,06 rad, 0 poeng. Forslag: poeng ∝ vinkel·fart·tid; med `ang*sp*dt*9*mult` gir en Spire-runde med ~18 s over 0,22 rad (snitt 0,45 rad, ~19 m/s) ≈ 1 400 grunnpoeng × kombo-multiplikator. Kalibrer bronse rundt det en pek-spiller får på første forsøk.
`W.driftTune={grip:.4 (bakgrep-kutt), hold:.34 (grunnvinkel), maxAng:.85, kb:3.2, kw:7, carve:.55, push:4.2}` kan justeres. `veh.driftAng` (glattet vinkel), `veh.driftOn`.

## FIKS-LYD (audio.js) – runde 4, avtaler med FIKS-LØP og FIKS-BIL
- **Scener (uavhengig av W.step)**: audio.js har egen 40 ms-tikk og velger scene selv: `race` (scr `race`) · `pause` (scr `pause`, `W.race.paused`, `W.sfx.pause(true)`, eller W.step frosset > 0,3 s) · `menu` (alle menyer, garasje, tittel, og når `W.track`/`W.raceMode` mangler) · `post` (scr `results`: verden 65 %, motorer 35 %) · `podium` (publikum og fyrverkeri, ingen motorer). `W.sfx.scene` gir gjeldende scene.
  Pause: motor, nitro, dekk, vind, publikum og AI tones ned på ~0,15 s (tc 0,05), musikken får lavpass 650 Hz og −8 dB; tilbake: verden tones opp på ~0,7 s. Meny: ingen verdenslyd i det hele tatt (krasj/glass/skrap/dekk-kall ignoreres), bare musikk og UI.
- **Tilbys**: `W.sfx.pause(on)` (FIKS-LØP kaller den allerede), `W.sfx.stopAll()` (verden stille straks; også på hendelsen `race_leave`), `W.sfx.land(veh,imp)` (imp i m/s ned, eller 0..1), `W.sfx.perfectStart()`, `W.sfx.wave(k)` (publikumsbølge), `W.sfx.fanfare()`.
  Hendelsen `pause{on}` brukes ikke (den behandles først når W.step går igjen).
- **Bare racere høres**: i racingbygget lyttes det bare på `W.racers` mens `W.track && W.raceMode`, og bare på `W.player.veh` i løp. Biler i menybyen er stumme. Stemmer for fjernede biler (`_dead`) slippes, og `engineFor`-håndtak for døde biler ryddes hvert sekund.
- **Krasjmaterialer** (`W.sfx.crash(imp,x,y,mat)`): `betong|concrete|mur|stone|barrier` (dunk + knas), `dekk|rubber|gummi|dekkstabel` (gummi-thump), `gjerde|fence` (metallklirr), `kjegle|plast|plastic|cone` (plast-pop), `glass`, `tre|wood|hoy` (knekk og splinter), `metal|metall|bil|car` (karosseri). `soft|flesh|person` = dump. Ukjent → metall. Spektrene er målt i `tools/t_fikslyd_mat.py`.
- **Nedtelling**: når `veh.hold` er sann og spilleren gasser (thr > 0,7, rpm > 0,78) går motoren i «launch control»: begrenseren stotter på ~11 Hz og eksosen smeller hvert 0,05–0,16 s; slipp gassen → smellserie. BIL sitt `veh.rpm` under hold brukes direkte.
- **Perfekt start**: `perfect_start{veh}` (fra BIL) gir lyden (turbosus + klokkeklang + dytt). `bad_start{veh}` gir hjulspinn-hyl og en dump «bomp». Har bilen ikke `veh.startZone` (eldre racers.js), bruker LYD egen regel: gass inne ved GO og trykket inn ≤ 1,1 s før.
- **Målgang** (spillerens `finish{veh,pos}`): treff → 1,3 s crescendo (samme tid som sakte film) → stor akkord + cymbal, publikumsbølge som ruller venstre→høyre, fyrverkerismell (fra `W.fx.fireworks`-innpakningen, ellers egne). `W.sfx.sting('win'|'finish'|'lose')` går til samme lyd (ingen dobbel jingle). `W.sfx.cheer()` rett etter målgang hoppes over (bølgen dekker).
- **Pall**: hendelsen `podium`, skjermen `podium` eller `music.play('pall')` gir pall-fanfare (messing og pauker, ~2,4 s); pall-temaet starter automatisk etter fanfaren.
- **Kvalitet**: følger `W.render.quality`: `lav` = 3 AI-stemmer, ingen musikkromklang, én sagtann per pad-stemme, ingen oversampling i motorforvrengeren; `medium` = 5; `høy` = 6 AI-stemmer.
- **CPU**: stille deler av grafen kobles fra (motor, AI-stemmer, dekk, publikum, musikklag, hele verden i pause/meny), én delt konvolver + slapback i stedet for tre konvolvere, én kompressor. Tall i `notes/fiks-lyd-rapport.md`.
