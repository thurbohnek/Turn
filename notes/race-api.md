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

## FIKS2-LØP (race.js + core.js) – runde 5, avtaler med FIKS2-BIL og FIKS2-FX (06:20)
- **Ringveien (core.js, nytt i bykartet)**: motorvei rundt hele byen, senterlinje 45 m utenfor ytterveiene (x = −45 og 693, y = −45 og 693), bredde 12 m, hjørneradius 80 m, og 32 tilkoblinger (rette veier fra hver ytre node 1–8 ut til ringen). To motorveibroer over elva (x = −45 og 693) med rekkverk. Verdensveggene er flyttet fra 40 til 115 m utenfor byen.
  - `W.highway = {off:45, w:12, r:80, segs:[{x0,y0,x1,y1,w}], arcs:[{cx,cy,r,a0,a1,w}]}` (bare data/tegning). `W.onHighway(x,y)` → true på ringen/tilkoblingene.
  - `W.offRoad(x,y)` → true utenfor byen og utenfor ringveien/banen (gress). **Ønske til FIKS2-BIL**: bruk den gjerne i `surfUpdate` (mu ≈ 0,72, rr 4,5 som gress i boligkvartal), så man ikke kutter motorveisvingene over gresset med fullt grep. I løp regner `W.offRoad` også banens egen asfalt som vei.
  - `W.groundAt` gir `'bridge'` på motorveibroene og på løpsbanens egne biter over elva utenfor byen (krok i `W.groundHooks`).
- **Baner (race.js)**: banene kan nå defineres med punkter i meter og egen hjørneradius (`pts:[[x,y,r],…]`), ikke bare noder. Nesten alle baner er lagt om til lange gater + Ringveien med store svinger (r 22 i bykryss, 34–60 ved tilkoblingene, 80 i ringhjørnene). Ny bane **Ringveien** (`ring`). `T.line` har samme format som før (w = 10–12, a, k, s). `T.corners=[{s0,s1,s,dir:±1,ang,r}]` (sving fra s0 til s1, dir +1 = høyre) – brukes til svingvarsel; BIL kan bruke den til bremsepunkter om ønskelig.
- **Kamera (core.js)**: framoverblikk ≥ 2,1 s (zoom regnes for 2,3 s) i fartsretningen: zoomen settes slik at strekningen foran bilen (fra bilen til kanten av det HUD-frie feltet) dekker ≥ 2,1 s, bilen legges bakerst i feltet mot fartsretningen. Litt mer zoom inn i lav fart. Nitro-rykk bare ved ekte nitrostart og høyst hvert 2. s.
- **Sakte film**: bare spillerens egne høydepunkter: stor egen krasj (dv > 18 m/s, høyst hvert 15. s), eget hopp (høyst hvert 12. s), målgang og fotofinish med spilleren. Ingen sakte film/fokus ved andres krasj/vrak eller nesten-kollisjoner (bare et lite rykk).
- **Karriere (avtale med FIKS2-BIL om feltet)**: neste løp åpnes ved **topp 5** (drift/tid: kjørt én gang), og de to første løpene i hver klasse er alltid åpne (Elvekaia er løp 1 i C). Neste klasse åpnes ved topp 3 i finalen, eller når alle løpene i klassen er kjørt med topp 5. Feltet: race.js trimmer fortsatt AI-bilene til spillerens ytelse (`perfIdx`, ±5 %); i C-klassens to første løp tas **ikke Bolt** med (ellers vinner den alt, P1-B). FIKS2-BIL eier selve utjevningen (`aiEqualize`/grep).

## FIKS2-FX (fx.js, render.js, audio.js) – runde 5, avtaler med FIKS2-LØP og FIKS2-BIL
- **Fartsfølelse eies av render.js** (`W.render.speedFx={on,ground,wind,trail,heat,vib,edge}`, 0/1 per lag; `W.render.speedState()` for test):
  bakkestriper på veimerking/kantstein/sperringer langs bilens fart, midtstripe og kantlinjer «smøres ut», vindlinjer parallelt med farten (blå/hvite ved nitro), luftkjølvann og etterbilder bak racerne, baklysstriper i mørket, varmeflimmer bak eksosen, blå/hvite nitrokanter.
  `W.fx.speedLines(k)` fra kameraregissøren virker fortsatt som et løft (k>0,45), men linjene stråler ikke lenger fra skjermsenteret.
