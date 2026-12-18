const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
require('dotenv').config();

const db = require('./db');

const app = express();
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// ==========================================
// 1. RUTA DE SERVICIOS
// ==========================================
app.get('/api/servicios', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM servicios WHERE activo = TRUE');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener los servicios' });
    }
});

// ==========================================
// 2. AUTENTICACIÓN (REGISTRO Y LOGIN)
// ==========================================
app.post('/api/auth/registro', async (req, res) => {
    const { nombre_completo, email, telefono_whatsapp, password } = req.body;
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const [result] = await db.query(
            'INSERT INTO usuarios (nombre_completo, email, telefono_whatsapp, password) VALUES (?, ?, ?, ?)',
            [nombre_completo, email, telefono_whatsapp, hashedPassword]
        );
        res.status(201).json({ mensaje: 'Paciente registrado con éxito', id: result.insertId });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'Ese correo ya está registrado' });
        }
        res.status(500).json({ error: 'Error al registrar paciente' });
    }
});

app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        const [rows] = await db.query('SELECT * FROM usuarios WHERE email = ?', [email]);
        if (rows.length === 0) return res.status(401).json({ error: 'Usuario no encontrado' });

        const usuario = rows[0];
        const passwordValida = await bcrypt.compare(password, usuario.password);
        if (!passwordValida) return res.status(401).json({ error: 'Contraseña incorrecta' });

        const token = jwt.sign(
            { id: usuario.id, rol: usuario.rol, nombre: usuario.nombre_completo },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.json({
            token,
            usuario: {
                id: usuario.id,
                nombre: usuario.nombre_completo,
                email: usuario.email,
                rol: usuario.rol
            }
        });
    } catch (error) {
        res.status(500).json({ error: 'Error al iniciar sesión' });
    }
});

// ==========================================
// 3. TURNOS (HORARIOS LIBRES Y RESERVAS)
// ==========================================
const HORARIOS_CONSULTORIO = [
    '09:00', '10:00', '11:00', '12:00',
    '13:00', '14:00', '15:00', '16:00', '17:00'
];

// Ver horarios disponibles para una fecha (YYYY-MM-DD)
app.get('/api/turnos/disponibles', async (req, res) => {
    const { fecha } = req.query;
    if (!fecha) return res.status(400).json({ error: 'Debes enviar una fecha' });

    const diaSemana = new Date(fecha + 'T00:00:00').getDay();
    if (diaSemana === 0 || diaSemana === 6) {
        return res.json({ fecha, disponibles: [], mensaje: 'Cerrado los fines de semana' });
    }

    const todosLosHorarios = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];

    try {
        const [ocupados] = await db.query(
            "SELECT TIME_FORMAT(hora, '%H:%i') AS hora FROM turnos WHERE fecha = ? AND estado != 'cancelado'",
            [fecha]
        );
        const horasOcupadas = ocupados.map(r => r.hora);
        const disponibles = todosLosHorarios.filter(h => !horasOcupadas.includes(h));
        res.json({ fecha, disponibles, ocupados: horasOcupadas });
    } catch (error) {
        res.status(500).json({ error: 'Error al consultar disponibilidad' });
    }
});


// Sacar un turno nuevo (o carga manual por admin)
app.post('/api/turnos', async (req, res) => {
    const { usuario_id, servicio_id, fecha, hora, es_tratamiento_mensual, observaciones } = req.body;
    try {
        // Verificar que no se haya ocupado recién
        const [existe] = await db.query(
            "SELECT id FROM turnos WHERE fecha = ? AND hora = ? AND estado != 'cancelado'",
            [fecha, hora]
        );
        if (existe.length > 0) {
            return res.status(400).json({ error: 'Ese horario ya fue reservado' });
        }

        const tokenConfirmacion = crypto.randomBytes(16).toString('hex');

       const estadoInicial = usuario_id ? 'pendiente_sena' : 'confirmado';
       const [result] = await db.query(
        'INSERT INTO turnos (usuario_id, servicio_id, fecha, hora, estado, es_tratamiento_mensual, observaciones, token_confirmacion) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [usuario_id || null, servicio_id || null, fecha, hora, estadoInicial, es_tratamiento_mensual || false, observaciones || '', tokenConfirmacion]
   );


        res.status(201).json({ mensaje: 'Turno agendado correctamente', turno_id: result.insertId });
    } catch (error) {
        res.status(500).json({ error: 'Error al agendar el turno' });
    }
});

