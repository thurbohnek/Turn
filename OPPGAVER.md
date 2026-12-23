# Oppgaveliste – Sving: gatekamp

Swarm-arbeid etter SPEC-RACE.md. Lederen (Claude) oppdaterer lista og følger opp agentene.
Statusmerker: ✅ ferdig · 🔧 pågår · ⏳ venter · ❌ blokkert. Detaljer per agent: `notes/status-<agent>.md`, API-avtaler: `notes/race-api.md`.

Sist oppdatert: 23.12.2026 12:00

## 0. Grunnlag (leder)
- ✅ Hente tilbake Sving-koden fra den publiserte artefakten
- ✅ Opprette repo-struktur (`src/`, `build.py`, `tools/test.py`, CLAUDE.md, SPEC-RACE.md)
- ✅ Lisens (alle rettigheter forbeholdt, Studio.grane)
- 🔧 Følge opp agentene og committe mellomstand når et helbygg går uten konsollfeil

## 1. BIL – `src/vehicles.js`, `src/racers.js` ✅
- ✅ Racingfysikk: nitro, slipstrøm, turbo, gir/turtall, drift, avtrekk
- ✅ Hopp og ramper (`veh.z`/`vz`, landing)
- ✅ Bilutvalg `W.CARS` (8 fiktive biler) og oppgraderinger nivå 0–3
- ✅ AI-førere: ideallinje, fartsprofil, nitro, forbikjøring, near_miss/overtake
- ✅ Sperringer, kjegler, ramper som rekvisitter
- ✅ AI-rundetest: 8 AI-biler fullfører alle baner uten konsollfeil
- ✅ Bremsehjelp for tommelstyring
- ✅ Rapport (`notes/bil-rapport.md`)
- ⏳ Mål Trofast på nytt · Hammer bør få annen AI-personlighet · finn årsak til biler med 0 i helse ved start på Stålverksløkka · la spilleren ruse motoren under nedtellingen

## 2. LYD – `src/audio.js` ✅
- ✅ Motorsyntese for 6 motortyper (v8, i4turbo, boxer, v12, diesel, rotary)
- ✅ Turbo, blow-off, eksossmell, begrenser og nitro
- ✅ Krasj per materiale, dekk, vind og grus
- ✅ Prosedyrisk musikk (6 temaer) og buss-miks med limiter
- ✅ Helbygg-test sammen med race.js (0,2 ms/bilde median, ingen klipping)
- ✅ Lyttebenk (`python3 tools/build_lydbenk.py` → `out/lydbenk.html`)
- ✅ Rapport (`notes/lyd-rapport.md`)
- ⏳ Finjustering på gehør (lederen/Ørjan) · lydkvalitet koblet til `W.render.quality`

## 3. GRAFIKK – `src/fx.js`, `src/render.js` ✅
- ✅ Sol (`W.sun`) og skyggelag fra bygninger, biler, trær og rekvisitter
- ✅ Bloom, lens flare, WebGL-etterbehandling (fargegradering, CA, fartsuskarphet) med automatisk kvalitet
- ✅ Effekter: dekkrøyk, nitroflammer, eksossmell, fyrverkeri, konfetti, fartslinjer, grus, kjegler
- ✅ Finpuss av dag, skumring og natt; integrasjon med BIL (`veh.z`, `nitroOn`, `W.carShadowsDrawn`)
- ✅ Kvalitetsnivåer høy/medium/lav/auto (`W.render.setQuality`)
- ✅ Rapport (`notes/grafikk-rapport.md`)
- ⏳ fps-måling på stille maskin og ekte mobil (ikke bekreftet ≥55 fps i løpsbygget ennå)

## 4. LØP – `src/core.js`, `src/race.js` ✅
- ✅ 8 baner på bykartet, løpslogikk, karriere, garasje, menyer, HUD og pall (første versjon)
- ✅ Kameraregissør `W.camDirector`, nitro-input og løpskontroller
- ✅ Bygg og test i headless: alle 5 løpstyper, karriereflyt, lagring, stående/liggende skjerm
- ✅ Rapport (`notes/lop-rapport.md`)
- ⏳ Kalibrere medaljetider mot menneskelig kjøring · AI bruker snarvei · reprise · biler oppå pallen

## 5. Integrasjon og kvalitet (leder)
- ✅ Helbygg `python3 build.py` uten konsollfeil
- ✅ YTELSE: dag 56–60 fps (auto/medium/lav), natt ~50 (auto/lav), 38 (medium) – lederens egen måling 04:35
- ⏳ Natt på medium (lyskart ~7 ms, bloom ~4 ms) · lydens CPU-bruk (romklang/kompressorer)
- ✅ Uavhengig kritisk spilltest (QA) – se notes/qa-rapport.md (5 × P1, ~10 × P2)
- ✅ Fiksrunde: FIKS-LØP, FIKS-BIL, FIKS-LYD – alle P1 og P2 fra QA rettet, «mer fart» (×1,4 toppfart), Elvekaia
- ✅ fps målt 05:41 (ledig maskin): dag og natt ~60 fps på medium og lav
- ✅ QA-2 (notes/qa2-rapport.md): de fleste P1/P2 rettet; nye: nitro stammer, Bolt vinner alt, farten syns ikke, banene holder farten nede
- ✅ Fiksrunde 2 (fartsfølelse): FIKS2-BIL, FIKS2-LØP, FIKS2-FX (notes/fiks2-*-rapport.md)
- ✅ YTELSE-2 (notes/ytelse2-rapport.md) + mindre utzoom: 54–59 fps dag; storby natt ~40 i headless gjenstår
- ✅ QA-3 (notes/qa3-rapport.md): raskt i tall, men lite synlig/hørbar fart; P1 sprintvegg etter mål; Bolt vinner fortsatt; liten bil; motor for svak i miksen
- ✅ Fiksrunde 3 (notes/fiks3-*-rapport.md): sprintvegg borte, Bolt vinner ikke alt, større bil, motorlyd foran, fartsrus på lav
- ✅ Ørjans tilbakemelding 23.12: vindsus av, striper/blur av, følgekamera + ratt (KAMERA), mer respons i gass/styring (RESPONS)
- ⏳ Åpent: ramper i kurve (Villa/Stål), B-bilene ikke raskere enn Spire for AI, nattfps 44–52 i headless, FX bruker ikke veh.pitch/roll/slipFx ennå, tidskjøringsrekorder må kalibreres
- ⏳ Publisere spillbar versjon (artefakt og/eller GitHub Pages)
- ⏳ Logg i CHANGES-CLAUDE.md