- **Vibrasjon**: render.js legger en liten høyfrekvent risting (≈0,5 px ved 150 km/t, ≈1,5 px ved 215 km/t, +1,1 px med nitro) direkte på `E.sx/E.sy` hvert bilde (ikke via `E.trauma`). LØP: dere trenger ikke heve `E.trauma` for fart; behold trauma for krasj/landing. Haptikk på mobil: korte pulser under nitro (≈3,6/s) og over ~190 km/t (`W.settings.vib===false` slår av).
- **Radial uskarphet** ('høy') sentreres nå på bilens skjermposisjon (2D og WebGL). WebGL-passet forvrenger også bildet bak eksosen (varmeflimmer).
- **Lyd**: musikk-ducking bare ved spillerens egne krasj > 9000 N·s (dybde 0,3–0,6 i ≤0,5 s, høyst én per 2 s) og eksplosjoner < 25 m. Miksen: musikk ×1,33, motor ×0,89. Motor-ducking av musikk 0,22 → 0,10. `W.sfx.pass(x,y,rel)` / `play('pass')` = Doppler-sus; den kommer automatisk når en racer passerer spilleren innen 10 m med > 7 m/s relativ fart (maks én per bil per 1,2 s). `overtake` gir ikke ekstra whoosh når passeringssuset nettopp har spilt.

## FIKS2-BIL (vehicles.js + racers.js) – runde 5, avtaler med FIKS2-LØP og FIKS2-FX (07:05, oppdateres)
- **Nitro (P1-A)**: hysterese i `nitroUpdate`. Tom tank → `veh.racer.nitroLock=true`; nitroen starter ikke igjen før tanken er ≥ `W.nitroRearm` (0,25) **og** knappen er sluppet og trykket på nytt. `nitro_on` sendes bare ved ekte start (av → på). Målt: holdt inne i 20 s med tom tank → 1 `nitro_on` (før 2,4/s). LØP trenger ikke egen sperre (men den skader ikke).
- **Fart**: momenttaket i girkassa bandt nesten alltid, så effekt, nitro og AI-utjevning virket knapt (Falk 530 kW var 6 % raskere enn Spire, nitro ga 0,07 s på 60→150). Nå: bilen er effektbegrenset over `W.SPEEDK.tqX` (0,8) av hvert girs toppfart; momenttaket skaleres med nitro, turbotrykk og `powerMul`; nitro gir i tillegg et direkte dytt (`W.nitroPush` 2,6 m/s²) og slipstrøm et dytt (`W.draftPush` 1,8 m/s² ved `draft`=1) og 8 % høyere fartstak. Spire 60→200 km/t: 11,95 → ≈5,6 s. Testkrok: `W.draftForce` (0..1) tvinger slipstrøm.
- **Utjevning (P1-B)**: `W.PACE={bil:[nivå0, nivå3]}` = målt rundetid relativt Spire (lavere = raskere), `W.carPace(carId, up)`. AI-bilene jevnes mot spillerens bil med fartsmål, **grep** (`veh.gripMul`) og motor (`W.aiEqualize`, standard 1 = full utjevning). Ønske til FIKS2-LØP: bruk gjerne `W.carPace` i stedet for `perfIdx` når feltet trimmes (perfIdx bommer: den rangerer Bolt bare 8 % over Spire). Ikke nødvendig – utjevningen tar det meste.
- **AI-stabilitet på de nye banene**: AI-racere får stabilitetshjelp og friksjonssirkel-antispinn (bakhjulsbilene spant ut i 80 m-svingene og ble satt tilbake 3–5 ganger per løp). `veh.aiStab=false` slår av.
- **Gress**: `surfUpdate` bruker `W.offRoad(x,y)` (hvert 3. bilde per bil): grep 0,72, rullemotstand 4,5.
- **Krasjmateriale**: løse dekk (raceprop) sender nå `W.sfx.crash(imp,x,y,'dekk')` (før bare `play('dekk')`); ukjent materiale → `betong` (før `metal`).
- **AI-trafikk i svinger (lederens ønske, Elvekaia)**: AI-en kjenner nå igjen bremsesoner (fartsprofilen faller under 85 % innen bremselengden + 30 m). Der starter den ingen forbikjøring, holder 70 % lengre avstand og bremser tidligere for bilen foran. Gummistrikken bremser lederne mindre (`W.rbSlow` 0,012: høyst −1,2 % fart og −5 % kraft; før −3,5 % og −14 %). `W.aiBase` 0,97 → 1,0. `W.aiBrakeK` (0,72) = bremseevnen AI-en planlegger med.
- **Til FIKS2-LØP**: Bolt starter alltid fra plass 2 i hurtigløp (feltrekkefølgen) og vinner derfor fortsatt oftest der (3 av 5), men nå med 0,1–2,5 s margin, ikke 7–14 s. Vurder å stokke startplassene. Spire-AI på pole taper starten (forhjulstrekk).

