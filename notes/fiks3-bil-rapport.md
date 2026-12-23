# FIKS3-BIL – rapport (vehicles.js + racers.js), runde 6

## Oppsett
- **Testbygg:** `tools/fiks3bil_build.sh ut.html [orig|snap|latest]`.
  - Bygget bruker mine filer pluss de andres filer fra et øyeblikksbilde.
  - Med `BASE=1` brukes mine originale filer. Det er «før»-bygget, `out/fiks3bil_base2.html`.
- **Sluttbygg:** `out/fiks3_bil.html`, med alle agentenes nyeste filer.
- **Konsollfeil:** ingen fra spillet. Den eneste meldingen er den blokkerte Google-fonten.
- **Nye verktøy:**
  - `t_fiks3bil_field.py`: mange hurtigløp. Måler vinnere, utspinn, resets med årsak, AI-mot-AI-krasj og fysikktid.
  - `t_fiks3bil_pace.py`: tempo og start per bil, kjørt alene.
  - `t_fiks3bil_launch.py`: start fra stående.
  - `t_fiks3bil_feel.py`: spillerens kjøring med bot og felt for fartsfølelse.

## 1. P2-A Bolt – hva fordelen var
Fordelen lå **ikke i rundetempoet**. Med utjevning var Bolt 3 % *tregere* enn Spire på flygende runde. Fordelen kom av tre ting:
- **Starten:** 0→100 m tok Spire 5,9 s, Bolt 4,5 s og Kaze 4,8 s. Firehjulstrekken ga 1,4 g, og forhjulstrekkeren mistet grepet.
- **Startplassen:** Bolt sto som nr. 2. Vinneren startet fra første rad i 25 av 27 løp.
- **Nesten ingen forbikjøringer:** AI-en fikk bare ca. 45 % av styreutslaget den ba om i fart, fordi `ct.steer` ble regnet mot `S.steer` mens bilen begrenses av `steerLim`. Den bar derfor ut i svingene, og forbikjøringene ble avbrutt.

**Endringer:**
- Bolt har fått mindre effekt og masse 1310 kg. Firehjulstrekken er bakvektet (0,4/0,6), og trekkraften er tak-begrenset (`lg` 0,85 g). Grepet er beholdt, så Bolt er god i svinger og svakere på rettstrekk.
- Under gass flyttes bare 60 % av vekta bakover (`W.accelWT`). Nedbremsing har fortsatt full vektoverføring.
- Forhjulstrekk får 10 % ekstra trekkgrep (`fwdT`).
- Spire har litt lavere effekt.
- Hammer og Sabel har fått litt mer grep og effekt.
- AI-en styrer nå mot det faktiske styretaket (`VK.steerMax`).
- **Utjevningen er av** (`W.aiEqualize` 0). LØP sprer feltet etter `W.carPace`, og utjevningen visket ut den spredningen, slik at bilen som var sterkest i AI-hender vant.
- `W.PACE` er målt på nytt. Tabellen står i race-api.md.

**Start til 100 m / 250 m nå:** Spire 5,1 / 8,4 s, Bolt 4,7 / 7,8 s, Kaze 4,8 / 8,1 s.

**Forbikjøring:**
- AI-en trekker ikke ut hvis det står en bil i filen den skal over i.
- Slipstrømmen henger igjen mens den kjører forbi.
- Forbikjøringsforsøket varer 3–5 s.

## Vinnerfordeling (hurtigløp, 9 baner × N, felt fra LØPs race.js, Spire nivå 0)
| | Knapp-bot (aggr 1,5), 27 løp | Pek-bot, 18 løp |
|---|---|---|
| Før, orig-filer, LØPs nye felt | Kaze 17, Trofast 10 | Kaze 18, Trofast 7, spiller 1, Spire 1 |
| Etter (v8/v7) | Kaze 14, Bolt 10, **spilleren 3** | Kaze 9, Bolt 8, spilleren 1 |

