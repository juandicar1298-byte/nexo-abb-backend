# Evidencias

Capturas sin secretos visibles: contraseñas, tokens y claves están ocultos, y el correo de la cuenta de prueba aparece enmascarado.

| # | Evidencia | Archivo |
|---|---|---|
| 1 | Despliegue de cada servicio en Render con su rama (Live, Blueprint) | `01_render_autenticacion.png` (srv-autenticacion), `01_render_gestion.png` (srv-gestion), `01_render_reportes.png` (srv-reportes) |
| 2 | Registro y correo de verificación recibido | `02_registro.png`, `02_correo_verificacion.png` (enviado por EmailJS), `02_verificar_codigo.png` |
| 3 | Ingreso con Google (cuenta verificada, método Google) | `03_google.png` (Cuenta), `03_google_inicio.png` (pantalla de inicio ya adentro) |
| 4 | Ingreso con Facebook | No aplica: Facebook no está configurado en este despliegue (ver README) |
| 5 | Una operación de cada recurso (personas, teléfonos, redes, perfiles) | `pruebas/04_personas.png`, `pruebas/05_redes-sociales.png`, `pruebas/06_telefonos.png`, `pruebas/07_perfiles-sociales.png` |
| 6 | Errores controlados (400, 401, 403, 404, 409) | `errores-controlados/*.png` (ya hechas contra Render, sin cuenta), `pruebas/01_autenticacion.png` y los casos de error de cada recurso |
| 7 | Reporte descargado | `pruebas/08_reporte-pdf.png`, `08_reporte_pdf_pag1.png`, `08_reporte_pdf_pag2.png` y `../reporte_ejemplo.pdf` |
| — | Resumen de la ejecución de la colección Postman (newman) contra Render: 50 peticiones, 114/114 verificaciones | `pruebas/00_resumen.png` |

Las capturas de `pruebas/` salen de `postman/ejecutar-pruebas.ps1`. Ese script corre la colección contra Render
y escribe una página HTML por carpeta; cada página se convierte en PNG.

`errores-controlados/` tiene las peticiones de la colección que no necesitan la cuenta de prueba:
estado de los servicios, datos inválidos, sin token, token falso, código OAuth inválido y redirección a Google.
Se ejecutaron contra Render el 7 de diciembre de 2026: 14 peticiones, 31 de 31 verificaciones correctas.
