# FIKS3-FX – status (fx.js, render.js, audio.js)
- FERDIG ~10:50. Rapport: notes/fiks3-fx-rapport.md. Avtaler: notes/race-api.md («FIKS3-FX»). Ingen commit, index.html ikke bygd.
- Lyd: motor 3,8–4,7 dB over musikk, +6 dB fra 80 til 200 km/t, nitro +15,6 dB bass / +7,6 dB motor per støt (SM=0), lyttebenk ok.
- Bilde: fartsrus (strekbånd i HUD-fritt felt + store streker) på alle nivåer, lav = medium-mengde, gåsehud (røyk, gnister, lysstriper, nitroblink).
- Natt: lyskart nærmeste nabo (lav/medium), vignett bakt inn, færre vinduslys langt ute, én drawImage for kjegler/store lys: fx.drawLight ~−30–40 %, E.drawVig → 0.
- Gjenstår: fps ≥50 natt / ≥55 dag kunne IKKE bekreftes i sanntid (last 5–12 hele økta). Mål på nytt på ledig maskin: `TR=storby TIME=natt Q=medium CFGS=on SEC=6 python3 tools/test.py index.html tools/t_fiks2fx_fps.py`.