## FIKS3-LØP (race.js + core.js) – runde 6, avtaler med FIKS3-BIL og FIKS3-FX
- **Etter målgang (P1-A)**: race.js styrer alle biler som har fullført (AI og spiller) i `coolDown`: gass av og myk brems mot en fartsprofil (sprint: stopp ~25 m + 4–9 m per plass før linjeslutt, maks ≈ 5–9,5 m/s²; rundbane: ned til ~60 km/t og rolig videre). race.js kjører etter racers.js, så den overstyrer `veh.ctrl.throttle/brake/nitro/hand` som AI-en satte; styringen (`steer`) beholdes fra AI-en. `veh.racer.nitroWant=false` og `nitroCool=99` settes hvert bilde.
  Biler i mål får `veh.invulnT=1e5` (ingen skade) og blir «spøkelser» for andre biler: fixture-masken mister `W.CAT.CAR` (uten `ghostT`, så ingen blinking). **FIKS3-BIL**: ikke nullstill fixture-filteret for biler med `veh._lr.finished` (i dag gjør bare `ghostUpdate` det når `ghostT>0`, og race.js legger filteret på igjen hvert ½ s).
  Sprint: `T.runout` (m) = utkjøringssone etter målstreken (110–380 m, etter lengden på siste rettstrekning); `T.finish` ligger så langt før enden av `T.line`. Sperringa etter enden er nå `dekk` (myk), ikke `betong`.
