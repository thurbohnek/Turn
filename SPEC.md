# SVING – «Byen lever»: spesifikasjon for moduler

Et GTA2-aktig ovenfra-bilspill i nettleseren (mobil først, også tastatur), laget for Studio.grane.
Spillet er én HTML-fil bygd av flere JS-filer. All tekst i spillet skal være på **norsk (bokmål)**.

Fokus: **realistisk fysikk og kollisjon, skade og slitasje, ødeleggelse, eksplosjoner, flammer/røyk/gnister,
lyd, mennesker og dyr med egne liv, og en økonomi/infrastruktur-simulering som henger sammen.**
Ingen blod, gørr eller død: mennesker som blir påkjørt blir *skadet* (ligger nede), og ambulanse henter dem.

## Filer

| Fil | Eier | Innhold |
|---|---|---|
| `engine.js` | (ferdig, ikke endre) | «Grane-motor»: løkke, tittel-/game-over-skjerm, lyd-hjelpere, partikler, juice |
| `core.js` | hovedutvikler (ikke endre) | Kart, veinett, fortausgraf, Planck-fysikkverden, kontakter, romlig hash, kamera, input, bygningsrendering (2.5D), minikart, HUD-grunnlag |
| `fx.js` | **Agent FX** | Partikler, flammer, røyk, gnister, rusk, glass, vann, dekaler (bremsespor, svimerker, olje), eksplosjonsvisuals, dag/natt-belysning, all lyd |
| `vehicles.js` | **Agent KJØRETØY** | Kjøretøyfysikk (dekkmodell), skade/slitasje/deformasjon, AI-kjøring og trafikk, rekvisitter (lyktestolper, trær …) med fysikk og ødeleggelse, brann-simulering, eksplosjoner, bygningsskade |
| `people.js` | **Agent LIV** | Innbyggere med behov og dagsrytme, gange på fortau, reaksjoner (flukt, panikk, nysgjerrighet), skader, spillerens gange, dyr (hunder, katter, fugler, kyr, elg) |
| `economy.js` | **Agent ØKONOMI** | Produksjonskjeder, lager, priser, lønn, logistikk med lastebiler, strøm, drivstoff, nødetater (ambulanse/brann/politi), ettersøkt-nivå, spilleroppdrag, økonomi-UI |

Bygging: `python3 build_by.py out/MIN_TEST.html --mods=fx,vehicles` (bare de modulene du lister; utelat `--mods` for alle).
Testing: `python3 test_by.py out/MIN_TEST.html mitt_testskript.py [bredde høyde]` – headless Chrome (`/usr/bin/google-chrome`) via Playwright.
Testskriptet definerer `async def run(pg)` (Playwright page). Klikk først på skjermen (f.eks. `await pg.mouse.click(195,300)`) for å starte spillet fra tittelskjermen.
Bruk `pg.evaluate('...')` for å lese `W`-tilstand, `pg.keyboard` for å kjøre (W/A/S/D, Space=håndbrekk, E=inn/ut, H=tut), og ta skjermbilder i `shots/` som du ser på med Read-verktøyet.
Skriv egne testskript med prefiks for din modul (f.eks. `t_fx_*.py`), og lagre skjermbilder som `shots/fx_*.png` osv.

**Ikke endre `core.js`, `engine.js`, `build_by.py` eller andres modulfiler.** Andre agenter jobber samtidig i samme mappe.
Trenger du noe fra kjernen eller en annen modul, skriv det i `notes/<modul>.md` og lag en trygg midlertidig løsning i din egen fil.
Modulen din må fungere **alene** (bare med kjernen, der de andre API-ene er tomme stubber) **og** sammen med alle de andre.
Bruk alltid valgfri tilgang: `if(W.spawnPerson)…`, `W.econ.buy&&W.econ.buy(...)`.

## Konvensjoner