- **Feltet i C:** 2 × Kaze, 2 × Bolt og 1 × Spire. Hver bil vinner da omtrent 25 % per eksemplar, og det er jevnt.
- Målet om at ingen *modell* skal ha over 35 % kan ikke nås når to av fem AI-biler er av samme modell. Det avgjøres av hvordan LØP setter sammen feltet.
- **Snittplass for AI:** Kaze 2,9, Bolt 3,3, Spire 3,7.
- **Vinnerens startplass:** før var den 0–1 i 25 av 27 løp. Nå er den 0–1 i 19 av 27, og 2–5 i 8.

## Spilleren (middels bot) på pallen
- **Knapp-bot:** pall i 7 av 27 løp (26 %), med 3 seire. Før var det 4 av 27. Den er median ca. 5 % tregere enn tredjeplassen.
- **Pek-bot:** pall i 3–4 av 18 løp. Den krasjer selv mye: 3–4 bil-mot-bil-krasj per løp, mot 1,7 for knapp-boten.
- «Jevnlig pall» er bare **delvis nådd**.
- **Justeringsknapper:**
  - `W.rbSlow` (0,045) er hvor mye lederne bremses når spilleren er langt bak.
  - `W.aiBase` (0,965) er AI-ens grunntempo.
- Gummistrikken virker bare når spilleren er ≥ 15 m bak, og har full effekt fra 90 m.

## 2. B-klassen
Bakhjulsbilene var nesten ukjørbare for en bot, også med hjelpen på. Med Hammer i B tapte boten 40–100 % tid. Årsaken var at stabilitetshjelpen tillot opptil 0,6 rad/s ekstra giring på gass.

**Endringer:**
- Den ekstra giringen er begrenset (`W.stabDriftCap` 0,22).
- Bakdekket mister grepet mildere etter grensen når hjelpen er på (`W.stabCrCap`). Dette gjelder ikke i drift-løp.

**Resultat, Sentrum / Stål / Villa, knapp-bot alene:**
| Bil | Før | Etter |
|---|---|---|
| Hammer | 105 / 119 / 123 s | 80 / 93 / 89 s |
| Sabel | 105 / 130 / 132 s | 78 / 90 / 86 s |
| Spire (til sammenligning) | 79 / 86 / 85 s | |

Utspinn i Sabel gikk fra 7–8 per løp til 0.

**B-løp med Hammer (knapp-bot, 18 løp):**
- Feltet er blandet, slik LØP lager det.
- Vinnere: Bolt 7, Sabel 4, Kaze 4, Hammer 1, Spire 1 og spilleren 1.
- Spilleren kom på pallen i 2 av 18 løp.

**Merk:** i AI-hender er B-bilene på nivå 0 ikke raskere enn Spire på nivå 0 (PACE ≈ 1,0). Banene er grepbegrenset. Progresjonen mellom klassene bør vurderes. Det er ikke løst her.

## 3. AI-stabilitet (AI-utspinn og AI-tilbakestillinger per løp)
| | Utspinn | Reset |
|---|---|---|
| QA-3 / orig, pek, `t_qa3_speed` | 1,56 | 1,11 |
| **Etter, pek, `t_qa3_speed`** | **0,33** | **0,22** |
| Orig, knapp, field | 0,63 | 0,52 |
| **Etter, knapp, field** | **0,30–0,41** | **0,33–0,41** |
| Etter, pek, field | 0,9 | 0,33 |

**Utspinn:**
- Alle utspinnene som er igjen, skyldes treff.
- Pek-boten kjører inn i AI-bilene, og det er årsaken til tallet 0,9.

**Resets:**
- Resten av resetene er biler som er dyttet inn i bygninger eller vegger. Det er race.js' regel om at en bil som står fast i 2,2 s, settes tilbake.
- Det er en del resets ved sprintmålet på Fem broer, som FIKS3-LØP har bygd om.

**Målet under 0,3 per løp er nådd med `t_qa3_speed`.** I felttesten ligger det rett over.

