# Laboratorio local de ZAP Lab

Los tres laboratorios de las prácticas (OWASP Juice Shop, DVWA y WebGoat con WebWolf) y un ZAP sin interfaz para las sesiones 06, 07 y 11, con un solo comando, aislados y reproducibles.

> [!WARNING]
> Son aplicaciones **vulnerables a propósito**. Este laboratorio las encierra para que solo tú puedas atacarlas. No cambies `LAB_BIND` a una IP de tu red salvo dentro de una VM aislada.

## Arranque

Requisitos: Docker Engine o Docker Desktop con Compose v2, y `curl`. En Windows, desde WSL2 o Git Bash.

```bash
./lab/lab.sh up juice        # sesiones 01-05, 10 y 11
./lab/lab.sh up dvwa         # sesiones 06-10 (crea la base de datos sola)
./lab/lab.sh up webgoat      # sesiones 08-09
./lab/lab.sh up all          # los tres (unos 3 GB de RAM)

./lab/lab.sh status          # qué está levantado y dónde
./lab/lab.sh down            # parar, conservando datos
./lab/lab.sh cookies         # entra en DVWA y guarda la sesión en ./cookies.txt (curl -b)
./lab/lab.sh reset           # parar y borrar datos (DVWA, usuarios de WebGoat, config de ZAP)
```

| Laboratorio | URL | Credenciales |
|---|---|---|
| Juice Shop | http://localhost:3000 | regístrate dentro |
| DVWA | http://localhost:4280 | `admin` / `password`, seguridad `low` |
| WebGoat | http://localhost:8081/WebGoat | regístrate dentro |
| WebWolf | http://localhost:9090/WebWolf | el mismo usuario de WebGoat |

WebGoat va en el **8081**, no en el 8080 de su documentación, porque el 8080 es el proxy de ZAP de escritorio y chocaban. Juice Shop y DVWA admiten otro puerto con `JUICE_PORT` y `DVWA_PORT` en `lab/.env` (copia `lab/.env.example`).

### ZAP de escritorio contra el laboratorio

Firefox y Chrome no mandan `localhost` al proxy. Tres salidas, de más a menos cómoda:

1. Lanza el navegador desde ZAP (**Quick Start → Manual Explore**): ya va por el proxy.
2. En el perfil de laboratorios de Firefox, `about:config` → `network.proxy.allow_hijacking_localhost = true`.
3. Dale nombre al laboratorio: añade `127.0.0.1 juice.lab dvwa.lab` a tu fichero `hosts` y entra por `http://juice.lab:3000` o `http://dvwa.lab:4280`. Los navegadores solo se saltan el proxy para `localhost` y las IP de loopback escritas tal cual, no para un nombre.

## Escaneo sin interfaz (sesiones 06, 07 y 11)

```bash
./lab/lab.sh up juice
./lab/lab.sh scan baseline   # spider + AJAX spider + pasivo. No ataca. ~2 min
./lab/lab.sh scan full       # añade escaneo ACTIVO, con tope de 20 min

./lab/lab.sh up dvwa
./lab/lab.sh scan dvwa             # entra como admin y recorre DVWA con sesión. Pasivo, no ataca
./lab/lab.sh scan dvwa-inyeccion   # ATACA dos páginas, solo con las reglas de SQLi y XSS reflejado
```

Los dos planes de DVWA llevan **controles que fallan a propósito**, porque un escaneo en verde puede no haber hecho nada:

| Plan | Falla (código 1) si… | Por qué |
|---|---|---|
| `dvwa-auth` | el spider encuentra menos de 100 URL | Sin sesión solo se ven 11; con ella, unas 278. Pocas URL significan que no entró |
| `dvwa-inyeccion` | no aparecen la SQLi (40018) y el XSS (40012) | Están ahí. Si no salen, el escaneo no atacó: pasa si la URL no lleva parámetros |


Los informes salen en `lab/reports/<plan>.html` y `.json`, con un resumen por riesgo en la terminal. Los planes son YAML del [Automation Framework](https://www.zaproxy.org/docs/automate/automation-framework/) en `lab/zap/plans/`: cópialos, cámbialos y vuelve a lanzarlos; es el ejercicio de la sesión. El **Taller** de la aplicación revisa un plan antes de lanzarlo y abre el `.json` para hacer el triaje.

## Cómo está aislado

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
    Z --> D
  end
  apps -.-x I((Internet / tu LAN))
```

| Garantía | Cómo | Dónde se comprueba |
|---|---|---|
| Nadie de tu red alcanza los laboratorios | Solo el gateway publica puertos y solo en `127.0.0.1`; `lab.sh` se niega a otra IP sin `LAB_ALLOW_EXPOSE=1` | `tests/lab.test.mjs` y CI (`ss -ltn`) |
| Una app comprometida no sale a Internet ni a tu LAN | Las apps solo están en una red `internal: true` | CI: `wget` desde la red del lab debe fallar |
| La API de ZAP no queda abierta | El contenedor de ZAP no publica puertos y solo ve la red aislada; arranca con `-silent -notel` | `tests/lab.test.mjs` |
| Lo de hoy es lo de mañana | Todas las imágenes fijadas por versión y digest `sha256`; Dependabot propone las subidas y la CI las prueba | `tests/lab.test.mjs` |
| Mínimo privilegio | `no-new-privileges`, `cap_drop: ALL` (y solo las capacidades que Apache y MariaDB necesitan), límites de memoria y procesos, gateway de solo lectura | `tests/lab.test.mjs` |

Por qué no basta con `docker run -p 3000:3000 bkimminich/juice-shop`: escucha en `0.0.0.0`, así que cualquiera en tu wifi puede usar tu Juice Shop, y en Linux Docker inserta sus reglas antes que `ufw` o `firewalld`, de modo que el cortafuegos no lo para.

## Límites conocidos

- La contraseña de la base de datos de DVWA es la de su proyecto (`p@ssw0rd`); vive solo en la red aislada. Cámbiala con `DVWA_DB_PASSWORD` si quieres.
- Lanzar `docker compose` a mano con `LAB_BIND=0.0.0.0` se salta el freno de `lab.sh`. El freno es para despistes, no para ti.
- DVWA solo publica la etiqueta `latest`: va fijada por digest y Dependabot actualiza ese digest.
- Las prácticas de la Web Security Academy de PortSwigger son en línea y no forman parte de este laboratorio.
