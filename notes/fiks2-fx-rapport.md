# FIKS2-FX – rapport (fx.js, render.js, audio.js)

Mål: Ørjan sier «Går alt for tregt… Mer fart». QA-2 fant at bildet ikke viser farten (fartslinjer ≤16 % synlighet fra skjermsenteret, risting 0,07) og at musikken ble dukket 39 % av løpstida. Bare `src/fx.js`, `src/render.js` og `src/audio.js` er endret (+ én knapp i `tools/build_lydbenk.py` og nye testverktøy). Ingen commit.

## 1. Synlig fart (render.js, ny del «FARTSFØLELSE»)
Alt følger **bilens bevegelse**, ikke skjermsenteret. De gamle radielle fartslinjene er fjernet. `W.fx.speedLines(k)` fra kameraregissøren virker fortsatt som et løft.
- **Bakkestriper**: 40/60/80 verdensfaste punkter (lav/medium/høy) på midtstripa, kantlinjene, kantsteinen, sperringene i nærheten (betong rød/hvit, dekk svart, gjerde grått) og asfaltflekker. De tegnes som streker langs farten, med lengde = fart × 0,09–0,22 s (≈40–60 px ved 150 km/t). De starter ved ~70 km/t og er fulle ved ~150 km/t. Rundt bilen er det et fritt felt.
- **Utsmurt veimerking**: midtstripa blir en sammenhengende gul strek, og kantlinjene og kantsteinen får lyse striper i fart. Det ser ut som bevegelsesuskarphet, og det viser samtidig hvor banen går (også rundt neste sving).
- **Vindlinjer**: 14/22/30 lange streker parallelt med farten, som farer bakover forbi bilen. De er tettest mot kantene, har en fri korridor rundt bilen og en mørk kant, så de syns på både lys og mørk bakgrunn. De starter ved ~100 km/t. Ved nitro blir de blå og hvite, tykkere og flere.
- **Bilspor**: luftkjølvann (lys kile) og 1–2 «etterbilder» i bilens farge bak alle racere over ~65 km/t, svake gummistriper fra bakhjulene, og røde baklysstriper i mørket.
- **Varmeflimmer** bak eksosen ved gass eller nitro. På 'høy' med WebGL forvrenges bildet ekte i skyggeleggeren. På medium og lav brukes et billig bølgemønster (soft-light/overlay). Antall kilder: 1/2/3.
- **Vibrasjon**: høyfrekvent og liten, rett på `E.sx/E.sy`: ≈0,5 px ved 150 km/t, ≈1,5 px ved 215 km/t og +1,1 px med nitro. Det er bevisst ingen langsom gynging, så det skal ikke bli kvalmt. Haptikk på mobil: korte pulser under nitro og over ~190 km/t (`W.settings.vib===false` slår det av).
- **Nitro**: blå og hvit glød på alle fire skjermkanter, med flimmer, forhåndstegnet og tegnet 1:1 bare i kantbåndene. Den erstatter den gamle blå vignetten, som ikke syntes. I tillegg kommer lyse streker som løper langs kantene. Flammene i fx.js er ~1,7× lengre, har en ekstra bred ytre stråle, skaleres opp når kameraet zoomer ut i fart, og gir sterkere blått lys på bakken.
- **Radial uskarphet** ('høy') sentreres på bilen i stedet for skjermen (både 2D og WebGL).
- **fx.js**: over ~100 km/t blir det svake dekkspor når bilen glir sideveis i sving, og gnister fra understellet over ~165 km/t (mye mer med nitro).
- Brytere: `W.render.speedFx={on,ground,wind,trail,heat,vib,edge}` og `W.render.speedState()`.

**Før og etter** (Elvekaia, sanntid, pek-bot):
- `shots/fiks2_fx_sbs_p_fart.png`: stående, 150–160 km/t.
- `shots/fiks2_fx_sbs_p_nitro.png`: stående med nitro.
- `shots/fiks2_fx_sbs_l_nitro.png`: liggende med nitro.
- `shots/fiks2_fx_sbs_n_fart.png`: natt.
- Seriene ligger i `fiks2_fx_{for,etter}_{p,l,n}_NN.png`.

**Min egen vurdering av bildene:**
- Med nitro er forskjellen tydelig: blå kanter, blå og hvite linjer, lang flamme og kjølvann.
- I 150–160 km/t uten nitro er stillbildet bedre enn før (utsmurt midtstripe, striper på veien, kjølvann bak alle biler), men fortsatt ganske rolig. Mye av effekten ligger i bevegelsen: strekene farer bakover og bildet vibrerer. Det bør vurderes på en ekte mobil.
- Bilen er fortsatt liten (LØP-sak: zoom).