**Tiltak:**
- AI-en styrer mot det faktiske styretaket.
- En lett vinkelretting for AI-en hindrer at den «krabber» ut av svingene. Før kuttet antispinnen drivkraften i 4–8° sladd.
- Ideallinja holder avstand til lyktestolper og trær. Rekvisitter som står inne i kjørebanen, fjernes under løpet.
- Ramper i kurve kjøres rundt, og fartsprofilen bremser før ramper som skal hoppes.
  - Før gikk Villa med Hammer nivå 3 fra 37 til 49 s per runde, med 26 krasj, fordi motoren ble ødelagt.
  - Falk på Sentrum gikk fra 47 til 32 s per runde etter tiltakene.

## Elvekaia-køen (lederens punkt)
- Når to biler ligger side om side inn mot en krapp sving eller bremsesone, gir den som ligger bak seg. Den slipper 4 % fart og holder sin side, i stedet for at begge klemmer seg inn mot apex.
- I 4 sporede Elvekaia-løp var det **0 alvorlige AI-mot-AI-krasj i hårnålen**. De som er igjen, er boten som kjører inn bakfra.

## 4. Fartsfølelse (nye felt, se race-api.md)
- **Felt for FX og render:**
  - `veh.loadF` og `veh.loadL`: vektoverføring.
  - `veh.pitch` og `veh.roll`: fjærende karosseri. Nesa går ca. 0,05 rad ned ved nedbremsing og opp ca. 0,08 rad ved nitro, med lett etterslag.
  - `veh.slipFx`: glattet sladd og hjulspinn.
  - `veh.boostKick`: 1 → 0 på 0,6 s.
  - `veh.exitK`: hvor mye hekken slipper ut av svingen.
- **Nitrostart:** et ekstra spark på 4,5 m/s² som faller av over ca. 0,6 s (`W.nitroKick`), og nesa løftes.
- **Hekkskrens ut av svinger:** bakgrepet slipper opptil 5 % ved full gass og stor sidekraft (`W.exitSlide`). Det er mindre for forhjulstrekk, og stabilitetshjelpen fanger det.
  - Første versjon (10 %) gjorde kjøringen vanskeligere, så den er dempet.
  - Med Spire og bot er rundetidene nå uendret: 78,2 mot 78,1 s og 85,2 mot 84,5 s, uten utspinn.
- **Ikke gjort:** FX/render må selv tegne `pitch`/`roll` og bruke `slipFx`/`boostKick`. Jeg har ikke laget skjermbilder av dette.

## Ytelse
Fysikktid med 6 biler per steg:

| | vehicles.js | racers.js | Sum |
|---|---|---|---|
| Før | 0,168 ms | 0,122 ms | 0,29 ms |
| Etter | 0,171 ms | 0,147 ms | 0,32 ms |

Det er +0,03 ms per steg. Linjebygget med rekvisittsjekk kjøres én gang per bane.

## Nitro (QA-3 P3)
- Under 40 % tank må knappen holdes i 0,3 s før nitroen tenner.
- Ved hamring med tank over 40 % kommer det fortsatt en kort tenning per trykk, og det er ment slik.

## Åpne punkter
1. Pallandelen for en middels bot er 26 % med knapp-bot og lavere med pek-bot. Om det er riktig nivå for mennesker, må testes med folk. Knappene er `W.rbSlow` og `W.aiBase`.
2. Grensen på 35 % per modell styres av feltsammensetningen hos LØP (2 Kaze + 2 Bolt). Per bil er fordelingen jevn.
3. **Ramper i kurve (LØP):** de bør flyttes til rette strekk, ellers hopper verken AI eller spiller trygt der. Gjelder blant annet Villa (695,588) og Stål.
4. Progresjonen mellom klassene: B-bilene på nivå 0 er ikke raskere enn Spire på nivå 0 i AI-hender.
5. Resets når en bil blir dyttet inn i en bygning, kommer fra race.js' 2,2 s-regel. Min egen ryggelogikk kunne kommet tidligere.
6. FX/render må ta i bruk `pitch`, `roll`, `slipFx` og `boostKick`.
7. Jeg har ikke oppdatert `CHANGES-CLAUDE.md`. Det er lederens jobb.
