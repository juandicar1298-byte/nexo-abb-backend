// Postgres de prueba en tu PC (PGlite), sin instalar nada más ni usar Supabase.
// PGlite atiende una sola conexión a la vez, así que cada servicio tiene su propia base
// (no comparten tablas: autenticación usa el esquema authentication y gestión personal_management).
//   srv-autenticacion -> postgres://postgres:postgres@127.0.0.1:55432/postgres
//   srv-gestion       -> postgres://postgres:postgres@127.0.0.1:55433/postgres
// Los datos quedan en db-local/datos-* (bórralas para empezar de cero).
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const aqui = (ruta) => fileURLToPath(new URL(ruta, import.meta.url));
const esquema = readFileSync(aqui('../schema.sql'), 'utf8');

const bases = [];
for (const [nombre, puerto] of [['autenticacion', 55432], ['gestion', 55433]]) {
  const db = await PGlite.create(aqui(`./datos-${nombre}`));
  await db.exec(esquema); // idempotente: no borra datos
  const servidor = new PGLiteSocketServer({ db, host: '127.0.0.1', port: puerto, maxConnections: 1 });
  await servidor.start();
  bases.push({ db, servidor });
  console.log(`[db-local] base de ${nombre} lista en 127.0.0.1:${puerto}`);
}

const cerrar = async () => {
  for (const { db, servidor } of bases) { await servidor.stop(); await db.close(); }
  process.exit(0);
};
process.on('SIGINT', cerrar);
process.on('SIGTERM', cerrar);
