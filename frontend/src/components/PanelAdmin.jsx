import { useState, useEffect } from 'react';
import { ShieldCheck, PlusCircle, FileText, Star, CheckCircle, DollarSign } from 'lucide-react';

export default function PanelAdmin({ apiUrl }) {
  const [agenda, setAgenda] = useState([]);
  const [turnosManana, setTurnosManana] = useState([]);
  const [domicilio, setDomicilio] = useState([]);
  const [pacientes, setPacientes] = useState([]);
  const [resenasAdmin, setResenasAdmin] = useState([]);
  const [servicios, setServicios] = useState([]);
  const [preciosEditados, setPreciosEditados] = useState({});
  const [notasEditadas, setNotasEditadas] = useState({});
  const [turnoManual, setTurnoManual] = useState({ fecha: '', hora: '09:00', observaciones: '', es_tratamiento_mensual: true });
  const [horasLibresManual, setHorasLibresManual] = useState([]);

  const cargarTodo = () => {
    fetch(`${apiUrl}/admin/turnos`).then(r => r.json()).then(setAgenda);
    fetch(`${apiUrl}/admin/turnos-manana`).then(r => r.json()).then(setTurnosManana);
    fetch(`${apiUrl}/admin/domicilio`).then(r => r.json()).then(setDomicilio);
    fetch(`${apiUrl}/admin/resenas`).then(r => r.json()).then(setResenasAdmin);
    fetch(`${apiUrl}/servicios`).then(r => r.json()).then(data => {
      setServicios(data);
      const preciosMap = {};
      data.forEach(s => { preciosMap[s.id] = s.precio || 0; });
      setPreciosEditados(preciosMap);
    });
    fetch(`${apiUrl}/admin/pacientes`).then(r => r.json()).then(data => {
      setPacientes(data);
      const notasMap = {};
      data.forEach(p => { notasMap[p.id] = p.notas_clinicas || ''; });
      setNotasEditadas(notasMap);
    });
  };

  useEffect(() => { cargarTodo(); }, []);

  useEffect(() => {
    if (!turnoManual.fecha) {
      setHorasLibresManual([]);
      return;
    }
    fetch(`${apiUrl}/turnos/disponibles?fecha=${turnoManual.fecha}&admin=1`)
      .then(r => r.json())
      .then(data => {
        const libres = data.disponibles || [];
        setHorasLibresManual(libres);
        if (libres.length > 0 && !libres.includes(turnoManual.hora)) {
          setTurnoManual(prev => ({ ...prev, hora: libres[0] }));
        }
      });
  }, [turnoManual.fecha, apiUrl]);

  const generarLinkRecordatorioWA = (turno) => {
    const telefono = turno.telefono_whatsapp.replace(/\D/g, '');
    const linkConfirmar = `${apiUrl}/turnos/confirmar/${turno.token_confirmacion}`;
    const mensaje = `Hola ${turno.nombre_completo}! Te recordamos tu turno en *Podología Integral* (Patricia Bustos) para mañana *${turno.fecha_formateada} a las ${turno.hora} hs* en Calle 146 N° 1402 esq. 61, Los Hornos.\n\nPor favor confirma tu asistencia tocando este enlace: ${linkConfirmar}`;
    return `https://wa.me{telefono}?text=${encodeURIComponent(mensaje)}`;
  };

  const generarResumenWhatsAppPatricia = () => {
    const listado = turnosManana
      .map(tm => `• *${tm.hora} hs*: ${tm.nombre_completo || tm.observaciones} (${tm.servicio || 'Consulta'}) - Tel: ${tm.telefono_whatsapp || 'N/A'}`)
      .join('\n');
    const texto = `Agenda de Podología Integral para mañana (${turnosManana[0]?.fecha_formateada}):\n\n${listado}`;
    return `https://wa.me{encodeURIComponent(texto)}`;
  };

  const agendarManual = async (e) => {
    e.preventDefault();
    const res = await fetch(`${apiUrl}/turnos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(turnoManual)
    });
    const data = await res.json();
    if (res.ok) {
      alert('✅ Turno agendado y horario bloqueado.');
      setTurnoManual({ fecha: '', hora: '09:00', observaciones: '', es_tratamiento_mensual: true });
      cargarTodo();
    } else {
      alert(data.error);
    }
  };

  const cambiarEstadoTurno = async (id, estado) => {
    await fetch(`${apiUrl}/admin/turnos/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estado })
    });
    cargarTodo();
  };

  const guardarPrecioServicio = async (id) => {
    const res = await fetch(`${apiUrl}/admin/servicios/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ precio: preciosEditados[id] })
    });
    if (res.ok) {
      alert('✅ Precio actualizado correctamente.');
      cargarTodo();
    }
  };

  const guardarNotaClinica = async (pacienteId) => {
    const res = await fetch(`${apiUrl}/admin/pacientes/${pacienteId}/notas`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notas_clinicas: notasEditadas[pacienteId] })
    });
    if (res.ok) alert('✅ Notas clínicas guardadas correctamente.');
  };

  const aprobarResena = async (id) => {
    await fetch(`${apiUrl}/admin/resenas/${id}/aprobar`, { method: 'PUT' });
    cargarTodo();
  };

  return (
    <section className="panel-card" style={{ maxWidth: '1000px', textAlign: 'left' }}>
      <h2><ShieldCheck style={{ verticalAlign: 'middle' }} /> Panel de Administración — Patricia Bustos</h2>

      {/* RECORDATORIOS WHATSAPP PARA MAÑANA */}
      <div style={{ background: '#dcfce7', border: '2px solid #25d366', padding: '15px', borderRadius: '8px', marginTop: '20px' }}>
        <h3 style={{ color: '#166534', marginBottom: '10px' }}>📲 Recordatorios de Mañana para Enviar por WhatsApp ({turnosManana.length})</h3>
        {turnosManana.length > 0 && (
          <a href={generarResumenWhatsAppPatricia()} target="_blank" rel="noreferrer" className="btn btn-turno" style={{ marginBottom: '12px', fontSize: '0.9rem' }}>
            📋 Enviar resumen de mañana a mi WhatsApp (Patricia)
          </a>
        )}
        {turnosManana.length === 0 ? (
          <p style={{ color: '#166534', fontSize: '0.95rem' }}>No hay turnos agendados para mañana.</p>
        ) : (
          turnosManana.map(tm => (
            <div key={tm.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff', padding: '10px', borderRadius: '6px', marginTop: '8px', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <strong>{tm.hora} hs</strong> — {tm.nombre_completo || tm.observaciones} ({tm.estado === 'confirmado' ? '✅ Confirmado' : tm.estado === 'pendiente_sena' ? '⏳ Esperando seña' : '⏳ Falta confirmar'})
              </div>
              {tm.telefono_whatsapp && (
                <a href={generarLinkRecordatorioWA(tm)} target="_blank" rel="noreferrer" className="btn btn-whatsapp" style={{ padding: '6px 14px', fontSize: '0.85rem' }}>
                  Enviar Recordatorio WhatsApp
                </a>
              )}
            </div>
          ))
        )}
      </div>

      {/* CARGA MANUAL */}
      <div style={{ background: '#f0f9fc', padding: '15px', borderRadius: '8px', marginTop: '20px' }}>
        <h3 style={{ color: '#035775', marginBottom: '10px' }}><PlusCircle size={18} style={{ verticalAlign: 'middle' }} /> Cargar Turno Manual (Tratamientos Mensuales)</h3>
        <form onSubmit={agendarManual} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <input type="date" required value={turnoManual.fecha} onChange={e => setTurnoManual({ ...turnoManual, fecha: e.target.value })} style={{ padding: '8px' }} />
          <select
            value={turnoManual.hora}
            onChange={e => setTurnoManual({ ...turnoManual, hora: e.target.value })}
            style={{ padding: '8px' }}
            disabled={!turnoManual.fecha || horasLibresManual.length === 0}
          >
            {!turnoManual.fecha ? (
              <option value="">Elige fecha primero</option>
            ) : horasLibresManual.length === 0 ? (
              <option value="">Sin horarios libres este día</option>
            ) : (
              ['09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00'].map(h => {
                const ocupado = !horasLibresManual.includes(h);
                return (
                  <option key={h} value={h} disabled={ocupado}>
                    {h} hs {ocupado ? '(OCUPADO)' : '(Libre)'}
                  </option>
                );
              })
            )}
          </select>
          <input type="text" required placeholder="Nombre del paciente y tratamiento" value={turnoManual.observaciones} onChange={e => setTurnoManual({ ...turnoManual, observaciones: e.target.value })} style={{ padding: '8px', flex: 1, minWidth: '200px' }} />
          <button type="submit" className="btn btn-turno" style={{ padding: '8px 16px' }}>Agendar</button>
        </form>
      </div>

      {/* AGENDA DE TURNOS */}
      <h3 style={{ marginTop: '25px', color: '#035775' }}>📅 Agenda de Turnos</h3>
      {agenda.map(t => (
        <div
          key={t.id}
          style={{
            borderBottom: '1px solid #ddd',
            padding: '12px',
            borderRadius: '6px',
            marginTop: '6px',
            background: t.estado === 'pendiente_sena' ? '#fefce8' : 'transparent',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px'
          }}
        >
          <div>
            <strong>{t.fecha.split('T')[0]} — {t.hora.slice(0, 5)} hs</strong> | {t.nombre_completo || 'Carga Manual'} ({t.servicio || 'General'})
            <div style={{ fontSize: '0.9rem', color: '#555', marginTop: '3px' }}>
              Estado:{' '}
              <strong style={{ color: t.estado === 'pendiente_sena' ? '#a16207' : t.estado === 'confirmado' ? '#166534' : '#333' }}>
                {t.estado === 'pendiente_sena' ? '⏳ Esperando seña (30%)' : t.estado}
              </strong>
              {t.observaciones && ` | Nota: ${t.observaciones}`}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {t.estado === 'pendiente_sena' && (
              <button onClick={() => cambiarEstadoTurno(t.id, 'confirmado')} className="btn btn-whatsapp" style={{ padding: '5px 10px', fontSize: '0.8rem' }}>
                ✅ Confirmar Seña
              </button>
            )}
               <button onClick={() => cambiarEstadoTurno(t.id, 'completado')} className="btn btn-turno" style={{ padding: '5px 10px', fontSize: '0.8rem' }}>Completado</button>
               <button onClick={() => cambiarEstadoTurno(t.id, 'cancelado')} className="btn btn-instagram" style={{ padding: '5px 10px', fontSize: '0.8rem' }}>Cancelar</button>
            {t.telefono_whatsapp && (
              <a href={`https://wa.me{t.telefono_whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className="btn btn-whatsapp" style={{ padding: '5px 10px', fontSize: '0.8rem' }}>WhatsApp</a>
            )}
          </div>
        </div>
      ))}

      {/* GESTIÓN DE ARANCELES (PRECIOS Y SEÑA 30%) */}
      <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', padding: '15px', borderRadius: '8px', marginTop: '30px' }}>
        <h3 style={{ color: '#035775', marginBottom: '10px' }}><DollarSign size={18} style={{ verticalAlign: 'middle' }} /> Gestión de Aranceles (Valor Consulta y Seña 30%)</h3>
        <p style={{ fontSize: '0.9rem', color: '#475569', marginBottom: '12px' }}>
          Actualiza el valor de cada tratamiento; el sistema calcula automáticamente el <strong>30% de seña</strong> para los pacientes.
        </p>
        {servicios.map(s => {
          const valorActual = Number(preciosEditados[s.id] || 0);
          const senaCalculada = Math.round(valorActual * 0.30);
          return (
            <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', padding: '8px 0', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ flex: 1, minWidth: '220px' }}>
                <strong>{s.titulo}</strong>
                <div style={{ fontSize: '0.85rem', color: '#a5047a' }}>Seña 30%: ${senaCalculada.toLocaleString('es-AR')}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>$</span>
                <input
                  type="number"
                  min="0"
                  step="500"
                  value={preciosEditados[s.id] ?? ''}
                  onChange={e => setPreciosEditados({ ...preciosEditados, [s.id]: e.target.value })}
                  style={{ width: '110px', padding: '6px', borderRadius: '6px', border: '1px solid #ccc' }}
                />
                <button onClick={() => guardarPrecioServicio(s.id)} className="btn btn-turno" style={{ padding: '6px 12px', fontSize: '0.85rem' }}>
                  Guardar
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* PEDIDOS A DOMICILIO */}
      <h3 style={{ marginTop: '30px', color: '#a5047a' }}>🏠 Pedidos a Domicilio</h3>
      {domicilio.length === 0 ? <p style={{ color: '#666' }}>No hay solicitudes pendientes.</p> : domicilio.map(p => (
        <div key={p.id} style={{ background: '#fdf2f8', padding: '12px', borderRadius: '8px', marginTop: '10px' }}>
          <strong>{p.nombre_paciente}</strong> ({p.condicion === 'internado' ? 'Internado' : 'Movilidad reducida'})
          <p>📍 {p.direccion} ({p.localidad}) | 📱 {p.telefono_whatsapp}</p>
          <a href={`https://wa.me{p.telefono_whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className="btn btn-whatsapp" style={{ padding: '6px 12px', fontSize: '0.85rem', marginTop: '8px' }}>Coordinar por WhatsApp</a>
        </div>
      ))}

      {/* MODERACIÓN DE RESEÑAS */}
      <h3 style={{ marginTop: '30px', color: '#035775' }}><Star size={18} style={{ verticalAlign: 'middle' }} /> Calificaciones de Pacientes</h3>
      {resenasAdmin.length === 0 ? <p style={{ color: '#666' }}>Aún no hay calificaciones enviadas.</p> : resenasAdmin.map(r => (
        <div key={r.id} style={{ background: r.aprobada ? '#f0fdf4' : '#fefce8', padding: '12px', borderRadius: '8px', marginTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <strong>{r.nombre_completo}</strong> — {'⭐'.repeat(r.puntuacion)}
            <p style={{ marginTop: '4px' }}>{r.comentario}</p>
          </div>
          {r.aprobada ? (
            <span style={{ color: '#166534', fontWeight: 'bold' }}><CheckCircle size={16} style={{ verticalAlign: 'middle' }} /> Publicada</span>
          ) : (
            <button onClick={() => aprobarResena(r.id)} className="btn btn-turno" style={{ padding: '6px 12px', fontSize: '0.85rem' }}>Aprobar y Publicar</button>
          )}
        </div>
      ))}

      {/* FICHA DE PACIENTES CON NOTAS CLÍNICAS */}
      <h3 style={{ marginTop: '30px', color: '#035775' }}><FileText size={18} style={{ verticalAlign: 'middle' }} /> Base de Datos de Pacientes y Notas Clínicas ({pacientes.length})</h3>
      {pacientes.map(pac => (
        <div key={pac.id} style={{ border: '1px solid #ddd', borderRadius: '8px', padding: '12px', marginTop: '10px', background: '#fafafa' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <strong>{pac.nombre_completo}</strong> — 📱 {pac.telefono_whatsapp} — ✉️ {pac.email}
            </div>
            <a href={`https://wa.me{pac.telefono_whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className="btn btn-whatsapp" style={{ padding: '4px 10px', fontSize: '0.8rem' }}>WhatsApp</a>
          </div>
          <div style={{ marginTop: '10px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <textarea
              rows="2"
              placeholder="Escribe aquí notas clínicas privadas (evolución, tipo de pie, tratamiento mensual...)"
              value={notasEditadas[pac.id] || ''}
              onChange={e => setNotasEditadas({ ...notasEditadas, [pac.id]: e.target.value })}
              style={{ flex: 1, padding: '8px', borderRadius: '6px', border: '1px solid #ccc', minWidth: '250px' }}
            />
            <button onClick={() => guardarNotaClinica(pac.id)} className="btn btn-turno" style={{ padding: '8px 14px', alignSelf: 'flex-end' }}>Guardar Nota</button>
          </div>
        </div>
      ))}
    </section>
  );
}


