# Podología Integral — Aplicación Web Full Stack

Aplicación web full stack para la gestión de turnos, solicitudes a domicilio, reseñas de pacientes y seguimiento clínico del consultorio **Podología Integral** (Patricia Bustos, Mat. N° 65639), ubicado en Calle 146 N° 1402 esq. 61, Los Hornos, La Plata, Buenos Aires.

## Demo en producción

- **Frontend (Vercel):** `https://vercel.app`
- **Backend API (Render):** `https://onrender.com`
- **Base de datos:** MySQL 8.4 gestionada en Aiven

## Funcionalidades principales

### Pacientes y visitantes
- **Catálogo de tratamientos:** listado dinámico de 11 servicios desde MySQL (incluyendo pie diabético, uñas encarnadas, onicoplastia, brackets y reflexología) con acceso directo al turnero.
- **Turnero online:** selección de tratamiento, fecha (bloqueo de sábados y domingos) y horarios disponibles en tiempo real de lunes a viernes de 9:00 a 18:00 hs.
- **Atención a domicilio:** formulario específico para pacientes con movilidad reducida o internados.
- **Autenticación:** registro e inicio de sesión con validación de confirmación de contraseña y control para mostrar u ocultar la clave.
- **Ubicación y contacto:** mapa interactivo del consultorio, enlace directo de navegación y botón flotante de WhatsApp.
- **Reseñas:** envío de calificaciones de 1 a 5 estrellas y comentarios por parte de pacientes registrados, sujetos a aprobación previa.

### Panel de administración (Patricia)
- **Recordatorios para el día siguiente:** bloque con los turnos de mañana, enlace de WhatsApp prearmado para cada paciente (con enlace de confirmación) y botón para enviarse el resumen diario al propio WhatsApp.
- **Recordatorios automáticos por correo:** tarea programada diaria a las 09:00 AM con `node-cron` y `nodemailer`.
- **Carga manual de turnos:** reserva directa para tratamientos mensuales bloqueando el horario en la agenda pública.
- **Gestión de agenda y domicilio:** cambio de estado de citas (`completado`, `cancelado`) y acceso directo a WhatsApp.
- **Moderación de reseñas:** revisión y publicación de calificaciones enviadas por pacientes.
- **Ficha de pacientes y notas clínicas:** listado de pacientes registrados con edición y guardado de notas clínicas privadas.

## Stack tecnológico

- **Frontend:** React, Vite, CSS, `lucide-react`
- **Backend:** Node.js, Express, `mysql2`, `dotenv`, `nodemailer`, `node-cron`
- **Base de datos:** MySQL (tablas `usuarios`, `servicios`, `turnos`, `solicitudes_domicilio` y `resenas`)
- **Despliegue:** Vercel (frontend), Render (backend) y Aiven (MySQL)

## Estructura del proyecto

- `backend/db.js` — Pool de conexión a MySQL con soporte SSL
- `backend/index.js` — API REST y tarea programada de recordatorios
- `frontend/src/components/AuthForm.jsx` — Registro e inicio de sesión
- `frontend/src/components/PanelAdmin.jsx` — Agenda, recordatorios, reseñas y notas clínicas
- `frontend/src/App.jsx` — Vistas principales y turnero
- `frontend/src/index.css` — Estilos generales

## Variables de entorno

### Backend (`backend/.env`)
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
- `JWT_SECRET`
- `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_ADMIN`

### Frontend (`frontend/.env`)
- `VITE_API_URL=http://localhost:3001/api`

## Ejecución en local

1. Clonar `https://github.com` y entrar a la carpeta.
2. En `backend`, ejecutar `npm install` y luego `npm start`.
3. En `frontend` (otra terminal), ejecutar `npm install` y luego `npm run dev`.
4. Para habilitar una cuenta administradora en MySQL: `UPDATE usuarios SET rol = 'admin' WHERE email = 'correo_registrado@ejemplo.com';`
