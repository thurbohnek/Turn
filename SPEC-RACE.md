# SVING – fullspekket racingspill (runde 3, «swarm»)

## Brukerens ønske (ordrett)
«Bygg om dette spillet til et helspekket racing spill, med helt fantastisk lyd fysikk og effekter. Dette skal virkelig gi en gåsehud effekt.
Skikkelig motor lyder og røyk, partikkel effekter med enestående lys skygger og det som måtte være. Skal være perspektivet det er nå,
men med dynamisk kamera som justerer seg etter hastighet og spillets hendelser. Lag meg et skikkelig knall bra spill.»

Målgruppe: mobil først (Android/iPhone via nettleser og senere app), også tastatur. All tekst på **norsk bokmål**.
Utgiver: Studio.grane. Ingen ekte firma- eller merkenavn (heller ikke ekte bilmerker); fiktive navn.

## Visjonen
Gatebilløp i den eksisterende 2.5D-byen ovenfra (GTA2-perspektiv med bygninger som reiser seg mot kameraet). Spillet skal føles **filmatisk og fysisk**:
- **Lyd** som gir gåsehud: motorer med karakter (V8-brøl, turbo-sus og blow-off, smell og poff i eksosen ved gass-slipp, giring med turtallsfall),
  dekkhyl som følger slipp, vindsus etter fart, tunge krasj, publikum som jubler, og nedtellingslys med pip.
  Prosedyrisk musikk som bygger seg opp etter situasjonen i løpet.
- **Fysikk**: vekt, grep, sladd, drift og nitro, avtrekk med bakhjulsspinn, rygging, hopp over ramper (z-akse med skygge og landing), og kollisjoner med deformasjon.
- **Effekter**: dekkrøyk som henger og driver, gnister, nitroflammer, motorrøyk ved skade, rusk og kjegler som flyr, fyrverkeri ved målgang, konfetti på pallen.
- **Lys og skygge**: solskygger fra bygninger som følger tid på døgnet (løp om dagen, i solnedgang og om natta), bilskygger, frontlys og baklys,
  lysende gatelamper, glød og bloom, fargegradering og etterbehandling (bloom/vignett/fartsuskarphet) hvis ytelsen tillater det.
- **Kamera**: dagens ovenfra-perspektiv, men en «kameraregissør» som zoomer ut med farten, ser framover i kjøreretningen, gir et rykk ved nitro, rister ved krasj,
  gir sakte film og nærbilde ved store hendelser (stor krasj, nesten-kollisjon, fotofinish, hopp), panorerer over startfeltet og viser pallen ved målgang.

## Spillinnhold (minimum)
- **Hovedmeny** → Karriere · Hurtigløp · Garasje · Innstillinger (lyd og musikk, styring, kvalitet: høy/medium/lav, blod-innstillingen fra før er irrelevant her).
- **Løpstyper**: Bane (runder), Sprint (A→B), Drift-prøve (poeng for drift), Tidskjøring, Utslagsløp (sistemann ut hver runde).
- **Baner** lagd av byens veinett: rutene stenges av med sperringer (betongblokker, dekkstabler, gjerder) og får sjekkpunkter, startrutenett, publikum, flagg,
  bannere, kjegler, ramper og snarveier. Minst 6–8 baner i ulike bydeler (sentrum, industri, havna/elva med broer, boligstrøk, skog og gård), og løp både dag, skumring og natt.
- **Motstandere**: 5–7 AI-førere med navn og personlighet (aggressiv, forsiktig, driftkonge …). De følger kjøreideallinje, kjører forbi, blokkerer, gjør feil og kan krasje.
  Lett, usynlig «gummistrikk» slik at løpene blir spennende.
- **Biler**: 6–8 fiktive biler i klasser (hot hatch, muskelbil, rallybil, superbil, drift-bil, gammel lastebil for moro), hver med egen lyd, vekt, kraft, grep og utseende.
- **Garasje**: oppgraderinger (motor, turbo, nitro, dekk, fjæring, vekt) og lakk. Penger fra løp. Fremgang lagres i localStorage.
- **HUD**: speedometer og turtall med gir, plassering, rundetid og beste rundetid, nitromåler, skade, minikart med bane og motstandere, og «spøkelsestid»/delta.
- **Kontroller (mobil)**: pek-og-kjør fra før som standard (venstre tommel), samt GASS/BREMS/HÅNDBREKK/NITRO til høyre. Alternativt klassisk styring. Tastatur: WASD/piler, Space håndbrekk, Shift/N nitro.

## Kodebase (repo thurbohnek/Turn, klonet til /home/claude/turn; all kildekode i `src/`)
- `engine.js` – Grane-motoren (løkke, tittel/over-overlays, lydhjelpere, partikler, juice). **Ikke endre** uten å avtale det i notes/race-api.md.
- `core.js` – kart, veinett, fysikkverden (Planck.js), kamera, input, bygninger, minikart, GAME-objekt. Les den nøye.
- `fx.js` – partikler, flammer, røyk, dekaler, lyskart (dag/natt), og i dag også all lyd (`W.sfx`).
- `vehicles.js` – dekkmodell per hjul, skade, AI-kjøring, rekvisitter, eksplosjoner, brann.
- `destruction.js` – bygningsceller, broer, murer, krater og vann.
- `people.js`, `weapons.js`, `arsenal.js`, `economy.js` – byliv og våpen. **De er ikke med i racingbygget.** Bruk dem som inspirasjon.
- `SPEC.md` – den opprinnelige modulspesifikasjonen (konvensjoner, enheter, modulprotokoll, API-er). Den gjelder fortsatt.

