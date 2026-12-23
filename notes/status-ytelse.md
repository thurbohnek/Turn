# YTELSE – status

## 04:50 FERDIG – se notes/ytelse-rapport.md. index.html bygget på nytt. auto/medium dag ≈ 59 fps, auto natt ≈ 56 (går til lav), medium natt ≈ 36–39.

## 04:25 (etter pausen – maskinen er startet på nytt og er raskere enn i går; før-tall er målt på nytt)
`t_ytelse_fps.py` (hold W fra start, Sentrumsringen, 8 biler, 390×780 @2x):
| | før dag | før natt | nå dag | nå natt |
|---|---|---|---|---|
| lav | 31,2 | 21,3 | 59,8 | 54,0 |
| medium | 20,3 | 17,7 | **59,5** | 38,9 |
| høy | 13,9 | 12,1 | 21,0 | 15,9 |
(høy bruker terskel-bloom med tilbakelesing av hele lerretet – ment for ekte GPU; auto velger aldri høy med programvare-GL.)

## Endret så langt
- engine.js: `E.dprMax`/`E.setDprMax` (dpr-tak per kvalitet), vignett i full oppløsning tegnet 1:1 bare i kantbåndene (`E.drawVig`, `E.ellRects`), `E.tiles` (skitne fliser for lavoppløste lag).
- render.js: dpr-tak høy 2 / medium 1,5 / lav 1,25; medium tegner skygger direkte (én sti, ingen oppskalert lag); skyggelaget (høy) og bloom-B1 blitter bare skitne fliser; skyggefarge fylles direkte (ingen source-in-pass); nitro-/mørk vignett i full oppløsning 1:1.
- fx.js: myke partikkellag (røyk/eksos/støv/flammer) blitter bare skitne fliser; dekal-chunker tegner bare 4 m-celler med innhold.
- core.js: ingen fullskjerm-bakgrunn, gress bare utenfor byen, fortau som ramme (mindre overtegning).
- race.js: minikart (statisk del), HUD-kort, knapper og speedometer-bakgrunn bufres i full oppløsning og tegnes 1:1; publikum bufres per blokk og tegnes på nytt hvert 3. bilde (fliser).
- Forkastet: samle mange små former i én sti (publikum, vinduer) – tregere i programvare-Skia.

## Gjenstår
- Natt medium (~39 fps): lyskart-multiply ~3 ms + bygging ~4 ms, bloom nesten fullskjerm ~4 ms.
- Lyd (Web Audio) bruker 30–80 % av én kjerne – stor del av CPU-en på 2 kjerner.
- Skjermbilder før/etter, rapport.
