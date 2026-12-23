# BIL – rapport (vehicles.js + racers.js)

## Hva som er laget
**vehicles.js (racingfysikk, beholdt bymodusen)**
- `spawnVehicle` tar egen spec (`opts.spec`) → racerbiler med `style:'race'`. Nye felt: `rpm/rpmAbs/gear/throttle/brake/slip/wheelspin/load/boost/nitro/nitroOn/draft/z/vz/air/onRamp/drift/kmh/surface/surfaceGrip`.
- Drivlinje: momentbegrenset avtrekk per gir (`tq`) → ekte hjulspinn med røyk på bakhjulstrekkere, turbo med trykk og turbohull, girskift-hendelser, begrenser, smell ved gass-slipp, nitro (+42–81 % effekt, høyere toppfart), slipstrøm (−45 % luftmotstand).
- Dekk: drift-parameter (`driftC`) gir bakenden som slipper kontrollert, mykere effektoverstyring, håndbrekk-grep per bil, downforce på superbilen. Styregrensen er løsnet for racere og åpner for motstyring i sladd. Stabilitetshjelp tillater mer sladd under gass på drift-biler.
- Hopp: ramper i `W.track.ramps` gir z/vz, luftfart uten grep, landingsstøt (`land`, rist, støv, liten skade ved hard landing), tegning med skala, skygge og knusing ved landing.
- Skade tilpasset racing: `dmgMul` (0,55), myke dekkstabler (`soft`), motor aldri under 35 % før hp = 0, ingen «kom deg ut»-toast/playerDown for racere, `wrecked`-hendelse.
- Tegning: 8 karosseriformer (hatch, muskel, rally, superbil, drift, GT, wankel, pickup) med lakk-gradient, striper (dobbel, bred, side, rally, flamme), spoilere/vinger, lykter, speil, eksospotter, startnummer, lysramme (rally), lasteplan (pickup). Bulker og skade som før. Skygger etter `W.sun` (av når GRAFIKK tegner dem).
- Trafikk og parkerte biler av med `W.trafficOff`.

**racers.js (nytt)**
- `W.CARS` (8 biler, se race-api.md), `W.UPGRADES` (6 typer × nivå 0–3), `W.carSpec`, `W.carStats`, `W.drawCarPreview`.
- `W.spawnRacer` med navn, nummer, ferdighet og personlighet (aggressiv, forsiktig, driftkonge, balansert).
- Ideallinje: oppsampling til 2 m, minimum-krumning (ut–inn–ut) innenfor banebredden, krumning og fartsprofil per bil med bremsing bakover.
- AI: Stanley-styring med foroverkobling og girdemping, fartsprofil × ferdighet, gassregulering etter friksjonssirkelen, antispinn, motstyring, forbikjøring på innsiden, blokkering, sidevis avstand, kjøring på rekke i krappe svinger, nitro på langsider, feil (sen brems, bred linje, gass-slipp), lett gummistrikk, rygging når den sitter fast, auto-reset (utenfor banen, elva, vrak), spøkelsesmodus 2 s etter reset.
- Spiller: nitro (W.input.nitro/Shift/N), **bremsehjelp** for pek-og-kjør, near_miss, kjegle-hendelse.
- Baneelementer fra `W.track`: betongsperringer, dekkvegger, gjerder (statisk), kjegler/dekk/betongblokker/tønner/høyballer (løse), ramper. Skyggekastere hos GRAFIKK.

## Målinger (headless, `tools/t_bil_phys.py`, fast grep)
| Bil | 0–100 km/t | 100–0 m | sidegrep* | toppfart (70 s) |
|---|---|---|---|---|
| Spire GTi | 7,9 s | 34 m | 1,1 g | 216 |
| Bolt R4 | 4,0 s | 32 m | | 223 |
| Hammer V8 | 5,4 s | 36 m | 1,1 g | 247 |
| Kaze RX | 5,6 s | 34 m | | 204 |
| Sabel S15 | 5,4 s | 35 m | | 212 |
| Nordlys GT8 | 5,0 s | 33 m | | 250 |
| Falk V12 | 3,1 s | 30 m | 1,3 g | 276 |
| Trofast | 7,0 s (før effekten ble satt ned; ikke målt etterpå) | 42 m | | 167 (før nedjustering) |
*Sidegrep målt uten styregrense (AI); for spilleren er grensen nå løsnet tilsvarende.

**Hopp** (rampe 6 m / 1,1 m): 12 m/s → 0,95 s luft, 20 m/s → 1,1 s, 30 m/s → 1,4 s; landing 6–8 m/s ned.

**AI-rundetider**, BILs testbane 1130 m, 8 biler samtidig (`tools/t_bil_ai.py`): Falk 50,6–52,3 s · Nordlys 54–55 · Bolt 55 · Kaze 57 · Spire 57 · Sabel 63 · Trofast 71 · Hammer fullfører, men tregest (driftkonge-stil). Få gjenoppstarter.
**Integrasjon med race.js** (`tools/t_bil_full.py`, alle 7 baner, 2 runder, 8 AI-biler): alle løp ender i `done`. Nesten alle fullfører; 0–2 reset per bil.
**Pek-og-kjør** (simulert tommel som alltid peker framover på linja, full gass, `tools/t_bil_pek.py`): med bremsehjelp kjører Spire 52 s og Kaze 51 s uten treff. Falk 46 s. Bakhjulstrekkere med mye kraft trenger antispinn (assist på) for tommel i bånn.
**Ytelse**: JS per bilde med 8 biler ≈ 7 ms totalt (oppdatering 3,6 ms inkl. Planck, tegning 3,2 ms). BILs andel ≈ 0,8 ms tegning + 1,4 ms oppdatering/fysikk. Bilder per sekund i headless er begrenset av maskinen (2 kjerner, 4 agenter): den urørte byversjonen målte 25 fps i samme miljø, så ≥ 55 fps kan ikke bekreftes her.
Ingen konsollfeil fra BIL (eneste feil i alle kjøringer er blokkert Google Fonts).

## Kjente svakheter / forslag
- Hammer (tung muskelbil) med driftkonge-stil er tregest blant AI; LØP kan gi den `balansert`/`aggressiv`.
- 90°-kryss med sperringer er trange; ideallinja holder 1,9 m klaring, så hjørneradius blir ~11 m (≈ 10–11 m/s). Baner med avskårne hjørner eller kurver gir høyere fart.
- På Stålverksløkka skjedde én gang en startkrasj der to biler ble stående med hp 0; det er nå lagt inn et sikkerhetsnett (reset etter 9 s), men årsaken (trolig eksplosive tønner nær starten) er ikke bekreftet.
- `W.input.locked` under nedtelling: hvis LØP lar gassen gå igjennom mens `veh.hold=true`, kan spilleren turtallsbrøle på startstreken (BIL holder bilen i ro).
- Lederen bør logge i CHANGES-CLAUDE.md (BIL redigerer ikke den fila).
- Testverktøy: `tools/bil_help.js`, `t_bil_phys.py`, `t_bil_ai.py`, `t_bil_pek.py`, `t_bil_full.py`, `t_bil_hopp.py`, `t_bil_look.py`, `t_bil_perf.py`, `t_bil_fps.py`. Skjermbilder i `shots/bil_*.png`.