- Enheter: **meter, sekunder, radianer**. x = øst, y = sør (ned på skjermen). Vinkel 0 = øst, `forover = (cos a, sin a)`.
- Høyrekjøring. Kjørefeltets senter ligger `W.LANE` (2,3 m) til høyre for veiens senterlinje.
- Kartet: `W.N`=9×9 kvartaler, `W.B`=72 m kvartalsstørrelse, `W.RW`=10 m veibredde, `W.SW`=3 m fortau. Hele byen er `W.SIZE`=648 m.
  Veikryss (`W.nodes`) ligger på (i·B, j·B). Kvartal `k` har yttergrense `x0,y0,x1,y1` (inkl. fortau) og indre tomt `ix0…iy1`. Distrikt `k.d`: `res`, `downtown`, `industry`, `farm`, `forest`, `park`.
- Tegning: alle `draw*`-kroker (unntatt `drawScreen` og `drawLight`) får en canvas-kontekst som allerede er transformert til **verdenskoordinater i meter**.
  Linjebredder og størrelser er altså i meter (en bil er ~4,4 × 1,9). `W.cam.z` = piksler per meter. Bruk `W.inView(x,y,r)` for culling.
- Ytelse: mobil først, mål 60 fps. Ingen tunge allokeringer per bilde i varme løkker. Simuler detaljert nær spilleren (LOD) og grovt langt unna.
- Fysikk: **Planck.js 1.0** (Box2D-port), global `planck` (alias `PL`). Verden: `W.pl`, null gravitasjon (ovenfra), steg 1/60 med 8/3 iterasjoner.
  Kollisjonskategorier: `W.CAT.STATIC|CAR|PERSON|PROP|ANIMAL|DEBRIS|SENSOR`.
  Hver kropp skal ha `body.setUserData(entitet)`. **Aldri opprett eller fjern kropper inne i en Planck-callback** – kjernen samler kontakter og kaller modulenes `contact(info)` etter hvert steg, der det er trygt.
- Fjern entiteter med `W.remove(ent)`: kroppen ødelegges, og entiteten fjernes fra listen sin etter steget.
- Kjernen leser `e.x, e.y, e.a` fra `e.body` hvert bilde for alt i `W.vehicles`, `W.people`, `W.animals` og `W.props`.

## Modulprotokoll

```js
W.mods.push({ name:'fx', order:10,          // fx=10, vehicles=20, people=30, economy=40
  init(){},          // etter at kartet og fysikkverdenen er bygd (kalles ved hver ny start)
  update(dt){},      // før fysikksteget; dt = spilltid (slowmo inkludert)
  postStep(dt){},    // etter hvert fysikk-delsteg (1/60)
  contact(info){},   // info = {a,b,fa,fb,imp,timp,x,y,nx,ny,rvx,rvy} (imp = største normalimpuls i N·s), eller {sensor:true,a,b,fa,fb}
  drawGround(c){}, drawDecal(c){}, drawLow(c){}, drawMid(c){}, drawHigh(c){},  // verdensrom (meter)
  drawLight(c){},    // skjermrom, etter at verden er tegnet (her hører dag/natt-mørket hjemme)
  drawScreen(c){},   // skjermrom, HUD (tegnes før berøringskontrollene)
  tap(x,y){ return false } // skjermtrykk utenfor kontrollene; returner true hvis brukt
});
```

Tegnerekkefølge: bakke → `drawGround` → `drawDecal` → trafikklys → `drawLow` (folk, dyr, små rekvisitter) → `drawMid` (kjøretøy, store rekvisitter) → motorpartikler (`E.drawParts`) → bygninger (2.5D, kjernen) → `drawHigh` (røyk, flammer over tak, fugler, markører) → `drawLight` → HUD.

## Kjernens API (core.js)

