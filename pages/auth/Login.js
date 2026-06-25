import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authAPI } from '../../services/api';
import toast from 'react-hot-toast';

const ROLE_META = {
  FARMER:      { label: 'Farmer',      icon: '👨‍🌾', color: '#2d6a4f', bg: 'linear-gradient(135deg,#1b4332,#2d6a4f,#40916c)', accent: '#74c69d', registerPath: '/register/farmer' },
  CUSTOMER:    { label: 'Customer',    icon: '🛒',   color: '#1e40af', bg: 'linear-gradient(135deg,#1e3a8a,#1e40af,#2563eb)', accent: '#93c5fd', registerPath: '/register/customer' },
  TRANSPORTER: { label: 'Transporter', icon: '🚚',   color: '#5b21b6', bg: 'linear-gradient(135deg,#3b0764,#5b21b6,#7c3aed)', accent: '#c4b5fd', registerPath: '/register/transporter' },
};

export default function Login({ role: presetRole }) {
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const meta = presetRole ? ROLE_META[presetRole] : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authAPI.login(form);
      const data = res.data.data;
      // If a role page, verify the role matches
      if (presetRole && data.role !== presetRole) {
        toast.error(`This account is registered as a ${data.role.toLowerCase()}, not a ${presetRole.toLowerCase()}.`);
        setLoading(false);
        return;
      }
      login(data, data.token);
      toast.success(`Welcome back, ${data.name}! ${meta?.icon || '🌾'}`);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid email or password. Please try again.');
    } finally { setLoading(false); }
  };

  const demos = [
    { role: 'FARMER',      email: 'farmer@test.com',   icon: '👨‍🌾', label: 'Farmer' },
    { role: 'CUSTOMER',    email: 'customer@test.com', icon: '🛒',   label: 'Customer' },
    { role: 'TRANSPORTER', email: 'driver@test.com',   icon: '🚚',   label: 'Transporter' },
  ].filter(d => !presetRole || d.role === presetRole);

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: meta ? meta.bg : 'linear-gradient(135deg,#0a2e1a,#1b4332,#2d6a4f)',
      position: 'relative', overflow: 'hidden', padding: 24,
    }}>
      {/* Decorative blobs */}
      <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(ellipse at 80% 20%,rgba(255,255,255,0.08) 0%,transparent 55%), radial-gradient(ellipse at 20% 80%,rgba(255,255,255,0.05) 0%,transparent 50%)' }} />

      <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 430 }}>
        {/* Back to landing */}
        <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'rgba(255,255,255,0.65)', fontSize: 13, marginBottom: 20, fontWeight: 500 }}>
          ← Back to Home
        </Link>

        <div style={{ background: 'white', borderRadius: 24, padding: '40px 44px', boxShadow: '0 32px 80px rgba(0,0,0,0.35)' }}>
          {/* Header */}
          <div style={{ textAlign: 'center', marginBottom: 32 }}>
            <div style={{ width: 68, height: 68, borderRadius: 20, background: meta ? meta.bg : 'linear-gradient(135deg,#52b788,#2d6a4f)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, margin: '0 auto 16px', boxShadow: '0 8px 24px rgba(0,0,0,0.2)' }}>
              {meta ? meta.icon : '🌾'}
            </div>
            <h1 style={{ fontSize: 26, marginBottom: 6 }}>
              {meta ? `Sign In as ${meta.label}` : 'Sign In to AgriLink'}
            </h1>
            <p style={{ color: 'var(--text4)', fontSize: 14 }}>
              {meta ? `Welcome back, ${meta.label.toLowerCase()}!` : 'Access your AgriLink account'}
            </p>
          </div>

          {/* Role switcher tabs (only shown when no preset role) */}
          {!presetRole && (
            <div style={{ display: 'flex', gap: 6, background: 'var(--cream)', borderRadius: 12, padding: 5, marginBottom: 28 }}>
              {Object.entries(ROLE_META).map(([r, m]) => (
                <Link key={r} to={`/login/${r.toLowerCase()}`} style={{
                  flex: 1, textAlign: 'center', padding: '8px 4px', borderRadius: 8, fontSize: 12,
                  fontWeight: 600, textDecoration: 'none', transition: 'all 0.2s',
                  background: 'transparent', color: 'var(--text4)',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = 'white'; e.currentTarget.style.color = m.color; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text4)'; }}>
                  {m.icon} {m.label}
                </Link>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', marginBottom: 7, fontWeight: 600, fontSize: 13, color: 'var(--text2)' }}>Email Address</label>
              <input className="field" type="email" placeholder="you@example.com"
                value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required
                style={{ borderColor: meta ? 'var(--border)' : undefined }} />
            </div>
            <div style={{ marginBottom: 28 }}>
              <label style={{ display: 'block', marginBottom: 7, fontWeight: 600, fontSize: 13, color: 'var(--text2)' }}>Password</label>
              <div style={{ position: 'relative' }}>
                <input className="field" type={showPass ? 'text' : 'password'} placeholder="Enter your password"
                  value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required style={{ paddingRight: 48 }} />
                <button type="button" onClick={() => setShowPass(s => !s)} style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 17, lineHeight: 1 }}>
                  {showPass ? '🙈' : '👁️'}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} style={{
              width: '100%', padding: '14px', fontSize: 15, fontWeight: 700, border: 'none', borderRadius: 12, cursor: 'pointer',
              background: meta ? meta.bg : 'linear-gradient(135deg,#2d6a4f,#1b4332)',
              color: 'white', boxShadow: '0 6px 20px rgba(0,0,0,0.2)', transition: 'all 0.3s', opacity: loading ? 0.75 : 1,
            }}>
              {loading ? '⏳ Signing in...' : `🔓 Sign In${meta ? ` as ${meta.label}` : ''}`}
            </button>
          </form>

          <p style={{ textAlign: 'center', marginTop: 20, color: 'var(--text4)', fontSize: 14 }}>
            Don't have an account?{' '}
            <Link to={meta ? meta.registerPath : '/register'} style={{ color: meta ? meta.color : 'var(--g3)', fontWeight: 700 }}>
              Register{meta ? ` as ${meta.label}` : ' here'}
            </Link>
          </p>

          {/* Demo accounts */}
          <div style={{ marginTop: 20, padding: 14, background: '#f8f9fa', borderRadius: 12, border: '1px solid var(--border)' }}>
            <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--text3)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Demo Accounts — password: <code style={{ background: 'white', padding: '1px 6px', borderRadius: 4, fontSize: 11 }}>password123</code>
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {demos.map(d => (
                <button key={d.role} type="button" onClick={() => setForm({ email: d.email, password: 'password123' })} style={{
                  background: 'white', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 12px',
                  cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 500,
                  transition: 'all 0.2s', textAlign: 'left'
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = ROLE_META[d.role].color; e.currentTarget.style.background = '#f0fdf4'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'white'; }}>
                  <span>{d.icon}</span>
                  <span style={{ fontWeight: 700, color: ROLE_META[d.role].color }}>{d.label}:</span>
                  <span style={{ color: 'var(--text4)', fontSize: 12 }}>{d.email}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