const cron = require('node-cron');
const nodemailer = require('nodemailer');

// ==========================================
// 4. SOLICITUDES A DOMICILIO (Movilidad reducida / Internados)
// ==========================================
app.post('/api/domicilio', async (req, res) => {
    const { usuario_id, nombre_paciente, telefono_whatsapp, direccion, localidad, condicion } = req.body;
    try {
        const [result] = await db.query(
            `INSERT INTO solicitudes_domicilio (usuario_id, nombre_paciente, telefono_whatsapp, direccion, localidad, condicion)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [usuario_id || null, nombre_paciente, telefono_whatsapp, direccion, localidad || 'Los Hornos / La Plata', condicion]
        );
        res.status(201).json({ mensaje: 'Solicitud recibida. Patricia te contactará por WhatsApp para coordinar.', id: result.insertId });
    } catch (error) {
        res.status(500).json({ error: 'Error al enviar solicitud a domicilio' });
    }
});

// Ver solicitudes a domicilio (Para Patricia)
app.get('/api/admin/domicilio', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM solicitudes_domicilio ORDER BY fecha_solicitud DESC');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Error al cargar solicitudes a domicilio' });
    }
});

// ==========================================
// 5. PANEL ADMIN (AGENDA, PACIENTES Y MODERACIÓN)
// ==========================================
// Ver todos los turnos con datos del paciente y servicio
app.get('/api/admin/turnos', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT t.*, u.nombre_completo, u.telefono_whatsapp, u.email, s.titulo AS servicio
            FROM turnos t
            LEFT JOIN usuarios u ON t.usuario_id = u.id
            LEFT JOIN servicios s ON t.servicio_id = s.id
            ORDER BY t.fecha ASC, t.hora ASC
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener la agenda' });
    }
});

// Cambiar estado de un turno (confirmar, cancelar, completar)
app.put('/api/admin/turnos/:id', async (req, res) => {
    const { estado } = req.body;
    try {
        await db.query('UPDATE turnos SET estado = ? WHERE id = ?', [estado, req.params.id]);
        res.json({ mensaje: 'Estado del turno actualizado' });
    } catch (error) {
        res.status(500).json({ error: 'Error al actualizar turno' });
    }
});

// Base de datos de pacientes + notas clínicas
app.get('/api/admin/pacientes', async (req, res) => {
    try {
        const [rows] = await db.query("SELECT id, nombre_completo, email, telefono_whatsapp, notas_clinicas, fecha_registro FROM usuarios WHERE rol = 'paciente' ORDER BY nombre_completo ASC");
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Error al cargar pacientes' });
    }
});

app.put('/api/admin/pacientes/:id/notas', async (req, res) => {
    const { notas_clinicas } = req.body;
    try {
        await db.query('UPDATE usuarios SET notas_clinicas = ? WHERE id = ?', [notas_clinicas, req.params.id]);
        res.json({ mensaje: 'Notas clínicas guardadas' });
    } catch (error) {
        res.status(500).json({ error: 'Error al guardar notas' });
    }
});

// ==========================================
// 6. RESEÑAS Y CONFIRMACIÓN POR LINK
// ==========================================
app.get('/api/resenas', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT r.*, u.nombre_completo 
            FROM resenas r 
            JOIN usuarios u ON r.usuario_id = u.id 
            WHERE r.aprobada = TRUE ORDER BY r.fecha DESC
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Error al cargar reseñas' });
    }
});

app.post('/api/resenas', async (req, res) => {
    const { usuario_id, turno_id, puntuacion, comentario } = req.body;
    try {
        await db.query(
            'INSERT INTO resenas (usuario_id, turno_id, puntuacion, comentario) VALUES (?, ?, ?, ?)',
            [usuario_id, turno_id, puntuacion, comentario]
        );
        res.status(201).json({ mensaje: '¡Gracias por tu calificación! Será publicada tras revisión.' });
    } catch (error) {
        res.status(500).json({ error: 'Error al guardar reseña' });
    }
});

// Confirmar turno con 1 clic desde el recordatorio
app.get('/api/turnos/confirmar/:token', async (req, res) => {
    try {
        const [result] = await db.query(
            "UPDATE turnos SET estado = 'confirmado' WHERE token_confirmacion = ?",
            [req.params.token]
        );
        if (result.affectedRows === 0) return res.status(404).send('Enlace inválido o expirado.');
        res.send('<h1>¡Turno confirmado con éxito! Te esperamos en Podología Integral (146 N° 1402 esq. 61).</h1>');
    } catch (error) {
        res.status(500).send('Error al confirmar turno.');
    }
});

// ==========================================
// 7. RECORDATORIOS AUTOMÁTICOS (Todos los días a las 09:00 AM)
// ==========================================
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

cron.schedule('0 9 * * *', async () => {
    try {
        const [turnosManana] = await db.query(`
            SELECT DATE_FORMAT(t.fecha, '%d/%m/%Y') AS fecha_formateada,
                   TIME_FORMAT(t.hora, '%H:%i') AS hora, t.observaciones,
                   u.nombre_completo, u.telefono_whatsapp, s.titulo AS servicio
            FROM turnos t
            LEFT JOIN usuarios u ON t.usuario_id = u.id
            LEFT JOIN servicios s ON t.servicio_id = s.id
            WHERE t.fecha = CURDATE() + INTERVAL 1 DAY AND t.estado IN ('pendiente', 'confirmado')
            ORDER BY t.hora ASC
        `);

        if (turnosManana.length === 0 || !process.env.EMAIL_ADMIN) return;

        const listaHtml = turnosManana.map(t =>
            `<li><strong>${t.hora} hs</strong> — ${t.nombre_completo || t.observaciones} (${t.servicio || 'Consulta'}) | Tel: ${t.telefono_whatsapp || 'Sin tel'}</li>`
        ).join('');

        await transporter.sendMail({
            from: `"Podología Integral" <${process.env.EMAIL_USER}>`,
            to: process.env.EMAIL_ADMIN,
            subject: `📅 Tus turnos para mañana (${turnosManana.length} citas) - Podología Integral`,
            html: `<h3>Hola Patricia, estos son tus turnos agendados para mañana (${turnosManana[0].fecha_formateada}):</h3><ul>${listaHtml}</ul>`
        });
        console.log('✅ Resumen diario enviado al correo de Patricia.');
    } catch (error) {
        console.error('❌ Error enviando resumen diario:', error);
    }
});


// Ver todas las reseñas (pendientes y aprobadas) para el Panel Patricia
app.get('/api/admin/resenas', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT r.*, u.nombre_completo 
            FROM resenas r 
            JOIN usuarios u ON r.usuario_id = u.id 
            ORDER BY r.aprobada ASC, r.fecha DESC
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Error al cargar reseñas para moderar' });
    }
});

// Aprobar reseña
app.put('/api/admin/resenas/:id/aprobar', async (req, res) => {
    try {
        await db.query('UPDATE resenas SET aprobada = TRUE WHERE id = ?', [req.params.id]);
        res.json({ mensaje: 'Reseña aprobada' });
    } catch (error) {
        res.status(500).json({ error: 'Error al aprobar reseña' });
    }
});

// Obtener los turnos de mañana para enviar recordatorios por WhatsApp
app.get('/api/admin/turnos-manana', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT t.id, DATE_FORMAT(t.fecha, '%d/%m/%Y') AS fecha_formateada,
                   TIME_FORMAT(t.hora, '%H:%i') AS hora, t.token_confirmacion, t.estado, t.observaciones,
                   u.nombre_completo, u.telefono_whatsapp, s.titulo AS servicio
            FROM turnos t
            LEFT JOIN usuarios u ON t.usuario_id = u.id
            LEFT JOIN servicios s ON t.servicio_id = s.id
            WHERE t.fecha = CURDATE() + INTERVAL 1 DAY AND t.estado IN ('pendiente', 'confirmado')
            ORDER BY t.hora ASC
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener turnos de mañana' });
    }
});

// Obtener los turnos de mañana para recordatorios por WhatsApp
app.get('/api/admin/turnos-manana', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT t.id, DATE_FORMAT(t.fecha, '%d/%m/%Y') AS fecha_formateada,
                   TIME_FORMAT(t.hora, '%H:%i') AS hora, t.token_confirmacion, t.estado, t.observaciones,
                   u.nombre_completo, u.telefono_whatsapp, s.titulo AS servicio
            FROM turnos t
            LEFT JOIN usuarios u ON t.usuario_id = u.id
            LEFT JOIN servicios s ON t.servicio_id = s.id
            WHERE t.fecha = CURDATE() + INTERVAL 1 DAY AND t.estado IN ('pendiente_sena', 'pendiente', 'confirmado')
            ORDER BY t.hora ASC
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener turnos de mañana' });
    }
});

async function ejecutarRecordatoriosManana() {
    const [turnosManana] = await db.query(`
        SELECT t.id, DATE_FORMAT(t.fecha, '%d/%m/%Y') AS fecha_formateada,
               TIME_FORMAT(t.hora, '%H:%i') AS hora, t.token_confirmacion, t.observaciones,
               u.nombre_completo, u.email, u.telefono_whatsapp, s.titulo AS servicio
        FROM turnos t
        LEFT JOIN usuarios u ON t.usuario_id = u.id
        LEFT JOIN servicios s ON t.servicio_id = s.id
        WHERE t.fecha = CURDATE() + INTERVAL 1 DAY AND t.estado IN ('pendiente_sena', 'pendiente', 'confirmado')
        ORDER BY t.hora ASC
    `);

    if (turnosManana.length === 0) return { enviados: 0, mensaje: 'Sin turnos para mañana' };

    const baseUrl = process.env.BACKEND_URL || 'https://onrender.com';
    let resumenHtml = `<h2>📅 Agenda de mañana (${turnosManana[0].fecha_formateada})</h2><ul>`;

    for (const turno of turnosManana) {
        const nombre = turno.nombre_completo || turno.observaciones || 'Paciente';
        resumenHtml += `<li><strong>${turno.hora} hs</strong> — ${nombre} (${turno.servicio || 'Consulta'}) | Tel: ${turno.telefono_whatsapp || 'N/A'}</li>`;

        if (turno.email) {
            const linkConfirmacion = `${baseUrl}/api/turnos/confirmar/${turno.token_confirmacion}`;
            await transporter.sendMail({
                from: `"Podología Integral" <${process.env.EMAIL_USER}>`,
                to: turno.email,
                subject: `Recordatorio de tu turno mañana a las ${turno.hora} hs - Podología Integral`,
                html: `
                    <h3>Hola ${turno.nombre_completo},</h3>
                    <p>Te recordamos tu turno en <strong>Podología Integral</strong> (Patricia Bustos) para mañana <strong>${turno.fecha_formateada} a las ${turno.hora} hs</strong> en Calle 146 N° 1402 esq. 61, Los Hornos.</p>
                    <p><a href="${linkConfirmacion}" style="background:#035775;color:#fff;padding:12px 20px;text-decoration:none;border-radius:6px;display:inline-block;">✅ Confirmar mi asistencia</a></p>
                `
            });
        }
    }

    resumenHtml += '</ul>';

    if (process.env.EMAIL_ADMIN) {
        await transporter.sendMail({
            from: `"Sistema Podología Integral" <${process.env.EMAIL_USER}>`,
            to: process.env.EMAIL_ADMIN,
            subject: `📋 Tus turnos para mañana (${turnosManana.length} citas)`,
            html: resumenHtml
        });
    }

    return { enviados: turnosManana.length };
}

cron.schedule('0 12 * * *', () => {
    ejecutarRecordatoriosManana().catch(console.error);
});

app.get('/api/cron/recordatorios', async (req, res) => {
    if (req.query.key !== process.env.CRON_SECRET) {
        return res.status(401).json({ error: 'No autorizado' });
    }
    try {
        const resultado = await ejecutarRecordatoriosManana();
        res.json(resultado);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Actualizar precio de un tratamiento desde el Panel Patricia
app.put('/api/admin/servicios/:id', async (req, res) => {
    const { precio } = req.body;
    try {
        await db.query('UPDATE servicios SET precio = ? WHERE id = ?', [precio, req.params.id]);
        res.json({ mensaje: 'Precio actualizado correctamente' });
    } catch (error) {
        res.status(500).json({ error: 'Error al actualizar el precio' });
    }
});


const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
    console.log(`🚀 Servidor de Podología Integral corriendo en http://localhost:${PORT}`);
});