- `W.t` spilltid · `W.clock` timer 0–24 (12 minutter per døgn, start 07:30) · `W.daylight()` 0 = natt, 1 = dag · `W.fmtTime(h)`
- `W.blocks`, `W.nodes` (veikryss: `{id,i,j,x,y,nb:[ids],signal}`), `W.edges`, `W.buildings`, `W.propSpots` (`{type,x,y,...}`: lykt, tre, hydrant, benk, soppel, postkasse, pumpe, kalesje, tonne(explosive?), pall, container, gjerde, skrap, malmhaug, trafo, aker, dam, dyr_ku, elg, fugler, ambulanseplass, garasje)
- **Bygning**: `{kind:'building', type, T (typeinfo fra W.BT), name, x,y (senter), w,h, x0,y0,x1,y1, hgt, round, hp, hpMax, burning, ruined, res (beboerkapasitet), work (arbeidsplasser), inv:{}, door:{x,y} (punkt på fortauet), dock:{x,y,a} (stoppested i veikanten for biler), body, blk, id}`.
  Kjernen tegner `hp/hpMax` (mørkere, knuste vinduer), `ruined` (ruinhaug) og `power===false` (ingen lys i vinduene om natta).
- Rutefinning: `W.roadRoute(x0,y0,x1,y1)` → `{nodes, pts:[{x,y,stop?:nodeId,end?}]}` i høyre fil (`stop` = stopplinje før lyskryss) · `W.nearestRoad(x,y)` · `W.signal(nodeId, axis)` → `'g'|'y'|'r'` for trafikk som kjører langs `axis` (`'ns'` eller `'ew'`) inn i krysset.
- Gangruter: `W.walkRoute(x0,y0,x1,y1)` → punkter `{x,y,cross?:{node,axis}}`. Ved `cross` skal personen vente til `W.pedSignal(cross.node, cross.axis)==='walk'` før de går over veien (`axis` er aksen til veien som krysses).
- Romlig oppslag: `W.near(x,y,r,['car','person',...])` (bygges på nytt hvert bilde) · `W.buildingAt(x,y,pad)` · `W.buildingsNear(x,y,r)` · `W.blockAt(x,y)` · `W.nodeAt(x,y)`
- Hendelser: `W.event(type,x,y,r,extra)` → lagres i `W.events` i 3 s. Typer: `crash{imp,ent}`, `explosion{power}`, `fire{ent}`, `horn`, `siren`, `hit_person{victim,by}`, `injured{victim}`, `help{victim}`, `carjack`, `respawn`, `scream`.
- `W.light(x,y,r,col,a,opt)` – registrer en lyskilde **for dette bildet** (listen tømmes hvert steg). `opt.cone={a,spread,len}` for frontlys.
- `W.toast(tekst,farge)` · `W.markers` (minikartmarkører `{x,y,c}`, eies av økonomi) · `W.persp(x,y,h)` (2.5D-forskyvning for høyde h)
- Spiller: `W.player = {mode:'car'|'foot', veh, ped, money, x,y,vx,vy}` · `W.input = {steer,throttle,brake,hand,horn,mx,my,run}` (kjernen setter `veh.ctrl` / `ped.ctrl` hvert steg)
- `W.exitVehicle(forced)`, `W.enterNearestVehicle()` (kjernen; bruker `W.spawnPerson`, `veh.ejectDriver()`) · `W.playerDown(grunn)` → spilleren våkner ved sykehuset etter 2 s og betaler en regning.
- Kjernens standard-stubber som modulene **erstatter**: `W.fx.*`, `W.sfx.*`, `W.econ.buildingInfo(b)`, `W.explode(x,y,power)`.
- Fra motoren `E`: `E.W,E.H,E.txt,E.rr,E.emit,E.drawParts,E.drawGlow,E.glow,E.shake,E.stop,E.slow,E.flash,E.vib,E.tone,E.noise,E.A(.ctx,.master,.rev,.noise,.ok),E.now,E.clamp,E.lerp,E.damp,E.angDiff,E.seed,E.segDist,E.inR,E.outCubic`.

## Kontrakter mellom modulene

