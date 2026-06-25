import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { productAPI, orderAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function FarmerDashboard() {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    Promise.all([
      productAPI.getByFarmer(user.id),
      orderAPI.myOrders(),
    ]).then(([p, o]) => {
      setProducts(p.data.data || []);
      setOrders(o.data.data || []);
    }).catch(err => console.error('Dashboard error:', err))
      .finally(() => setLoading(false));
  }, [user?.id]);

  const stats = {
    totalProducts: products.length,
    totalOrders: orders.length,
    pendingOrders: orders.filter(o => o.status === 'PENDING').length,
    totalEarnings: orders.filter(o => o.status === 'DELIVERED').reduce((s, o) => s + (o.farmerAmount || 0), 0),
  };

  const statCards = [
    { icon: '🌿', label: 'Total Products', value: stats.totalProducts, color: 'var(--g2)', bg: 'linear-gradient(135deg,var(--g9),var(--g8))', link: '/farmer/products' },
    { icon: '📦', label: 'Total Orders', value: stats.totalOrders, color: '#1e40af', bg: 'linear-gradient(135deg,#dbeafe,#bfdbfe)', link: '/farmer/orders' },
    { icon: '⏳', label: 'Pending Orders', value: stats.pendingOrders, color: '#92400e', bg: 'linear-gradient(135deg,#fef3c7,#fde68a)', link: '/farmer/orders' },
    { icon: '💰', label: 'Total Earnings', value: `₹${stats.totalEarnings.toFixed(0)}`, color: '#065f46', bg: 'linear-gradient(135deg,#d1fae5,#a7f3d0)', link: '/farmer/orders' },
  ];

  const statusColor = { PENDING: 'badge-yellow', CONFIRMED: 'badge-blue', ASSIGNED_TRANSPORTER: 'badge-purple', IN_TRANSIT: 'badge-earth', DELIVERED: 'badge-green', CANCELLED: 'badge-red' };

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--cream)', paddingBottom: 60 }}>
      {/* Hero */}
      <div className="page-hero">
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ width: 56, height: 56, borderRadius: 16, background: 'rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, border: '1px solid rgba(255,255,255,0.2)' }}>👨‍🌾</div>
              <div>
                <h1 style={{ color: 'white', fontSize: 28, fontFamily: 'Playfair Display,serif', marginBottom: 4 }}>
                  Welcome back, {user?.name?.split(' ')[0]}!
                </h1>
                {user?.farmName && (
                  <p style={{ color: 'var(--g6)', fontSize: 14 }}>
                    🌾 {user.farmName}{user?.farmLocation ? ` · 📍 ${user.farmLocation}` : ''}
                  </p>
                )}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <Link to="/farmer/products" className="btn btn-primary btn-lg">+ Add Product</Link>
              <Link to="/farmer/orders" className="btn btn-ghost">View Orders →</Link>
            </div>
          </div>
        </div>
      </div>

      <div className="container" style={{ paddingTop: 32 }}>
        {/* Stat Cards */}
        <div className="grid-4" style={{ marginBottom: 36 }}>
          {statCards.map(s => (
            <Link to={s.link} key={s.label} style={{ textDecoration: 'none' }}>
              <div className="card card-hover stat-card fade-up">
                <div>
                  <p className="stat-label">{s.label}</p>
                  <p className="stat-value" style={{ color: s.color }}>{s.value}</p>
                </div>
                <div className="stat-icon" style={{ background: s.bg }}>{s.icon}</div>
              </div>
            </Link>
          ))}
        </div>

        {/* Recent Orders — full width */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
            <h2 style={{ fontSize: 22 }}>Recent Orders</h2>
            <Link to="/farmer/orders" style={{ color: 'var(--g3)', fontWeight: 600, fontSize: 14 }}>View All →</Link>
          </div>

          {orders.length === 0 ? (
            <div className="card empty" style={{ padding: '52px 32px' }}>
              <span className="empty-icon" style={{ fontSize: 56 }}>📦</span>
              <h3 style={{ fontSize: 20 }}>No orders yet</h3>
              <p>Add products to start receiving orders from customers!</p>
              <Link to="/farmer/products" className="btn btn-primary" style={{ marginTop: 20 }}>Add Products</Link>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(380px,1fr))', gap: 14 }}>
              {orders.slice(0, 8).map(order => (
                <div key={order.id} className="card" style={{ padding: '18px 22px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', transition: 'all 0.2s', gap: 12 }}
                  onMouseEnter={e => { e.currentTarget.style.boxShadow = 'var(--shadow-lg)'; e.currentTarget.style.transform = 'translateX(4px)'; }}
                  onMouseLeave={e => { e.currentTarget.style.boxShadow = 'var(--shadow-md)'; e.currentTarget.style.transform = 'none'; }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 3, fontFamily: 'Playfair Display,serif' }}>{order.orderNumber}</div>
                    <div style={{ fontSize: 13, color: 'var(--text4)', marginBottom: 4 }}>
                      👤 {order.customer?.name}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text4)' }}>
                      📍 {order.deliveryAddress}
                    </div>
                    {order.paymentMethod && (
                      <div style={{ fontSize: 12, color: 'var(--text4)', marginTop: 2 }}>
                        💳 {order.paymentMethod}
                      </div>
                    )}
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontWeight: 700, color: 'var(--g2)', fontSize: 18, fontFamily: 'Playfair Display,serif', marginBottom: 4 }}>
                      ₹{order.farmerAmount?.toFixed(0)}
                    </div>
                    <span className={`badge ${statusColor[order.status] || 'badge-gray'}`} style={{ fontSize: 10 }}>
                      {order.status?.replace(/_/g, ' ')}
                    </span>
                    <div style={{ fontSize: 11, color: 'var(--text4)', marginTop: 4 }}>
                      {new Date(order.placedAt).toLocaleDateString('en-IN')}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
