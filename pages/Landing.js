import React from 'react';
import { Link } from 'react-router-dom';

const ROLES = [
  {
    value: 'customer', label: 'Customer', icon: '🛒', color: '#1e40af',
    gradient: 'linear-gradient(135deg,#1e3a8a,#1e40af)',
    accent: '#dbeafe', textAccent: '#93c5fd',
    perks: ['Browse farm-fresh products', 'Add to cart & checkout', 'Track deliveries live', 'AI price predictions'],
    cta: 'Shop Fresh Produce',
  },
  {
    value: 'farmer', label: 'Farmer', icon: '👨‍🌾', color: '#2d6a4f',
    gradient: 'linear-gradient(135deg,#1b4332,#2d6a4f)',
    accent: '#d8f3dc', textAccent: '#74c69d',
    perks: ['List products with photos', 'Set your own prices', 'Receive orders & payments', 'No middlemen — 90% revenue'],
    cta: 'Start Selling Today',
  },
  {
    value: 'transporter', label: 'Transporter', icon: '🚚', color: '#5b21b6',
    gradient: 'linear-gradient(135deg,#3b0764,#5b21b6)',
    accent: '#ede9fe', textAccent: '#c4b5fd',
    perks: ['Accept delivery requests', 'Get customer details', 'Mark delivery status', 'Earn 10% per order'],
    cta: 'Start Delivering',
  },
];

const FEATURES = [
  { icon: '🌱', title: 'Direct from Farm', desc: 'Buy produce straight from farmers — no middlemen, better prices, maximum freshness.' },
  { icon: '🚚', title: 'Reliable Delivery', desc: 'Trusted transporters ensure your orders arrive safely and on time.' },
  { icon: '💰', title: 'Fair for Everyone', desc: 'Farmers earn 90%, transporters earn 10%. Complete transparency.' },
  { icon: '🤖', title: 'AI Price Forecast', desc: 'See 6-month price predictions so you can plan purchases smartly.' },
  { icon: '⭐', title: 'Verified Reviews', desc: 'Only customers who received delivery can review. 100% authentic.' },
  { icon: '🔔', title: 'Live Notifications', desc: 'Real-time updates on orders, deliveries, and payments for everyone.' },
];

