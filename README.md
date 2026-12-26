# Pietrogochi

Un cucciolo virtuale in stile anni '90 con Pietro, bulldog tigrato, in 3D.

## Avvio

I moduli JavaScript richiedono un server locale:

```sh
python3 -m http.server 8000
```

Poi apri http://localhost:8000. Librerie e caratteri sono in `vendor/`: non serve la rete.

## File

- `index.html`, `app.js`: pagina, tasti, menu, salvataggio
- `game.js`: regole del gioco, senza grafica
- `pietro3d.js`: scena, pelo, accessori, schermo a pixel
- `pietro.glb`: modello con scheletro e 21 animazioni
- `manifest.webmanifest`, `sw.js`, `pwa.js`, `icons/`: installazione sulla Home e uso senza rete
- `tools/build_pietro.py`: genera il modello
- `widget-iphone/`: widget per l'app Claude
- `test/simula.mjs`: simula vite intere (`node test/simula.mjs`)

## Rigenerare il modello

```sh
pip install numpy scipy scikit-image pillow
python tools/build_pietro.py .
```

Se cambia la dimensione di `pietro.glb`, aggiorna `MODEL_BYTES` in `app.js`.

## Pubblicare una modifica

Prima di ogni caricamento, così chi ha l'app installata riceve la versione nuova:

```sh
node tools/versione.mjs
```

I progressi restano nel browser o nell'app in cui si gioca.
