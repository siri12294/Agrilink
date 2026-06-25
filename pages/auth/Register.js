import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authAPI } from '../../services/api';
import toast from 'react-hot-toast';

const ROLE_META = {
  FARMER:      { label: 'Farmer',      icon: '👨‍🌾', color: '#2d6a4f', bg: 'linear-gradient(135deg,#1b4332,#2d6a4f,#40916c)', accent: '#d8f3dc', loginPath: '/login/farmer' },
  CUSTOMER:    { label: 'Customer',    icon: '🛒',   color: '#1e40af', bg: 'linear-gradient(135deg,#1e3a8a,#1e40af,#2563eb)', accent: '#dbeafe', loginPath: '/login/customer' },
  TRANSPORTER: { label: 'Transporter', icon: '🚚',   color: '#5b21b6', bg: 'linear-gradient(135deg,#3b0764,#5b21b6,#7c3aed)', accent: '#ede9fe', loginPath: '/login/transporter' },
};

export default function Register({ role: presetRole }) {
  const initRole = presetRole || 'CUSTOMER';
  const [form, setForm] = useState({
    name:'', email:'', password:'', phone:'', role: initRole,
    address:'', farmName:'', farmLocation:'', farmDescription:'',
    vehicleType:'', vehicleNumber:'', serviceArea:''
  });
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const meta = ROLE_META[form.role];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    if (!form.phone.trim()) { toast.error('Phone number is required'); return; }
    setLoading(true);
    try {
      const res = await authAPI.register(form);
      const data = res.data.data;
      login(data, data.token);
      toast.success(`Welcome to AgriLink, ${data.name}! ${meta.icon}`);
      navigate('/dashboard');
    } catch (e) {
      toast.error(e.response?.data?.message || 'Registration failed. Please try again.');
    } finally { setLoading(false); }
  };

  return (
    <div style={{
      minHeight: '100vh', background: meta.bg,
      padding: '32px 24px', position: 'relative', overflow: 'hidden',
    }}>
      <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(ellipse at 80% 20%,rgba(255,255,255,0.1) 0%,transparent 55%)' }} />

      <div style={{ position: 'relative', zIndex: 1, maxWidth: 600, margin: '0 auto' }}>
        <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'rgba(255,255,255,0.7)', fontSize: 13, marginBottom: 20, fontWeight: 500 }}>
          ← Back to Home
        </Link>

        <div style={{ background: 'white', borderRadius: 24, padding: '40px 44px', boxShadow: '0 32px 80px rgba(0,0,0,0.3)' }}>
          {/* Header with role badge */}
          <div style={{ textAlign: 'center', marginBottom: 28 }}>
            <div style={{ width: 68, height: 68, borderRadius: 20, background: meta.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, margin: '0 auto 14px', boxShadow: '0 8px 24px rgba(0,0,0,0.2)' }}>
              {meta.icon}
            </div>
            <h1 style={{ fontSize: 26, marginBottom: 6 }}>Sign Up as {meta.label}</h1>
            <p style={{ color: 'var(--text4)', fontSize: 14 }}>Create your {meta.label.toLowerCase()} account on AgriLink</p>
          </div>

          {/* Role tabs — only show if no preset role */}
          {!presetRole && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8, marginBottom: 24 }}>
              {Object.entries(ROLE_META).map(([r, m]) => (
                <button key={r} type="button" onClick={() => set('role', r)} style={{
                  border: `2px solid ${form.role === r ? m.color : 'var(--border)'}`,
                  borderRadius: 12, padding: '12px 6px', textAlign: 'center', cursor: 'pointer',
                  background: form.role === r ? m.accent : 'white', transition: 'all 0.22s',
                }}>
                  <div style={{ fontSize: 22 }}>{m.icon}</div>
                  <div style={{ fontWeight: 700, fontSize: 13, marginTop: 4, color: form.role === r ? m.color : 'var(--text1)' }}>{m.label}</div>
                </button>
              ))}
            </div>
          )}

          {/* Role-switch links when preset */}
          {presetRole && (
            <div style={{ display: 'flex', gap: 8, marginBottom: 24, justifyContent: 'center' }}>
              {Object.entries(ROLE_META).filter(([r]) => r !== presetRole).map(([r, m]) => (
                <Link key={r} to={`/register/${r.toLowerCase()}`} style={{ fontSize: 13, color: 'var(--text4)', textDecoration: 'none', padding: '4px 12px', borderRadius: 20, border: '1px solid var(--border)', transition: 'all 0.2s' }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = m.color; e.currentTarget.style.color = m.color; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text4)'; }}>
                  {m.icon} Sign up as {m.label}
                </Link>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Common fields */}
            <div className="grid-2" style={{ gap: 14, marginBottom: 14 }}>
              <div>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13, color: 'var(--text2)' }}>Full Name *</label>
                <input className="field" placeholder="Your full name" value={form.name} onChange={e => set('name', e.target.value)} required />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13, color: 'var(--text2)' }}>Phone *</label>
                <input className="field" placeholder="+91 9876543210" value={form.phone} onChange={e => set('phone', e.target.value)} required />
              </div>
            </div>
            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13, color: 'var(--text2)' }}>Email Address *</label>
              <input className="field" type="email" placeholder="you@example.com" value={form.email} onChange={e => set('email', e.target.value)} required />
            </div>
            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13, color: 'var(--text2)' }}>Password *</label>
              <div style={{ position: 'relative' }}>
                <input className="field" type={showPass ? 'text' : 'password'} placeholder="Minimum 6 characters" value={form.password} onChange={e => set('password', e.target.value)} required style={{ paddingRight: 48 }} />
                <button type="button" onClick={() => setShowPass(s => !s)} style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 17 }}>
                  {showPass ? '🙈' : '👁️'}
                </button>
              </div>
            </div>
            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13, color: 'var(--text2)' }}>Address</label>
              <input className="field" placeholder="Your address" value={form.address} onChange={e => set('address', e.target.value)} />
            </div>

            {/* Farmer extra fields */}
            {form.role === 'FARMER' && (
              <div style={{ background: '#f0fdf4', borderRadius: 14, padding: 18, marginBottom: 14, border: '2px solid #bbf7d0' }}>
                <p style={{ fontWeight: 700, marginBottom: 14, color: '#166534', display: 'flex', alignItems: 'center', gap: 8, fontSize: 15 }}>
                  👨‍🌾 Farm Details
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <input className="field" placeholder="Farm Name (e.g. Green Valley Farm)" value={form.farmName} onChange={e => set('farmName', e.target.value)} />
                  <input className="field" placeholder="Farm Location (Village, District)" value={form.farmLocation} onChange={e => set('farmLocation', e.target.value)} />
                  <textarea className="field" rows={2} placeholder="Brief farm description (optional)" value={form.farmDescription} onChange={e => set('farmDescription', e.target.value)} style={{ resize: 'vertical' }} />
                </div>
              </div>
            )}

            {/* Transporter extra fields */}
            {form.role === 'TRANSPORTER' && (
              <div style={{ background: '#faf5ff', borderRadius: 14, padding: 18, marginBottom: 14, border: '2px solid #e9d5ff' }}>
                <p style={{ fontWeight: 700, marginBottom: 14, color: '#4c1d95', display: 'flex', alignItems: 'center', gap: 8, fontSize: 15 }}>
                  🚚 Vehicle Details
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <input className="field" placeholder="Vehicle Type (Truck, Van, Bike...)" value={form.vehicleType} onChange={e => set('vehicleType', e.target.value)} />
                  <input className="field" placeholder="Vehicle Number (e.g. TN 01 AB 1234)" value={form.vehicleNumber} onChange={e => set('vehicleNumber', e.target.value)} />
                  <input className="field" placeholder="Service Area (Districts / Cities you cover)" value={form.serviceArea} onChange={e => set('serviceArea', e.target.value)} />
                </div>
              </div>
            )}

            <button type="submit" disabled={loading} style={{
              width: '100%', padding: '15px', fontSize: 15, fontWeight: 700, border: 'none', borderRadius: 12,
              cursor: loading ? 'not-allowed' : 'pointer', background: meta.bg, color: 'white',
              boxShadow: '0 6px 20px rgba(0,0,0,0.2)', transition: 'all 0.3s', marginTop: 4, opacity: loading ? 0.75 : 1,
            }}>
              {loading ? '⏳ Creating account...' : `${meta.icon} Create ${meta.label} Account`}
            </button>
          </form>

          <p style={{ textAlign: 'center', marginTop: 20, color: 'var(--text4)', fontSize: 14 }}>
            Already have an account?{' '}
            <Link to={meta.loginPath} style={{ color: meta.color, fontWeight: 700 }}>
              Sign in as {meta.label}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