export default function Landing() {
  return (
    <div style={{ background: 'var(--cream)' }}>
      {/* ── Hero ── */}
      <section style={{
        background: 'linear-gradient(135deg,#0a2e1a 0%,#1b4332 40%,#2d6a4f 75%,#40916c 100%)',
        minHeight: '92vh', display: 'flex', alignItems: 'center',
        position: 'relative', overflow: 'hidden',
      }}>
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(ellipse at 75% 40%,rgba(116,198,157,0.2) 0%,transparent 55%), radial-gradient(ellipse at 20% 75%,rgba(82,183,136,0.1) 0%,transparent 50%)' }} />
        <div className="container" style={{ position: 'relative', zIndex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 64, alignItems: 'center' }}>
          <div style={{ color: 'white' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(116,198,157,0.2)', borderRadius: 30, padding: '6px 18px', marginBottom: 24, fontSize: 12, fontWeight: 700, color: '#74c69d', letterSpacing: '1px', textTransform: 'uppercase', border: '1px solid rgba(116,198,157,0.3)' }}>
              🌾 India's Farm-to-Consumer Platform
            </div>
            <h1 style={{ fontFamily: 'Playfair Display,serif', fontSize: 56, lineHeight: 1.1, marginBottom: 22, fontWeight: 700 }}>
              Fresh From<br />
              <span style={{ color: '#74c69d', fontStyle: 'italic' }}>Farm to Your</span><br />
              Doorstep
            </h1>
            <p style={{ fontSize: 17, lineHeight: 1.75, opacity: 0.85, marginBottom: 36, maxWidth: 460 }}>
              AgriLink connects farmers directly with customers — no middlemen. 
              Fresher produce, fairer prices, transparent delivery.
            </p>
            <div style={{ display: 'flex', gap: 14 }}>
              <Link to="/shop" style={{ background: 'white', color: '#2d6a4f', padding: '14px 30px', borderRadius: 12, fontWeight: 700, fontSize: 15, display: 'inline-block', boxShadow: '0 8px 30px rgba(0,0,0,0.2)', transition: 'all 0.3s' }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 14px 40px rgba(0,0,0,0.25)'; }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 8px 30px rgba(0,0,0,0.2)'; }}>
                🛍️ Browse Products
              </Link>
              <Link to="/register" style={{ background: 'transparent', color: 'white', padding: '14px 30px', borderRadius: 12, fontWeight: 600, fontSize: 15, border: '2px solid rgba(255,255,255,0.4)', display: 'inline-block', transition: 'all 0.3s' }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}>
                Join Free →
              </Link>
            </div>
            <div style={{ display: 'flex', gap: 36, marginTop: 44, paddingTop: 32, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
              {[['500+', 'Active Farmers'], ['10K+', 'Happy Customers'], ['50K+', 'Orders Delivered']].map(([n, l]) => (
                <div key={l}>
                  <div style={{ fontSize: 26, fontWeight: 700, fontFamily: 'Playfair Display,serif' }}>{n}</div>
                  <div style={{ fontSize: 12, opacity: 0.65, marginTop: 2 }}>{l}</div>
                </div>
              ))}
            </div>
          </div>
          {/* Right visual */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            {['🥦 Fresh Vegetables', '🍎 Seasonal Fruits', '🌾 Whole Grains', '🫚 Farm Oils', '🥛 Pure Dairy', '🍯 Raw Honey'].map(p => (
              <div key={p} style={{
                background: 'rgba(255,255,255,0.08)', backdropFilter: 'blur(10px)',
                borderRadius: 14, padding: '18px 14px', color: 'white', fontSize: 14, fontWeight: 500,
                textAlign: 'center', border: '1px solid rgba(255,255,255,0.12)',
                transition: 'all 0.3s',
              }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.16)'; e.currentTarget.style.transform = 'translateY(-3px)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.transform = 'none'; }}>
                {p}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Join As Section ── */}
      <section style={{ padding: '88px 0', background: 'white' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 56 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--g3)', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: 10 }}>Choose Your Role</div>
            <h2 style={{ fontSize: 40, marginBottom: 12 }}>Join AgriLink Today</h2>
            <p style={{ color: 'var(--text4)', fontSize: 16, maxWidth: 520, margin: '0 auto' }}>
              Whether you grow food, eat food, or move food — there's a place for you on AgriLink.
            </p>
          </div>

          <div className="grid-3" style={{ gap: 28 }}>
            {ROLES.map(r => (
              <div key={r.value} style={{
                borderRadius: 24, overflow: 'hidden',
                boxShadow: 'var(--shadow-md)', transition: 'all 0.35s', border: '1px solid var(--border)',
              }}
              onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-8px)'; e.currentTarget.style.boxShadow = 'var(--shadow-xl)'; }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'var(--shadow-md)'; }}>
                {/* Coloured header */}
                <div style={{ background: r.gradient, padding: '32px 28px 28px', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
                  <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(ellipse at 80% 20%,rgba(255,255,255,0.12) 0%,transparent 60%)' }} />
                  <div style={{ position: 'relative', zIndex: 1 }}>
                    <div style={{ fontSize: 54, marginBottom: 10 }}>{r.icon}</div>
                    <h3 style={{ color: 'white', fontSize: 26, fontFamily: 'Playfair Display,serif', marginBottom: 4 }}>{r.label}</h3>
                    <p style={{ color: r.textAccent, fontSize: 13, opacity: 0.9 }}>{r.cta}</p>
                  </div>
                </div>
                {/* Perks */}
                <div style={{ background: 'white', padding: '24px 28px 28px' }}>
                  <ul style={{ listStyle: 'none', marginBottom: 24 }}>
                    {r.perks.map(p => (
                      <li key={p} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 10, fontSize: 14, color: 'var(--text2)' }}>
                        <span style={{ color: r.color, fontWeight: 700, fontSize: 16, flexShrink: 0, marginTop: 1 }}>✓</span>
                        {p}
                      </li>
                    ))}
                  </ul>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <Link to={`/register/${r.value}`} style={{
                      display: 'block', textAlign: 'center', padding: '13px 20px', borderRadius: 12,
                      background: r.gradient, color: 'white', fontWeight: 700, fontSize: 15,
                      boxShadow: `0 4px 16px ${r.color}40`, transition: 'all 0.25s',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = `0 8px 24px ${r.color}50`; }}
                    onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = `0 4px 16px ${r.color}40`; }}>
                      {r.icon} Sign Up as {r.label}
                    </Link>
                    <Link to={`/login/${r.value}`} style={{
                      display: 'block', textAlign: 'center', padding: '11px 20px', borderRadius: 12,
                      background: r.accent, color: r.color, fontWeight: 600, fontSize: 14,
                      border: `2px solid ${r.color}30`, transition: 'all 0.25s',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.background = 'white'; e.currentTarget.style.borderColor = r.color; }}
                    onMouseLeave={e => { e.currentTarget.style.background = r.accent; e.currentTarget.style.borderColor = `${r.color}30`; }}>
                      Already have an account? Login →
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section style={{ padding: '88px 0', background: 'var(--cream)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 52 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--g3)', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: 10 }}>Why AgriLink</div>
            <h2 style={{ fontSize: 40, marginBottom: 12 }}>Built for Every Participant</h2>
            <p style={{ color: 'var(--text4)', fontSize: 16, maxWidth: 500, margin: '0 auto' }}>A transparent, fair, and tech-powered agricultural marketplace.</p>
          </div>
          <div className="grid-3" style={{ gap: 24 }}>
            {FEATURES.map(f => (
              <div key={f.title} style={{
                background: 'white', borderRadius: 20, padding: '32px 28px',
                boxShadow: 'var(--shadow-sm)', border: '1px solid var(--border)',
                transition: 'all 0.3s',
              }}
              onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-5px)'; e.currentTarget.style.boxShadow = 'var(--shadow-lg)'; e.currentTarget.style.borderColor = 'var(--g7)'; }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'var(--shadow-sm)'; e.currentTarget.style.borderColor = 'var(--border)'; }}>
                <div style={{ fontSize: 42, marginBottom: 16 }}>{f.icon}</div>
                <h3 style={{ fontSize: 19, marginBottom: 10 }}>{f.title}</h3>
                <p style={{ color: 'var(--text4)', lineHeight: 1.7, fontSize: 14 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section style={{ background: 'linear-gradient(135deg,#0a2e1a,#1b4332)', padding: '80px 0', textAlign: 'center' }}>
        <div className="container">
          <h2 style={{ fontSize: 42, color: 'white', marginBottom: 14, fontStyle: 'italic' }}>Ready to Get Started?</h2>
          <p style={{ fontSize: 17, color: 'rgba(255,255,255,0.7)', marginBottom: 40, maxWidth: 480, margin: '0 auto 40px' }}>
            Join thousands of farmers, customers, and transporters already benefiting from AgriLink.
          </p>
          <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/shop" style={{ background: 'white', color: '#1b4332', padding: '14px 32px', borderRadius: 12, fontWeight: 700, fontSize: 15, transition: 'all 0.3s' }}
              onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
              onMouseLeave={e => e.currentTarget.style.transform = 'none'}>
              🛍️ Browse Products
            </Link>
            <Link to="/register" style={{ background: 'rgba(255,255,255,0.15)', color: 'white', padding: '14px 32px', borderRadius: 12, fontWeight: 600, fontSize: 15, border: '1px solid rgba(255,255,255,0.3)', transition: 'all 0.3s' }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.25)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.15)'; e.currentTarget.style.transform = 'none'; }}>
              ✨ Create Free Account
            </Link>
          </div>
        </div>
      </section>

      <footer style={{ background: '#060f09', color: 'rgba(255,255,255,0.45)', padding: '28px 0', textAlign: 'center', fontSize: 13 }}>
        <div className="container">
          🌾 AgriLink © 2024 — Connecting Farmers to Consumers Across India
        </div>
      </footer>
    </div>
  );
}
