![header](https://capsule-render.vercel.app/api?type=waving&color=gradient&customColorList=2,3,9,12&height=200&section=header&text=ZAP%20LAB&fontSize=64&fontColor=fff&animation=twinkling&fontAlignY=35&desc=Aprender%20a%20auditar%20con%20OWASP%20ZAP%20%C2%B7%2012%20sesiones%20%C2%B7%20WSTG&descSize=18&descAlignY=56&descAlign=50)

<p align="center">
  <b>Panel de estudio para aprender a auditar aplicaciones web con ZAP (antes OWASP ZAP): doce sesiones con teoría, documentación oficial, vídeos, prácticas en laboratorios legales y casillas para medir el progreso real, enlazadas con la OWASP Web Security Testing Guide.</b>
</p>

<p align="center">
  <a href="https://zap-lab-heindall92.vercel.app"><img alt="Abrir ZAP Lab" src="https://img.shields.io/badge/ABRIR-zap--lab--heindall92.vercel.app-3D74F5?style=for-the-badge"/></a>
</p>

<p align="center">
  <a href="LICENSE"><img alt="Licencia propietaria" src="https://img.shields.io/badge/LICENCIA-propietaria-B42318?style=flat"/></a>
  <img alt="ZAP" src="https://img.shields.io/badge/ZAP-zaproxy.org-00549E?style=flat"/>
  <img alt="OWASP WSTG v4.2" src="https://img.shields.io/badge/OWASP-WSTG%20v4.2-000000?style=flat&logo=owasp&logoColor=white"/>
  <img alt="Preparación eWPT" src="https://img.shields.io/badge/prep-eWPT-7B4FD1?style=flat"/>
  <a href="https://github.com/heindall92/zap-lab/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/heindall92/zap-lab/actions/workflows/ci.yml/badge.svg"/></a>
  <img alt="axe-core: 0 violaciones (AAA)" src="https://img.shields.io/badge/axe--core-0%20violaciones%20(AAA)-2E8B57?style=flat"/>
  <img alt="Interfaz ES/EN" src="https://img.shields.io/badge/UI-ES%20%2F%20EN-2E8B57?style=flat"/>
  <img alt="Iconos Lucide" src="https://img.shields.io/badge/iconos-Lucide-F56565?style=flat&logo=lucide&logoColor=white"/>
  <img alt="Vercel" src="https://img.shields.io/badge/despliegue-Vercel-000000?style=flat&logo=vercel&logoColor=white"/>
</p>

<p align="center">
  <img src="docs/img/readme/resumen-dark.png" alt="Resumen: progreso real, siguiente sesión, actividad y plan de estudio" width="880"/>
</p>

ZAP Lab ordena el aprendizaje de **ZAP** en **12 sesiones** (unas 12 horas en total) que van de la instalación al Automation Framework en CI. Cada sesión trae:

- el **objetivo** y la duración estimada;
- la **teoría** justa para entender lo que vas a hacer;
- **documentación oficial y vídeos** de zaproxy.org, OWASP y PortSwigger (101 recursos, todos comprobados);
- **prácticas** sobre laboratorios vulnerables a propósito: OWASP Juice Shop, DVWA, WebGoat y la Web Security Academy de PortSwigger;
- las **pruebas de la WSTG v4.2** que trabaja;
- una **lista de pasos** que marcas al hacerlos y un bloc de **notas** propio.

El panel cuenta solo lo que has marcado: sesiones completas, pasos hechos, tiempo estimado de lo terminado, días con actividad y pruebas WSTG practicadas. No hay cifras de relleno.

Funciona en el navegador, sin servidor y sin cuenta. El progreso se guarda en el propio navegador y no sale del equipo.

> [!WARNING]
> El escaneo activo y el fuzzer atacan de verdad. Úsalos solo contra tus laboratorios locales o contra sistemas para los que tengas permiso por escrito.

<div align="center">

## `$ cat zap-lab.yaml`

<table>
  <thead>
    <tr>
      <th colspan="2" align="left"><code>zap-lab:~$ cat zap-lab.yaml</code></th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td width="50%" valign="top"><code>├─ ⚡ sesiones:</code><br><br>
        <sub><code>12 sesiones · 68 pasos · ~12 h · instalación → proxy → HUD → spider → pasivo → activo → contextos → interceptar → fuzzer → informes → automatización → add-ons</code></sub>
      </td>
      <td width="50%" valign="top"><code>├─ ▣ contenido:</code><br><br>
        <sub><code>101 recursos · 60 docs · 18 vídeos · 14 laboratorios · 3 cursos · 16 pruebas WSTG v4.2</code></sub>
      </td>
    </tr>
    <tr>
      <td valign="top"><code>├─ ✦ aplicacion:</code><br><br>
        <sub><code>JavaScript · HTML · CSS · Lucide · Geist · Pin UI</code></sub>
      </td>
      <td valign="top"><code>├─ ⚙ build_ci_cd:</code><br><br>
        <sub><code>Node.js sin dependencias · Docker Compose · GitHub Actions · Dependabot · Vercel</code></sub>
      </td>
    </tr>
    <tr>
      <td valign="top"><code>├─ ◉ pruebas:</code><br><br>
        <sub><code>node:test · Playwright · axe-core 0 violaciones (AA y AAA) · 117 enlaces ok</code></sub>
      </td>
      <td valign="top"><code>╰─ ⌁ seguridad:</code><br><br>
        <sub><code>CSP con hashes · cero peticiones a terceros · sin servidor · localStorage</code></sub>
      </td>
    </tr>
  </tbody>
  <tfoot>
    <tr>
      <td colspan="2"><code>version: 1.0.0&nbsp;&nbsp;·&nbsp;&nbsp;WSTG: v4.2&nbsp;&nbsp;·&nbsp;&nbsp;licencia: propietaria</code></td>
    </tr>
  </tfoot>
</table>

</div>

---

## Índice

- [Cómo se usa](#-cómo-se-usa)
- [Sesiones](#-sesiones)
- [Vistas](#-vistas)
- [Capturas](#-capturas)
- [Arranque rápido](#-arranque-rápido)
- [Laboratorio local](#-laboratorio-local)
- [Arquitectura](#-arquitectura)
- [Calidad](#-calidad)
- [Seguridad y privacidad](#-seguridad-y-privacidad)
- [Estructura](#-estructura)
- [Licencia](#-licencia)
- [Autor](#-autor)

---

## <img src="docs/assets/icons/route.svg" width="20" height="20" valign="middle"/> Cómo se usa

1. **Prepara el laboratorio.** Instala ZAP y levanta los laboratorios con `./lab/lab.sh up juice` (luego `dvwa` y `webgoat`). Quedan solo en `127.0.0.1`, en una red sin salida a Internet y con imágenes fijadas: los detalles están en [`lab/README.md`](lab/README.md).
2. **Planifica.** En el calendario del resumen eliges un día y le asignas una sesión; el panel te propone siempre la siguiente pendiente.
3. **Estudia y practica.** Abre la sesión, lee la teoría, consulta los enlaces y marca cada paso al hacerlo. Las notas se guardan solas.
4. **Revisa.** El resumen muestra sesiones completas, pasos, tiempo y actividad; la vista WSTG enseña qué pruebas has practicado.
5. **Guarda una copia.** En Ajustes exportas el progreso a JSON y lo importas en otro navegador arrastrando el archivo.

Atajos: <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>K</kbd> abre el buscador (sesiones, pasos, recursos y pruebas WSTG), <kbd>Shift</kbd> + <kbd>T</kbd> cambia el tema y <kbd>Esc</kbd> cierra lo que esté abierto.

## <img src="docs/assets/icons/book-open.svg" width="20" height="20" valign="middle"/> Sesiones

| # | Sesión | Min | Laboratorio | WSTG |
|:-:|---|:-:|---|---|
| 01 | Instalación y primer escaneo | 60 | Juice Shop | INFO-02 |
| 02 | Proxy, navegador y certificado | 45 | Juice Shop | INFO-03 · INFO-06 |
| 03 | El HUD: ZAP dentro del navegador | 40 | Juice Shop | INFO-06 · INFO-07 |
| 04 | Spider tradicional y Client Spider | 60 | Juice Shop | INFO-04 · INFO-06 · INFO-07 |
| 05 | Escaneo pasivo: cabeceras y cookies | 45 | Juice Shop | SESS-02 · CONF-07 · INFO-08 |
| 06 | Escaneo activo y políticas | 75 | DVWA | INPV-01 · INPV-05 · CONF-06 |
| 07 | Contextos, autenticación y sesiones | 75 | DVWA | ATHN-04 · SESS-01 · SESS-03 |
| 08 | Interceptar y editar peticiones | 60 | DVWA · WebGoat | INPV-05 · ATHN-04 |
| 09 | Fuzzer | 60 | DVWA · WebGoat · Web Security Academy | INPV-01 · INPV-02 · INPV-05 |
| 10 | Alertas, triaje e informes | 60 | Juice Shop · DVWA | SESS-02 · INPV-05 |
| 11 | Automatización: Automation Framework, Docker y CI | 90 | Juice Shop | INFO-06 · CONF-07 · APIT-01 |
| 12 | Add-ons, scripts y ZAP frente a Burp para el eWPT | 60 | Web Security Academy | INPV-05 · ATHN-04 |

## <img src="docs/assets/icons/list-checks.svg" width="20" height="20" valign="middle"/> Vistas

| Vista | Ruta | Qué hace |
|---|---|---|
| **Resumen** | `#/` | Progreso total, siguiente sesión, cifras reales, actividad reciente y calendario de estudio |
| **Sesiones** | `#/sesiones` | Las 12 sesiones con su avance, duración y laboratorio |
| **Sesión** | `#/s/s01` … `#/s/s12` | Objetivo, teoría, enlaces, prácticas con casillas, pruebas WSTG y notas |
| **Recursos** | `#/recursos` | Los 101 enlaces, filtrables por tipo (docs, vídeos, laboratorios, cursos) y por texto |
| **WSTG** | `#/wstg` | Las pruebas de la WSTG v4.2 que cubre el curso y en qué sesiones se practican |
| **Ajustes** | `#/ajustes` | Tema, color de acento, idioma, efecto del cambio de tema, exportar, importar y borrar |

## <img src="docs/assets/icons/image.svg" width="20" height="20" valign="middle"/> Capturas

| Vista | Oscuro | Claro |
|---|---|---|
| Resumen | <img src="docs/img/readme/resumen-dark.png" width="400" alt="Resumen en tema oscuro"/> | <img src="docs/img/readme/resumen-light.png" width="400" alt="Resumen en tema claro"/> |
| Sesión | <img src="docs/img/readme/sesion-dark.png" width="400" alt="Sesión 03 en tema oscuro"/> | <img src="docs/img/readme/sesion-light.png" width="400" alt="Sesión 03 en tema claro"/> |
| Sesiones | <img src="docs/img/readme/sesiones-dark.png" width="400" alt="Lista de sesiones en tema oscuro"/> | <img src="docs/img/readme/sesiones-light.png" width="400" alt="Lista de sesiones en tema claro"/> |
| Recursos | <img src="docs/img/readme/recursos-dark.png" width="400" alt="Recursos en tema oscuro"/> | <img src="docs/img/readme/recursos-light.png" width="400" alt="Recursos en tema claro"/> |
| WSTG | <img src="docs/img/readme/wstg-dark.png" width="400" alt="Pruebas WSTG en tema oscuro"/> | <img src="docs/img/readme/wstg-light.png" width="400" alt="Pruebas WSTG en tema claro"/> |
| Buscador | <img src="docs/img/readme/buscador-dark.png" width="400" alt="Buscador en tema oscuro"/> | <img src="docs/img/readme/buscador-light.png" width="400" alt="Buscador en tema claro"/> |
| Ajustes | <img src="docs/img/readme/ajustes-dark.png" width="400" alt="Ajustes en tema oscuro"/> | <img src="docs/img/readme/ajustes-light.png" width="400" alt="Ajustes en tema claro"/> |

**Móvil**

<p align="center">
  <img src="docs/img/readme/movil-resumen-dark.png" width="200" alt="Resumen en móvil, tema oscuro"/>
  <img src="docs/img/readme/movil-sesion-dark.png" width="200" alt="Sesión en móvil, tema oscuro"/>
  <img src="docs/img/readme/movil-resumen-light.png" width="200" alt="Resumen en móvil, tema claro"/>
  <img src="docs/img/readme/movil-sesion-light.png" width="200" alt="Sesión en móvil, tema claro"/>
</p>

## <img src="docs/assets/icons/rocket.svg" width="20" height="20" valign="middle"/> Arranque rápido

```bash
git clone https://github.com/heindall92/zap-lab.git
cd zap-lab
npm run build        # genera dist/index.html y zap-lab.html
```

Abre `zap-lab.html` con doble clic: es un único archivo y funciona sin conexión. No hace falta `npm install`.

| Comando | Qué hace |
|---|---|
| `npm run build` | Compila `src/` en un solo HTML con estilos, iconos y tipografías incrustados |
| `npm run check` | Comprueba que `zap-lab.html` está al día con `src/` |
| `npm test` | Contenido coherente (sesiones, recursos, WSTG), CSP del HTML compilado y garantías de seguridad de `lab/` |
| `npm run links` | Comprueba que responden todos los enlaces (necesita red) |

Requisitos: Node.js 20 o posterior.

## <img src="docs/assets/icons/flask-conical.svg" width="20" height="20" valign="middle"/> Laboratorio local

Las prácticas necesitan apps vulnerables. `lab/` las levanta con Docker Compose de forma que solo tú puedas atacarlas:

```bash
./lab/lab.sh up juice          # Juice Shop  → http://localhost:3000
./lab/lab.sh up dvwa           # DVWA        → http://localhost:4280  (admin / password)
./lab/lab.sh up webgoat        # WebGoat     → http://localhost:8081/WebGoat · WebWolf → :9090/WebWolf
./lab/lab.sh scan baseline     # ZAP sin interfaz con un plan del Automation Framework → lab/reports/
./lab/lab.sh down              # parar (reset, además, borra los datos)
```

| Garantía | Cómo |
|---|---|
| Nadie de tu red llega a los laboratorios | Un único gateway publica los puertos, y solo en `127.0.0.1` |
| Una app comprometida no sale a Internet ni a tu LAN | Las apps viven en una red Docker `internal` |
| La API de ZAP no queda abierta | ZAP no publica puertos y solo ve la red aislada |
| Reproducible | Imágenes fijadas por digest `sha256`; Dependabot propone las subidas y la CI las prueba |
| Mínimo privilegio | `no-new-privileges`, `cap_drop: ALL`, límites de memoria y procesos |

WebGoat va en el puerto **8081** porque el 8080 es el proxy de ZAP. Todo lo demás (por qué no basta un `docker run -p 3000:3000`, cómo hacer pasar `localhost` por el proxy, límites conocidos) está en [`lab/README.md`](lab/README.md).

## <img src="docs/assets/icons/network.svg" width="20" height="20" valign="middle"/> Arquitectura

```mermaid
flowchart LR
  D[src/data.js<br/>sesiones · recursos · WSTG] --> B(scripts/build.mjs)
  A[src/app.js<br/>vistas · estado · eventos] --> B
  C[src/style.css + pin.css] --> B
  V[vendor/<br/>Lucide · Geist] --> B
  B --> H[zap-lab.html<br/>dist/index.html]
  H --> L[(localStorage<br/>zaplab:v1)]
  H --> E[[Exportar / importar JSON]]
```

- **Una página con rutas** (`#/`, `#/sesiones`, `#/s/sNN`, `#/recursos`, `#/wstg`, `#/ajustes`), barra lateral en escritorio y barra de pestañas en móvil.
- **Componentes de Pin UI** adaptados: cambio de tema con efecto gota, lluvia o fundido; buscador que crece desde el botón; pestañas líquidas; tarjeta de tareas; calendario de estudio y zona para soltar archivos.
- **Diseño**: sombras suaves sin bordes, contraste de 7:1 o más en texto, tema claro y oscuro, 7 colores de acento (azul eléctrico por defecto), español e inglés. Respeta `prefers-reduced-motion` y `prefers-reduced-transparency`.
- **Estado**: pasos marcados, notas, plan y registro de actividad en `zaplab:v1`; preferencias en `zaplab:settings`. Se sincroniza entre pestañas.

## <img src="docs/assets/icons/flask-conical.svg" width="20" height="20" valign="middle"/> Calidad

- **node:test** en CI: cada recurso, laboratorio y prueba WSTG citados existen, todos los textos están en los dos idiomas y la CSP del HTML coincide con lo incrustado.
- **Laboratorio en CI**: `tests/lab.test.mjs` comprueba sobre el `docker compose config` resuelto que solo el gateway publica, en `127.0.0.1`, que la red de las apps es interna, que cada imagen va por digest y que ningún servicio tiene privilegios de más. Después, la CI levanta Juice Shop, DVWA y WebGoat, verifica que solo escuchan en loopback y que no tienen salida a Internet, inicia sesión en DVWA, registra un usuario en WebGoat y WebWolf, y ejecuta el plan baseline de ZAP contra Juice Shop (el informe queda como artefacto). Se repite cada lunes para detectar roturas de terceros, junto con la comprobación de enlaces.
- **Playwright**: navegación por todas las vistas, marcar pasos, plan, exportar, importar, borrar con confirmación escrita, archivos no válidos, buscador y efectos de tema, sin errores de consola y sin desbordes a 390 px.
- **axe-core**: 0 violaciones con las reglas WCAG 2.2 AA, AAA (contraste mejorado) y buenas prácticas, en las seis vistas, en los dos temas y con los siete acentos.
- **Enlaces**: 117 de 117 responden.

## <img src="docs/assets/icons/shield-check.svg" width="20" height="20" valign="middle"/> Seguridad y privacidad

- **Sin servidor ni cuenta.** No hay analítica, cookies ni peticiones a terceros: las tipografías y los iconos van dentro del HTML.
- **CSP estricta** con hashes (`default-src 'none'`, sin `unsafe-inline`); en Vercel se añaden `frame-ancestors 'none'`, `X-Frame-Options`, `nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy` y COOP.
- **Importación validada**: solo JSON de ZAP Lab, 2 MB como máximo, y se descarta todo lo que no encaje con el formato.
- **Borrado con confirmación**: hay que escribir `BORRAR` para vaciar el progreso.
- **Uso ético**: el contenido enseña a atacar laboratorios propios. Lanzar ZAP contra sistemas sin autorización es delito.

## <img src="docs/assets/icons/folder-tree.svg" width="20" height="20" valign="middle"/> Estructura

```
zap-lab/
├── 🌐 zap-lab.html               La aplicación compilada, lista para abrir
├── 🧩 src/
│   ├── index.html                Plantilla con la CSP
│   ├── data.js                   12 sesiones · 101 recursos · pruebas WSTG v4.2
│   ├── app.js                    Vistas, estado, componentes y eventos
│   ├── style.css                 Tokens, temas, acentos, barra lateral y móvil
│   └── pin.css                   Componentes de Pin UI
├── 📦 vendor/                    Iconos Lucide (ISC) y tipografías Geist (OFL)
├── 🧪 lab/                        Laboratorio Docker aislado
│   ├── compose.yaml              Juice Shop · DVWA · WebGoat · ZAP, fijados por digest
│   ├── lab.sh                    up · scan · status · down · reset
│   ├── gateway/nginx.conf        Único punto publicado (127.0.0.1)
│   └── zap/plans/                Planes del Automation Framework (baseline y full)
├── 🛠️ scripts/                    build.mjs · links.mjs
├── 🧪 tests/                      data.test.mjs · lab.test.mjs
├── 📄 docs/                       Capturas e iconos del README
├── ⚙️ .github/                    workflows/ci.yml · dependabot.yml
└── ▲ vercel.json                 Build y cabeceras de seguridad
```

## <img src="docs/assets/icons/scale.svg" width="20" height="20" valign="middle"/> Licencia

Software propietario · © 2026 Yoandy Ramírez Delgado. Todos los derechos reservados. Consulta las condiciones en [LICENSE](LICENSE).

Componentes de terceros: iconos de [Lucide](https://lucide.dev) (ISC), componentes de [Pin UI](https://www.pinui.xyz/) de Rachit Thakur (MIT) y tipografías [Geist y Geist Mono](https://vercel.com/font) (SIL OFL 1.1). ZAP, OWASP, Juice Shop, DVWA, WebGoat, PortSwigger y Burp Suite son marcas de sus titulares; este proyecto no está afiliado a ninguno de ellos.

## <img src="docs/assets/icons/user-round.svg" width="20" height="20" valign="middle"/> Autor

<table>
<tr>
<td align="center" width="100%" valign="top">
<img src="https://avatars.githubusercontent.com/u/238087465?v=4" alt="Yoandy Ramírez Delgado" width="110"/><br/>
<b>Yoandy Ramírez Delgado</b><br/>
<sub><b>Diseño y desarrollo de ZAP Lab</b></sub><br/>
<sub>Junior Pentester · eJPTv2 · preparando eWPT · Huelva, España</sub><br/><br/>
<a href="https://www.linkedin.com/in/yoandyrd92/"><img alt="LinkedIn" src="https://img.shields.io/badge/LinkedIn-0A66C2?style=flat&logo=linkedin&logoColor=white"/></a>
<a href="https://github.com/heindall92"><img alt="GitHub" src="https://img.shields.io/badge/GitHub-181717?style=flat&logo=github&logoColor=white"/></a>
<a href="https://yoandyramirez.com"><img alt="Portafolio" src="https://img.shields.io/badge/Portafolio-3D74F5?style=flat&logo=googlechrome&logoColor=white"/></a>
<a href="https://profile.hackthebox.com/profile/019c5812-b4ca-7315-b12f-14db6d2b42fa"><img alt="HackTheBox" src="https://img.shields.io/badge/HackTheBox-9FEF00?style=flat&logo=hackthebox&logoColor=black"/></a>
</td>
</tr>
</table>

Errores, enlaces caídos o propuestas de sesiones: abre una *issue*.

![footer](https://capsule-render.vercel.app/api?type=waving&color=gradient&customColorList=2,3,9,12&height=120&section=footer&animation=twinkling)