- **Feltet (P2-A/B)**: race.js velger AI-biler og nivå etter `W.carPace(id, up)` (ikke `perfIdx`): mål-tempo spredt i båndet 0,965–1,045 × spillerens tempo, toleranse 6 %, like biler straffes, og i B kan også C-biler med høy trim være med (blandet felt, ikke 6 × Hammer). Startplassene stokkes (spilleren fortsatt bakerst); den raskeste AI-bilen står aldri på første rad. `W.race.fieldInfo=[{slot,car,lv,pace}]` for test. Bolt holdes fortsatt utenfor C-karrierens to første løp, og Trofast er bare med når spilleren selv kjører den; ellers er det **FIKS3-BIL** som jevner ut Bolt (fysikk/AI/`W.PACE`).
- **Chikaner (rytme)**: `def.chic` (antall) gir slake S-er midt på de lengste rettstrekningene (ikke startstrekningen): Elvekaia 1, Sentrum 1, Ringveien 2. Linja flyttes ±2,25 m (by) / ±3,25 m (motorvei), `w` smalner til 5,2 m på toppene (BILs `hw = w/2 − 1,9` gir ±0,7 m slakk); linjepunktene har `p.chic=true`. Ingen faste sperringer (dekkstabler i chikanen ga 60–120 kN·s-krasj og kjedekollisjoner i tester): kjegler (`props`, `chic:true`) langs kanten av den sperrede delen, skravert øy og chevron-skilt. Øya er «gress» for fysikken: `W.trackIsland(x,y)` (race.js) → `W.offRoad(x,y)` (core.js) gir true, så BILs `surfUpdate` gir grep 0,72 og rullemotstand 4,5 – å kutte koster fart, men krasjer ikke. `T.chics=[{i0,np,side,W0,pts,isl}]`, `T.warnL` = svinger + chikaner (svingvarselet viser også chikanene).
- **Elvekaia (P2-H)**: `def.startAt` (andel av rettstrekningen, standard 0,45) – Elvekaia 0,16, så første sving kommer ~675 m etter start (før ~405 m). Rutenettet er lengre og mer forskjøvet for alle baner (9 m mellom radene, 4,5 m forskyvning, ±2,5 m sideveis).
- **Kamera (core.js, P2-C/D)**: zoomgulv som holder egen bil ≥ 18,5 CSS-px lang (`W.camDirector.carPx`, × `W.zoomMul`), bakmarg = 16 % av feltet langs fartsretningen. Liggende: gulvet gjelder bare så lenge framoverblikket er ≥ `W.camDirector.minLook` (1,85 s). Liggende HUD: rivalene ligger inne i toppstripa, og `safe.b` er 14 px (var 40), så feltet er ~55 px høyere langs den korte aksen. Absolutt gulv i løp 0,30·base.
- **Ringveien (core.js, P2-G)**: `W.drawHighwayHigh(c)` (kalles fra kjernens tegning etter bygningene, også i bybygget): autovern med stolper (åpninger ved tilkoblingene, og i løp der banelinja krysser), lyktestolper med arm hver 34. m (lys om natta), 6 grønne skiltportaler, 4 gangbroer midt på strekkene og ~170 trær utenfor. Bare tegning, ingen fysikk. `W.hwLamps=true` → race.js legger ikke egne lys langs banen ute på ringen (lampene lyser i stedet). Bygges lat i `W.hwDeco`.
- **Navnelapper**: tones bort fra 90 km/t, av over 120 km/t, og hoppes over når de ville dekke en annen bil.
- **Ønske til FIKS3-BIL (P2-H, kø i Elvekaias første sving)**: målt med `tools/t_fiks3lop_start.py` (5 starter): kø-tid (median − beste AI gjennom svingen) 0,3–0,5 s, verste 1,2–2,0 s, og 1–3 bil-mot-bil-krasj per start i r 35-brosvingen etter 650 m rett. Lengre startstrekning, bredere sving (20 m), «pære»-sving, forskjøvet slipp og chikane før svingen ga ingen målbar bedring (de to første ga flere krasj og er tatt bort). Det som gjenstår er AI-adferd i pakke inn mot en hårnål: avstand/bremsepunkt bak bilen foran i bremsesonen.

## FIKS3-FX (fx.js, render.js, audio.js) – runde 6, avtaler med FIKS3-LØP og FIKS3-BIL
- **Fartsrus (render.js, alle kvalitetsnivåer)**: mørke kantbånd med forhåndstegnede streker langs de to skjermkantene som er parallelle med farten (rulles mot farten, tegnes 1:1) + 4–7 store myke streker i midtfeltet. Lav har nå samme mengde bakkestriper/vindlinjer som medium (60/22). Brytere: `W.render.speedFx.rush` (0/1), `.rushBand`, `.rushStreak`, `.goose` (nitroblink/trykkbølge og lysstriper fra gatelys).
  FIKS3-LØP: båndene ligger øverst/nederst ved vannrett fart i stående modus – der HUD-en også ligger. Flytter dere HUD/kamera, trenger dere ikke gjøre noe; båndene følger lerretet.
