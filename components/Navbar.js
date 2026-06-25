import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { notifAPI, cartAPI } from '../services/api';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [unread, setUnread] = useState(0);
  const [cartCount, setCartCount] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const notifRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close notif dropdown when clicking outside
  useEffect(() => {
    const handler = (e) => { if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (!user) return;
    notifAPI.getAll().then(r => {
      const all = r.data.data || [];
      setNotifications(all.slice(0, 8));
      setUnread(all.filter(n => !n.read).length);
    }).catch(() => {});
    if (user.role === 'CUSTOMER') {
      cartAPI.get().then(r => setCartCount(r.data.data?.length || 0)).catch(() => {});
    }
  }, [user, location.pathname]);

  const handleLogout = () => { logout(); navigate('/'); };

  // On the landing page with no user logged in → show public nav
  const isHome = location.pathname === '/';
  const isShop = location.pathname === '/shop' || location.pathname.startsWith('/product');

  const roleLinks = {
    FARMER: [
      { to: '/farmer/dashboard',  label: 'Dashboard',    icon: '📊' },
      { to: '/farmer/products',   label: 'My Products',  icon: '🌿' },
      { to: '/farmer/orders',     label: 'Orders',        icon: '📦' },
      { to: '/farmer/preorders',  label: 'Pre-Orders',   icon: '🌱' },
    ],
    CUSTOMER: [
      { to: '/shop',        label: 'Shop',        icon: '🛍️' },
      { to: '/orders',      label: 'My Orders',   icon: '📦' },
      { to: '/preorders',   label: 'Pre-Orders',  icon: '🌱' },
    ],
    TRANSPORTER: [
      { to: '/transporter/dashboard', label: 'Dashboard', icon: '🚚' },
    ],
  };
  const links = user ? (roleLinks[user.role] || []) : [];

  const roleBg = {
    FARMER:      'linear-gradient(135deg,#2d6a4f,#1b4332)',
    CUSTOMER:    'linear-gradient(135deg,#1e40af,#1e3a8a)',
    TRANSPORTER: 'linear-gradient(135deg,#5b21b6,#4c1d95)',
  };

  return (
    <nav style={{
      position: 'sticky', top: 0, zIndex: 100,
      background: scrolled ? 'rgba(10,20,15,0.97)' : 'linear-gradient(180deg,rgba(10,20,15,0.98) 0%,rgba(27,67,50,0.96) 100%)',
      backdropFilter: 'blur(20px)',
      borderBottom: '1px solid rgba(116,198,157,0.12)',
      transition: 'all 0.3s ease',
      boxShadow: scrolled ? '0 4px 30px rgba(0,0,0,0.3)' : 'none',
    }}>
      <div style={{ maxWidth: 1320, margin: '0 auto', padding: '0 28px', height: 68, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>

        {/* Logo */}
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: 'linear-gradient(135deg,#52b788,#2d6a4f)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, boxShadow: '0 4px 12px rgba(82,183,136,0.4)' }}>🌾</div>
          <div>
            <span style={{ fontFamily: 'Playfair Display,serif', fontSize: 20, fontWeight: 700, color: 'white', letterSpacing: '-0.3px' }}>AgriLink</span>
            <div style={{ fontSize: 9, color: 'var(--g6)', letterSpacing: '1.5px', textTransform: 'uppercase', marginTop: -2 }}>Farm to Table</div>
          </div>
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {/* Public nav links (no user OR on home/shop pages without user) */}
          {!user && (
            <>
              <Link to="/shop" style={{ color: location.pathname.startsWith('/shop') || isShop ? 'var(--g6)' : 'rgba(255,255,255,0.8)', padding: '8px 14px', borderRadius: 10, fontWeight: 500, fontSize: 15, display: 'flex', alignItems: 'center', gap: 6, borderBottom: isShop ? '2px solid var(--g5)' : '2px solid transparent', transition: 'all 0.2s' }}
                onMouseEnter={e => { if (!isShop) e.currentTarget.style.color = 'white'; }}
                onMouseLeave={e => { if (!isShop) e.currentTarget.style.color = 'rgba(255,255,255,0.8)'; }}>
                🛍️ Shop
              </Link>
              <Link to="/login" style={{ color: 'rgba(255,255,255,0.8)', padding: '8px 14px', borderRadius: 10, fontWeight: 500, fontSize: 15, transition: 'all 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.color = 'white'}
                onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.8)'}>
                Login
              </Link>
              <Link to="/register" style={{ background: 'linear-gradient(135deg,var(--g5),var(--g4))', color: 'white', padding: '9px 20px', borderRadius: 10, fontWeight: 700, fontSize: 14, marginLeft: 4, boxShadow: '0 4px 12px rgba(82,183,136,0.4)', transition: 'all 0.2s', textDecoration: 'none' }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 20px rgba(82,183,136,0.5)'; }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(82,183,136,0.4)'; }}>
                Get Started →
              </Link>
            </>
          )}

          {/* Logged-in nav links */}
          {user && links.map(l => (
            <Link key={l.to} to={l.to} style={{
              display: 'flex', alignItems: 'center', gap: 6,
              color: location.pathname.startsWith(l.to) ? 'var(--g6)' : 'rgba(255,255,255,0.8)',
              padding: '8px 14px', borderRadius: 10, fontWeight: 500, fontSize: 15,
              background: location.pathname.startsWith(l.to) ? 'rgba(116,198,157,0.12)' : 'transparent',
              borderBottom: location.pathname.startsWith(l.to) ? '2px solid var(--g5)' : '2px solid transparent',
              transition: 'all 0.2s', textDecoration: 'none',
            }}
            onMouseEnter={e => { if (!location.pathname.startsWith(l.to)) { e.currentTarget.style.color = 'white'; e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; } }}
            onMouseLeave={e => { if (!location.pathname.startsWith(l.to)) { e.currentTarget.style.color = 'rgba(255,255,255,0.8)'; e.currentTarget.style.background = 'transparent'; } }}>
              <span>{l.icon}</span>{l.label}
            </Link>
          ))}

          {/* Cart icon */}
          {user?.role === 'CUSTOMER' && (
            <Link to="/cart" style={{ position: 'relative', width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', borderRadius: 10, background: 'rgba(255,255,255,0.08)', marginLeft: 4, transition: 'background 0.2s', textDecoration: 'none' }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.16)'}
              onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.08)'}>
              <span style={{ fontSize: 18 }}>🛒</span>
              {cartCount > 0 && (
                <span style={{ position: 'absolute', top: 4, right: 4, background: '#ef4444', color: 'white', borderRadius: '50%', width: 17, height: 17, fontSize: 10, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{cartCount}</span>
              )}
            </Link>
          )}

          {/* Notification bell */}
          {user && (
            <div style={{ position: 'relative' }} ref={notifRef}>
              <button onClick={() => setNotifOpen(o => !o)} style={{
                width: 40, height: 40, borderRadius: 10, background: notifOpen ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.08)',
                color: 'white', fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center',
                position: 'relative', border: 'none', cursor: 'pointer', transition: 'background 0.2s',
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.16)'}
              onMouseLeave={e => { if (!notifOpen) e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; }}>
                🔔
                {unread > 0 && (
                  <span style={{ position: 'absolute', top: 4, right: 4, background: '#ef4444', color: 'white', borderRadius: '50%', width: 17, height: 17, fontSize: 10, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{unread > 9 ? '9+' : unread}</span>
                )}
              </button>

              {notifOpen && (
                <div style={{ position: 'absolute', top: 'calc(100% + 10px)', right: 0, width: 360, background: 'white', borderRadius: 18, boxShadow: '0 20px 60px rgba(0,0,0,0.22)', overflow: 'hidden', zIndex: 200, border: '1px solid var(--border)' }}>
                  <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', background: 'var(--g10)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: 15, color: 'var(--g2)' }}>🔔 Notifications</strong>
                    {unread > 0 && <span className="badge badge-green" style={{ fontSize: 11 }}>{unread} new</span>}
                  </div>
                  <div style={{ maxHeight: 380, overflowY: 'auto' }}>
                    {notifications.length === 0 ? (
                      <div style={{ padding: '32px 20px', textAlign: 'center', color: 'var(--text4)', fontSize: 14 }}>
                        <div style={{ fontSize: 36, marginBottom: 8 }}>🔕</div>No notifications yet
                      </div>
                    ) : notifications.map(n => (
                      <div key={n.id} style={{ padding: '13px 20px', borderBottom: '1px solid var(--border)', background: n.read ? 'white' : 'var(--g10)', transition: 'background 0.2s', cursor: 'default' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#f0fdf4'}
                        onMouseLeave={e => e.currentTarget.style.background = n.read ? 'white' : 'var(--g10)'}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 4 }}>
                          <div style={{ fontWeight: 700, fontSize: 13, color: n.read ? 'var(--text1)' : 'var(--g2)', lineHeight: 1.3 }}>{n.title}</div>
                          {!n.read && <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--g4)', flexShrink: 0, marginTop: 4 }} />}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text4)', lineHeight: 1.55, whiteSpace: 'pre-line' }}>{n.message}</div>
                        <div style={{ fontSize: 11, color: '#bbb', marginTop: 5 }}>{new Date(n.createdAt).toLocaleString('en-IN')}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* User chip + logout */}
          {user && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 6 }}>
              <div style={{ background: roleBg[user.role] || 'var(--g3)', borderRadius: 10, padding: '7px 14px', color: 'white', fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }}>
                <div style={{ width: 26, height: 26, borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 12 }}>
                  {user.name?.[0]?.toUpperCase()}
                </div>
                {user.name?.split(' ')[0]}
              </div>
              <button onClick={handleLogout} style={{ background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.75)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 10, padding: '7px 14px', fontSize: 13, fontWeight: 500, cursor: 'pointer', transition: 'all 0.2s' }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.2)'; e.currentTarget.style.color = '#fca5a5'; e.currentTarget.style.borderColor = 'rgba(239,68,68,0.4)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.color = 'rgba(255,255,255,0.75)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)'; }}>
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
