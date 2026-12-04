# srv-reportes

Microservicio de reportes del proyecto **Gestión de Personal** (rama `srv-reportes`, puerto local `3002`, **sin base de datos propia**).

Genera el PDF de todo el personal activo consultando a srv-gestion por HTTPS (`GET /api/usuarios/completo`) con el token del usuario. Tiempo límite, reintentos y medición en las llamadas entre servicios; si gestión no responde devuelve `503`/`502` en JSON y nunca un PDF incompleto.

**Paquete npm del PDF:** [`pdfkit`](https://www.npmjs.com/package/pdfkit), instalado con:

```bash
npm install pdfkit
```

```bash
npm install
cp .env.example .env   # JWT_SECRET y GESTION_URL
npm start
```

| Método y ruta | Descripción |
|---|---|
| `GET /` | Estado del servicio |
| `GET /api/reportes/personas` | Descarga `reporte_personas_AAAA-MM-DD.pdf` (requiere token) |

Patrones: Facade, Decorator, Singleton. Documentación completa en el `README.md` de la rama `main`.
