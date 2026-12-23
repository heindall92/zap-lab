# Seguridad

## Cómo informar

Si encuentras un problema de seguridad en ZAP Lab, escribe a **yoandyramirezdelgado@gmail.com** con los pasos para reproducirlo. Respondo en un plazo de 7 días. No abras una incidencia pública hasta que esté corregido.

## Alcance

### La aplicación (`zap-lab.html`)

- **Sin red.** La CSP (`default-src 'none'`) impide cualquier petición; el e2e bloquea toda URL `http(s)` y `ws(s)` y la cuenta como fallo.
- **Sin código de terceros en ejecución.** Script y estilo en línea autorizados por hash SHA-256; ni CDN ni fuentes remotas. Una prueba comprueba que un script y un manejador inyectados no se ejecutan.
- **Entrada hostil por defecto.** La importación acepta solo JSON de ZAP Lab de 6 MB como máximo y `cleanState` reconstruye el estado desde cero con las sesiones, pasos, fechas y notas válidos: claves como `__proto__` no llegan a ningún objeto. Los informes de ZAP que abre el Taller pasan por el mismo filtro (`readZapReport`, 20 MB como máximo). Todo texto se escapa antes de llegar al HTML.
- **Datos locales.** El progreso vive en `localStorage` de tu navegador; no hay cuentas ni telemetría.

### El laboratorio (`lab/`)

- Las apps son **vulnerables a propósito**. El diseño las encierra: solo el gateway publica, y solo en `127.0.0.1`; las apps no tienen salida a Internet ni a tu LAN; ZAP no publica su API. `tests/lab.test.mjs` y la CI lo comprueban en cada cambio.
- Fuera de alcance: vulnerabilidades de Juice Shop, DVWA o WebGoat (son el objetivo del ejercicio) y lo que pase si publicas el laboratorio a propósito con `LAB_ALLOW_EXPOSE=1`.

## Lo que ZAP Lab no hace

No es un escáner ni un servicio: no lanza nada contra sistemas de terceros. Lanzar ZAP contra sistemas sin autorización por escrito es delito.
