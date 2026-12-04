<p align="center"><img src="docs/assets/header.svg" alt="ZAP Lab · Aprende a auditar con ZAP · 12 sesiones · WSTG v4.2 · laboratorio aislado" width="100%"/></p>

<p align="center">
  <b>Panel de estudio para aprender a auditar aplicaciones web con ZAP: doce sesiones con teoría, documentación oficial, vídeos y prácticas marcables, enlazadas con la OWASP WSTG, y un laboratorio Docker aislado (Juice Shop, DVWA y WebGoat) que solo puedes atacar tú.</b>
</p>

<p align="center">
  <a href="https://zap-lab-heindall92.vercel.app"><img alt="Probar en vivo en Vercel: se abre en el navegador, sin instalar nada" src="https://img.shields.io/badge/PROBAR%20EN%20VIVO-zap--lab--heindall92.vercel.app-3D74F5?style=for-the-badge&logo=vercel&logoColor=white"/></a>
</p>

<p align="center">
  <sub>o <a href="zap-lab.html">descarga <code>zap-lab.html</code></a> para usarlo sin conexión · y levanta los laboratorios con <code>./lab/lab.sh up juice</code></sub>
</p>

<p align="center">
  <a href="LICENSE"><img alt="Licencia propietaria" src="https://img.shields.io/badge/LICENCIA-propietaria-B42318?style=flat"/></a>
  <img alt="Versión 1.2.1" src="https://img.shields.io/badge/versi%C3%B3n-1.2.1-3D74F5?style=flat"/>
  <img alt="ZAP 2.17" src="https://img.shields.io/badge/ZAP-2.17-00549E?style=flat"/>
  <img alt="OWASP WSTG v4.2" src="https://img.shields.io/badge/OWASP-WSTG%20v4.2-000000?style=flat&logo=owasp&logoColor=white"/>
  <img alt="Preparación eWPT" src="https://img.shields.io/badge/prep-eWPT-7B4FD1?style=flat"/>
  <a href="https://github.com/heindall92/zap-lab/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/heindall92/zap-lab/actions/workflows/ci.yml/badge.svg"/></a>
  <img alt="axe-core: 0 violaciones (WCAG 2.2 AA y contraste AAA)" src="https://img.shields.io/badge/axe--core-0%20violaciones%20(AA%20%C2%B7%20AAA)-2E8B57?style=flat"/>
  <img alt="Interfaz ES/EN" src="https://img.shields.io/badge/UI-ES%20%2F%20EN-2E8B57?style=flat"/>
  <img alt="Peticiones a terceros: 0" src="https://img.shields.io/badge/peticiones%20a%20terceros-0-2E8B57?style=flat"/>
  <img alt="Laboratorio Docker aislado" src="https://img.shields.io/badge/lab-Docker%20aislado-2496ED?style=flat&logo=docker&logoColor=white"/>
  <img alt="Iconos Lucide" src="https://img.shields.io/badge/iconos-Lucide-F56565?style=flat&logo=lucide&logoColor=white"/>
</p>

<p align="center">
  <img src="docs/img/readme/resumen-dark.png" alt="Resumen de ZAP Lab en tema oscuro: 22 % del ciclo, 2 de 12 sesiones hechas, 15 de 68 pasos, tiempo estimado, días con actividad y la siguiente sesión, «El HUD: ZAP dentro del navegador»" width="880"/>
</p>

Los cursos de ZAP enseñan a pulsar botones. Para el eWPT, y para el trabajo, hace falta otra cosa: **un método**. ZAP Lab ordena el aprendizaje en **12 sesiones** (unas 12 horas) que van de la instalación al Automation Framework en CI, y cada una trae:

- el **objetivo**, la duración estimada y la **teoría** justa para entender lo que vas a hacer;
- **documentación oficial y vídeos** de zaproxy.org, OWASP y PortSwigger (101 recursos, comprobados cada lunes);
- **prácticas** sobre laboratorios vulnerables a propósito, con una **lista de pasos** que marcas y un **bloc de notas** propio;
- las **pruebas de la WSTG v4.2** que trabaja, para que cada alerta acabe en un hallazgo con su referencia.

Los laboratorios no se dejan a tu suerte: **`lab/`** levanta Juice Shop, DVWA y WebGoat con un comando, **solo en 127.0.0.1 y en una red sin salida a Internet**, y ejecuta ZAP sin interfaz con planes del Automation Framework.

