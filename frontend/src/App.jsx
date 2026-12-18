import { useState, useEffect } from 'react';
import { Calendar, Clock, MapPin, Star, Home, MessageCircle } from 'lucide-react';
import AuthForm from './components/AuthForm';
import PanelAdmin from './components/PanelAdmin';
import './index.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
const ALIAS_PATRICIA = 'saludable.belleza.mp';
const TITULAR_CUENTA = 'Patricia Bustos';

function App() {
  const [vista, setVista] = useState('inicio');
  const [servicios, setServicios] = useState([]);
  const [resenas, setResenas] = useState([]);
  const [usuario, setUsuario] = useState(JSON.parse(localStorage.getItem('usuario')) || null);

  // Estados Turnero
  const [servicioSeleccionado, setServicioSeleccionado] = useState('');
  const [fecha, setFecha] = useState('');
  const [horariosDisponibles, setHorariosDisponibles] = useState([]);
  const [horaSeleccionada, setHoraSeleccionada] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [mensajeTurno, setMensajeTurno] = useState('');

const [reservaCreada, setReservaCreada] = useState(null);

const servicioActual = servicios.find(s => String(s.id) === String(servicioSeleccionado));
const precioConsulta = Number(servicioActual?.precio || 0);
const montoSena = Math.round(precioConsulta * 0.30);
const saldoRestante = precioConsulta - montoSena;


  // Estados Domicilio
  const [domicilioForm, setDomicilioForm] = useState({
    nombre_paciente: '', telefono_whatsapp: '', direccion: '', localidad: 'Los Hornos, La Plata', condicion: 'movilidad_reducida'
  });

  // Estados Nueva Reseña
  const [nuevaResena, setNuevaResena] = useState({ puntuacion: 5, comentario: '' });

  const cargarResenas = () => {
    fetch(`${API_URL}/resenas`).then(res => res.json()).then(setResenas).catch(console.error);
  };

  useEffect(() => {
    fetch(`${API_URL}/servicios`).then(res => res.json()).then(setServicios).catch(console.error);
    cargarResenas();
  }, []);

  useEffect(() => {
    if (fecha) {
      fetch(`${API_URL}/turnos/disponibles?fecha=${fecha}`)
        .then(res => res.json())
        .then(data => { setHorariosDisponibles(data.disponibles || []); setHoraSeleccionada(''); })
        .catch(console.error);
    }
  }, [fecha]);

  const handleSeleccionarServicio = (servicio) => {
    if (servicio.clase_css === 'domicilio') {
      setVista('domicilio');
    } else {
      setServicioSeleccionado(servicio.id);
      setVista('turnero');
    }
  };

  const reservarTurno = async (e) => {
    e.preventDefault();
    if (!usuario) {
      alert('Por favor, inicia sesión o regístrate rápido para confirmar tu turno.');
      setVista('login');
      return;
    }
    const res = await fetch(`${API_URL}/turnos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usuario_id: usuario.id, servicio_id: servicioSeleccionado || null, fecha, hora: horaSeleccionada, observaciones })
    });
    const data = await res.json();
          if (res.ok) {
        setMensajeTurno('✅ ¡Turno pre-reservado! Abona la seña del 30% abajo para confirmarlo.');
        setReservaCreada({
          servicio: servicioActual?.titulo || 'Consulta Podológica',
          fecha,
          hora: horaSeleccionada,
          precioConsulta,
          montoSena,
          saldoRestante
        });
        setFecha('');
        setHoraSeleccionada('');
      }


  };

  const enviarSolicitudDomicilio = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_URL}/domicilio`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...domicilioForm, usuario_id: usuario?.id })
    });
    const data = await res.json();
    if (res.ok) { alert(data.mensaje); setVista('inicio'); }
  };

  const enviarResena = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_URL}/resenas`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usuario_id: usuario.id, turno_id: null, ...nuevaResena })
    });
    const data = await res.json();
    if (res.ok) {
      alert(data.mensaje);
      setNuevaResena({ puntuacion: 5, comentario: '' });
    }
  };

  const handleLoginSuccess = (user) => {
    localStorage.setItem('usuario', JSON.stringify(user));
    setUsuario(user);
    setVista(user.rol === 'admin' ? 'admin' : 'inicio');
  };

  const cerrarSesion = () => {
    localStorage.removeItem('usuario');
    setUsuario(null);
    setVista('inicio');
  };

  return (
    <div>
      <header>
        <div className="logo-container" onClick={() => setVista('inicio')} style={{ cursor: 'pointer' }}>
          <img src="/assets/image/logo.jpg" alt="Logo de Podología Integral" className="logo-image" />
          <h1>Podología Integral</h1>
        </div>
        <nav>
          <ul>
            <li><button className="nav-btn" onClick={() => setVista('inicio')}>Inicio</button></li>
            <li><button className="nav-btn" onClick={() => setVista('turnero')}>Sacar Turno</button></li>
            <li><button className="nav-btn" onClick={() => setVista('domicilio')}>A Domicilio</button></li>
            {usuario?.rol === 'admin' && (
              <li><button className="nav-btn nav-btn-primary" onClick={() => setVista('admin')}>Panel Patricia</button></li>
            )}
            {usuario ? (
              <li><button className="nav-btn" onClick={cerrarSesion}>Salir ({usuario.nombre.split(' ')[0]})</button></li>
            ) : (
              <li><button className="nav-btn nav-btn-primary" onClick={() => setVista('login')}>Ingresar / Registrarse</button></li>
            )}
          </ul>
        </nav>
      </header>

      {vista === 'inicio' && (
        <>
          <section className="hero">
            <h2>Especialista en Pie Diabético</h2>
            <h3>Podología Clínica — Patricia Bustos</h3>
            <h4>Matrícula N° 65639</h4>
            <p>Atención en Consultorio (Los Hornos, La Plata) y a Domicilio</p>
            <div className="hero-actions">
              <button onClick={() => setVista('turnero')} className="btn btn-turno">📅 Reservar Turno Online</button>
              <button onClick={() => setVista('domicilio')} className="btn btn-whatsapp">🏠 Solicitar Atención a Domicilio</button>
              <a href="https://instagram.com" target="_blank" rel="noreferrer" className="btn btn-instagram">Instagram</a>
            </div>
          </section>

          <section>
            <h2>Servicios de Podología</h2>
            <p style={{ marginBottom: '25px' }}>Haz clic sobre un tratamiento para agendar tu cita</p>
            <div className="cards">
              {servicios.map(s => (
                <div key={s.id} onClick={() => handleSeleccionarServicio(s)} className={`service-item ${s.clase_css === 'diabetico' ? 'destacado' : ''}`}>
                  <div className={`servicio-card ${s.clase_css}`}>
                    <h3>{s.titulo}</h3>
                    <p>{s.descripcion}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="panel-card">
            <h2><MapPin style={{ verticalAlign: 'middle' }} /> Ubicación del Consultorio</h2>
            <p><strong>Dirección:</strong> Calle 146 N° 1402 esquina 61 — Los Hornos, La Plata</p>
            <p><strong>Horario:</strong> Lunes a Viernes de 9:00 a 18:00 hs | <strong>Tel:</strong> 221-5523023</p>
            <div style={{ marginTop: '20px', borderRadius: '10px', overflow: 'hidden' }}>
              <iframe title="Mapa Consultorio" width="100%" height="300" style={{ border: 0 }} loading="lazy" src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3269.9179320324124!2d-57.983265824441794!3d-34.95866557282848!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x95a2e841c138026b%3A0x1a9b1ce7a7278a4a!2sC.%20146%201402%2C%20B1910BPL%20Los%20Hornos%2C%20Provincia%20de%20Buenos%20Aires!5e0!3m2!1ses-419!2sar!4v1797050123967!5m2!1ses-419!2sar"></iframe>
            </div>
            <a href="https://maps.app.goo.gl/r5jinyLBptSmmA7A7" target="_blank" rel="noreferrer" className="btn btn-turno" style={{ marginTop: '15px' }}>🗺️ Cómo llegar con Google Maps</a>
          </section>

          <section className="panel-card">
            <h2><Star style={{ verticalAlign: 'middle' }} /> Opiniones de Nuestros Pacientes</h2>
            {resenas.length === 0 ? (
              <p>Aún no hay reseñas publicadas. ¡Sé el primero en compartir tu experiencia!</p>
            ) : (
              <div style={{ display: 'grid', gap: '15px', marginTop: '15px' }}>
                {resenas.map(r => (
                  <div key={r.id} style={{ background: '#f8fafc', padding: '15px', borderRadius: '8px', textAlign: 'left' }}>
                    <strong>{r.nombre_completo}</strong> — {'⭐'.repeat(r.puntuacion)}
                    <p style={{ marginTop: '5px' }}>{r.comentario}</p>
                  </div>
                ))}
              </div>
            )}

            {usuario && usuario.rol === 'paciente' && (
              <form onSubmit={enviarResena} style={{ marginTop: '25px', paddingTop: '20px', borderTop: '1px solid #eee', display: 'flex', flexDirection: 'column', gap: '10px', textAlign: 'left' }}>
                <h3 style={{ color: '#035775' }}>Califica la atención recibida</h3>
                <select value={nuevaResena.puntuacion} onChange={e => setNuevaResena({ ...nuevaResena, puntuacion: Number(e.target.value) })} style={{ padding: '8px' }}>
                  <option value={5}>⭐⭐⭐⭐⭐ (5 - Excelente)</option>
                  <option value={4}>⭐⭐⭐⭐ (4 - Muy buena)</option>
                  <option value={3}>⭐⭐⭐ (3 - Buena)</option>
                  <option value={2}>⭐⭐ (2 - Regular)</option>
                  <option value={1}>⭐ (1 - Mala)</option>
                </select>
                <textarea required rows="3" placeholder="Cuéntanos tu experiencia en Podología Integral..." value={nuevaResena.comentario} onChange={e => setNuevaResena({ ...nuevaResena, comentario: e.target.value })} style={{ padding: '10px' }} />
                <button type="submit" className="btn btn-turno">Enviar Calificación</button>
              </form>
            )}
          </section>
        </>
      )}

     {vista === 'turnero' && (
      <section className="panel-card">
          <h2><Calendar style={{ verticalAlign: 'middle' }} /> Reservar Turno en Consultorio</h2>
          {!usuario && (
            <div style={{ background: '#fef3c7', color: '#92400e', padding: '12px', borderRadius: '8px', marginBottom: '15px' }}>
                ⚠️ Para reservar un turno necesitás{' '}
                <button type="button" onClick={() => setVista('login')} style={{ background: 'none', border: 'none', color: '#035775', fontWeight: 'bold', textDecoration: 'underline', cursor: 'pointer' }}>
                       ingresar o registrarte aquí
                </button>.
           </div>
    )}

          {mensajeTurno && <p style={{ background: '#dcfce7', color: '#166534', padding: '12px', borderRadius: '8px', marginBottom: '15px' }}>{mensajeTurno}</p>}
          <form onSubmit={reservarTurno} style={{ display: 'flex', flexDirection: 'column', gap: '15px', textAlign: 'left' }}>
            <label><strong>1. Selecciona el Tratamiento:</strong></label>
            <select
                required
                value={servicioSeleccionado}
                onChange={e => setServicioSeleccionado(e.target.value)}
                style={{ padding: '10px', borderRadius: '6px' }}
                >
               <option value="" disabled>-- Elige un tratamiento o Consulta General --</option>
                   {servicios.filter(s => s.clase_css !== 'domicilio').map(s => (
               <option key={s.id} value={s.id}>{s.titulo}</option>
      ))}
            </select>


            {servicioActual && precioConsulta > 0 && (
              <div style={{ background: '#f0f9fc', border: '1px solid #035775', padding: '12px', borderRadius: '8px', textAlign: 'left', fontSize: '0.95rem' }}>
                <p><strong>Valor de la sesión:</strong> ${precioConsulta.toLocaleString('es-AR')}</p>
                <p style={{ color: '#a5047a' }}><strong>Seña requerida (30% para confirmar el turno):</strong> ${montoSena.toLocaleString('es-AR')}</p>
                <p style={{ fontSize: '0.85rem', color: '#555', marginTop: '4px' }}>
                  Saldo a abonar en consultorio: ${saldoRestante.toLocaleString('es-AR')}. Si avisás con 24 hs de anticipación, podés reprogramar sin perder la seña.
                </p>
              </div>
            )}

            <label><strong>2. Elige el Día (Lunes a Viernes):</strong></label>
            <input
              type="date"
              required
              min={new Date().toISOString().split('T')[0]}
              value={fecha}
              onChange={e => {
                if (!e.target.value) return;
                const diaSemana = new Date(e.target.value + 'T00:00:00').getDay();
                if (diaSemana === 0 || diaSemana === 6) {
                  alert('⚠️ El consultorio atiende únicamente de Lunes a Viernes (de 9:00 a 18:00 hs). Por favor, elige un día hábil.');
                  setFecha('');
                  setHorariosDisponibles([]);
                  return;
                }
                setFecha(e.target.value);
              }}
              style={{ padding: '10px', borderRadius: '6px' }}
            />

            {fecha && (
              <div>
                <label><strong>3. Horarios Disponibles para el {fecha}:</strong></label>
                {horariosDisponibles.length === 0 ? (
                  <p style={{ color: 'red', marginTop: '10px' }}>No quedan turnos libres para este día. Prueba otra fecha.</p>
                ) : (
                  <div className="horarios-grid">
                    {horariosDisponibles.map(hora => (
                      <button
                        type="button"
                        key={hora}
                        onClick={() => setHoraSeleccionada(hora)}
                        className={`hora-btn ${horaSeleccionada === hora ? 'seleccionada' : ''}`}
                      >
                        <Clock size={14} /> {hora}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <label><strong>Observaciones (opcional):</strong></label>
            <input
              type="text"
              placeholder="Ej. Primera vez, control de tratamiento..."
              value={observaciones}
              onChange={e => setObservaciones(e.target.value)}
              style={{ padding: '10px', borderRadius: '6px' }}
            />

            <button type="submit" disabled={!horaSeleccionada} className="btn btn-turno">
              Confirmar Reserva
            </button>
          </form>

          {reservaCreada && (
            <div style={{ background: '#fefce8', border: '2px solid #eab308', padding: '18px', borderRadius: '10px', marginTop: '20px', textAlign: 'left' }}>
              <h3 style={{ color: '#854d0e', marginBottom: '8px' }}>⏳ ¡Turno pre-reservado! Falta abonar la seña</h3>
              <p>Para confirmar tu turno de <strong>{reservaCreada.servicio}</strong> el <strong>{reservaCreada.fecha} a las {reservaCreada.hora} hs</strong>, transferí el 30% de seña:</p>
              <div style={{ background: '#fff', padding: '12px', borderRadius: '8px', margin: '12px 0', border: '1px solid #ddd' }}>
                <p><strong>Monto a transferir (30%):</strong> ${reservaCreada.montoSena.toLocaleString('es-AR')}</p>
                <p><strong>Alias:</strong> <code>{ALIAS_PATRICIA}</code> <button type="button" onClick={() => { navigator.clipboard.writeText(ALIAS_PATRICIA); alert('Alias copiado'); }} style={{ marginLeft: '8px', padding: '2px 8px', cursor: 'pointer' }}>Copiar</button></p>
                <p><strong>Titular:</strong> {TITULAR_CUENTA}</p>
              </div>
              <a
               href={`https://wa.me${encodeURIComponent(`Hola Patricia! Reservé turno para *${reservaCreada.servicio}* el *${reservaCreada.fecha} a las ${reservaCreada.hora} hs*. Te envío el comprobante de la seña de *$${reservaCreada.montoSena.toLocaleString('es-AR')}* (30%).`)}`}

                target="_blank"
                rel="noreferrer"
                className="btn btn-whatsapp"
                style={{ width: '100%', justifyContent: 'center' }}
              >
                📲 Enviar comprobante de seña por WhatsApp
              </a>
            </div>
          )}
      </section>
      )}


      {vista === 'domicilio' && (
        <section className="panel-card">
          <h2><Home style={{ verticalAlign: 'middle' }} /> Solicitud de Atención a Domicilio</h2>
          <p style={{ background: '#fef3c7', color: '#92400e', padding: '12px', borderRadius: '8px', marginBottom: '20px' }}>
            ⚠️ <strong>Importante:</strong> Este servicio es exclusivo para pacientes que se encuentren imposibilitados de movilizarse por sus propios medios o se encuentren internados. Completa tus datos y Patricia se comunicará por WhatsApp para coordinar día y horario.
          </p>
          <form onSubmit={enviarSolicitudDomicilio} style={{ display: 'flex', flexDirection: 'column', gap: '12px', textAlign: 'left' }}>
            <input type="text" required placeholder="Nombre y Apellido del paciente" value={domicilioForm.nombre_paciente} onChange={e => setDomicilioForm({ ...domicilioForm, nombre_paciente: e.target.value })} style={{ padding: '10px' }} />
            <input type="tel" required placeholder="WhatsApp de contacto (Ej. 2215523023)" value={domicilioForm.telefono_whatsapp} onChange={e => setDomicilioForm({ ...domicilioForm, telefono_whatsapp: e.target.value })} style={{ padding: '10px' }} />
            <input type="text" required placeholder="Dirección exacta (Calle, N°, entre calles, piso/dpto o clínica)" value={domicilioForm.direccion} onChange={e => setDomicilioForm({ ...domicilioForm, direccion: e.target.value })} style={{ padding: '10px' }} />
            <input type="text" required placeholder="Localidad / Barrio" value={domicilioForm.localidad} onChange={e => setDomicilioForm({ ...domicilioForm, localidad: e.target.value })} style={{ padding: '10px' }} />
            <select value={domicilioForm.condicion} onChange={e => setDomicilioForm({ ...domicilioForm, condicion: e.target.value })} style={{ padding: '10px' }}>
              <option value="movilidad_reducida">Paciente sin posibilidad de movilizarse por sus propios medios</option>
              <option value="internado">Paciente internado</option>
            </select>
            <button type="submit" className="btn btn-whatsapp">Enviar Solicitud para Coordinar</button>
          </form>
        </section>
      )}

      {vista === 'login' && <AuthForm apiUrl={API_URL} onLoginSuccess={handleLoginSuccess} />}
      {vista === 'admin' && usuario?.rol === 'admin' && <PanelAdmin apiUrl={API_URL} />}

      <footer>
        <p>&copy; 2026 Podología Integral — Patricia Bustos (Mat. N° 65639). Todos los derechos reservados.</p>
        <p style={{ marginTop: '5px', fontSize: '0.9rem' }}>Calle 146 N° 1402 esq. 61, Los Hornos, La Plata</p>
      </footer>

      <a href="https://wa.me/5492215523023" className="whatsapp-float" target="_blank" rel="noreferrer" title="Consultar por WhatsApp">
        <MessageCircle size={32} />
      </a>
    </div>
  );
}

export default App;