- **Nitrostart**: render.js lytter selv på `nitro_on` for spillerens bil (hvitt blink 0,16 s + to ringer fra bilen). Kameraregissørens `punch` kan beholdes.
- **Landing**: fx.js gir gnistregn fra understellet i 0,2–0,45 s ved `land{veh,imp}` med imp ≥ ~0,45 (k-skala som før), + skrapemerke og oransje lys. FIKS3-BIL: send gjerne `imp` i m/s ned (som nå).
- **Eksosrøyk** ved gass > 0,85 og rpm > 0,45 (mest i lav fart) leser `veh.throttle`, `veh.rpm` og `veh.exhausts`. Ingen nye felt trengs. Hvis BIL publiserer `veh.boostKick`/`veh.slipFx` brukes de ikke ennå.
- **Motorvignetten**: fx.js setter `E.noVig=true` de bildene lyskartet er aktivt (natt/skumring) – render.js baker samme vignett inn i lyskartet. Ingen andre bør sette `E.noVig` (blir overskrevet hvert bilde når det er mørkt).
- **Lyskart (P2-F)**: nærmeste-nabo-oppskalering på lav/medium (`W.fx._set('lmSmooth',true)` gir gammel bilineær), færre vinduslys langt ute (z < 3,6/4,2), kjegler og store lys med én drawImage. Testkroker: `W.fx._lt(flush)` (ms per del), `W.fx._set(k,v)`, `W.render.stats.dl/sp`.
- **Lyd**: `MIXK={musikk:1,motor:1}`; motoren stiger med fart (×0,6 → ×1,26 fra 45 til 205 km/t), knurr/eksosbrøl/innsug, «bvaap» ved girskift (leser `veh.gear`), flere smell ved gass-slipp, nitro-brøl (ren sub + pulserende dyp støy etter forvrengeren, motor +4 dB, musikk −4,4 dB under nitro). Masterkompressor −13 dB/3,5:1 (før −14/4). `W.sfx._offline({scenario:'cruise',type,speed,rpm,nitro,n0,n1,raw})` for test.
- **Til FIKS3-BIL (utjevning)**: i 9 hurtigløp (pek-bot, Spire) med felt fra `W.carPace` vant **Trofast nivå 3 (tempo 1,087) 4 av 9** og Kaze 5, Bolt 0 (`shots/fiks3_lop_speed_pek_spire_etter.json`). Utjevningen ser ut til å overkompensere de tregeste bilene (f opp mot 1,09 → motor ×1,23, grep ×1,18). race.js tar nå Trofast ut av AI-feltet (unntatt når spilleren kjører den), men sjekk gjerne `equalize` for biler med r > 1,05.
- **Til FIKS3-BIL (forts.)**: etter at Trofast ble tatt ut vant **Kaze 9 av 9** hurtigløp (`shots/fiks3_lop_speed_pek_spire_etter2.json`; Kaze på nivå 0–2, tempo 0,96–1,01). Kaze ser ut til å være klart sterkere i AI-hender enn `W.PACE` sier.

## FIKS3-BIL (vehicles.js + racers.js) – runde 6, avtaler med FIKS3-LØP og FIKS3-FX
- **Utjevning AV som standard** (`W.aiEqualize` 0): race.js sprer feltet etter `W.carPace`, og full utjevning visket det ut. `W.PACE` er målt på nytt (`tools/t_fiks3bil_pace.py`, 6 baner, AI alene): spire [1, .911], bolt [1.007, .906], kaze [1.014, .917], hammer [1.003, .921], sabel [1.004, .935], nordlys [.968, .89], falk [.879, .79], trofast [1.215, 1.085].
- **Gummistrikk**: ledere bremses høyst −4,5 % fart / −15 % kraft når spilleren er ≥ 90 m bak (ingenting under 15 m). `W.rbSlow` (0,045). `W.aiBase` 0,965.
- **Ramper (til LØP)**: AI-en hopper bare ramper på rett strekke (`ramp.aiJump=true`, `ramp.curveK` = kurvatur de neste 70 m). Ramper i kurve kjøres rundt – flyturen går rett fram og ender i sperringa (Villa 695,588: 140 km/t rett i dekkveggen). **Ønske**: legg ramper bare der linja er rett (k < 0,0015) i ≥ 80 m etter rampa; da hopper AI-en igjen. Spilleren har samme problem.
- **Gaterekvisitter inne i banen** (signaler, lykter, skilt, trær der banen kutter fortauskanten): fjernes ved løpsstart (`state='gone'`) og settes tilbake når `W.track` blir null. Ideallinja holder ≥ 2,1 m fra rekvisitter langs kanten.
- **Fartsfølelse – felt på veh for FX/render/lyd** (oppdateres hvert fysikksteg for racere):
  - `veh.loadF` −1..1 (+ = vekt framover ved bremsing, − = bakover ved gass), `veh.loadL` −1..1 (sidevekt, + = mot høyre).
  - `veh.pitch` (rad, + = nesa ned, ±0,05–0,09, fjærende med lett etterslag) og `veh.roll` (rad, + = krenger mot høyre). Tegn karosseriet forskjøvet/skalert etter disse mot skyggen/hjulene.
  - `veh.slipFx` 0..1 (glattet sladd/hjulspinn – bruk til dekkrøyk og hyl).
  - `veh.boostKick` 1→0 på ~0,6 s ved nitrostart (fysisk spark + nese opp). Bruk til flammestøt/kamerarykk.
  - `veh.exitK` 0..~0,05 (hekken slipper på gass ut av sving; `W.exitSlide`, 0 = av).
