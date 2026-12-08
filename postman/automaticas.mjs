// Copia la colección sin las carpetas manuales (02 registro por correo y 03 Google),
// que necesitan leer un correo o usar el navegador. Uso: node postman/automaticas.mjs <entrada> <salida>
import { readFileSync, writeFileSync } from 'node:fs';

const [, , entrada, salida] = process.argv;
const coleccion = JSON.parse(readFileSync(entrada, 'utf8'));
coleccion.item = coleccion.item.filter((c) => !/^(02|03) /.test(c.name));
writeFileSync(salida, JSON.stringify(coleccion));
console.log(`Carpetas automáticas: ${coleccion.item.map((c) => c.name.slice(0, 2)).join(', ')}`);
