#!/usr/bin/env bash
# ZAP Lab · gestor del laboratorio local (Docker Compose).
# Levanta Juice Shop, DVWA y WebGoat aislados en una red sin salida, publicados solo en 127.0.0.1,
# y lanza los planes del Automation Framework de ZAP contra ellos.
#
#   ./lab/lab.sh up juice         Juice Shop     → http://localhost:3000
#   ./lab/lab.sh up dvwa          DVWA           → http://localhost:4280   (admin / password)
#   ./lab/lab.sh up webgoat       WebGoat        → http://localhost:8081/WebGoat · WebWolf → :9090/WebWolf
#   ./lab/lab.sh up all           los tres
#   ./lab/lab.sh scan baseline    plan pasivo contra Juice Shop  → lab/reports/juice-baseline.{html,json}
#   ./lab/lab.sh scan full        plan con escaneo ACTIVO        → lab/reports/juice-full.{html,json}
#   ./lab/lab.sh scan dvwa        plan pasivo con SESIÓN en DVWA → lab/reports/dvwa-auth.{html,json}
#   ./lab/lab.sh scan dvwa-inyeccion   ACTIVO, solo SQLi y XSS   → lab/reports/dvwa-inyeccion.{html,json}
#   ./lab/lab.sh cookies          entra en DVWA y guarda la sesión en ./cookies.txt (para curl -b)
#   ./lab/lab.sh status | urls | logs [servicio] | down | reset | help
set -Eeuo pipefail

LAB_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
COMPOSE_FILE="$LAB_DIR/compose.yaml"
# shellcheck source=/dev/null
[[ -f "$LAB_DIR/.env" ]] && { set -a; source "$LAB_DIR/.env"; set +a; }
LAB_BIND="${LAB_BIND:-127.0.0.1}"
JUICE_PORT="${JUICE_PORT:-3000}"
DVWA_PORT="${DVWA_PORT:-4280}"
export LAB_BIND JUICE_PORT DVWA_PORT

if [[ -t 1 && -z "${NO_COLOR:-}" ]]; then B=$'\e[1m'; R=$'\e[31m'; G=$'\e[32m'; Y=$'\e[33m'; Z=$'\e[0m'; else B='' R='' G='' Y='' Z=''; fi
say()  { printf '%s▸%s %s\n' "$B" "$Z" "$*"; }
ok()   { printf '%s✓%s %s\n' "$G" "$Z" "$*"; }
warn() { printf '%s!%s %s\n' "$Y" "$Z" "$*" >&2; }
die()  { printf '%s✗%s %s\n' "$R" "$Z" "$*" >&2; exit 1; }

dc() { docker compose -f "$COMPOSE_FILE" --project-directory "$LAB_DIR" "$@"; }

usage() { sed -n '2,15p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'; }

check_bind() { # antes que nada: nunca publicar apps vulnerables fuera de loopback sin pedirlo expresamente
  case "$LAB_BIND" in
    127.*|::1|localhost) ;;
    *) [[ "${LAB_ALLOW_EXPOSE:-0}" == 1 ]] \
         || die "LAB_BIND=$LAB_BIND expondría apps VULNERABLES a tu red. Si es lo que quieres (p. ej. una VM aislada), exporta LAB_ALLOW_EXPOSE=1."
       warn "Publicando los laboratorios en $LAB_BIND: cualquiera que alcance esa interfaz puede atacarlos." ;;
  esac
}

preflight() {
  check_bind
  command -v docker >/dev/null 2>&1 || die "No encuentro docker. Instala Docker Engine o Docker Desktop."
  docker compose version >/dev/null 2>&1 || die "Hace falta Docker Compose v2 (docker compose)."
  docker info >/dev/null 2>&1 || die "El demonio de Docker no responde (¿está arrancado? ¿tu usuario está en el grupo docker?)."
}