El panel cuenta solo lo que has marcado. Funciona en el navegador, sin servidor y sin cuenta: es **un solo archivo HTML** y tu progreso no sale del equipo.

> [!WARNING]
> El escaneo activo y el fuzzer atacan de verdad. Úsalos solo contra tus laboratorios locales o contra sistemas para los que tengas permiso por escrito.

<div align="center">

## `$ cat zap-lab.yaml`

<table>
  <thead>
    <tr>
      <th colspan="2" align="left"><code>pentester:~$ cat zap-lab.yaml</code></th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td width="50%" valign="top"><code>├─ ⚡ sesiones:</code><br><br>
        <img src="docs/assets/stack/sesiones.svg" height="48" alt="12 sesiones">
        <img src="docs/assets/stack/pasos.svg" height="48" alt="68 pasos">
        <img src="docs/assets/stack/plan.svg" height="48" alt="Plan de estudio">
        <img src="docs/assets/stack/ewpt.svg" height="48" alt="Preparación eWPT"><br>
        <sub><code>12 sesiones · 68 pasos · ~12 h · instalación → proxy → HUD → spider → pasivo → activo → contextos → interceptar → fuzzer → informes → automatización → add-ons</code></sub>
      </td>
      <td width="50%" valign="top"><code>├─ ▣ contenido:</code><br><br>
        <img src="docs/assets/stack/recursos.svg" height="48" alt="Recursos">
        <img src="docs/assets/stack/wstg.svg" height="48" alt="OWASP WSTG v4.2">
        <img src="docs/assets/stack/zap.svg" height="48" alt="ZAP"><br>
        <sub><code>101 recursos · 60 docs · 18 vídeos · 14 laboratorios · 3 cursos · 16 pruebas WSTG v4.2</code></sub>
      </td>
    </tr>
    <tr>
      <td valign="top"><code>├─ ⚔ laboratorio:</code><br><br>
        <img src="docs/assets/stack/juice-shop.svg" height="48" alt="OWASP Juice Shop">
        <img src="docs/assets/stack/dvwa.svg" height="48" alt="DVWA">
        <img src="docs/assets/stack/webgoat.svg" height="48" alt="WebGoat">
        <img src="docs/assets/stack/docker.svg" height="48" alt="Docker Compose">
        <img src="docs/assets/stack/aislamiento.svg" height="48" alt="Red aislada">
        <img src="docs/assets/stack/automatizacion.svg" height="48" alt="Automation Framework"><br>
        <sub><code>Juice Shop 20.5 · DVWA · WebGoat 2026.5 · ZAP 2.17.1 · solo 127.0.0.1 · red sin salida · imágenes por digest · planes baseline y full</code></sub>
      </td>
      <td valign="top"><code>├─ ✦ aplicacion:</code><br><br>
        <img src="docs/assets/stack/javascript.svg" height="48" alt="JavaScript">
        <img src="docs/assets/stack/html.svg" height="48" alt="HTML">
        <img src="docs/assets/stack/css.svg" height="48" alt="CSS">
        <img src="docs/assets/stack/lucide.svg" height="48" alt="Lucide">
        <img src="docs/assets/stack/nodejs.svg" height="48" alt="Node.js">
        <img src="docs/assets/stack/githubactions.svg" height="48" alt="GitHub Actions"><br>
        <sub><code>JavaScript sin dependencias · HTML · CSS · 75 iconos Lucide · Geist · Pin UI · build con Node.js</code></sub>
      </td>
    </tr>
    <tr>
      <td valign="top"><code>├─ ◉ pruebas:</code><br><br>
        <img src="docs/assets/stack/pruebas.svg" height="48" alt="node:test">
        <img src="docs/assets/stack/navegador.svg" height="48" alt="Playwright">
        <img src="docs/assets/stack/accesibilidad.svg" height="48" alt="axe-core"><br>
        <sub><code>node:test 16 · Playwright 18 · axe-core 100 pantallas, 0 violaciones · CI del laboratorio 3 · 147 enlaces</code></sub>
      </td>
      <td valign="top"><code>╰─ ⌁ seguridad:</code><br><br>
        <img src="docs/assets/stack/csp.svg" height="48" alt="CSP">
        <img src="docs/assets/stack/sin-terceros.svg" height="48" alt="Sin terceros"><br>
        <sub><code>CSP por hashes · cero peticiones a terceros · importación saneada · lab solo en loopback y sin salida</code></sub>
      </td>
    </tr>
  </tbody>
  <tfoot>
    <tr>
      <td colspan="2"><code>version: 1.2.1&nbsp;&nbsp;·&nbsp;&nbsp;ZAP: 2.17.1&nbsp;&nbsp;·&nbsp;&nbsp;WSTG: v4.2&nbsp;&nbsp;·&nbsp;&nbsp;licencia: propietaria</code></td>
    </tr>
  </tfoot>
