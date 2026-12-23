# Hoja de ruta de ZAP Lab

Este documento guía el trabajo de ZAP Lab: lo publicado, lo que viene y las integraciones con el resto de herramientas del autor. Se actualiza en cada versión.

**Estados:** ✅ publicado · ⏭️ siguiente · 💡 propuesta (sin fecha)

## Reglas para cualquier versión

Una versión solo se da por terminada cuando cumple todo esto:

1. Rama desde `main` y una PR hacia `main` que fusiona el autor.
2. `npm run check` en verde: el `zap-lab.html` subido es el que sale de `src/`.
3. Pruebas en verde en la CI:
   - `npm test` (contenido, CSP y garantías de `lab/`);
   - `npm run test:e2e` (Playwright y axe-core con cero violaciones AA y contraste AAA, en claro, en oscuro y en el móvil);
   - los tres trabajos del laboratorio.
4. Cada corrección empieza por una prueba que falla y termina con la misma prueba en verde.
5. Capturas regeneradas con `npm run capturas` y revisadas a mano. README, CHANGELOG y este documento al día; las cifras del README salen de las pruebas, no se escriben a mano.
6. Sin red ni terceros en la app: un solo HTML, CSP por hashes, iconos solo de Lucide.
7. Laboratorio: imágenes por digest, nada publicado fuera de loopback y ninguna app con salida a Internet.

## Publicado

| Versión | Qué trajo |
|---|---|
| ✅ 1.0.0 | 12 sesiones, 68 pasos, 101 recursos, 16 pruebas WSTG v4.2, plan de estudio, buscador, exportar e importar. |
| ✅ 1.1.0 | Laboratorio Docker aislado con ZAP sin interfaz; pruebas e2e y de accesibilidad de verdad; correcciones de móvil y contraste; README nuevo. |
| ✅ 1.2.0 | «Acerca de» como en el resto del ecosistema: autor, 18 proyectos con «Estás aquí», privacidad, licencias y aviso. |
| ✅ 1.2.1 | Repositorio público: «Acerca de» enseña el código y las incidencias. |
| ✅ 1.3.0 | Dos planes con sesión contra DVWA que fallan si no entran o no encuentran nada; Entreno con 48 ejercicios; Taller de triaje y revisor de planes; perfil propio. |

## Siguientes versiones

| Versión | Qué traerá |
|---|---|
| ⏭️ 1.4.0 | Retos con *flag* sobre el laboratorio local (Juice Shop expone su propio marcador de retos): la sesión se marca al resolverlos. |

## Integraciones propuestas

Todas sin red y con prueba de ida y vuelta:

- 💡 **WSTG-Auditor**: exportar las pruebas WSTG practicadas y los hallazgos del informe de ZAP para clasificarlos por prueba.
- 💡 **curl-lab**: desde un paso de la sesión 08, abrir el reto de curl equivalente para reproducir la petición.
- 💡 **Megalodon**: captura de ejemplo del tráfico del laboratorio para la sesión 08.