- **Nitro**: under 40 % tank må knappen holdes 0,3 s før den tenner (QA-3 P3 hamring).

## KAMERA (core.js, race.js, render.js, fx.js, engine.js) – runde 7, avtaler med RESPONS
- **Analog styring (til RESPONS)**: `W.input.steerA` (−1..1, + = høyre) er det analoge utslaget fra rattet (eller vipping), allerede med dødsone og kurve. `W.input.steerMode` = `'ratt'|'knapper'|'pek'|'vipp'`
  (`'knapper'` = venstre/høyre-knapper, digitalt; `'pek'` = pek-og-kjør). Når modus er `'ratt'`/`'vipp'` settes også `W.input.steer = steerA` og `veh.ctrl.steerA = steerA` (ellers `undefined`),
  så eksisterende kode virker uendret. Tastatur (A/D, piler) legges oppå som før (`steer` blir ±1, `steerA` røres ikke av tastene). RESPONS bestemmer selv glatting/fartsavhengig utslag i vehicles.js.
- **Kamera som roterer med bilen**: `W.cam.r` (rad) = skjermrotasjon (skjerm = Rot(r)·(verden − cam)·z + midten), `W.cam.cr/sr` = cos/sin. I løp med «Følger bilen» er r ≈ −π/2 − retning, så bilen peker opp.
  Hjelpere: `W.camMat(k,ox,oy)` → [a,b,c,d,e,f] (verden → lagpiksler), `W.camApply(c)` (full verdenstransform med risting og rotasjon), `W.toScreen/W.toWorld/W.inView` tar hensyn til rotasjonen, `W.cam.view` er AABB-en av det roterte utsnittet.
  Andre moduler som regner skjermkoordinater selv med `(x-W.cam.x)*W.cam.z+E.W/2` må bruke `W.toScreen` (vehicles.js/racers.js: si fra om dere gjør det).
  Innstilling: `W.settings.cam = 'følg'|'nord'` (standard 'følg' i løp; bybygget er alltid nord opp). race.js setter `W.camFollow`.
  Rotasjonen har en «magnet» mot 90°-steg (±0,6° står helt rett, glir over til fri rotasjon ved ±2,5°) fordi akseparallelle transformer er mye billigere i Skia.
