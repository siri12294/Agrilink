import React, { useState, useEffect } from 'react';
import { orderAPI, notifAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export default function TransporterDashboard() {
  const { user } = useAuth();
  const [available, setAvailable] = useState([]);
  const [myOrders, setMyOrders] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('available');
  const [actionId, setActionId] = useState(null);

  const load = async () => {
    try {
      const [av, my, notif] = await Promise.all([
        orderAPI.available(),
        orderAPI.myOrders(),
        notifAPI.getAll()
      ]);
      setAvailable(av.data.data || []);
      setMyOrders(my.data.data || []);
      setNotifications((notif.data.data || []).slice(0, 8));
    } catch { toast.error('Failed to load data'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const accept = async (orderId) => {
    setActionId(orderId);
    try {
      await orderAPI.updateStatus(orderId, 'ASSIGNED_TRANSPORTER');
      toast.success('Order accepted! 🚚 You are now the transporter.');
      load();
    } catch(e) { toast.error(e.response?.data?.message || 'Failed to accept order'); }
    finally { setActionId(null); }
  };

  const updateStatus = async (orderId, status) => {
    setActionId(orderId + status);
    try {
      await orderAPI.updateStatus(orderId, status);
      toast.success(`Status updated: ${status.replace(/_/g, ' ')}`);
      load();
    } catch { toast.error('Update failed'); }
    finally { setActionId(null); }
  };

  const earnings = myOrders.filter(o => o.status === 'DELIVERED').reduce((s, o) => s + (o.transportCharge || 0), 0);

  const stats = [
    { icon: '📋', label: 'Available Pickups', value: available.length, color: '#1e40af', bg: 'linear-gradient(135deg,#dbeafe,#bfdbfe)' },
    { icon: '🚚', label: 'My Deliveries', value: myOrders.length, color: '#7c3aed', bg: 'linear-gradient(135deg,#ede9fe,#ddd6fe)' },
    { icon: '✅', label: 'Completed', value: myOrders.filter(o => o.status === 'DELIVERED').length, color: '#065f46', bg: 'linear-gradient(135deg,#d1fae5,#a7f3d0)' },
    { icon: '💰', label: 'Total Earned', value: `₹${earnings.toFixed(0)}`, color: '#92400e', bg: 'linear-gradient(135deg,#fef3c7,#fde68a)' },
  ];

  const tabs = [
    { key: 'available', label: '📋 Available Orders', count: available.length },
    { key: 'myorders', label: '🚚 My Deliveries', count: myOrders.length },
    { key: 'notifications', label: '🔔 Notifications', count: notifications.filter(n => !n.read).length },
  ];

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--cream)', paddingBottom: 60 }}>
      {/* Hero */}
      <div style={{
        background: 'linear-gradient(135deg,#1e1b4b 0%,#3730a3 50%,#4f46e5 100%)',
        padding: '52px 0 44px', position: 'relative', overflow: 'hidden'
      }}>
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(ellipse at 70% 40%,rgba(167,139,250,0.2) 0%,transparent 55%)' }} />
        <div className="container" style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ width: 56, height: 56, borderRadius: 16, background: 'rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, border: '1px solid rgba(255,255,255,0.2)' }}>🚚</div>
              <div>
                <h1 style={{ color: 'white', fontSize: 28, fontFamily: 'Playfair Display,serif', marginBottom: 4 }}>Transporter Dashboard</h1>
                <p style={{ color: 'rgba(196,181,253,0.85)', fontSize: 14 }}>
                  {user?.name} {user?.vehicleType ? `• ${user.vehicleType}` : ''} {user?.vehicleNumber ? `(${user.vehicleNumber})` : ''} {user?.serviceArea ? `• 📍 ${user.serviceArea}` : ''}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container" style={{ paddingTop: 32 }}>
        {/* Stats */}
        <div className="grid-4" style={{ marginBottom: 36 }}>
          {stats.map(s => (
            <div key={s.label} className="card card-hover stat-card fade-up">
              <div>
                <p className="stat-label">{s.label}</p>
                <p className="stat-value" style={{ color: s.color }}>{s.value}</p>
              </div>
              <div className="stat-icon" style={{ background: s.bg }}>{s.icon}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, background: 'white', borderRadius: 14, padding: 5, boxShadow: 'var(--shadow-sm)', width: 'fit-content', marginBottom: 28, border: '1px solid var(--border)' }}>
          {tabs.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)} style={{
              padding: '10px 20px', borderRadius: 10, border: 'none', cursor: 'pointer',
              background: tab === t.key ? 'linear-gradient(135deg,#3730a3,#4f46e5)' : 'transparent',
              color: tab === t.key ? 'white' : 'var(--text3)',
              fontWeight: 600, fontSize: 14, transition: 'all 0.25s',
              display: 'flex', alignItems: 'center', gap: 8
            }}>
              {t.label}
              {t.count > 0 && (
                <span style={{ background: tab === t.key ? 'rgba(255,255,255,0.25)' : '#ede9fe', color: tab === t.key ? 'white' : '#5b21b6', borderRadius: 10, padding: '1px 7px', fontSize: 11, fontWeight: 700 }}>{t.count}</span>
              )}
            </button>
          ))}
        </div>

        {/* Available Orders */}
        {tab === 'available' && (
          available.length === 0 ? (
            <div className="card empty" style={{ padding: '64px 40px' }}>
              <span className="empty-icon">🎉</span>
              <h3>No available orders right now</h3>
              <p>All deliveries have been claimed. Check back soon for new requests!</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {available.map(order => (
                <div key={order.id} className="card fade-up" style={{ padding: 28 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
                    <div>
                      <h3 style={{ fontSize: 18, fontFamily: 'Playfair Display,serif', marginBottom: 5 }}>{order.orderNumber}</h3>
                      <p style={{ color: 'var(--text4)', fontSize: 13 }}>📅 {new Date(order.placedAt).toLocaleString('en-IN')}</p>
                    </div>
                    <button
                      onClick={() => accept(order.id)}
                      disabled={actionId === order.id}
                      style={{
                        background: 'linear-gradient(135deg,#3730a3,#4f46e5)',
                        color: 'white', border: 'none', borderRadius: 12, padding: '12px 24px',
                        fontWeight: 700, cursor: 'pointer', fontSize: 14,
                        boxShadow: '0 4px 16px rgba(79,70,229,0.4)',
                        transition: 'all 0.3s', display: 'flex', alignItems: 'center', gap: 8
                      }}
                      onMouseEnter={e => { if (actionId !== order.id) { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(79,70,229,0.5)'; } }}
                      onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 4px 16px rgba(79,70,229,0.4)'; }}
                    >
                      {actionId === order.id ? '⏳ Accepting...' : '🚚 Accept Delivery'}
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 14, marginBottom: 18 }}>
                    <div style={{ background: 'var(--cream)', borderRadius: 12, padding: '14px 16px' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text4)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Pickup From</div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>👨‍🌾 {order.farmer?.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text4)', marginTop: 2 }}>🌾 {order.farmer?.farmName || 'Farm'}</div>
                      <div style={{ fontSize: 12, color: 'var(--text4)' }}>📍 {order.farmer?.farmLocation || 'Location not set'}</div>
                    </div>
                    <div style={{ background: 'var(--cream)', borderRadius: 12, padding: '14px 16px' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text4)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Deliver To</div>
                      <div style={{ fontWeight: 500, fontSize: 13, lineHeight: 1.5 }}>📍 {order.deliveryAddress}</div>
                      {order.deliveryLat && order.deliveryLng && (
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${order.deliveryLat},${order.deliveryLng}`}
                          target="_blank" rel="noopener noreferrer"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: 6, background: 'linear-gradient(135deg,#1e40af,#2563eb)', color: 'white', borderRadius: 8, padding: '5px 11px', fontSize: 12, fontWeight: 700, textDecoration: 'none', boxShadow: '0 2px 8px rgba(37,99,235,0.35)' }}
                        >
                          🗺️ Open Live Location
                        </a>
                      )}
                      <div style={{ fontSize: 12, color: 'var(--text4)', marginTop: 4 }}>📞 {order.deliveryPhone}</div>
                      {order.paymentMethod && <div style={{ fontSize: 12, color: 'var(--g3)', marginTop: 3, fontWeight: 600 }}>💳 Payment: {order.paymentMethod}</div>}
                    </div>
                    <div style={{ background: 'linear-gradient(135deg,#ede9fe,#ddd6fe)', borderRadius: 12, padding: '14px 16px', border: '1px solid #c4b5fd' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#5b21b6', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Your Earning</div>
                      <div style={{ fontWeight: 700, color: '#3730a3', fontSize: 24, fontFamily: 'Playfair Display,serif' }}>₹{order.transportCharge?.toFixed(2)}</div>
                      <div style={{ fontSize: 12, color: '#7c3aed', marginTop: 2 }}>Order value: ₹{order.totalAmount?.toFixed(2)}</div>
                    </div>
                  </div>

                  <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text4)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Items to Deliver</div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {order.orderItems?.map(item => (
                        <span key={item.id} style={{ background: 'var(--g10)', border: '1px solid var(--g8)', borderRadius: 8, padding: '6px 12px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span>🌿</span>
                          <span style={{ fontWeight: 600 }}>{item.product?.name}</span>
                          <span style={{ color: 'var(--text4)' }}>× {item.quantity} {item.product?.unit}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {/* My Orders */}
        {tab === 'myorders' && (
          myOrders.length === 0 ? (
            <div className="card empty" style={{ padding: '64px 40px' }}>
              <span className="empty-icon">🚚</span>
              <h3>No deliveries yet</h3>
              <p>Accept orders from the Available tab to start earning!</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {myOrders.map(order => (
                <div key={order.id} className="card fade-up" style={{ padding: 28 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
                    <div>
                      <h3 style={{ fontSize: 18, fontFamily: 'Playfair Display,serif', marginBottom: 5 }}>{order.orderNumber}</h3>
                      <p style={{ color: 'var(--text4)', fontSize: 13 }}>📅 {new Date(order.placedAt).toLocaleString('en-IN')}</p>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className={`badge ${order.status === 'DELIVERED' ? 'badge-green' : order.status === 'IN_TRANSIT' ? 'badge-earth' : 'badge-purple'}`}>
                        {order.status === 'DELIVERED' ? '🎉 Delivered' : order.status === 'IN_TRANSIT' ? '🛣️ In Transit' : '🚚 ' + order.status.replace(/_/g, ' ')}
                      </span>
                      {order.status === 'ASSIGNED_TRANSPORTER' && (
                        <button
                          onClick={() => updateStatus(order.id, 'IN_TRANSIT')}
                          disabled={actionId === order.id + 'IN_TRANSIT'}
                          style={{ background: 'linear-gradient(135deg,#f59e0b,#d97706)', color: 'white', border: 'none', borderRadius: 10, padding: '10px 18px', fontWeight: 700, cursor: 'pointer', fontSize: 13, boxShadow: '0 4px 12px rgba(245,158,11,0.35)', transition: 'all 0.2s' }}
                          onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; }}
                          onMouseLeave={e => { e.currentTarget.style.transform = 'none'; }}
                        >
                          {actionId === order.id + 'IN_TRANSIT' ? '⏳' : '🛣️ Mark In Transit'}
                        </button>
                      )}
                      {order.status === 'IN_TRANSIT' && (
                        <button
                          onClick={() => updateStatus(order.id, 'DELIVERED')}
                          disabled={actionId === order.id + 'DELIVERED'}
                          style={{ background: 'linear-gradient(135deg,var(--g4),var(--g3))', color: 'white', border: 'none', borderRadius: 10, padding: '10px 18px', fontWeight: 700, cursor: 'pointer', fontSize: 13, boxShadow: '0 4px 12px rgba(45,106,79,0.35)', transition: 'all 0.2s' }}
                          onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; }}
                          onMouseLeave={e => { e.currentTarget.style.transform = 'none'; }}
                        >
                          {actionId === order.id + 'DELIVERED' ? '⏳' : '✅ Mark Delivered'}
                        </button>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 12 }}>
                    <div style={{ background: 'var(--cream)', borderRadius: 12, padding: '12px 16px' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text4)', marginBottom: 4, textTransform: 'uppercase' }}>Pickup</div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>👨‍🌾 {order.farmer?.name}</div>
                    </div>
                    <div style={{ background: 'var(--cream)', borderRadius: 12, padding: '12px 16px' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text4)', marginBottom: 4, textTransform: 'uppercase' }}>Deliver To</div>
                      <div style={{ fontWeight: 500, fontSize: 12, lineHeight: 1.5 }}>📍 {order.deliveryAddress}</div>
                      {order.deliveryLat && order.deliveryLng && (
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${order.deliveryLat},${order.deliveryLng}`}
                          target="_blank" rel="noopener noreferrer"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: 5, background: 'linear-gradient(135deg,#1e40af,#2563eb)', color: 'white', borderRadius: 7, padding: '4px 10px', fontSize: 11, fontWeight: 700, textDecoration: 'none' }}
                        >
                          🗺️ Navigate
                        </a>
                      )}
                    </div>
                    <div style={{ background: order.status === 'DELIVERED' ? 'linear-gradient(135deg,var(--g9),var(--g8))' : 'linear-gradient(135deg,#ede9fe,#ddd6fe)', borderRadius: 12, padding: '12px 16px', border: `1px solid ${order.status === 'DELIVERED' ? 'var(--g7)' : '#c4b5fd'}` }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: order.status === 'DELIVERED' ? 'var(--g3)' : '#5b21b6', marginBottom: 4, textTransform: 'uppercase' }}>
                        {order.status === 'DELIVERED' ? '💰 Earned' : '💰 Pending'}
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 20, fontFamily: 'Playfair Display,serif', color: order.status === 'DELIVERED' ? 'var(--g2)' : '#3730a3' }}>
                        ₹{order.transportCharge?.toFixed(2)}
                      </div>
                      {order.status === 'DELIVERED' && <div style={{ fontSize: 11, color: 'var(--g3)', marginTop: 2, fontWeight: 600 }}>✅ Credited to account</div>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {/* Notifications */}
        {tab === 'notifications' && (
          notifications.length === 0 ? (
            <div className="card empty" style={{ padding: '48px 32px' }}>
              <span className="empty-icon" style={{ fontSize: 48 }}>🔕</span>
              <h3>No notifications yet</h3>
              <p>You'll be notified about new orders and updates here.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {notifications.map(n => (
                <div key={n.id} className="card" style={{
                  padding: '16px 20px',
                  borderLeft: `4px solid ${n.read ? 'var(--border)' : '#4f46e5'}`,
                  background: n.read ? 'white' : '#f5f3ff',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateX(4px)'; e.currentTarget.style.boxShadow = 'var(--shadow-md)'; }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'var(--shadow-sm)'; }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4, color: n.read ? 'var(--text1)' : '#3730a3' }}>{n.title}</div>
                      <div style={{ fontSize: 13, color: 'var(--text3)', lineHeight: 1.5 }}>{n.message}</div>
                    </div>
                    {!n.read && <span className="badge badge-purple" style={{ fontSize: 10, flexShrink: 0 }}>NEW</span>}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text4)', marginTop: 6 }}>{new Date(n.createdAt).toLocaleString('en-IN')}</div>
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
}