port_busy() { # ¿hay algo escuchando ya en el puerto TCP $1 del host?
  if command -v ss >/dev/null 2>&1; then ss -Hltn "sport = :$1" 2>/dev/null | grep -q .
  elif command -v lsof >/dev/null 2>&1; then lsof -nP -iTCP:"$1" -sTCP:LISTEN >/dev/null 2>&1
  else (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null; fi
}

check_ports() { # puertos que necesita el gateway; si ya es nuestro, no es un conflicto
  dc ps --status running --services 2>/dev/null | grep -qx gateway && return 0
  local p busy=()
  for p in "$JUICE_PORT" "$DVWA_PORT" 8081 9090; do port_busy "$p" && busy+=("$p"); done
  ((${#busy[@]} == 0)) || die "Puertos ocupados en el host: ${busy[*]}. Libéralos o cambia JUICE_PORT/DVWA_PORT en lab/.env (8081 y 9090 son fijos por WebGoat)."
}

profiles_for() {
  case "${1:-juice}" in
    juice|juice-shop) echo "juice:gateway juice-shop" ;;
    dvwa)             echo "dvwa:gateway dvwa dvwa-db" ;;
    webgoat)          echo "webgoat:gateway webgoat-init webgoat" ;;
    all)              echo "all:" ;;
    *) die "Laboratorio desconocido: $1 (usa juice, dvwa, webgoat o all)" ;;
  esac
}

# DVWA arranca sin tablas: rellena la base de datos como el botón «Create / Reset Database» de setup.php.
dvwa_setup() {
  local base="http://127.0.0.1:$DVWA_PORT" jar token
  jar="$(mktemp)"   # sin trap RETURN: en bash es global y salta en otras funciones con set -u
  token="$(curl -fsS -c "$jar" -b "$jar" "$base/setup.php" | grep -o "name='user_token' value='[0-9a-f]*'" | grep -o "[0-9a-f]\{16,\}" | head -1)" \
    || { rm -f "$jar"; warn "No pude leer setup.php de DVWA: crea la base de datos a mano en $base/setup.php"; return 0; }
  if curl -fsS -c "$jar" -b "$jar" -o /dev/null --data-urlencode "create_db=Create / Reset Database" --data-urlencode "user_token=$token" "$base/setup.php"; then
    ok "Base de datos de DVWA creada (usuario admin / password)"
  else
    warn "La creación de la base de datos de DVWA falló: hazlo a mano en $base/setup.php"
  fi
  rm -f "$jar"
}

# Entra en DVWA y guarda la sesión en ./cookies.txt, para los curl del Taller y del Entreno (curl -b cookies.txt …).
cmd_cookies() {
  local base="http://localhost:$DVWA_PORT" out="cookies.txt" token
  dc ps --status running --services 2>/dev/null | grep -qx dvwa || die "DVWA no está levantado: ./lab/lab.sh up dvwa"
  rm -f "$out"
  # «localhost» y no 127.0.0.1: la cookie queda atada a ese nombre, que es el que usan los ejercicios.
  token="$(curl -fsS -c "$out" -b "$out" "$base/login.php" | grep -o "name='user_token' value='[0-9a-f]*'" | grep -o "[0-9a-f]\{16,\}" | head -1)" || die "No pude leer login.php de DVWA."
  curl -fsS -c "$out" -b "$out" -o /dev/null --data-urlencode "username=admin" --data-urlencode "password=password" --data-urlencode "Login=Login" --data-urlencode "user_token=$token" "$base/login.php"
  curl -fsS -b "$out" "$base/index.php" | grep -q "logout.php" || die "DVWA no aceptó admin / password: ¿has creado la base de datos? (./lab/lab.sh up dvwa)"
  chmod 600 "$out"
  ok "Sesión de DVWA guardada en $PWD/$out. Úsala con: curl -b cookies.txt …"
}

urls() {
  local running; running="$(dc ps --status running --services 2>/dev/null || true)"
  local host="$LAB_BIND"; [[ "$host" == 127.* ]] && host=localhost
  grep -qx juice-shop <<<"$running" && echo "  Juice Shop  http://$host:$JUICE_PORT"
  grep -qx dvwa       <<<"$running" && echo "  DVWA        http://$host:$DVWA_PORT   (admin / password, seguridad «low»)"
  grep -qx webgoat    <<<"$running" && echo "  WebGoat     http://$host:8081/WebGoat   ·   WebWolf http://$host:9090/WebWolf"
  [[ -n "$running" ]] || echo "  (no hay laboratorios levantados)"
  echo
  echo "  Consejo: Firefox no manda «localhost» al proxy. Usa el navegador que lanza ZAP (Manual Explore)"
  echo "  o pon network.proxy.allow_hijacking_localhost=true en el perfil de laboratorios."
}

