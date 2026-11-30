# DWG viewer (loaded only when a DWG is opened)

- `dwg-view.js` – a bundle of @mlightcad/cad-simple-viewer 1.8.0, @mlightcad/data-model, @mlightcad/three-renderer,
  @mlightcad/mtext-renderer, three.js and lodash-es (MIT – see the notices at the end of the file) and
  `mtext-renderer-worker.js` (MIT). Sources: https://github.com/mlightcad/cad-viewer, https://github.com/mlightcad/realdwg-web
- `libredwg-parser-worker.js` and `libredwg-web.wasm` – @mlightcad/libredwg-converter 3.16.7 / @mlightcad/libredwg-web 0.9.5,
  LibreDWG compiled to WebAssembly. **GPL-3.0** (https://www.gnu.org/licenses/gpl-3.0.html). They run in their own Web Worker and
  are used unchanged. Source: https://github.com/mlightcad/libredwg-web and https://www.gnu.org/software/libredwg/

Fonts for text in drawings are fetched by the viewer from https://cdn.jsdelivr.net/gh/mlightcad/cad-data (font files only – the drawing never leaves the device).
