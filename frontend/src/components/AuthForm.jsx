import { useState } from 'react';
import { LogIn, UserPlus, Eye, EyeOff } from 'lucide-react';

export default function AuthForm({ apiUrl, onLoginSuccess }) {
  const [esRegistro, setEsRegistro] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [verPass, setVerPass] = useState(false);
  const [verConfirmPass, setVerConfirmPass] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    nombre_completo: '',
    email: '',
    telefono_whatsapp: '',
    password: '',
    confirmarPassword: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (esRegistro && form.password !== form.confirmarPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setCargando(true);
    const endpoint = esRegistro ? '/auth/registro' : '/auth/login';

    try {
      const res = await fetch(`${apiUrl}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Error al procesar la solicitud');
      } else if (esRegistro) {
        alert('✅ Registro exitoso. Ahora inicia sesión con tu correo y contraseña.');
        setEsRegistro(false);
        setForm({ ...form, password: '', confirmarPassword: '' });
      } else {
        onLoginSuccess(data.usuario, data.token);
      }
    } catch (err) {
      setError('No se pudo conectar con el servidor. Espera unos segundos y vuelve a intentar.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <section className="panel-card" style={{ maxWidth: '450px' }}>
      <h2>
        {esRegistro ? <UserPlus style={{ verticalAlign: 'middle' }} /> : <LogIn style={{ verticalAlign: 'middle' }} />}{' '}
        {esRegistro ? 'Crear Cuenta de Paciente' : 'Iniciar Sesión'}
      </h2>

      {error && (
        <p style={{ background: '#fee2e2', color: '#991b1b', padding: '10px', borderRadius: '6px', marginBottom: '15px' }}>
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px', textAlign: 'left' }}>
        {esRegistro && (
          <>
            <input
              type="text"
              required
              placeholder="Nombre y Apellido"
              value={form.nombre_completo}
              onChange={e => setForm({ ...form, nombre_completo: e.target.value })}
              style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }}
            />
            <input
              type="tel"
              required
              placeholder="WhatsApp (Ej. 2215523023)"
              value={form.telefono_whatsapp}
              onChange={e => setForm({ ...form, telefono_whatsapp: e.target.value })}
              style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }}
            />
          </>
        )}

        <input
          type="email"
          required
          placeholder="Correo electrónico"
          value={form.email}
          onChange={e => setForm({ ...form, email: e.target.value })}
          style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }}
        />

        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          <input
            type={verPass ? 'text' : 'password'}
            required
            placeholder="Contraseña"
            value={form.password}
            onChange={e => setForm({ ...form, password: e.target.value })}
            style={{ width: '100%', padding: '10px 40px 10px 10px', borderRadius: '6px', border: '1px solid #ccc' }}
          />
          <button
            type="button"
            onClick={() => setVerPass(!verPass)}
            style={{ position: 'absolute', right: '10px', background: 'none', border: 'none', cursor: 'pointer', color: '#555' }}
          >
            {verPass ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>

        {esRegistro && (
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <input
              type={verConfirmPass ? 'text' : 'password'}
              required
              placeholder="Confirmar contraseña"
              value={form.confirmarPassword}
              onChange={e => setForm({ ...form, confirmarPassword: e.target.value })}
              style={{ width: '100%', padding: '10px 40px 10px 10px', borderRadius: '6px', border: '1px solid #ccc' }}
            />
            <button
              type="button"
              onClick={() => setVerConfirmPass(!verConfirmPass)}
              style={{ position: 'absolute', right: '10px', background: 'none', border: 'none', cursor: 'pointer', color: '#555' }}
            >
              {verConfirmPass ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        )}

        <button type="submit" disabled={cargando} className="btn btn-turno" style={{ justifyContent: 'center' }}>
          {cargando ? '⏳ Conectando con el servidor...' : esRegistro ? 'Registrarme' : 'Ingresar'}
        </button>
      </form>

      <p style={{ marginTop: '15px', fontSize: '0.95rem' }}>
        {esRegistro ? '¿Ya tienes cuenta?' : '¿Primera vez?'}{' '}
        <button
          type="button"
          onClick={() => { setEsRegistro(!esRegistro); setError(''); }}
          style={{ background: 'none', border: 'none', color: '#035775', fontWeight: 'bold', textDecoration: 'underline', cursor: 'pointer' }}
        >
          {esRegistro ? 'Inicia sesión aquí' : 'Regístrate aquí'}
        </button>
      </p>
    </section>
  );
}