cmd_up() {
  local spec profile services
  spec="$(profiles_for "${1:-juice}")"; profile="${spec%%:*}"; services="${spec#*:}"
  preflight; check_ports
  say "Levantando «$profile» (la primera vez descarga las imágenes)…"
  # shellcheck disable=SC2086  # $services es una lista de palabras a propósito
  dc --profile "$profile" up -d --wait --wait-timeout "${LAB_WAIT:-300}" $services
  if [[ "$profile" == dvwa || "$profile" == all ]]; then dvwa_setup; fi
  ok "Laboratorio listo. Solo escucha en $LAB_BIND y las apps no tienen salida a Internet."
  urls
}

cmd_scan() {
  local plan="${1:-baseline}" app file
  case "$plan" in
    baseline|full)  app=juice-shop file="juice-$plan" ;;
    dvwa)           app=dvwa       file=dvwa-auth ;;
    dvwa-inyeccion) app=dvwa       file=dvwa-inyeccion ;;
    *) die "Plan desconocido: $plan (usa baseline, full, dvwa o dvwa-inyeccion)" ;;
  esac
  local lab="${app%-shop}"
  preflight
  dc ps --status running --services 2>/dev/null | grep -qx "$app" || die "$app no está levantado: ./lab/lab.sh up $lab"
  case "$plan" in
    full)           warn "El plan «full» lanza un escaneo ACTIVO (ataques reales) contra tu Juice Shop local. Tope: 20 min." ;;
    dvwa-inyeccion) warn "Este plan ATACA dos ejercicios de tu DVWA local (inyección SQL y XSS reflejado). Tope: 6 min." ;;
  esac
  mkdir -p "$LAB_DIR/reports"
  # La imagen de ZAP corre como el usuario zap (uid 1000): necesita escribir los informes.
  chmod a+rwx "$LAB_DIR/reports"
  rm -f "$LAB_DIR/reports/$file.html" "$LAB_DIR/reports/$file.json"   # si el plan falla, no se confunde con el informe anterior
  say "Ejecutando el plan $file.yaml con ZAP en la red aislada…"
  local rc=0
  dc --profile scan --profile "$lab" run --rm --no-deps zap -autorun "/zap/wrk/plans/$file.yaml" || rc=$?
  if [[ -s "$LAB_DIR/reports/$file.json" ]]; then
    ok "Informes: lab/reports/$file.html y lab/reports/$file.json"
    summarize "$LAB_DIR/reports/$file.json"
    say "Abre lab/reports/$file.json en el Taller de ZAP Lab para hacer el triaje."
  fi
  return "$rc"
}

summarize() { # alertas por riesgo, sin dependencias más allá de python3 (opcional)
  command -v python3 >/dev/null 2>&1 || return 0
  python3 -I - "$1" <<'PY'
import json, sys, collections
rep = json.load(open(sys.argv[1], encoding="utf-8"))
c = collections.Counter()
for site in rep.get("site", []):
    for a in site.get("alerts", []):
        c[a.get("riskdesc", "?").split(" ")[0]] += 1
order = ["High", "Medium", "Low", "Informational"]
print("  Alertas: " + " · ".join(f"{k} {c.get(k, 0)}" for k in order))
PY
}

cmd_status() { preflight; dc --profile all --profile scan ps; echo; urls; }

case "${1:-help}" in
  up)     shift; cmd_up "$@" ;;
  scan)   shift; cmd_scan "$@" ;;
  status|ps) cmd_status ;;
  urls)   urls ;;
  cookies) cmd_cookies ;;
  logs)   shift; dc --profile all --profile scan logs --tail 200 "$@" ;;
  down)   dc --profile all --profile scan down --remove-orphans; ok "Laboratorio parado (los datos se conservan)." ;;
  reset)  dc --profile all --profile scan down --remove-orphans --volumes; ok "Laboratorio parado y datos borrados (DVWA y la configuración de ZAP)." ;;
  help|-h|--help) usage ;;
  *) usage; exit 2 ;;
esac
