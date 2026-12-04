# Avisos de terceros

ZAP Lab es obra de Yoandy Ramírez Delgado y no tiene licencia abierta: ver [`LICENSE`](LICENSE). Estos componentes de terceros conservan su propia licencia.

## Incluidos en la aplicación (`zap-lab.html`) y en el README

### Lucide (iconos)

- Versión 1.87.0, https://lucide.dev. Sus trazos SVG van copiados en `vendor/lucide/` y en línea en `zap-lab.html`, sin modificarlos.
- Licencia ISC:

```
ISC License

Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part of Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2022.

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
```

### Geist y Geist Mono (tipografías)

- `@fontsource-variable/geist` y `geist-mono` 5.3.0, incrustadas en `zap-lab.html`. SIL Open Font License 1.1: ver [`vendor/fonts/LICENSE-OFL.txt`](vendor/fonts/LICENSE-OFL.txt).

### Pin UI (componentes)

- Theme Switch, Dynamic Drop Zone, Liquid Tabs, Task Card, Calendar Card y Search Card, de Rachit Thakur (MIT), https://www.pinui.xyz/. Reescritos en CSS y JavaScript sin dependencias en `src/pin.css` y `src/app.js`.

## Solo en el README (`docs/assets/`)

- **Iconos de sección, fichas, cabecera y pie**: trazados de Lucide 1.87.0 (ISC, aviso arriba) generados con `scripts/readme-assets.mjs`.
- **Logotipos de JavaScript, HTML5, CSS, Node.js, GitHub Actions y Lucide** en la tabla `zap-lab.yaml`: trazados de [Simple Icons](https://simpleicons.org) (CC0 1.0). Las marcas pertenecen a sus titulares y su uso aquí es solo descriptivo.

## Solo para las pruebas (no van dentro de la aplicación)

- **Playwright** 1.65.2 (Apache-2.0), https://playwright.dev
- **axe-core** 4.14.1 (MPL-2.0), https://github.com/dequelabs/axe-core
- **lucide-static** 1.87.0 (ISC), para regenerar las imágenes del README.

## Imágenes del laboratorio (`lab/compose.yaml`)

No se redistribuyen: Docker las descarga de sus registros oficiales.

- OWASP Juice Shop (MIT), https://github.com/juice-shop/juice-shop
- DVWA (GPL-3.0), https://github.com/digininja/DVWA
- OWASP WebGoat (GPL-2.0), https://github.com/WebGoat/WebGoat
- ZAP (Apache-2.0), https://www.zaproxy.org
- MariaDB (GPL-2.0), https://mariadb.org
- nginx-unprivileged (BSD-2-Clause, Apache-2.0 el empaquetado), https://github.com/nginxinc/docker-nginx-unprivileged

## Marcos citados

- OWASP Web Security Testing Guide v4.2 (CC BY-SA 4.0): solo códigos de prueba, nombres traducidos y enlaces.
