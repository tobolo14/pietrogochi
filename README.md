# Pietrogochi

Un cucciolo virtuale in stile anni '90 con Pietro, bulldog tigrato, in 3D.

## Avvio

I moduli JavaScript richiedono un server locale:

```sh
python3 -m http.server 8000
```

Poi apri http://localhost:8000. Three.js arriva da jsDelivr, quindi serve la rete.

## File

- `index.html`, `app.js`: pagina, tasti, menu, salvataggio
- `game.js`: regole del gioco, senza grafica
- `pietro3d.js`: scena, pelo, accessori, schermo a pixel
- `pietro.glb`: modello con scheletro e 21 animazioni
- `pietro-glb.json`: lo stesso modello, nel formato che carica la pagina
- `tools/build_pietro.py`: genera i due file del modello
- `widget-iphone/`: widget per l'app Claude
- `test/simula.mjs`: simula vite intere (`node test/simula.mjs`)

## Rigenerare il modello

```sh
pip install numpy scipy scikit-image pillow
python tools/build_pietro.py .
```

Se cambia la dimensione di `pietro-glb.json`, aggiorna `MODEL_BYTES` in `app.js`.

Fuori da Claude il salvataggio resta nel browser e il pulsante "Scarica .glb" non compare.
