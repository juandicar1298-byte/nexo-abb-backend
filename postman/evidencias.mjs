// Convierte el resultado de newman (--reporters json) en páginas HTML de evidencia,
// una por carpeta de la colección, SIN secretos: oculta contraseñas, tokens y el correo de la cuenta de prueba.
// Uso: node postman/evidencias.mjs <resultado-newman.json> <carpeta-salida> [correo-a-ocultar]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const [, , entrada, salida, correoOculto = ''] = process.argv;
if (!entrada || !salida) {
  console.error('Uso: node postman/evidencias.mjs <resultado-newman.json> <carpeta-salida> [correo]');
  process.exit(1);
}
const { collection, run } = JSON.parse(readFileSync(entrada, 'utf8'));
mkdirSync(salida, { recursive: true });

// id de cada petición -> carpeta
const carpetaDe = new Map();
for (const carpeta of collection.item) for (const it of carpeta.item || []) carpetaDe.set(it.id, carpeta.name);

const enmascararCorreo = (c) => {
  const [u, d] = c.split('@');
  return `${u.slice(0, 2)}•••@${d ? d.replace(/^[^.]+/, '•••') : '•••'}`;
};
function limpiar(texto) {
  let t = String(texto ?? '');
  t = t.replace(/("password"\s*:\s*")[^"]*(")/gi, '$1••••••••$2');
  t = t.replace(/("token"\s*:\s*")[^"]*(")/gi, '$1eyJ… (oculto)$2');
  t = t.replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, 'eyJ… (oculto)');
  if (correoOculto) t = t.split(correoOculto).join(enmascararCorreo(correoOculto));
  return t;
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function url(u) {
  if (typeof u === 'string') return u;
  const host = Array.isArray(u.host) ? u.host.join('.') : u.host;
  const path = Array.isArray(u.path) ? u.path.join('/') : (u.path || '');
  return `${u.protocol}://${host}${u.port ? `:${u.port}` : ''}/${path}`;
}
function cuerpoRespuesta(res) {
  if (!res) return '(sin respuesta)';
  const tipo = (res.header || []).find((h) => h.key.toLowerCase() === 'content-type')?.value || '';
  const bytes = Buffer.from(res.stream?.data || []);
  if (tipo.includes('application/pdf')) return `[Archivo PDF de ${(bytes.length / 1024).toFixed(1)} KB: reporte descargado]`;
  const texto = bytes.toString('utf8');
  try {
    const json = JSON.parse(texto);
    const lineas = JSON.stringify(json, null, 2).split('\n');
    return lineas.length > 22 ? `${lineas.slice(0, 22).join('\n')}\n  … (${lineas.length - 22} líneas más)` : lineas.join('\n');
  } catch {
    return texto.slice(0, 1200);
  }
}

const ejecuciones = run.executions.map((e) => {
  const cabeceras = e.response?.header || [];
  const disp = cabeceras.find((h) => h.key.toLowerCase() === 'content-disposition')?.value;
  const loc = cabeceras.find((h) => h.key.toLowerCase() === 'location')?.value;
  return {
    carpeta: carpetaDe.get(e.item.id) || 'Otras',
    nombre: e.item.name,
    metodo: e.request.method,
    url: url(e.request.url),
    conToken: (e.request.header || []).some((h) => h.key.toLowerCase() === 'authorization'),
    cuerpo: e.request.body?.raw ? limpiar(e.request.body.raw) : '',
    codigo: e.response?.code,
    estado: e.response?.status,
    ms: e.response?.responseTime,
    extra: [disp && `Content-Disposition: ${disp}`, loc && `Location: ${loc.split('?')[0]}?… (state oculto)`].filter(Boolean),
    respuesta: limpiar(cuerpoRespuesta(e.response)),
    pruebas: (e.assertions || []).map((a) => ({ texto: a.assertion, ok: !a.error })),
  };
});

const fecha = new Intl.DateTimeFormat('es-CO', { dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Bogota' }).format(new Date());
const css = `
  *{box-sizing:border-box} body{margin:0;padding:28px;background:#f4f5f7;font:14px/1.45 "Segoe UI",system-ui,sans-serif;color:#1d2330;width:1100px}
  h1{margin:0 0 4px;font-size:22px} .sub{color:#5b6475;margin-bottom:20px}
  .card{background:#fff;border:1px solid #dfe3ea;border-radius:10px;padding:14px 16px;margin-bottom:14px}
  .fila{display:flex;align-items:center;gap:10px;flex-wrap:wrap} .nombre{font-weight:600;font-size:15px}
  .m{font:600 12px Consolas,monospace;padding:2px 7px;border-radius:5px;color:#fff}
  .GET{background:#2f7d4f}.POST{background:#b26a00}.PUT{background:#2a5fb0}.DELETE{background:#b23a3a}
  .u{font:13px Consolas,monospace;color:#333;word-break:break-all} .cod{font:600 13px Consolas,monospace;padding:2px 8px;border-radius:5px}
  .c2{background:#e3f4ea;color:#1c6b3c}.c3{background:#e6eefb;color:#234f99}.c4{background:#fdf0dc;color:#8a5200}.c5{background:#fbe3e3;color:#9a2525}
  .ms{color:#7a8294;font-size:12px} .tok{font-size:12px;color:#5b6475}
  pre{margin:8px 0 0;background:#0f1522;color:#d9e1ee;padding:10px 12px;border-radius:7px;font:12.5px/1.4 Consolas,monospace;white-space:pre-wrap;word-break:break-all}
  .lbl{font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#7a8294;margin-top:8px}
  ul{margin:8px 0 0;padding-left:0;list-style:none} li{font-size:13px} .ok{color:#1c6b3c}.no{color:#9a2525}
  table{border-collapse:collapse;width:100%;background:#fff;border:1px solid #dfe3ea} td,th{padding:6px 10px;border-bottom:1px solid #eceff4;text-align:left;font-size:13px}
  th{background:#eef1f6} .tot{display:flex;gap:14px;margin-bottom:16px} .tot div{background:#fff;border:1px solid #dfe3ea;border-radius:10px;padding:10px 16px}
  .tot b{display:block;font-size:22px}`;

const tarjeta = (e) => `
  <div class="card">
    <div class="fila"><span class="nombre">${esc(e.nombre)}</span></div>
    <div class="fila" style="margin-top:6px"><span class="m ${e.metodo}">${e.metodo}</span><span class="u">${esc(e.url)}</span></div>
    <div class="fila" style="margin-top:6px"><span class="cod c${String(e.codigo)[0]}">${e.codigo} ${esc(e.estado || '')}</span>
      <span class="ms">${e.ms ?? '-'} ms</span><span class="tok">${e.conToken ? 'Authorization: Bearer eyJ… (oculto)' : 'sin token'}</span></div>
    ${e.cuerpo ? `<div class="lbl">Cuerpo enviado</div><pre>${esc(e.cuerpo)}</pre>` : ''}
    ${e.extra.length ? `<div class="lbl">Cabeceras</div><pre>${esc(e.extra.join('\n'))}</pre>` : ''}
    <div class="lbl">Respuesta</div><pre>${esc(e.respuesta)}</pre>
    <ul>${e.pruebas.map((p) => `<li class="${p.ok ? 'ok' : 'no'}">${p.ok ? '✔' : '✘'} ${esc(p.texto)}</li>`).join('')}</ul>
  </div>`;

const pagina = (titulo, cuerpo) => `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${esc(titulo)}</title><style>${css}</style></head>
<body><h1>${esc(titulo)}</h1><div class="sub">Colección Postman ejecutada con newman contra los servicios desplegados en Render · ${esc(fecha)}</div>${cuerpo}</body></html>`;

const carpetas = [...new Set(ejecuciones.map((e) => e.carpeta))];
const archivos = [];
for (const c of carpetas) {
  const nombre = `${c.slice(0, 2)}_${c.slice(3).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\(.*?\)/g, '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}.html`;
  writeFileSync(join(salida, nombre), pagina(c, ejecuciones.filter((e) => e.carpeta === c).map(tarjeta).join('')));
  archivos.push(nombre);
}

const pruebas = ejecuciones.flatMap((e) => e.pruebas);
const fallidas = pruebas.filter((p) => !p.ok).length;
const resumen = `
  <div class="tot"><div>Peticiones<b>${ejecuciones.length}</b></div><div>Verificaciones<b>${pruebas.length}</b></div>
  <div>Correctas<b class="ok">${pruebas.length - fallidas}</b></div><div>Fallidas<b class="${fallidas ? 'no' : 'ok'}">${fallidas}</b></div></div>
  <table><tr><th>Carpeta</th><th>Petición</th><th>Método</th><th>Código</th><th>ms</th><th>Pruebas</th></tr>
  ${ejecuciones.map((e) => `<tr><td>${esc(e.carpeta.slice(0, 2))}</td><td>${esc(e.nombre)}</td><td><span class="m ${e.metodo}">${e.metodo}</span></td>
    <td><span class="cod c${String(e.codigo)[0]}">${e.codigo}</span></td><td>${e.ms ?? '-'}</td>
    <td class="${e.pruebas.every((p) => p.ok) ? 'ok' : 'no'}">${e.pruebas.filter((p) => p.ok).length}/${e.pruebas.length}</td></tr>`).join('')}
  </table>`;
writeFileSync(join(salida, '00_resumen.html'), pagina('Resumen de pruebas', resumen));
console.log(`Evidencias en ${salida}: 00_resumen.html, ${archivos.join(', ')}`);
console.log(`Verificaciones: ${pruebas.length - fallidas}/${pruebas.length} correctas`);
