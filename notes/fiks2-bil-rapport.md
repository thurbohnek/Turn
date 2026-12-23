# FIKS2-BIL – rapport (vehicles.js + racers.js), runde 5

Testbygg `out/fiks2_bil.html` (`tools/fiks2bil_build.sh`: mine filer + siste fungerende versjon av de andres). Originalene ligger i `out/fiks2bil_orig/`. Ingen konsollfeil i noen kjøring; den eneste meldingen er Google-fonten, som test.py blokkerer.

## P1-A Nitro stammer – rettet
- `nitroUpdate` har nå hysterese. Når tanken går tom, låses nitroen (`racer.nitroLock`). Den låses opp først når tanken er ≥ 25 % (`W.nitroRearm`) **og** knappen er sluppet og trykket på nytt. `nitro_on` sendes bare ved ekte start.
- `tools/t_fiks2bil_nitro.py`:
  - Holdt inne i 20 s med tom tank: **1** `nitro_on` (før 2,4 per sekund, 281 i ett løp).
  - Trykk på nytt ved 12–14 % starter ikke nitroen. Trykk ved 29 % starter den.
  - AI bruker nitro 1–3 ganger per 30 s.

## Fart – den egentlige bremsen var girkassa
- **Funn:** momenttaket per gir (`Fcap`) bandt nesten alltid. Derfor betydde effekt, nitro og AI-utjevning (`powerMul`) nesten ingenting:
  - Falk (530 kW) var bare 6 % raskere enn Spire på en runde.
  - Nitro ga 0,07 s på 60→150 km/t.
  - Slipstrøm senket bare luftmotstanden, og den er ca. 9 % av kraften ved 145 km/t, så det ga nesten ingenting.
  - 145 km/t-taket kom fra banene og denne girkassa, ikke fra luftmotstanden. Spires teoretiske toppfart er 282 km/t.
- **Fiks:**
  - Bilene er nå effektbegrenset over 80 % av hvert girs toppfart (`W.SPEEDK.tqX`).
  - Momenttaket skaleres med nitro, turbotrykk, skade og `powerMul`.
  - Nitro gir i tillegg et direkte dytt på 2,6 m/s² (`W.nitroPush`).
  - Slipstrøm gir et dytt på 1,8 m/s² (`W.draftPush`) og 8 % høyere fartstak.
- **Målt** (`tools/t_fiks2bil_straight.py`, Spire, 723 m rett på Elvekaia, fra 60 km/t):

| | 60→150 | 60→200 | km/t etter 250 m | km/t etter 500 m |
|---|---|---|---|---|
| Før | 7,3 s | 11,95 s | 166 | 212 |
| Nå | 4,1 s | 5,8 s | 226 | 257 |
| Nå med nitro | 3,2 s | 4,75 s | 240 | 267 |
| Nå med slipstrøm | 3,2 s | 4,6 s | 238 | 282 |

  Før ga nitro +0 km/t og slipstrøm +3 km/t etter 250 m.
- På banene (pek-bot, `t_qa2_speed`, sammen med FIKS2-LØPs nye baner) er toppfarten 200–245 km/t, og man er over 150 km/t i 24–53 % av tida.

## AI-stabilitet (nødvendig med de nye banene og mer moment)
- På FIKS2-LØPs nye baner spant bakhjulsbilene (Hammer, Sabel, Kaze) ut i 80 m-svingene. De ble satt tilbake 3–5 ganger per løp, også med den gamle fysikken.
- Tiltak:
  - Antispinn etter friksjonssirkelen.
  - AI-en bremser etter faktisk fart når bilen sladder (før sluttet den å bremse).
  - Den planlegger med 72 % bremseevne (`W.aiBrakeK`).
  - AI-racere får stabilitetshjelp (`veh.aiStab=false` slår den av).
- Resultat: 0 tilbakestillinger, og alle bilene er innenfor ±2 % av hverandre på Villa og Sentrum.

## P1-B / P2-7 Feltbalanse
- **Årsak:**
  1. Bolts fordel ligger i grep og firehjulstrekk. Utjevningen virket bare på motorkraften, og momenttaket kuttet den bort. Bolt vant derfor med 72 % kraft.
  2. race.js' rotasjon ga to Bolter når Trofast ble hoppet over. FIKS2-LØP har rettet det, og Bolt er tatt ut av C-løp 1–2.
  3. Bolt startet som nr. 2 i rutenettet og fikk fri bane foran seg.
  4. Gummistrikken bremset lederen med opptil −14 % kraft, slik at en spiller bakfra lett tok igjen alle unntatt Bolt.
