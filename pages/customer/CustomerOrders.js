import React, { useState, useEffect } from 'react';
import { orderAPI } from '../../services/api';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

const STATUS_MAP = {
  PENDING:              { label: '⏳ Pending',               cls: 'badge-yellow', step: 0 },
  CONFIRMED:            { label: '✅ Confirmed',              cls: 'badge-blue',   step: 1 },
  ASSIGNED_TRANSPORTER: { label: '🚚 Transporter Assigned',  cls: 'badge-purple', step: 2 },
  IN_TRANSIT:           { label: '🛣️ In Transit',            cls: 'badge-earth',  step: 3 },
  DELIVERED:            { label: '🎉 Delivered',              cls: 'badge-green',  step: 4 },
  CANCELLED:            { label: '❌ Cancelled',              cls: 'badge-red',    step: -1 },
};
const STEPS = ['PENDING','CONFIRMED','ASSIGNED_TRANSPORTER','IN_TRANSIT','DELIVERED'];
const STEP_LABELS = ['Placed','Confirmed','Picked Up','In Transit','Delivered'];

export default function CustomerOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);
  const [cancelling, setCancelling] = useState(null);

  const load = () => {
    orderAPI.myOrders()
      .then(r => setOrders(r.data.data || []))
      .catch(() => toast.error('Failed to load orders'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const cancelOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    setCancelling(orderId);
    try {
      await orderAPI.cancel(orderId);
      toast.success('Order cancelled successfully');
      load();
    } catch(e) {
      toast.error(e.response?.data?.message || 'Cannot cancel this order');
    } finally { setCancelling(null); }
  };

  const canCancel = (status) => ['PENDING', 'CONFIRMED'].includes(status);

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--cream)', paddingBottom: 60 }}>
      <div className="page-hero">
        <div className="container">
          <h1 style={{ color: 'white', fontSize: 32, fontFamily: 'Playfair Display,serif', marginBottom: 6 }}>📦 My Orders</h1>
          <p style={{ color: 'var(--g6)', fontSize: 15 }}>{orders.length} order{orders.length !== 1 ? 's' : ''} placed</p>
        </div>
      </div>

      <div className="container" style={{ paddingTop: 32 }}>
        {orders.length === 0 ? (
          <div className="card empty" style={{ padding: '72px 40px' }}>
            <span className="empty-icon">📦</span>
            <h3>No orders yet</h3>
            <p>Once you place an order, it will appear here with live tracking.</p>
            <Link to="/shop" className="btn btn-primary" style={{ marginTop: 20, display: 'inline-flex' }}>🛍️ Shop Now</Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {orders.map(order => {
              const sm = STATUS_MAP[order.status] || STATUS_MAP.PENDING;
              const currentStep = sm.step;
              const isExpanded = expanded === order.id;
              return (
                <div key={order.id} className="card fade-up" style={{ overflow: 'visible' }}>
                  {/* ── Header ── */}
                  <div style={{ padding: '22px 28px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}
                    onClick={() => setExpanded(isExpanded ? null : order.id)}>
                    <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                      <div style={{ width: 52, height: 52, borderRadius: 14, background: order.status === 'DELIVERED' ? 'var(--g9)' : order.status === 'CANCELLED' ? '#fee2e2' : '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24 }}>
                        {order.status === 'DELIVERED' ? '✅' : order.status === 'CANCELLED' ? '❌' : order.status === 'IN_TRANSIT' ? '🚚' : '📦'}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 17, fontFamily: 'Playfair Display,serif', marginBottom: 3 }}>{order.orderNumber}</div>
                        <div style={{ fontSize: 14, color: 'var(--text4)' }}>
                          {new Date(order.placedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                          {order.orderItems && <span> · {order.orderItems.length} item{order.orderItems.length !== 1 ? 's' : ''}</span>}
                          {order.paymentMethod && <span> · 💳 {order.paymentMethod}</span>}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <span style={{ fontWeight: 800, fontSize: 22, color: 'var(--g2)', fontFamily: 'Playfair Display,serif' }}>₹{order.totalAmount?.toFixed(2)}</span>
                      <span className={`badge ${sm.cls}`} style={{ fontSize: 12 }}>{sm.label}</span>
                      {canCancel(order.status) && (
                        <button
                          onClick={(e) => { e.stopPropagation(); cancelOrder(order.id); }}
                          disabled={cancelling === order.id}
                          style={{ background: '#fff5f5', border: '2px solid #fecaca', color: '#dc2626', borderRadius: 10, padding: '7px 16px', fontWeight: 700, cursor: 'pointer', fontSize: 13, transition: 'all 0.2s' }}
                          onMouseEnter={e => { e.currentTarget.style.background = '#fee2e2'; e.currentTarget.style.borderColor = '#fca5a5'; }}
                          onMouseLeave={e => { e.currentTarget.style.background = '#fff5f5'; e.currentTarget.style.borderColor = '#fecaca'; }}
                        >
                          {cancelling === order.id ? '⏳' : '✕ Cancel'}
                        </button>
                      )}
                      <span style={{ color: 'var(--text4)', fontSize: 20, transition: 'transform 0.3s', transform: isExpanded ? 'rotate(180deg)' : 'none', display: 'inline-block' }}>▾</span>
                    </div>
                  </div>

                  {/* ── Progress bar ── */}
                  {order.status !== 'CANCELLED' && (
                    <div style={{ padding: '0 28px 20px' }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 0 }}>
                        {STEPS.map((s, i) => {
                          const done = i <= currentStep;
                          const active = i === currentStep;
                          return (
                            <React.Fragment key={s}>
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                                <div title={s.replace(/_/g,' ')} style={{
                                  width: active ? 18 : 12, height: active ? 18 : 12,
                                  borderRadius: '50%', flexShrink: 0,
                                  background: done ? 'var(--g4)' : 'var(--border)',
                                  boxShadow: active ? '0 0 0 5px rgba(64,145,108,0.2)' : 'none',
                                  transition: 'all 0.4s ease'
                                }} />
                                <span style={{ fontSize: 11, color: done ? 'var(--g3)' : 'var(--text4)', fontWeight: done ? 600 : 400, textAlign: 'center', maxWidth: 60 }}>
                                  {STEP_LABELS[i]}
                                </span>
                              </div>
                              {i < 4 && (
                                <div style={{ flex: 1, height: 3, background: i < currentStep ? 'var(--g4)' : 'var(--border)', borderRadius: 2, margin: '7px 4px 0', transition: 'background 0.4s ease' }} />
                              )}
                            </React.Fragment>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* ── Expanded detail ── */}
                  {isExpanded && (
                    <div style={{ padding: '0 28px 28px', borderTop: '1px solid var(--border)' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 14, paddingTop: 20, marginBottom: 20 }}>
                        <div style={{ background: 'var(--cream)', borderRadius: 12, padding: '13px 16px' }}>
                          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text4)', marginBottom: 5, textTransform: 'uppercase' }}>Farmer</div>
                          <div style={{ fontWeight: 600, fontSize: 15 }}>👨‍🌾 {order.farmer?.name}</div>
                          {order.farmer?.farmName && <div style={{ fontSize: 13, color: 'var(--text4)' }}>{order.farmer.farmName}</div>}
                        </div>
                        <div style={{ background: 'var(--cream)', borderRadius: 12, padding: '13px 16px' }}>
                          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text4)', marginBottom: 5, textTransform: 'uppercase' }}>Delivery To</div>
                          <div style={{ fontWeight: 500, fontSize: 14 }}>📍 {order.deliveryAddress}</div>
                          <div style={{ fontSize: 13, color: 'var(--text4)', marginTop: 3 }}>📞 {order.deliveryPhone}</div>
                        </div>
                        {order.transporter && (
                          <div style={{ background: '#ede9fe', borderRadius: 12, padding: '13px 16px' }}>
                            <div style={{ fontSize: 11, fontWeight: 700, color: '#5b21b6', marginBottom: 5, textTransform: 'uppercase' }}>Transporter</div>
                            <div style={{ fontWeight: 600, fontSize: 14, color: '#3730a3' }}>🚚 {order.transporter.name}</div>
                            {order.transporter.vehicleType && <div style={{ fontSize: 13, color: '#7c3aed' }}>{order.transporter.vehicleType} · {order.transporter.vehicleNumber}</div>}
                            <div style={{ fontSize: 13, color: '#7c3aed' }}>📞 {order.transporter.phone}</div>
                          </div>
                        )}
                        <div style={{ background: 'var(--g10)', borderRadius: 12, padding: '13px 16px', border: '1px solid var(--g8)' }}>
                          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--g3)', marginBottom: 5, textTransform: 'uppercase' }}>Payment</div>
                          <div style={{ fontWeight: 600, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            💳 {order.paymentMethod === 'ONLINE' ? 'Paid Online' : order.paymentMethod || 'Cash on Delivery'}
                            {order.paymentStatus === 'PAID' && (
                              <span style={{ background: '#dcfce7', color: '#166534', borderRadius: 6, padding: '2px 8px', fontSize: 11, fontWeight: 700 }}>✅ PAID</span>
                            )}
                            {order.paymentStatus === 'COD' && (
                              <span style={{ background: '#fef9c3', color: '#854d0e', borderRadius: 6, padding: '2px 8px', fontSize: 11, fontWeight: 700 }}>💵 COD</span>
                            )}
                            {order.paymentStatus === 'PENDING' && (
                              <span style={{ background: '#fef3c7', color: '#92400e', borderRadius: 6, padding: '2px 8px', fontSize: 11, fontWeight: 700 }}>⏳ PENDING</span>
                            )}
                          </div>
                          <div style={{ fontSize: 13, color: 'var(--text4)', marginTop: 3 }}>Total: ₹{order.totalAmount?.toFixed(2)}</div>
                        </div>
                      </div>

                      <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text4)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Ordered Items</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {order.orderItems?.map(item => (
                          <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '11px 16px', background: 'white', border: '1px solid var(--border)', borderRadius: 10 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <span style={{ fontSize: 20 }}>🌿</span>
                              <span style={{ fontWeight: 600, fontSize: 15 }}>{item.product?.name}</span>
                              <span style={{ color: 'var(--text4)', fontSize: 14 }}>{item.quantity} {item.product?.unit} × ₹{item.price}</span>
                            </div>
                            <span style={{ fontWeight: 700, color: 'var(--g2)', fontSize: 15 }}>₹{item.subtotal?.toFixed(2)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
