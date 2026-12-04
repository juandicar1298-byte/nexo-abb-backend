# srv-gestion

Microservicio de gestión de personal del proyecto **Gestión de Personal** (rama `srv-gestion`, puerto local `3000`, esquema `personal_management`).

CRUD de personas (`USUARIO`), teléfonos (`TELEFONO`), redes sociales (`RED_SOCIAL`) y perfiles sociales (`PERFIL_SOCIAL`). **Todas las rutas requieren** `Authorization: Bearer <token>` emitido por srv-autenticacion (correo, Google o Facebook).

```bash
npm install
cp .env.example .env   # completar valores
npm start
```

| Recurso | Endpoints |
|---|---|
| Personas | `GET /api/usuarios` · `GET /api/usuarios/completo` · `GET /api/usuarios/:id` · `POST /api/usuarios` · `PUT /api/usuarios/:id` · `DELETE /api/usuarios/:id` |
| Teléfonos | `GET /api/telefonos` · `GET /api/telefonos/usuario/:usuarioId` · `GET /api/telefonos/:id` · `POST /api/telefonos` · `PUT /api/telefonos/:id` · `DELETE /api/telefonos/:id` |
| Redes sociales | `GET /api/redes-sociales` · `GET /api/redes-sociales/:id` · `POST /api/redes-sociales` · `PUT /api/redes-sociales/:id` · `DELETE /api/redes-sociales/:id` |
| Perfiles sociales | `GET /api/perfiles-sociales` · `GET /api/perfiles-sociales/usuario/:usuarioId` · `GET/PUT/DELETE /api/perfiles-sociales/:redSocialId/:usuarioId` · `POST /api/perfiles-sociales` |

Reglas: borrado lógico de personas, edad calculada en el servidor, fecha de nacimiento no futura, tipos de teléfono `Celular | Fijo | Trabajo | Otro`, sin perfiles duplicados por red (`409`), no se borra una red con perfiles (`409`).

Patrones: Chain of Responsibility, Repository, Singleton. Documentación completa en el `README.md` de la rama `main`.