- **Fiks:**
  - `W.PACE` er en målt tempotabell: samme AI-fører kjørte alene, flygende runde på 4 baner, med nivå 0 og nivå 3 (`tools/t_fiks2bil_pace.py`).
  - `W.carPace(id, up)` gir tempoet for en bil med oppgraderinger.
  - Utjevningen virker på fartsmål, grep (`veh.gripMul`) og motor (`W.aiEqualize`=1).
  - I bremsesoner starter AI-en ingen forbikjøring og holder lengre avstand (se lederens punkt 2).
  - `aiBase` er hevet fra 0,97 til 1,0, og gummistrikken bremser lederne mindre.
- **Målt tempo** (rundetid relativt Spire nivå 0):

| | Spire | Bolt | Hammer | Kaze | Sabel | Nordlys | Falk | Trofast |
|---|---|---|---|---|---|---|---|---|
| Nivå 0 | 1,0 | 0,974 | 1,013 | 1,011 | 1,02 | 0,961 | 0,885 | 1,211 |
| Nivå 3 | 0,913 | 0,887 | 0,929 | 0,931 | 0,934 | 0,864 | 0,762 | 1,08 |

  Bolt er satt til 0,955 i tabellen, fordi den i tillegg vinner starten.
- **Karriereløp 1 (Elvekaia, 2 runder, Spire uten oppgraderinger, pek-bot), 12 løp** (`tools/t_fiks2bil_field.py`):
  - Spilleren ble 1. åtte ganger og 2. fire ganger før gummistrikken ble endret. Det var for lett.
  - Etter endringen: **spilleren 1. ×5, 2. ×6, 4. ×1. Pall i 11 av 12 løp.** Vinnere: Kaze 7, spilleren 5.
- **Hurtigløp på 5 andre baner (med Bolt i feltet):**

| | Bolt vant | Kaze vant | Margin til 2. plass |
|---|---|---|---|
| Før | 13 av 13 | – | 7–14 s |
| Nå | 3 av 5 | 2 av 5 | 0,1–2,5 s |

- **Forbehold:**
  - Pek-boten er en svak målestokk på de lange, raske banene. På Villa, Stål og Storby er den 15–30 % tregere enn AI-en og ble sist der. På Elvekaia og Sentrum er den på nivå med AI-en.
  - Om feltet er for sterkt for en ekte middels spiller på de raske banene, må det testes med folk. Justeringsknappene er `W.aiBase`, `W.rbSlow` og `W.aiEqualize`.
- **AI-krasj bil mot bil i de første 15 s på Elvekaia:** 0,7 → 0,2–0,3 per løp (bare AI mot AI).

## P2 Krasjmaterialer
- **Årsak:** sperringene ble funnet riktig (`userData.bk`). Men:
  1. 75 % av «metal» kom fra lyktestolper, skilt og signaler som AI-en og boten kjørte ned (`breakStatic`). Det er riktig materiale.
  2. Løse dekk (45 kg) sendte bare `play('dekk')`, aldri `crash`. Krasjterskelen deles på bilens masse, så de nådde den aldri.
  3. Dekkveggene var få før FIKS2-LØP la dem i alle svinger.
- **Fiks:** løse dekk sender `crash(...,'dekk')`, og ukjent materiale gir `betong` i stedet for `metal`.
- **Fordeling i 6 løp** (`tools/t_fiks2bil_mat.py`): metal 44 % (før 58 %), **dekk 27 %** (før 0), bil 14 %, tre 7 %, gjerde 4 %, betong 4 %.
  - Den ene `undefined` kommer fra testskriptets eget kall, ikke fra spillet.

## Gress (lederens punkt 1)
- `surfUpdate` bruker `W.offRoad(x,y)` (hvert 3. bilde per bil): grep 0,72 og rullemotstand 4,5 utenfor byen og banen.

## Ytelse
- JS-kost for BILs deler med 8 biler: 0,74 ms per steg (originalen 0,78).
- fps i sanntid med 8 biler:

| Bane | Mitt bygg | Med originale BIL-filer |
|---|---|---|
| Sentrum dag | 54,4 | 54,2 |
| Stål dag | 59 | 57,3 |
| Storby natt | 50,6 | 51,6 |

- **≥ 55 fps er ikke nådd på Sentrum og Storby natt**, men det samme gjelder med de originale BIL-filene. Underskuddet kommer altså ikke fra mine filer, men trolig fra det nye kartet og effektene. Lederen bør måle på nytt med alt samlet.

## Til andre
- **FIKS2-LØP:**
  - Stokk gjerne startplassene i hurtigløp (Bolt står alltid som nr. 2).
  - `W.carPace` er bedre enn `perfIdx` til trimming.
  - Ramper på Elvekaia: biler i lufta kolliderer med lyktestolper og trær (2D-fysikk) og mister fart.
- **destruction.js (lederen):** biler i lufta over elva kan få vanndemping. Det er ikke verifisert, bare mistenkt.
- **Verktøy:** `tools/t_fiks2bil_{nitro,straight,pace,field,mat,smoke,fps}.py` og `tools/fiks2bil_build.sh`.
