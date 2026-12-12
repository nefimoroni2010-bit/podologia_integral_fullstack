import { useState } from 'react';
import { User, Eye, EyeOff } from 'lucide-react';

export default function AuthForm({ apiUrl, onLoginSuccess }) {
  const [esRegistro, setEsRegistro] = useState(false);
  const [verPass, setVerPass] = useState(false);
  const [verConfirmar, setVerConfirmar] = useState(false);
  const [form, setForm] = useState({
    nombre_completo: '',
    email: '',
    telefono_whatsapp: '',
    password: '',
    confirmarPassword: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (esRegistro && form.password !== form.confirmarPassword) {
      alert('⚠️ Las contraseñas no coinciden. Revisa ambos campos.');
      return;
    }

    const endpoint = esRegistro ? '/auth/registro' : '/auth/login';
    const res = await fetch(`${apiUrl}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    });
    const data = await res.json();

    if (res.ok) {
      if (esRegistro) {
        alert('✅ ¡Cuenta creada con éxito! Ahora inicia sesión.');
        setEsRegistro(false);
        setForm({ ...form, password: '', confirmarPassword: '' });
      } else {
        onLoginSuccess(data.usuario);
      }
    } else {
      alert(data.error);
    }
  };

  const estiloInputPass = { position: 'relative', display: 'flex', alignItems: 'center' };
  const estiloOjo = {
    position: 'absolute',
    right: '10px',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: '#555'
  };

  return (
    <section className="panel-card" style={{ maxWidth: '450px' }}>
      <h2><User style={{ verticalAlign: 'middle' }} /> {esRegistro ? 'Crear Cuenta de Paciente' : 'Iniciar Sesión'}</h2>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '15px' }}>
        {esRegistro && (
          <>
            <input type="text" required placeholder="Nombre y Apellido completo" value={form.nombre_completo} onChange={e => setForm({ ...form, nombre_completo: e.target.value })} style={{ padding: '10px' }} />
            <input type="tel" required placeholder="Teléfono WhatsApp (Ej. 2215523023)" value={form.telefono_whatsapp} onChange={e => setForm({ ...form, telefono_whatsapp: e.target.value })} style={{ padding: '10px' }} />
          </>
        )}
        <input type="email" required placeholder="Correo electrónico" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} style={{ padding: '10px' }} />

        <div style={estiloInputPass}>
          <input
            type={verPass ? 'text' : 'password'}
            required
            placeholder="Contraseña"
            value={form.password}
            onChange={e => setForm({ ...form, password: e.target.value })}
            style={{ padding: '10px', width: '100%', paddingRight: '40px' }}
          />
          <button type="button" onClick={() => setVerPass(!verPass)} style={estiloOjo} title="Mostrar/Ocultar contraseña">
            {verPass ? <Eye size={20} /> : <EyeOff size={20} />}
          </button>
        </div>

        {esRegistro && (
          <div style={estiloInputPass}>
            <input
              type={verConfirmar ? 'text' : 'password'}
              required
              placeholder="Confirmar contraseña"
              value={form.confirmarPassword}
              onChange={e => setForm({ ...form, confirmarPassword: e.target.value })}
              style={{ padding: '10px', width: '100%', paddingRight: '40px' }}
            />
            <button type="button" onClick={() => setVerConfirmar(!verConfirmar)} style={estiloOjo} title="Mostrar/Ocultar confirmación">
              {verConfirmar ? <Eye size={20} /> : <EyeOff size={20} />}
            </button>
          </div>
        )}

        <button type="submit" className="btn btn-turno">{esRegistro ? 'Registrarme' : 'Ingresar'}</button>
      </form>
      <button onClick={() => setEsRegistro(!esRegistro)} style={{ marginTop: '15px', background: 'none', border: 'none', color: '#035775', cursor: 'pointer', textDecoration: 'underline' }}>
        {esRegistro ? '¿Ya tienes cuenta? Inicia sesión aquí' : '¿Primera vez? Regístrate aquí'}
      </button>
    </section>
  );
}
