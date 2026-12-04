// ZAP Lab · pruebas del laboratorio Docker (lab/): las garantías de seguridad que promete lab/README.md.
// Sin dependencias. Las comprobaciones estructurales usan `docker compose config` si hay Docker; si no, se omiten
// (en CI siempre lo hay). Las de texto se ejecutan siempre.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const LAB = fileURLToPath(new URL('../lab/', import.meta.url));
const composeText = readFileSync(LAB + 'compose.yaml', 'utf8');
const plans = readdirSync(LAB + 'zap/plans').filter(f => f.endsWith('.yaml'));

// Config resuelta por Compose con todos los perfiles y las variables por defecto.
function composeConfig() {
  const env = { ...process.env }; for (const k of ['LAB_BIND', 'JUICE_PORT', 'DVWA_PORT']) delete env[k];
  const r = spawnSync('docker', ['compose', '-f', LAB + 'compose.yaml', '--profile', 'all', '--profile', 'scan', 'config', '--format', 'json'], { encoding: 'utf8', env });
  return r.status === 0 ? JSON.parse(r.stdout) : null;
}
const cfg = composeConfig();
const needDocker = { skip: cfg ? false : 'docker compose no disponible' };
const LAB_HOSTS = new Set(['juice-shop', 'dvwa', 'webgoat']);

test('cada imagen está fijada por digest sha256 (nada de etiquetas que cambian solas)', () => {
  const images = [...composeText.matchAll(/^\s*image:\s*(\S+)\s*$/gm)].map(m => m[1]);
  assert.ok(images.length >= 6, 'se esperan al menos 6 imágenes');
  for (const img of images) assert.match(img, /^[\w./-]+:[\w.-]+@sha256:[0-9a-f]{64}$/, img);
});

test('solo el gateway publica puertos y siempre sobre ${LAB_BIND:-127.0.0.1}', () => {
  const ports = [...composeText.matchAll(/^\s*-\s*"([^"]*:\d+)"\s*$/gm)].map(m => m[1]);
  assert.ok(ports.length >= 4);
  for (const p of ports) assert.ok(p.startsWith('${LAB_BIND:-127.0.0.1}:'), `puerto sin bind a loopback: ${p}`);
});

test('compose resuelto: red de apps interna, puertos en 127.0.0.1 y servicios sin privilegios', needDocker, () => {
  const nets = cfg.networks;
  assert.equal(nets.apps.internal, true, 'la red de las apps debe ser internal (sin salida)');
  for (const [name, s] of Object.entries(cfg.services)) {
    assert.ok((s.security_opt || []).includes('no-new-privileges:true'), `${name}: no-new-privileges`);
    assert.deepEqual(s.cap_drop, ['ALL'], `${name}: cap_drop ALL`);
    assert.ok(!s.privileged, `${name}: privileged`);
    assert.ok(s.network_mode !== 'host', `${name}: network_mode host`);
    if (name !== 'webgoat-init') assert.ok(s.mem_limit && s.pids_limit, `${name}: límites de memoria y procesos`);
    const pub = (s.ports || []);
    if (name === 'gateway') {
      assert.ok(pub.length >= 4);
      for (const p of pub) assert.equal(p.host_ip, '127.0.0.1', `gateway publica ${p.published} fuera de loopback`);
    } else {
      assert.equal(pub.length, 0, `${name} no debe publicar puertos: solo el gateway`);
      if (s.networks) assert.deepEqual(Object.keys(s.networks), ['apps'], `${name}: solo en la red aislada`);
    }
  }
  assert.deepEqual(Object.keys(cfg.services.gateway.networks).sort(), ['apps', 'edge']);
});

test('ZAP no expone su API y solo ve la red aislada', needDocker, () => {
  const z = cfg.services.zap;
  assert.equal((z.ports || []).length, 0);
  assert.deepEqual(Object.keys(z.networks), ['apps']);
  assert.ok(z.entrypoint.includes('-silent'), 'ZAP con -silent: sin llamadas no solicitadas');
});

test('los planes de ZAP solo apuntan a los laboratorios', () => {
  assert.ok(plans.length >= 2);
  for (const f of plans) {
    const y = readFileSync(LAB + 'zap/plans/' + f, 'utf8');
    const urls = [...y.matchAll(/https?:\/\/[^\s"'\]]+/g)].map(m => m[0]);
    assert.ok(urls.length, `${f}: sin URL de destino`);
    for (const u of urls) assert.ok(LAB_HOSTS.has(new URL(u.replace(/\.\*$/, '')).hostname), `${f} apunta fuera del laboratorio: ${u}`);
    assert.match(y, /reportDir: \/zap\/wrk\/reports/, `${f}: los informes van a lab/reports`);
    if (/type: activeScan/.test(y)) assert.match(y, /maxScanDurationInMins: \d+/, `${f}: el escaneo activo necesita un tope de tiempo`);
  }
});

test('lab.sh se niega a publicar fuera de loopback sin LAB_ALLOW_EXPOSE=1', () => {
  const r = spawnSync('bash', [LAB + 'lab.sh', 'up', 'juice'], { encoding: 'utf8', env: { ...process.env, LAB_BIND: '0.0.0.0', LAB_ALLOW_EXPOSE: '', NO_COLOR: '1' } });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /expondría apps VULNERABLES/);
});

test('lab.sh no usa trap RETURN (es global en bash y rompe con set -u fuera de la función)', () => {
  assert.doesNotMatch(readFileSync(LAB + 'lab.sh', 'utf8'), /^\s*[^#\n]*\btrap\b[^\n]*\bRETURN\b/m);
});

test('el gateway reenvía cada puerto publicado a su laboratorio', () => {
  const conf = readFileSync(LAB + 'gateway/nginx.conf', 'utf8');
  for (const [port, up] of [['3000', 'juice-shop:3000'], ['4280', 'dvwa:80'], ['8081', 'webgoat:8081'], ['9090', 'webgoat:9090']]) {
    assert.match(conf, new RegExp(`listen ${port};\\s+set \\$up ${up};`), `${port} → ${up}`);
  }
  assert.match(conf, /server_tokens off/);
});