### Agent FX (`fx.js`) leverer
- `W.fx = { explosion(x,y,power), fire(x,y,size)→flammeobjekt (oppdater .x .y .size .alive; settes .alive=false for å slukke), smoke(x,y,amount,col?), sparks(x,y,dx,dy,n), debris(x,y,col,n,size?), glass(x,y,n), water(x,y,dx,dy,amount), dust(x,y,n), skid(x1,y1,x2,y2,width,alpha,col?), scorch(x,y,r), oil(x,y,r), exhaust(x,y,dx,dy,dark) }` – alle billige å kalle ofte.
- `W.sfx = { crash(impulse,x,y,material), scrape(x,y,intensity), explosion(x,y,power), glass(x,y), horn(veh), siren(veh,on), play(name,x,y) /* 'door','splash','wood','metal','pop','click','cash','alarm','bird','dog','moo','scream','cheer' */, engine(veh)→{set(rpm0to1,load0to1,boost), stop()} , tire(x,y,slip) }` – posisjonslyd: volum og lavpass etter avstand til kameraet, pluss stereo-panorering.
- **Belysning** i `drawLight`: mørke etter `W.daylight()` (blått mørke om natta, varm skumring), som skjæres ut av `W.lights` (punktlys + kjeglelys), flammer, vinduer og lyktestolper. Ytelse: tegn mørket på en offscreen-canvas med halv oppløsning.
- Dekaler (`drawDecal`): bremsespor, svimerker, olje og vann i bitesmå biter/chunks, lavoppløst og billig.
- Valgfritt hvis tid: vær (regn) med `W.weather={rain:0..1}` som kjøretøy kan lese for grep.

### Agent KJØRETØY (`vehicles.js`) leverer
- `W.spawnVehicle(type, x, y, angle, opts)` → kjøretøy. Typer: `personbil`, `sportsbil`, `varebil`, `lastebil`, `tankbil` (eksplosiv), `buss`, `ambulanse`, `brannbil`, `politibil`, `traktor`. `opts: {color, ai:true, cargo:{item,qty}}`.
- Kjøretøyobjekt: `{kind:'car', type, spec, body, x,y,a, len, wid, color, hp, maxHp, driver:null|'player'|'ai'|person, ctrl:{throttle,brake,steer,hand}, cargo, cap, fuel, maxFuel, wrecked, burning, siren, lights, mapCol, speed()}`,
  og metodene `goTo(x,y,opts,onArrive)` (AI kjører rute med `W.roadRoute`, følger fil, stopper for rødt lys og for biler/folk foran, unngår kollisjon, rygger hvis den sitter fast), `stop()`, `ejectDriver()`, `hurt(amount, info)`, `seatPoint()`.
- **Fysikk**: dekkmodell per hjul (sideveis grep med slipvinkel, trekkraft, bremser, låste bakhjul med håndbrekk, vektoverføring), masse, treghet og drag etter type. Tunge lastebiler oppfører seg tungt, sportsbiler er kvikke. Fart i m/s; en personbil når ~45–55 m/s.
- **Skade og slitasje**: soner (front/bak/sider), visuelle bulker og deformasjon der treffet var, motorskade (mindre kraft, røyk som går fra hvit til svart, til slutt brann), skjev styring, punktering, løse deler (støtfanger, panser, dører) som blir rusk-kropper, knuste lykter (glass), metallgnister ved skraping (bruk `timp`), lyd etter impuls og materiale.
  Brennende bil → eksplosjon etter noen sekunder → vrak (`wrecked`).