</table>

</div>

---

## Índice

- [Cómo se usa](#-cómo-se-usa)
- [Mapa mental](#-mapa-mental)
- [Sesiones](#-sesiones)
- [Vistas](#-vistas)
- [Capturas](#-capturas)
- [Laboratorio local](#-laboratorio-local)
- [Arranque rápido](#-arranque-rápido)
- [Arquitectura](#-arquitectura)
- [Novedades](#-novedades)
- [Hoja de ruta](#-hoja-de-ruta)
- [Calidad](#-calidad)
- [Seguridad y privacidad](#-seguridad-y-privacidad)
- [Criterios y fuentes](#-criterios-y-fuentes)
- [Limitaciones conocidas](#-limitaciones-conocidas)
- [Estructura](#-estructura)
- [Aviso de independencia](#-aviso-de-independencia)
- [Licencia](#-licencia)
- [Autor](#-autor)

---

## <img src="docs/assets/icons/route.svg" width="20" height="20" valign="middle"/> Cómo se usa

1. **Ábrelo.** En vivo en [zap-lab-heindall92.vercel.app](https://zap-lab-heindall92.vercel.app) o, sin conexión, con el `zap-lab.html` descargado.
2. **Prepara el laboratorio.** Instala ZAP y levanta los laboratorios con `./lab/lab.sh up juice` (luego `dvwa` y `webgoat`). Quedan solo en `127.0.0.1` y en una red sin salida: los detalles, en [Laboratorio local](#-laboratorio-local).
3. **Planifica.** En el calendario del resumen eliges un día y le asignas una sesión; el panel te propone siempre la siguiente pendiente.
4. **Estudia y practica.** Abre la sesión, lee la teoría, consulta los enlaces y marca cada paso al hacerlo. Las notas se guardan solas.
5. **Automatiza.** En la sesión 11, `./lab/lab.sh scan baseline` lanza ZAP sin interfaz con un plan del Automation Framework y deja el informe en `lab/reports/`.
6. **Revisa.** El resumen muestra sesiones, pasos, tiempo y actividad; la vista WSTG enseña qué pruebas has practicado.
7. **Guarda una copia.** En Ajustes exportas el progreso a JSON y lo importas en otro navegador arrastrando el archivo.

Atajos: <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>K</kbd> abre el buscador (sesiones, pasos, recursos y pruebas WSTG), <kbd>Shift</kbd> + <kbd>T</kbd> cambia el tema y <kbd>Esc</kbd> cierra lo que esté abierto.

## <img src="docs/assets/icons/brain-circuit.svg" width="20" height="20" valign="middle"/> Mapa mental

```mermaid
mindmap
  root((ZAP Lab))
    12 sesiones
      Instalación y modos
      Proxy, certificado y HUD
      Spider y Client Spider
      Escaneo pasivo y activo
      Contextos y autenticación
      Interceptar y Fuzzer
      Triaje e informes
      Automation Framework y CI
      Add-ons y ZAP frente a Burp
    Contenido
      101 recursos comprobados
      18 vídeos oficiales
      16 pruebas WSTG v4.2
      Teoría y pasos marcables
    Laboratorio Docker
      Juice Shop
      DVWA
      WebGoat y WebWolf
      ZAP sin interfaz
        Plan baseline
        Plan full con tope
      Solo 127.0.0.1
      Red sin salida
    Seguimiento
      Pasos y notas
      Plan de estudio
      Actividad real
      Exportar e importar JSON
    Garantías
      Un solo HTML sin conexión
      CSP por hashes
      WCAG 2.2 AA y contraste AAA
      Español e inglés
```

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

| | Vista | Ruta | Qué hace |
|---|---|---|---|
| <img src="docs/assets/icons/layout-dashboard.svg" width="18"/> | **Resumen** | `#/` | Progreso total, siguiente sesión, cifras reales, cobertura WSTG, actividad reciente y calendario de estudio |
| <img src="docs/assets/icons/layers.svg" width="18"/> | **Sesiones** | `#/sesiones` | Las 12 sesiones con su avance, duración y laboratorio, filtrables por estado |
| <img src="docs/assets/icons/app-window.svg" width="18"/> | **Sesión** | `#/s/s01` … `#/s/s12` | Objetivo, teoría, enlaces, prácticas con casillas, pruebas WSTG y notas |
| <img src="docs/assets/icons/library.svg" width="18"/> | **Recursos** | `#/recursos` | Los 101 enlaces, filtrables por tipo (docs, vídeos, laboratorios, cursos) y por texto |
| <img src="docs/assets/icons/shield-check.svg" width="18"/> | **WSTG** | `#/wstg` | Las pruebas de la WSTG v4.2 que cubre el curso y en qué sesiones se practican |
| <img src="docs/assets/icons/settings.svg" width="18"/> | **Ajustes** | `#/ajustes` | Tema, color de acento, idioma, efecto del cambio de tema, exportar, importar y borrar |
| <img src="docs/assets/icons/info.svg" width="18"/> | **Acerca de** | `#/acerca` | Versión, autor con sus enlaces, el ecosistema de 18 proyectos con «Estás aquí» en ZAP Lab, privacidad, licencias y aviso. Se abre con el icono «i» de arriba, desde la barra lateral, desde Ajustes o con el buscador |
| <img src="docs/assets/icons/search.svg" width="18"/> | **Buscador** | <kbd>Ctrl</kbd> + <kbd>K</kbd> | Sesiones, pasos, recursos, pruebas WSTG, páginas y acciones, con recientes y categorías |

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
| Acerca de | <img src="docs/img/readme/acerca-dark.png" width="400" alt="Acerca de en tema oscuro: autor, enlaces y ecosistema con Estás aquí en ZAP Lab"/> | <img src="docs/img/readme/acerca-light.png" width="400" alt="Acerca de en tema claro: autor, enlaces y ecosistema con Estás aquí en ZAP Lab"/> |

**Móvil**

<p align="center">
  <img src="docs/img/readme/movil-resumen-dark.png" width="200" alt="Resumen en móvil, tema oscuro"/>
  <img src="docs/img/readme/movil-sesion-dark.png" width="200" alt="Sesión en móvil, tema oscuro"/>
  <img src="docs/img/readme/movil-resumen-light.png" width="200" alt="Resumen en móvil, tema claro"/>
  <img src="docs/img/readme/movil-sesion-light.png" width="200" alt="Sesión en móvil, tema claro"/>
  <img src="docs/img/readme/movil-acerca-dark.png" width="200" alt="Acerca de en móvil, tema oscuro"/>
  <img src="docs/img/readme/movil-acerca-light.png" width="200" alt="Acerca de en móvil, tema claro"/>
</p>

## <img src="docs/assets/icons/container.svg" width="20" height="20" valign="middle"/> Laboratorio local

Las prácticas necesitan apps vulnerables. `lab/` las levanta con Docker Compose de forma que solo tú puedas atacarlas:

```bash
./lab/lab.sh up juice          # Juice Shop  → http://localhost:3000
./lab/lab.sh up dvwa           # DVWA        → http://localhost:4280  (admin / password)
./lab/lab.sh up webgoat        # WebGoat     → http://localhost:8081/WebGoat · WebWolf → :9090/WebWolf
./lab/lab.sh scan baseline     # ZAP sin interfaz con un plan del Automation Framework → lab/reports/
./lab/lab.sh down              # parar (reset, además, borra los datos)
```

```mermaid
flowchart LR
  B[Tu navegador y ZAP de escritorio] -->|127.0.0.1:3000 · 4280 · 8081 · 9090| G
  subgraph edge [red zaplab_edge]
    G[gateway<br/>nginx sin privilegios]
  end
  subgraph apps [red zaplab_apps · internal: sin salida]
    G --> J[Juice Shop]
    G --> D[DVWA] --> DB[(MariaDB)]
    G --> W[WebGoat + WebWolf]
    Z[ZAP sin interfaz<br/>sin puertos publicados] --> J
  end
```

| Garantía | Cómo |
|---|---|
| Nadie de tu red llega a los laboratorios | Un único gateway publica los puertos, y solo en `127.0.0.1` |
| Una app comprometida no sale a Internet ni a tu LAN | Las apps viven en una red Docker `internal` |
| La API de ZAP no queda abierta | ZAP no publica puertos y solo ve la red aislada |
| Reproducible | Imágenes fijadas por digest `sha256`; Dependabot propone las subidas y la CI las prueba |
| Mínimo privilegio | `no-new-privileges`, `cap_drop: ALL`, límites de memoria y procesos |

WebGoat va en el puerto **8081** porque el 8080 es el proxy de ZAP. Todo lo demás (por qué no basta un `docker run -p 3000:3000`, cómo hacer pasar `localhost` por el proxy, límites conocidos) está en [`lab/README.md`](lab/README.md).

## <img src="docs/assets/icons/rocket.svg" width="20" height="20" valign="middle"/> Arranque rápido

**Para probarlo ya:** [zap-lab-heindall92.vercel.app](https://zap-lab-heindall92.vercel.app). Se abre en el navegador, sin cuenta ni instalación; tu progreso se queda en ese navegador.

**Para usarlo sin conexión:** descarga [`zap-lab.html`](zap-lab.html) y ábrelo con doble clic. Es el mismo archivo que sirve Vercel.

**Para desarrollar** (Node.js 20 o posterior; la app no tiene dependencias, las pruebas sí):

```bash
git clone https://github.com/heindall92/zap-lab.git && cd zap-lab
npm run build                     # genera zap-lab.html y dist/index.html desde src/
npm run check                     # comprueba que zap-lab.html está al día (lo hace la CI)
npm test                          # contenido, CSP, garantías de lab/ y cifras del README (16 pruebas)
npm ci && npx playwright install chromium
npm run test:e2e                  # Playwright (18 recorridos) y axe-core (100 pantallas)
npm run links                     # que responden los 147 enlaces (necesita red)
npm run capturas                  # regenera las capturas de este README
npm run readme-assets             # regenera cabecera, pie, iconos y fichas de este README
```

## <img src="docs/assets/icons/network.svg" width="20" height="20" valign="middle"/> Arquitectura

```mermaid
flowchart TB
  subgraph src["src/ (lo que se edita)"]
    D[data.js<br/>12 sesiones · 101 recursos · 16 pruebas WSTG]
    A[app.js<br/>vistas · estado · eventos]
    AB[about.js<br/>Acerca de · ecosistema]
    C[style.css + pin.css]
  end
  V[vendor/<br/>Lucide · Geist] --> B
  src --> B[scripts/build.mjs<br/>une, incrusta y calcula la CSP por hashes]
  B --> H[zap-lab.html<br/>un solo archivo]
  H --> L[(localStorage<br/>zaplab:v1)]
  D --> T1[node:test<br/>contenido y CSP]
  H --> T2[Playwright + axe<br/>18 recorridos · 100 pantallas]
  subgraph lab["lab/"]
    K[compose.yaml] --> T3[node:test + CI<br/>aislamiento, login y escaneo]
  end
```

- **Una página con rutas** (`#/`, `#/sesiones`, `#/s/sNN`, `#/recursos`, `#/wstg`, `#/ajustes`, `#/acerca`), barra lateral en escritorio y barra de pestañas en móvil.
- **Componentes de Pin UI** adaptados: cambio de tema con efecto gota, lluvia o fundido; buscador que crece desde el botón; pestañas líquidas; tarjeta de tareas; calendario de estudio y zona para soltar archivos.
- **Diseño**: sombras suaves sin bordes, contraste de 7:1 o más en el texto, tema claro y oscuro, 7 colores de acento, español e inglés. Respeta `prefers-reduced-motion` y `prefers-reduced-transparency`.
- **Estado**: pasos, notas, plan y actividad en `zaplab:v1`; preferencias en `zaplab:settings`. Se sincroniza entre pestañas.

## <img src="docs/assets/icons/sparkles.svg" width="20" height="20" valign="middle"/> Novedades

### 1.2.1 · Código abierto a la vista

- El repositorio es público: «Acerca de» enseña «Ver el código en GitHub», «Código» en la tarjeta de ZAP Lab y «Abrir una incidencia».

### 1.2.0 · «Acerca de» como en el resto del ecosistema

- **Página «Acerca de»** (`#/acerca`), con la misma estructura que Megalodon y WSTG Auditor:
  - la versión, tomada de `package.json` al compilar;
  - el autor con LinkedIn, GitHub, portafolio, Hack The Box y correo;
  - el ecosistema en tres grupos: pentesting y auditoría web (ZAP Lab con «Estás aquí», WSTG Auditor, curl-lab y Dark Spear), laboratorios (6) y herramientas GRC y de seguridad (8), cada uno con «Abrir» si tiene web publicada y «Código» si su repositorio es público;
  - privacidad, licencias, aviso de independencia y una tarjeta de ayuda con el buscador, las incidencias y el correo.
- **Corregido en escritorio**: de 1100 a 1920 px, el tiempo dedicado («1 h 45 min») se cortaba en su tarjeta del Resumen y, hasta 1240 px, también «15/68». Las cuatro cifras van ahora en 2 × 2 junto al anillo, y una prueba recorre ocho anchos, los dos idiomas y el peor caso («12 h 10 min»).
- **Cuatro accesos**: el icono «i» de la barra superior (también en el móvil), la barra lateral, Ajustes y el buscador.
- **Pruebas**: un recorrido nuevo comprueba los 18 proyectos, que solo ZAP Lab lleva «Estás aquí», que todo enlace externo es `https` y abre aparte con `noopener noreferrer` y aviso para lectores de pantalla, la versión y los cuatro accesos; axe audita la página en los dos temas, a 1440 y 390 px y con los siete acentos.

### 1.1.0 · Laboratorio aislado y pruebas de verdad

- **Laboratorio Docker** en `lab/`: Juice Shop, DVWA y WebGoat con un comando, solo en `127.0.0.1`, en una red sin salida y con imágenes fijadas por digest. ZAP sin interfaz con planes baseline y full del Automation Framework.
- **Pruebas en navegador**: 16 recorridos con Playwright y 82 pantallas auditadas con axe-core, en la CI de cada *push*.
- **Corregido en el móvil**: las 12 sesiones se salían 56 px por la derecha a 390 px.
- **Corregido en accesibilidad**: contraste por debajo de 7:1 en el buscador, la barra de pestañas, la barra lateral y el estado «En curso»; nombres accesibles del buscador y del idioma que no contenían el texto visible.
- **Corregido en el contenido**: la sesión 01 ya no enseña `docker run -p 3000:3000`, que publica Juice Shop a toda tu red.

### 1.0.0 · Primera versión

- 12 sesiones, 68 pasos, 101 recursos y 16 pruebas WSTG v4.2, con resumen, plan de estudio, buscador, exportar e importar.

El detalle está en [CHANGELOG.md](CHANGELOG.md).

## <img src="docs/assets/icons/telescope.svg" width="20" height="20" valign="middle"/> Hoja de ruta

El plan está en [ROADMAP.md](ROADMAP.md): las reglas que debe cumplir una versión para darse por terminada, las siguientes versiones y las integraciones propuestas con curl-lab, WSTG-Auditor y Megalodon.

## <img src="docs/assets/icons/flask-conical.svg" width="20" height="20" valign="middle"/> Calidad

| Suite | Pruebas | Qué comprueba |
|---|---|---|
| Contenido y CSP (`tests/data.test.mjs`) | 3 | Las 12 sesiones con textos en los dos idiomas; cada recurso, laboratorio y prueba WSTG citados existen; el HTML compilado no carga nada de fuera y su CSP cuadra con los hashes de lo incrustado, sin estilos ni manejadores en línea. |
| Laboratorio (`tests/lab.test.mjs`) | 8 | Sobre el `docker compose config` resuelto: imágenes por digest, solo el gateway publica y solo en `127.0.0.1`, red de apps `internal`, `no-new-privileges` y `cap_drop: ALL` en todo, ZAP sin puertos, planes que solo apuntan a los laboratorios y con tope de tiempo, y `lab.sh` que se niega a publicar fuera de loopback. Probadas por mutación: abrir un puerto a `0.0.0.0` o quitar `internal` las hace fallar. |
| Documentación (`tests/repo.test.mjs`) | 5 | Las cifras del README (sesiones, pasos, recursos, pruebas y pantallas de axe) salen de los datos y de las propias pruebas; la versión cuadra en README, CHANGELOG, hoja de ruta y `package.json`; cada imagen y enlace local existe; la app sigue sin dependencias. |
| E2E (`tests/e2e.test.mjs`) | 18 | Las siete vistas y las 12 sesiones; marcar y desmarcar pasos (con recarga y celebración); notas con HTML que no se interpreta; plan de estudio; exportar; importar una copia válida y rechazar ficheros ajenos, rotos, de más de 2 MB y con *prototype pollution*; borrar solo tras escribir `BORRAR`; buscador con teclado; inglés sin restos en español; tema, acento y su memoria; CSP que bloquea un script y un manejador inyectados; móvil a 390 px sin desbordes en 19 pantallas; las cifras del Resumen dentro de su tarjeta de 390 a 1920 px, en los dos idiomas y con todo hecho; «Acerca de» con sus 18 proyectos, «Estás aquí», enlaces seguros, versión y sus cuatro accesos; sincronización entre pestañas; ninguna petición de red ni error en la consola. |
| Accesibilidad (`tests/a11y.test.mjs`) | 100 pantallas | axe-core con WCAG 2.2 A y AA, contraste mejorado AAA (7:1) y buenas prácticas: 9 vistas, el buscador y el diálogo de borrado, en claro y en oscuro, a 1440 y a 390 px; y resumen, sesión, ajustes y «Acerca de» con los siete acentos en los dos temas. Cero violaciones. |
| Laboratorio en CI (`.github/workflows/ci.yml`) | 3 trabajos | Levanta Juice Shop, DVWA y WebGoat; comprueba que solo escuchan en loopback y que no tienen salida; inicia sesión en DVWA, registra un usuario en WebGoat y WebWolf y ejecuta el plan baseline de ZAP (el informe queda como artefacto). |
| Enlaces (`scripts/links.mjs`) | 147 | Que cada enlace del contenido y del ecosistema de «Acerca de» responde. Cada lunes, junto con el laboratorio. |

La [integración continua](.github/workflows/ci.yml) lo ejecuta todo en cada *push* y *pull request*, comprueba que `zap-lab.html` está al día con `src/` y audita las dependencias de desarrollo. Las acciones van fijadas por SHA y Dependabot propone sus subidas y las de las imágenes del laboratorio.

## <img src="docs/assets/icons/shield-check.svg" width="20" height="20" valign="middle"/> Seguridad y privacidad

- **Sin servidor ni cuenta.** No hay analítica, cookies ni peticiones a terceros: las tipografías y los iconos van dentro del HTML.
- **CSP estricta** con hashes (`default-src 'none'`, sin `unsafe-inline`); en Vercel se añaden `frame-ancestors 'none'`, `X-Frame-Options`, `nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy` y COOP.
- **Importación saneada**: solo JSON de ZAP Lab, 2 MB como máximo; se descarta todo lo que no sean sesiones, pasos, fechas y notas válidos, así que una copia no puede contaminar el prototipo.
- **XSS**: todo lo que escribes pasa por `esc()` antes de llegar al DOM.
- **Borrado con confirmación**: hay que escribir `BORRAR` para vaciar el progreso.
- **Laboratorio encerrado**: solo en `127.0.0.1`, sin salida a Internet y sin privilegios de más; la API de ZAP no se publica.
- **Uso ético**: el contenido enseña a atacar laboratorios propios. Lanzar ZAP contra sistemas sin autorización es delito.

Cada defensa tiene su comprobación en las pruebas. Para informar de un fallo, lee [SECURITY.md](SECURITY.md).

## <img src="docs/assets/icons/book-open.svg" width="20" height="20" valign="middle"/> Criterios y fuentes

- [Documentación oficial de ZAP](https://www.zaproxy.org/docs/), sus vídeos y el [Automation Framework](https://www.zaproxy.org/docs/automate/automation-framework/).
- [OWASP Web Security Testing Guide v4.2](https://wstg.owasp.org/v4.2/), citada con enlace versionado como recomienda OWASP.
- [PortSwigger Web Security Academy](https://portswigger.net/web-security) para los laboratorios en línea.
- [Ficha del eWPT de INE](https://ine.com/security/certifications/ewpt-certification) para los dominios del examen.
- Los 147 enlaces se comprobaron antes de entrar y `scripts/links.mjs` los vuelve a comprobar cada lunes.

## <img src="docs/assets/icons/triangle-alert.svg" width="20" height="20" valign="middle"/> Limitaciones conocidas

- **Las duraciones son estimaciones** para planificar, no medidas.
- **Progreso sin cifrar en el `localStorage` del navegador.** Usa la copia en JSON para moverlo de equipo.
- **Los laboratorios en línea** (Web Security Academy) no forman parte de `lab/`.
- **DVWA solo publica la etiqueta `latest`**: va fijada por digest y Dependabot actualiza ese digest.
- **No es una certificación.** Te prepara para el eWPT; no lo sustituye.

## <img src="docs/assets/icons/folder-tree.svg" width="20" height="20" valign="middle"/> Estructura

```
zap-lab/
├── 🌐 zap-lab.html               La aplicación compilada, lista para abrir
├── 🧩 src/
│   ├── index.html                Plantilla con la CSP
│   ├── data.js                   12 sesiones · 101 recursos · pruebas WSTG v4.2
│   ├── about.js                  «Acerca de»: versión, autor y ecosistema
│   ├── app.js                    Vistas, estado, componentes y eventos
│   ├── style.css                 Tokens, temas, acentos, barra lateral y móvil
│   └── pin.css                   Componentes de Pin UI
├── 🧪 lab/                        Laboratorio Docker aislado
│   ├── compose.yaml              Juice Shop · DVWA · WebGoat · ZAP, fijados por digest
│   ├── lab.sh                    up · scan · status · down · reset
│   ├── gateway/nginx.conf        Único punto publicado (127.0.0.1)
│   └── zap/plans/                Planes del Automation Framework (baseline y full)
├── 📦 vendor/                    Iconos Lucide (ISC) y tipografías Geist (OFL)
├── 🛠️ scripts/                    build · links · capturas · readme-assets
├── 🧪 tests/                      data · lab · e2e · a11y (+ _browser.mjs)
├── 📄 docs/                       Capturas, cabecera, pie, iconos y fichas del README
├── 🗺️ ROADMAP.md · CHANGELOG.md · SECURITY.md · THIRD-PARTY-NOTICES.md
├── ⚙️ .github/                    workflows/ci.yml · dependabot.yml
└── ▲ vercel.json                 Build y cabeceras de seguridad
```

## <img src="docs/assets/icons/compass.svg" width="20" height="20" valign="middle"/> Aviso de independencia

ZAP Lab es una herramienta de estudio independiente. No tiene relación con Checkmarx, el proyecto ZAP, OWASP, PortSwigger ni INE. ZAP, OWASP, Juice Shop, DVWA, WebGoat, PortSwigger, Burp Suite y eWPT son marcas de sus titulares. Fuera del laboratorio, prueba solo sistemas para los que tengas autorización por escrito.

## <img src="docs/assets/icons/scale.svg" width="20" height="20" valign="middle"/> Licencia

Software propietario · © 2026 Yoandy Ramírez Delgado. Todos los derechos reservados. Consulta las condiciones en [LICENSE](LICENSE).

Componentes de terceros: iconos de [Lucide](https://lucide.dev) (ISC) en la aplicación y en este README, componentes de [Pin UI](https://www.pinui.xyz/) de Rachit Thakur (MIT), tipografías [Geist y Geist Mono](https://vercel.com/font) (SIL OFL 1.1) y logotipos de [Simple Icons](https://simpleicons.org) (CC0) en la tabla `zap-lab.yaml`. Para las pruebas, [Playwright](https://playwright.dev) (Apache-2.0) y [axe-core](https://github.com/dequelabs/axe-core) (MPL-2.0). Las imágenes del laboratorio conservan sus licencias. Detalle en [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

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

**Otras herramientas del autor**

| Herramienta | Para qué |
|---|---|
| [curl-lab](https://github.com/heindall92/curl-lab) | Reproducir a mano con curl lo que encuentras con ZAP (OWASP Top 10 y WSTG) |
| [Megalodon](https://github.com/heindall92/megalodon) | Ver el mismo tráfico en Wireshark |
| [RiskManager-Jr](https://github.com/heindall92/RiskManager-Jr) | Aprender a auditar IA (LLM) y SaaS |
| [Blue-Jr](https://github.com/heindall92/Blue-Jr) | Tu primer turno como analista SOC |
| [Rosetta](https://github.com/heindall92/rosetta_multinorma) | Cumplimiento multinorma: ENS, ISO/IEC 27001, NIS2, DORA, RGPD y más |
| [WhiteFox](https://github.com/heindall92/WhiteFox) | Gestión de vulnerabilidades desde cero |
| [Astrolabio](https://github.com/heindall92/astrolabio) | Preparar entrevistas con el método STAR |

Errores, enlaces caídos o propuestas de sesiones: abre una *issue*.

<p align="center"><img src="docs/assets/footer.svg" alt="" width="100%"/></p>