## 2. Lyd (audio.js)
- **Ducking**: krasjlyder dukker ikke lenger musikken av seg selv. Det skjer bare ved **spillerens egne** krasj over 9000 N·s og ved eksplosjoner nærmere enn 25 m. Dybden er 0,3–0,6, varigheten høyst 0,5 s, og det skjer høyst én gang per 2 s. Ingenting forlenger duckingen. Motorens ducking av musikken er redusert fra 0,22 til 0,10.
- **Miks**: musikken ×1,33 (+2,5 dB) og motoren ×0,89 (−1 dB), lagt oppå brukerens volum (`MIXK`).
- **Vind og veibrus**: vinden kommer tidligere og stiger bratt med farten (`(v/60)^1,7`, høyere filter). Veibruset er doblet og blir lysere med farten.
- **Doppler-sus**: når en racer passerer innen 10 m med mer enn 7 m/s relativ fart, spilles et bånd som glir fra høy til lav tone. Det skjer høyst én gang per bil per 1,2 s, og `overtake` gir ikke dobbel whoosh. `W.sfx.pass(x,y,rel)` og `play('pass')` finnes.
- **Nitro**: suboscillatoren er nesten doblet og følger turtallet, basshevingen (r1) stiger 6 dB, og motorvolumet +45 % mot +25 % før. Tenningen har fått et dypt drønn og et lengre brøl.

**Målt** med `tools/t_fiks2fx_audio.py` (Elvekaia, ett helt løp, nitro hvert 9. s, samme øyeblikksbilde av de andre modulene):

| | før | etter |
|---|---|---|
| musikk median (p10) | −23,3 dB (−33,6) | **−16,7 dB (−26,2)** |
| motor median | −17,4 dB | −16,8 dB |
| musikk − motor (median) | −4,9 dB | **+0,4 dB** |
| andel tid dukket (duck < 0,5) / duckT > 0 | 39 % / 35 % | **0 % / 3 %** |
| musikk ≤ −30 dB | 21 % | 5 % |
| verdensbussen 60–100 → 160+ km/t | +1,4 dB | **+2,5 dB** |
| motorbass < 150 Hz, med/uten nitro | +4,7 dB | **+8,3 dB** |
| Doppler-sus per løp | – | 2–5 |

- Musikken og motoren ligger nå omtrent likt. Vil man ha motoren foran, kan `MIXK.musikk` senkes til ~1,1.
- Lydbenken bygger og kjører (`python3 tools/build_lydbenk.py`, `t_lyd_benk.py` med 1100×900). Den har fått knappen «Forbikjøring (Doppler)».

## 3. Ytelse og feil
- **Ingen konsollfeil** fra spillet i noen kjøring, verken i øyeblikksbygget eller i fullt bygg fra `src/` (`out/fiks2fx_src.html`). Den eneste feilen er Google-fonten, som blokkeres.
- **JS-tid** for alle fartslagene (`RS.stats.spd`): typisk 0,15–0,5 ms per bilde i fart, og høyst ~1,7 ms.
- **fps-målet ≥55 er ikke bekreftet.** Maskinen hadde last 4–14 på 2 kjerner fra de andre agentenes Chrome gjennom hele økta. Alle fps-tall er derfor støy (13–55 fps både med og uten effektene).
  - Eneste kjøring med lav last: 54,9 fps på lav, med effektene på (`e4_p`). Før-bygget fikk 56,7 fps i en tilsvarende kjøring.
  - A/B av/på i samme løp (`t_fiks2fx_fps.py`) viser ingen målbar forskjell.
  - Rasterkostnaden (`t_fiks2fx_cost.py`, GAME.draw + flush) forsvant i støyen: medium ±0,1 ms, verste fall med alle lag maks ~1–4 ms med stor spredning.
  - Nitroglød og etterbilder er de dyreste lagene. Gløden er derfor forhåndstegnet og tegnes 1:1 i kantbåndene, og den gamle nitrovignetten er fjernet. Lav har færre streker og ett etterbilde.
  - **Bør måles på nytt på ledig maskin** med `t_fiks2fx_fps.py` (Q=medium/lav).

## 4. Til de andre
- **FIKS2-LØP (core.js)**:
  - Farts-trauma i `camDirector.update` (`E.trauma` til 0,32) er nå unødvendig. Vibrasjonen kommer fra render.js, og trauma kan beholdes for krasj og landing.
  - `W.fx.speedLines` kan beholdes.
  - Bilen er liten i fart (zoom), og navneskiltene dekker kjølvannet.
  - core.js var en kort stund ødelagt kl. 06:15: `W.groundHooks.push` ble kalt før `W.groundHooks=[]`. Det var rettet da jeg sjekket kl. 06:42.
- **FIKS2-BIL**: Doppler-suset og høyfartssporene leser bare `body.getLinearVelocity()`. Det trengs ingen nye felt.
- Avtalene står i `notes/race-api.md` under «FIKS2-FX».

## Verktøy
- `tools/fiks2fx_build.py` (SNAP=1: mine filer fra src og de andre fra et fungerende øyeblikksbilde i `out/fiks2fx/snap/`)
- `t_fiks2fx_shots.py` (skjermbildeserie; env TAG, TR, TIME, NITRO, N)
- `t_fiks2fx_fps.py` (A/B av/på)
- `t_fiks2fx_cost.py` (rasterkostnad; MAX, LAYERS)
- `t_fiks2fx_audio.py` (nivåer per buss og fart, ducking, nitrobass og passeringer)
- Original av mine filer: `out/fiks2fx/orig/`.
