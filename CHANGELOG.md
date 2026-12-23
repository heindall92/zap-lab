# Cambios

Formato [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y [versionado semántico](https://semver.org/lang/es/).

## [1.3.0] - 2026-12-23

### Añadido
- **Entreno** (`#/entreno`, `src/drills.js`): 48 ejercicios, cuatro por sesión, de comandos, expresiones regulares, YAML, planes que arreglar, peticiones interceptadas, respuestas cortas y criterio. El corrector parte el comando como la terminal y lee las opciones de curl, así que admite las formas equivalentes. La solución se enseña sin poder copiarse y deja el ejercicio «por repasar» hasta resolverlo sin ella. Cada sesión enlaza los suyos y el Resumen propone el siguiente.
- **Taller** (`#/taller`, `src/triage.js`): abre un informe «Traditional JSON» de ZAP, agrupa las alertas por riesgo y, para cada una, da la prueba de la WSTG v4.2, cómo comprobarla, cuándo es ruido y un `curl` listo. Veredictos y notas se guardan, y los hallazgos salen en Markdown con lo no revisado marcado como pendiente. Trae un informe de ejemplo recortado de un escaneo real de DVWA (`scripts/ejemplo.mjs`).
- **Revisor de planes** (`#/taller/plan`, `src/plan.js`): lector de YAML propio y comprobación de trabajos, parámetros, contextos, usuarios y orden, con número de línea. El catálogo sale de `zap.sh -autogenmax` 2.17.1. El plan no se guarda, porque puede llevar contraseñas.
- **Planes con sesión contra DVWA**: `dvwa-auth` (login por navegador, spider como admin; falla con menos de 100 URL) y `dvwa-inyeccion` (activo, solo reglas 40018 y 40012; falla si no las encuentra). `lab.sh scan dvwa`, `lab.sh scan dvwa-inyeccion` y `lab.sh cookies`. La CI los lanza contra la imagen oficial.
- **Perfil** con nombre y objetivo: se pide en la primera visita (se puede saltar), se edita desde la barra lateral, Ajustes, Más y el buscador, y firma los hallazgos. Sustituye al nombre fijo del autor en la barra lateral.
- Pestaña **Más** en el móvil: perfil, Recursos, Mapa WSTG, Ajustes y Acerca de.
- 13 pruebas de lógica (`tests/practice.test.mjs`), 9 recorridos de navegador y 68 pantallas más con axe.

### Cambiado
- La teoría de las sesiones 06, 07 y 10 explica por qué un escaneo en verde puede no haber atacado nada.
- La copia JSON incluye ejercicios, perfil e informe, y admite hasta 6 MB. Las copias anteriores se importan igual.
- `lab.sh scan` comprueba que la aplicación está levantada y borra el informe anterior antes de escanear.

### Corregido
- Pruebas de navegador: leer `localStorage` desde `addInitScript` hacía que Chrome perdiera datos al recargar (6 de 40 veces). El estado se siembra ahora con la página abierta.

## [1.2.1] - 2026-12-04

### Cambiado
- El repositorio pasa a ser público (`ZAP_PUBLIC = true`): «Acerca de» enseña «Ver el código en GitHub», «Código» en la tarjeta de ZAP Lab y «Abrir una incidencia», y la ayuda vuelve a mencionar las incidencias. WSTG Auditor sigue privado y su tarjeta solo lleva «Abrir».
- Antes de publicarlo se revisó el historial completo (14 commits de todas las ramas y PR, 286 blobs) en busca de secretos: solo aparecen las credenciales públicas por defecto de DVWA y los usuarios desechables que crea la CI.

## [1.2.0] - 2026-12-04

### Añadido
- **«Acerca de»** (`#/acerca`, `src/about.js`), con la misma estructura que Megalodon y WSTG Auditor:
  - la versión, que `scripts/build.mjs` toma de `package.json`;
  - el autor con LinkedIn, GitHub, portafolio, Hack The Box y correo;
  - el ecosistema en tres grupos, con «Estás aquí» en ZAP Lab: pentesting y auditoría web (ZAP Lab, WSTG Auditor, curl-lab y Dark Spear), laboratorios (Megalodon, Blue-Jr, RiskManager-Jr, WhiteFox, Atlas GRC y Astrolabio) y herramientas GRC y de seguridad (ARGOS, Rosetta, ENS Compliance Studio, KAIROS, CTEM-Nexus, ENS AD Auditor, MCP-Shield y Norvik). «Abrir» solo si hay web publicada (las 14 se comprobaron el 04-12-2026) y «Código» solo si el repositorio es público;
  - privacidad, licencias, aviso de independencia y una tarjeta de ayuda con el buscador y el correo del autor.
- Accesos: icono «i» en la barra superior (marcado como página actual y visible también a 390 px), entrada en la barra lateral, enlace desde Ajustes y resultado en el buscador. La barra de pestañas del móvil no cambia.
- Recorrido e2e de «Acerca de»: los 18 proyectos, una sola «Estás aquí», todo enlace externo `https` con `target="_blank"`, `noopener noreferrer` y aviso para lectores de pantalla, ningún enlace a repositorios privados, la versión, los cuatro accesos y el inglés.
- axe audita «Acerca de» en las cuatro combinaciones de tema y ancho y con los siete acentos (100 pantallas en total).
- `scripts/links.mjs` comprueba también las webs y repositorios del ecosistema (146 enlaces).

### Cambiado
- La tarjeta «Acerca de» de Ajustes pasa a ser un enlace a la página nueva.
- `tests/repo.test.mjs` deduce de `a11y.test.mjs` cuántas pantallas se auditan con cada acento, en vez de suponer tres.

### Corregido
- **Resumen en escritorio**: de 1100 a 1920 px el tiempo dedicado («1 h 45 min») se cortaba dentro de su tarjeta, y hasta 1240 px también «15/68»; con todo hecho («12 h 10 min», «68/68») fallaba desde 1100 px. Las cuatro cifras van en 2 × 2 en todos los anchos y el tiempo usa espacios duros, así que si no cabe parte entre horas y minutos y nunca deja una unidad suelta. Nueva prueba e2e que mide cada cifra contra el borde de su tarjeta en 8 anchos (390 a 1920 px), en español e inglés, a medias y con todo hecho; falla con el CSS anterior.
- Entre 901 y 1180 px, la barra superior partía «ZAP Lab» en dos líneas y recortaba el título de la vista. El indicador de guardado se queda en su icono a esos anchos (el texto sigue para lectores de pantalla) y la miga de pan no se parte.

## [1.1.0] - 2026-12-04

### Añadido
- **Laboratorio Docker** en `lab/`: Juice Shop 20.5.0, DVWA (+ MariaDB 11.8), WebGoat 2026.5 con WebWolf y ZAP 2.17.1 sin interfaz, fijados por versión y digest `sha256`. Las apps viven en una red `internal` sin salida; un gateway nginx sin privilegios y de solo lectura es lo único que publica, y solo en `127.0.0.1`. `no-new-privileges`, `cap_drop: ALL` y límites de memoria y procesos.
- `lab/lab.sh`: `up juice|dvwa|webgoat|all`, `scan baseline|full`, `status`, `logs`, `down` y `reset`. Detecta puertos ocupados, se niega a publicar fuera de loopback sin `LAB_ALLOW_EXPOSE=1` y crea la base de datos de DVWA.
- Planes del Automation Framework: `juice-baseline.yaml` (spider, AJAX spider y pasivo) y `juice-full.yaml` (activo, con tope de 20 minutos).
- Pruebas en navegador: `tests/e2e.test.mjs` (16 recorridos con Playwright) y `tests/a11y.test.mjs` (axe-core en 82 pantallas, WCAG 2.2 AA, contraste AAA y buenas prácticas, con los siete acentos).
- `tests/lab.test.mjs`: 8 garantías del laboratorio sobre el `docker compose config` resuelto.
- CI: matriz que levanta cada laboratorio, comprueba loopback, ausencia de salida y login real, y ejecuta el plan baseline de ZAP; ejecución semanal con la comprobación de enlaces; acciones fijadas por SHA; Dependabot para acciones e imágenes.
- `scripts/capturas.mjs` (capturas del README con progreso de ejemplo fijo) y `scripts/readme-assets.mjs` (cabecera, pie, iconos y fichas sin servicios externos).
- `ROADMAP.md`, `SECURITY.md` y `THIRD-PARTY-NOTICES.md`.

### Cambiado
- README con la estructura de RiskManager-Jr, Rosetta y Blue-Jr: cabecera y pie propios (sin `capsule-render`), ficha `zap-lab.yaml` con iconos, mapa mental, novedades, calidad con las cifras que dan las pruebas, criterios, limitaciones y aviso de independencia.
- La sesión 01 explica por qué no publicar un laboratorio con `docker run -p 3000:3000` y usa `./lab/lab.sh up juice`; la sesión 11 usa `./lab/lab.sh scan baseline`.
- WebGoat en el puerto 8081: el 8080 es el proxy de ZAP de escritorio y chocaban.

### Corregido
- **Móvil**: a 390 px las 12 sesiones se salían 56 px por la derecha (las rejillas `.split` y `.stack` crecían con el contenido más ancho). Ahora `minmax(0, 1fr)`.
- **Contraste por debajo de 7:1** (AAA) en el buscador (subtítulo de la fila elegida y contadores de las categorías), en la vista actual de la barra lateral y de la barra de pestañas, y en el estado «En curso» en claro. El texto sobre fondos teñidos va en tinta y el acento queda para iconos e indicadores.
- **Nombres accesibles** del buscador y de los botones de idioma que no contenían su texto visible (WCAG 2.5.3).
- La lista de resultados del buscador, desplazable, ahora se puede alcanzar con el teclado.
- `lab.sh`: un `trap RETURN` global abortaba `up dvwa` con el laboratorio ya listo.
- WebGoat: el healthcheck de su imagen usa `curl`, que no trae, y siempre daba *unhealthy*; los usuarios se perdían al reiniciar.

## [1.0.0] - 2026-12-04

### Añadido
- Primera versión: 12 sesiones, 68 pasos, 101 recursos y 16 pruebas WSTG v4.2; resumen, plan de estudio, buscador, exportar e importar; tema claro y oscuro, siete acentos, español e inglés; un solo HTML con CSP por hashes.