Racingbygget: `python3 build.py` → `index.html` i rotmappa (modulene fx, audio, vehicles, racers, destruction, render, race; filer som ikke finnes, hoppes over).
Egne testbygg: `python3 build.py out/<agent>.html --mods=fx,vehicles,...`. Testing: `python3 tools/test.py out/<agent>.html tools/t_<agent>_x.py [bredde høyde]`
(headless Chrome, `async def run(pg)`; se SPEC.md). Skjermbilder i `shots/<agent>_*.png` (git-ignorert). Bybygget fra før: `out/city.html`.
**Git**: agentene committer **ikke** (mange jobber i samme arbeidskopi). Lederen committer og pusher til `main`.

## Team og eierskap (ingen redigerer andres filer)
| Agent | Eier | Ansvar |
|---|---|---|
| **BIL** | `vehicles.js`, ny `racers.js` | Racingfysikk, bilutvalget (data: `W.CARS`), oppgraderinger som påvirker fysikken, nitro, slipstrøm, hopp (`veh.z`, `veh.vz`), AI-førere med ideallinje, forbikjøring og feil, sperringer, kjegler og dekkstabler som fysiske rekvisitter |
| **LYD** | ny `audio.js` (lastes etter fx og overstyrer `W.sfx`), kan lese fx.js | Motorsyntese per bil, giring, turbo, smell, dekk, vind, krasj, publikum, nedtelling, UI-lyder og prosedyrisk racingmusikk med intensitet. Mikser med prioritet og ducking |
| **GRAFIKK** | `fx.js`, ny `render.js` | Solskygger fra bygninger og biler, lys og natt, glød og bloom, etterbehandling (WebGL-pass med fallback), dekkrøyk, gnister, nitroflammer, eksos, fyrverkeri, konfetti, kvalitetsnivåer. Tegning av bygninger kan overstyres via `W.drawBuildings` (destruction.js eier den i dag – koordiner) |
| **LØP** | `core.js`, ny `race.js` | Baner og sperringer på bykartet, løpslogikk, karriere og garasje-UI, menyer, HUD, kameraregissør (`W.camDirector`), resultater, pall, lagring, kontroller (nitroknapp) og å slå av bylivet i løp |

Destruction.js blir stående uendret (eies ikke av noen i denne runden; be lederen om endringer).

## Felles kontrakter (fyll ut og hold oppdatert i notes/race-api.md)
- Kjøretøy (BIL): `W.spawnRacer(carId, x, y, a, {ai, upgrades, color, name, skill, style})` → `veh` med `veh.rpm` (0..1), `veh.gear`, `veh.throttle`, `veh.slip` (0..1),
  `veh.nitro` (0..1, aktiv flagg `veh.nitroOn`), `veh.z`/`veh.vz` (hopp), `veh.drift` (vinkel), `veh.onRamp`, `veh.speed()`, `veh.car` (data fra `W.CARS`), `veh.hp`.
  AI: `veh.raceLine(points)` setter ideallinja. Kollisjoner sender `W.event('crash',x,y,r,{imp,ent})`.
- Bane (LØP): `W.track = {id,name,type,laps,time:'dag'|'skumring'|'natt', line:[{x,y,w}], checkpoints:[…], grid:[{x,y,a}], barriers:[…], props:[…], ramps:[{x,y,a,len,w,h}], crowd:[…]}`.
  Ramper er data som BIL bruker til å gi `vz`, og som GRAFIKK tegner.
- Hendelser for kamera, lyd og effekter: `W.event(type,…)` med typene `race_countdown{n}`, `race_start`, `lap{veh,n}`, `overtake{veh,other}`, `near_miss{veh,other}`, `nitro_on{veh}`, `nitro_off`,
  `jump{veh}`, `land{veh,imp}`, `crash{imp,ent}`, `finish{veh,pos}`, `photo_finish`, `wrecked{veh}`.
- Lyd (LYD): `W.sfx.engineFor(veh)` (eller videre bruk av `W.sfx.engine(veh)`), `W.sfx.music.setIntensity(0..1)`, `W.sfx.music.play(tema)`/`stop()`, `W.sfx.ui(name)`, `W.sfx.crowd(level)`.
- Grafikk (GRAFIKK): `W.render.quality` ('høy'|'medium'|'lav'), `W.fx.nitro(veh)`, `W.fx.tireSmoke(x,y,amount,col)`, `W.fx.fireworks(x,y)`, `W.fx.confetti()`, `W.sun={a,elev,col}` (fra tid på døgnet; brukes til skygger).
- Kamera (LØP): `W.camDirector.shake(a)`, `.punch(zoom,t)`, `.slowmo(scale,t)`, `.focus(ent|{x,y},t,zoom)`, `.cinematic(name)`. Andre moduler kaller dem bare via hendelser eller disse metodene.

## Kvalitetskrav
- Det må føles fantastisk: respons på alt, rytme, tydelig fart. Sjekk på skjermbilder og opptak (ta en serie skjermbilder fra en kjøring).
- Ytelse: mål ≥55 fps i headless på dagtid med 8 biler i et løp. Ha kvalitetsnivåer.
- Robusthet: ingen konsollfeil, og alt tåler at andre moduler mangler (`if(W.x)…`).
- Status: skriv framdrift jevnlig til `notes/status-<agent>.md` (hva som er gjort, hva du holder på med, hva som blokkerer). Lederen leser dem og følger opp.
- Til slutt: skriv `notes/<agent>-rapport.md` og svar med et kort sammendrag.