- **Eksplosjoner**: `W.explode(x,y,power)` – radielle impulser på alle kropper i nærheten (avtagende med avstand, blokkeres grovt av bygninger), skade på kjøretøy/folk/rekvisitter/bygninger, antenner brennbare ting, kjedereaksjoner (tønner, tankbiler, drivstofftanker, bensinpumper), samt `W.fx.explosion` og `W.sfx.explosion`.
- **Brann**: `W.ignite(ent|{x,y}, size)`, brann som sprer seg til brennbart i nærheten, bygninger som brenner (`b.burning` 0..1, tar skade over tid, kan bli `ruined`), og som kan slukkes (`W.extinguish(x,y,r)`, brukes av brannbilen).
- **Rekvisitter** (`W.props`) fra `W.propSpots` med LOD (kropp bare innen ~120 m fra spilleren): lyktestolper som knekker over en impulsterskel (og lyser om natta via `W.light`), trær som rister/knekker, hydranter som spruter vann, benker, søppelkasser, postkasser, paller, containere, gjerder som brekker i planker, tønner (eksplosive), bensinpumper (eksplosive), trafikklysmaster. Parkerte biler langs veiene.
- **Bygningsskade**: `W.damageBuilding(b, amount, x, y)` reduserer `b.hp`. Lette bygninger (`T.weak`, skur) kollapser til ruin. Store bygninger får knuste vinduer og brann, og blir ruin bare ved hp ≤ 0 (da fjernes kollisjonskroppen ikke – bruk en lavere ruinkropp om ønskelig).
- **Trafikk**: omgivende trafikk som spawnes og fjernes rundt spilleren (~20–30 biler innen 150 m), følger lyskryss, tuter når den blokkeres, og reagerer på krasj (stopper, svinger unna).
- Spillerens bil: `veh.ctrl` settes av kjernen. Spillerens bil eksploderer → `W.playerDown('eksplosjon')`.

### Agent LIV (`people.js`) leverer
- `W.spawnPerson(x,y,opts)` → person `{kind:'person', body (sirkel r≈0,3 m), x,y,a, hp, player, name, age, home, work, money, needs:{sult,energi,sosialt,moro}, state, ctrl:{mx,my,run}, hurt(amount,info), injured}`. `opts.player=true` gir spillerkontroll (gange/løping med `ctrl`, eget utseende og kollisjon).
- **Innbyggere**: tildeles hjem (`b.res`) og jobb (`b.work`). Dagsrytme etter `W.clock`: sove, pendle (gå, eller kjøre egen bil hvis `W.spawnVehicle` finnes), jobbe (`W.econ.work`), handle mat (`W.econ.buy`), spise på kafé, møte venner i parken, lufte hund og gå hjem. Folk går **på fortauet** og venter på grønn mann ved kryssinger.
  Simuler detaljert innen ~120 m fra spilleren (~60–90 kropper). Lenger unna oppdateres folk som abstrakte tilstander uten fysikkropp, og de materialiseres eller dematerialiseres ved dører eller fortausposisjoner nær spilleren.
- **Reaksjoner**: flykter fra eksplosjoner og brann, hopper unna biler som kjører mot dem (hvis de rekker det), roper (`W.sfx.play('scream')`), samles og ser på ulykker på trygg avstand, ringer etter hjelp (`W.event('help',…)`), og løper fra en spiller som kjører vilt.
  Påkjørt → `injured` (ligger nede, ingen blod) → `W.event('injured',…)`. Ambulansen (økonomimodulen) henter dem med `person.pickup()`, eller så reiser de seg selv etter en stund hvis skaden er lett.
- **Spillerens gange**: blir spilleren påkjørt hardt → `W.playerDown('påkjørt')`.
- **Dyr** (`W.animals`): hunder (med eier i bånd eller løse, som bjeffer på biler og jager katter), katter, fugleflokker (`W.propSpots` type `fugler`) som letter ved lyd eller hendelser og lander igjen, kyr på gården, elg i skogen som av og til krysser veien. Hver art med egen enkel atferd og animasjon.
- Tegning: ovenfra med 2–3 frames ganganimasjon (skuldre/armer/ben), skygge, fargede klær, liggende skadde. Fugler tegnes i `drawHigh`.
- Lyder via `W.sfx.play(...)`.

