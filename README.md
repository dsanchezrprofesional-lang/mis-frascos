# Mis frascos

App web instalable para controlar el dinero con 6 frascos. Los datos viven en Firebase, privados por usuario; en este repositorio solo hay código.

- `config.js`: datos públicos del proyecto de Firebase.
- `firestore.rules`: reglas que se pegan en Firestore, pestaña Reglas.
- `nube.js`: sesión y base de datos. `index.html`: la app. `sw.js`: uso sin conexión.
- `ticket.js` y `ocr/`: leen la foto de un ticket dentro del teléfono con Tesseract (licencia Apache 2.0).

**No subas respaldos ni datos personales: el repositorio es público.**

Al publicar cambios, sube el número de `frascos-vN` en `sw.js`: los teléfonos se actualizan solos.