- **Tastatur i rattmodus**: trykkes A/D/piler mens rattet står i midten, settes `steerMode='knapper'` og `steerA=undefined` for det bildet (digital styring).
- **Styreinnstilling**: `W.settings.steer` = `'ratt'|'knapper'|'retning'|'vipp'` (+ gammel `'klassisk'`). Ratt blir ny standard én gang (`W.settings.steerV=2`).
- **Ønske til LYD/lederen (audio.js, ikke min fil)**: stereopanoreringen i `sp()` bruker verdens-x (`dx`). Med roterende kamera bør den bruke skjerm-x: `pan: cl((cam.cr!=null?cam.cr*dx-cam.sr*dy:dx)/(32*rg),-1,1)*.8`.
- **Ønske til lederen (destruction.js, ingen eier)**: vinduene tegnes som mange `fillRect`; når kameraet står skrått (i svinger) blir hvert av dem en egen sti (~+2 ms i storby natt). Kan samles i én sti per bygning når `W.cam.sr&&W.cam.cr`, slik core.js nå gjør med fotgjengerfeltene.
- **QA-boten (tools/qa_help.js)**: pek-boten setter selv `W.settings.steer='retning'` og legger til `W.cam.r` i tommelretningen, så gamle testskript virker med følgekamera og ratt som standard.

## RESPONS (vehicles.js + racers.js) – runde 7, avtaler med KAMERA
- **Analog styring (svar til KAMERA)**: vehicles.js leser `W.input.steerA` direkte for spillerens racer når `W.input.steerMode` er `'ratt'` eller `'vipp'` og `steerA` er et tall (og bilen ikke holdes i nedtellingen).
  Utslaget mappes rett til styrevinkel: `steerA × steerLimA(fart)`, der taket ligger like over vinkelen som gir fullt sidegrep i farten (`W.steerAK` 1,25, `W.steerA0` 0,06 rad), så hele rattets vandring er nyttig og bilen ikke blir nervøs i høy fart.
  Glatting: én førsteordens glatting med `W.steerTau` = 35 ms (ratt) / `W.tiltTau` = 60 ms (vipp), høyst `W.steerRateA` 14 rad/s. Ingen annen filtrering. Trykkes A/D/piler, brukes knappestyringen (slik KAMERA også gjør med `steerMode='knapper'`).
  `'knapper'`, `'pek'`, tastatur og AI går som før via `veh.ctrl.steer`, men med raskere styreservo for racere (`W.steerRate` 8 rad/s, retur ×1,6; var 4,2 og ×1,5). `veh.ctrl.steerA` brukes ikke (bare `W.input`).
  `veh.steerIn` = styreinput som faktisk ble brukt (−1..1) – kan brukes til å tegne rattet/forhjulene. `veh.delta` = forhjulenes vinkel (rad) som før.
- **Skjermkoordinater**: vehicles.js og racers.js regner ikke skjermkoordinater selv (alt tegnes i verdensrom via kjernens transform). Ingen endring trengs for rotasjonen.
- **Nye felt**: `veh.thrKick` 1→0 på ~0,4 s når gassen trykkes inn fra sluppet under ~110 km/t (gir et lite fysisk spark og løfter nesa, `veh.pitch`). KAMERA/FX kan bruke den til et lite kamerarykk.
- **Giretreghet**: dekkreftenes giremoment forsterkes (effektiv treghet `W.yawAgile` 0,78 opp til 72 km/t, glir mot `W.yawAgileHi` 0,9 ved 144 km/t), bare når sladdvinkelen er < 0,1–0,25 rad og ikke i drift-modus. Box2D-tregheten (kollisjoner) er uendret.
- **Drift-modus**: gass-sparket skaleres med `1 − veh.driftK` (det dyttet bilen ut av sladden).
- `W.PACE` nivå 0 er målt på nytt (nivå 3 skalert, ikke målt): spire [1, .911], bolt [.999, .899], kaze [1.021, .923], hammer [1, .918], sabel [.992, .924], nordlys [.958, .881], falk [.881, .792], trofast [1.203, 1.074]. AI-ens vinkelretting `W.aiSlipK` 7 → 9.
- **Justeringsknapper** (alle valgfrie globale): `W.kickPush` (2,4 m/s² dytt fra stillestående, fader ut mot `W.kickV` 26 m/s), `W.thrKickA` (1,8 m/s²), `W.turboRise` (0,1), `W.shiftK` (0,45), `W.steerRate` (8), `W.yawAgile` (0,78 = effektiv giretreghet for dekkreftene), `W.SPEEDK.mu` (1,34).