### Agent ØKONOMI (`economy.js`) leverer
- `W.econ = { buy(building, item, qty, buyer)→{ok,price}, work(building, person, hours)→lønn, price(building,item), stock(building,item), buildingInfo(b)→[linjer], jobs:[], stats }`
- **Produksjonskjeder** (varer: `korn, mat, malm, stål, varer, drivstoff, strøm`):
  gard → korn → matfabrikk → mat → butikk/kafé ; gruve → malm → stålverk (+strøm) → stål → fabrikk → varer → varehus/butikk ;
  raffineri → drivstoff → bensinstasjon/kraftverk ; kraftverk → strøm (nett til bygninger: `b.power=true/false`; ødelagt kraftverk gir strømbrudd og mørke vinduer).
  Produksjon trenger arbeidere på jobb (fra people-modulen, eller en fallback-antakelse), innsatsvarer og strøm. Lager har kapasitet, og priser svinger med tilbud og etterspørsel.
- **Logistikk**: ordre opprettes når et lager er lavt hos en mottaker og høyt hos en leverandør. Lastebiler (fra lageret, `W.spawnVehicle('lastebil'|'tankbil', …, {ai:true, cargo})`) kjører med `veh.goTo` til leverandørens `dock`, laster (tidsbruk), kjører til mottakerens `dock` og losser.
  Ødelagt lastebil → varene går tapt og ordren må gjøres på nytt. Maks ~8–12 samtidige lastebiler.
- **Spilleroppdrag**: en oppdragstavle (HUD-knapp «Oppdrag») med leveranser («Hent 20 stål ved Stålverket → Fabrikken, 480 kr»), taxi-turer (plukk opp en ventende person og kjør vedkommende til målet) og nødoppdrag (kjør skadd person til sykehuset med en ambulanse).
  Markører på minikartet (`W.markers`) og en pil eller sirkel i verden (`drawHigh`). Last tar plass i bilen og påvirker vekten (`veh.cargo`). Skader på lasten ved krasj trekker fra betalingen.
- **Drivstoff**: `veh.fuel` brukes etter gass og fart (kjøretøymodulen kan lese `veh.fuel<=0` og kutte motoren). Kjør inn på en bensinstasjon og stopp ved en pumpe for å fylle (betal etter stasjonens pris; stasjonens lager trekkes).
- **Nødetater**: på `injured` eller `help` sendes en ambulanse fra sykehuset (med sirene og blålys via `W.light`) som henter personen og kjører tilbake. På brann sendes en brannbil som slukker (`W.extinguish`).
  Politiet: et ettersøkt-nivå (1–5 stjerner) øker ved at spilleren skader folk, eksploderer ting, kjører på politiet eller stjeler biler foran vitner. Politibiler jakter og prøver å stenge spilleren inne.
  Står spilleren stille ved politiet i 3 s, blir han «arrestert»: bot og ettersøkt-nivået nullstilles. Nivået synker over tid uten vitner.
- **UI** (`drawScreen` + `tap`): pengeflyt, oppdragsliste, ettersøkt-stjerner, en lett byrapport (knapp «By»: lager, priser, strøm, arbeidsledighet, varer i transport) og infopanel for valgt bygning (`buildingInfo`).
  Hold HUD-en kompakt og plasser knappene slik at de ikke kolliderer med berøringskontrollene nederst (se `W.ctrlRects()`) eller minikartet øverst til høyre (ca. 130×130 px under lydknappen).

## Kvalitetskrav
- Det skal **føles bra**: tydelig respons, lyd på alt, rister ved krasj, små pauser (hitstop) ved store smell, men ikke overdrevet.
- Robust: ingen exceptions. Sjekk at listene ikke vokser uendelig, og at modulen tåler at andre moduler mangler.
- Skriv en kort sluttrapport i `notes/<modul>-rapport.md`: hva som er laget, hvilke API-er som tilbys og brukes, kjente svakheter, og forslag til integrasjon.
