import React, { useState, useEffect } from 'react';
import { orderAPI, preOrderAPI } from '../../services/api';
import toast from 'react-hot-toast';

const statusColor = { PENDING:'badge-yellow', CONFIRMED:'badge-blue', ASSIGNED_TRANSPORTER:'badge-purple', IN_TRANSIT:'badge-earth', DELIVERED:'badge-green', CANCELLED:'badge-red' };
const statusLabel = { PENDING:'⏳ Pending', CONFIRMED:'✅ Confirmed', ASSIGNED_TRANSPORTER:'🚚 Transporter Assigned', IN_TRANSIT:'🛣️ In Transit', DELIVERED:'🎉 Delivered', CANCELLED:'❌ Cancelled' };

export default function FarmerOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');
  const [confirming, setConfirming] = useState(null);
  const [mainTab, setMainTab] = useState('orders'); // 'orders' | 'preorders'
  const [preOrders, setPreOrders] = useState([]);
  const [updatingPO, setUpdatingPO] = useState(null);

  const load = async () => {
    try {
      const [r, rpo] = await Promise.all([orderAPI.myOrders(), preOrderAPI.myPreOrders()]);
      setOrders(r.data.data || []);
      setPreOrders(rpo.data.data || []);
    }
    catch { toast.error('Failed to load orders'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const confirm = async (orderId) => {
    setConfirming(orderId);
    try { await orderAPI.updateStatus(orderId, 'CONFIRMED'); toast.success('Order confirmed! ✅'); load(); }
    catch { toast.error('Failed to confirm order'); }
    finally { setConfirming(null); }
  };

  const updatePreOrder = async (id, status, label) => {
    setUpdatingPO(id + status);
    try {
      await preOrderAPI.updateStatus(id, status);
      toast.success(label + ' ✅');
      load();
    } catch(e) { toast.error(e.response?.data?.message || 'Update failed'); }
    finally { setUpdatingPO(null); }
  };

  const filterOptions = ['ALL', 'PENDING', 'CONFIRMED', 'ASSIGNED_TRANSPORTER', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED'];
  const filtered = filter === 'ALL' ? orders : orders.filter(o => o.status === filter);

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--cream)', paddingBottom: 60 }}>
      <div className="page-hero">
        <div className="container">
          <h1 style={{ color: 'white', fontSize: 30, fontFamily: 'Playfair Display,serif', marginBottom: 12 }}>📦 Manage Orders</h1>
          {/* Main tab toggle */}
          <div style={{ display: 'flex', gap: 8 }}>
            {[['orders','📦 Regular Orders', orders.length], ['preorders','🌱 Pre-Orders', preOrders.filter(p => p.status === 'PENDING' || p.status === 'CONFIRMED').length]].map(([tab, label, count]) => (
              <button key={tab} onClick={() => setMainTab(tab)} style={{
                padding: '10px 22px', borderRadius: 30, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 14,
                background: mainTab === tab ? 'white' : 'rgba(255,255,255,0.15)',
                color: mainTab === tab ? 'var(--g2)' : 'white', transition: 'all 0.2s',
                display: 'flex', alignItems: 'center', gap: 8
              }}>
                {label}
                {count > 0 && <span style={{ background: mainTab === tab ? 'var(--g3)' : 'rgba(255,255,255,0.3)', color: 'white', borderRadius: 10, padding: '1px 8px', fontSize: 12 }}>{count}</span>}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="container" style={{ paddingTop: 32 }}>
        {/* Regular Orders Filter tabs */}
        {mainTab === 'orders' && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 28 }}>
          {filterOptions.map(f => {
            const count = f === 'ALL' ? orders.length : orders.filter(o => o.status === f).length;
            return (
              <button key={f} onClick={() => setFilter(f)} style={{
                padding: '8px 16px', borderRadius: 30, border: 'none', cursor: 'pointer',
                background: filter === f ? 'var(--g3)' : 'white',
                color: filter === f ? 'white' : 'var(--text2)',
                fontWeight: 600, fontSize: 13, boxShadow: 'var(--shadow-sm)',
                transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: 6
              }}
              onMouseEnter={e => { if (filter !== f) { e.currentTarget.style.background = 'var(--g10)'; e.currentTarget.style.color = 'var(--g3)'; } }}
              onMouseLeave={e => { if (filter !== f) { e.currentTarget.style.background = 'white'; e.currentTarget.style.color = 'var(--text2)'; } }}>
                {f.replace(/_/g, ' ')}
                <span style={{ background: filter === f ? 'rgba(255,255,255,0.25)' : 'var(--g9)', color: filter === f ? 'white' : 'var(--g3)', borderRadius: 10, padding: '1px 7px', fontSize: 11, fontWeight: 700 }}>{count}</span>
              </button>
            );
          })}
        </div>
        )}

        {mainTab === 'orders' && filtered.length === 0 ? (
          <div className="card empty" style={{ padding: '60px 40px' }}>
            <span className="empty-icon">📭</span>
            <h3>No orders found</h3>
            <p>No orders matching this filter yet.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {filtered.map(order => (
              <div key={order.id} className="card fade-up" style={{ padding: 28 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <h3 style={{ fontSize: 18, marginBottom: 5, fontFamily: 'Playfair Display,serif' }}>{order.orderNumber}</h3>
                    <p style={{ color: 'var(--text4)', fontSize: 13 }}>📅 {new Date(order.placedAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span className={`badge ${statusColor[order.status] || 'badge-gray'}`}>{statusLabel[order.status] || order.status}</span>
                    {order.status === 'PENDING' && (
                      <button onClick={() => confirm(order.id)} disabled={confirming === order.id} className="btn btn-primary btn-sm">
                        {confirming === order.id ? '⏳ Confirming...' : '✅ Confirm Order'}
                      </button>
                    )}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 16, marginBottom: 20 }}>
                  <div style={{ background: 'var(--cream)', borderRadius: 12, padding: '14px 16px' }}>
                    <div style={{ fontSize: 11, color: 'var(--text4)', fontWeight: 700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Customer</div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>👤 {order.customer?.name}</div>
                    <div style={{ fontSize: 13, color: 'var(--text4)', marginTop: 2 }}>📞 {order.customer?.phone || order.deliveryPhone}</div>
                    <div style={{ fontSize: 13, color: 'var(--text4)', marginTop: 2 }}>📧 {order.customer?.email}</div>
                    {order.paymentMethod && <div style={{ fontSize: 13, color: 'var(--g3)', marginTop: 2, fontWeight: 600 }}>💳 {order.paymentMethod}</div>}
                  </div>
                  <div style={{ background: 'var(--cream)', borderRadius: 12, padding: '14px 16px' }}>
                    <div style={{ fontSize: 11, color: 'var(--text4)', fontWeight: 700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Delivery Address</div>
                    <div style={{ fontWeight: 500, fontSize: 13, lineHeight: 1.5 }}>📍 {order.deliveryAddress}</div>
                  </div>
                  <div style={{ background: 'linear-gradient(135deg,var(--g10),var(--g9))', borderRadius: 12, padding: '14px 16px', border: '1px solid var(--g8)' }}>
                    <div style={{ fontSize: 11, color: 'var(--g3)', fontWeight: 700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Your Earnings</div>
                    <div style={{ fontWeight: 700, color: 'var(--g2)', fontSize: 22, fontFamily: 'Playfair Display,serif' }}>₹{order.farmerAmount?.toFixed(2)}</div>
                    <div style={{ fontSize: 12, color: 'var(--text4)', marginTop: 2 }}>Order total: ₹{order.totalAmount?.toFixed(2)}</div>
                  </div>
                </div>

                {/* Order items */}
                <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text4)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.6px' }}>Order Items</div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {order.orderItems?.map(item => (
                      <div key={item.id} style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 10, padding: '8px 14px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 18 }}>🌿</span>
                        <span style={{ fontWeight: 600, color: 'var(--text1)' }}>{item.product?.name}</span>
                        <span style={{ color: 'var(--text4)' }}>{item.quantity} {item.product?.unit} × ₹{item.price}</span>
                        <span style={{ color: 'var(--g3)', fontWeight: 700 }}>= ₹{item.subtotal?.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {order.transporter && (
                  <div style={{ marginTop: 14, padding: '12px 16px', background: '#ede9fe', borderRadius: 10, fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span>🚚</span>
                    <span style={{ fontWeight: 600, color: '#5b21b6' }}>Transporter: {order.transporter.name}</span>
                    <span style={{ color: '#7c3aed' }}>• {order.transporter.vehicleType} ({order.transporter.vehicleNumber})</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* ── Pre-Orders Tab ── */}
        {mainTab === 'preorders' && (
          <div>
            {preOrders.length === 0 ? (
              <div className="card empty" style={{ padding: '72px 40px' }}>
                <span className="empty-icon">🌱</span>
                <h3>No pre-orders yet</h3>
                <p>When customers book your upcoming harvests, they'll appear here.</p>
              </div>
            ) : (
              <>
                {/* Summary banner */}
                {preOrders.filter(p => p.status === 'PENDING').length > 0 && (
                  <div style={{ background: 'linear-gradient(135deg,#fef3c7,#fde68a)', borderRadius: 14, padding: '16px 22px', marginBottom: 24, border: '2px solid #f59e0b', display: 'flex', alignItems: 'center', gap: 14 }}>
                    <span style={{ fontSize: 28 }}>⏳</span>
                    <div>
                      <div style={{ fontWeight: 700, color: '#92400e', fontSize: 15 }}>{preOrders.filter(p => p.status === 'PENDING').length} pre-order{preOrders.filter(p => p.status === 'PENDING').length > 1 ? 's' : ''} waiting for your confirmation</div>
                      <div style={{ color: '#b45309', fontSize: 13 }}>Confirm or cancel bookings below. Customers are notified automatically.</div>
                    </div>
                  </div>
                )}

                {/* Group by status */}
                {['PENDING','CONFIRMED','CONVERTED','CANCELLED'].map(grpStatus => {
                  const group = preOrders.filter(p => p.status === grpStatus);
                  if (group.length === 0) return null;
                  const grpMeta = { PENDING: { label: '⏳ Awaiting Confirmation', color: '#92400e', bg: '#fef3c7', border: '#f59e0b' }, CONFIRMED: { label: '✅ Confirmed Bookings', color: '#065f46', bg: '#e1f5ee', border: '#1D9E75' }, CONVERTED: { label: '🚚 Fulfilled', color: '#3c3489', bg: '#ede9fe', border: '#7c3aed' }, CANCELLED: { label: '❌ Cancelled', color: 'var(--text3)', bg: 'var(--cream)', border: 'var(--border)' } }[grpStatus];
                  return (
                    <div key={grpStatus} style={{ marginBottom: 32 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                        <h2 style={{ fontSize: 17, fontWeight: 700, color: grpMeta.color }}>{grpMeta.label}</h2>
                        <span style={{ background: grpMeta.bg, color: grpMeta.color, border: `1px solid ${grpMeta.border}`, borderRadius: 12, padding: '2px 10px', fontSize: 12, fontWeight: 700 }}>{group.length}</span>
                      </div>
                      {group.map(po => {
                        const harvest = po.product?.harvestDate ? new Date(po.product.harvestDate) : null;
                        return (
                          <div key={po.id} className="card" style={{ padding: 24, marginBottom: 14, borderLeft: `4px solid ${grpMeta.border}` }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
                              <div>
                                <div style={{ fontWeight: 700, fontSize: 16, fontFamily: 'Playfair Display,serif', marginBottom: 3 }}>{po.preOrderNumber}</div>
                                <div style={{ fontSize: 13, color: 'var(--text4)' }}>📅 {new Date(po.placedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
                              </div>
                              <div style={{ display: 'flex', gap: 8 }}>
                                {grpStatus === 'PENDING' && (<>
                                  <button onClick={() => updatePreOrder(po.id, 'CONFIRMED', 'Pre-order confirmed')} disabled={!!updatingPO}
                                    style={{ padding: '8px 18px', borderRadius: 10, border: 'none', background: 'linear-gradient(135deg,var(--g4),var(--g3))', color: 'white', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
                                    {updatingPO === po.id+'CONFIRMED' ? '⏳' : '✅ Confirm'}
                                  </button>
                                  <button onClick={() => updatePreOrder(po.id, 'CANCELLED', 'Pre-order cancelled')} disabled={!!updatingPO}
                                    style={{ padding: '8px 14px', borderRadius: 10, border: '2px solid #fecaca', background: '#fff5f5', color: '#dc2626', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
                                    {updatingPO === po.id+'CANCELLED' ? '⏳' : '✕'}
                                  </button>
                                </>)}
                                {grpStatus === 'CONFIRMED' && (
                                  <button onClick={() => updatePreOrder(po.id, 'CONVERTED', 'Marked as fulfilled')} disabled={!!updatingPO}
                                    style={{ padding: '8px 18px', borderRadius: 10, border: 'none', background: 'linear-gradient(135deg,#7c3aed,#5b21b6)', color: 'white', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
                                    {updatingPO === po.id+'CONVERTED' ? '⏳' : '🚚 Mark Fulfilled'}
                                  </button>
                                )}
                              </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(140px,1fr))', gap: 10 }}>
                              <div style={{ background: 'var(--cream)', borderRadius: 10, padding: '12px 14px' }}>
                                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text4)', marginBottom: 4, textTransform: 'uppercase' }}>Customer</div>
                                <div style={{ fontWeight: 600, fontSize: 14 }}>👤 {po.customer?.name}</div>
                                <div style={{ fontSize: 12, color: 'var(--text4)' }}>📞 {po.deliveryPhone || po.customer?.phone}</div>
                              </div>
                              <div style={{ background: 'var(--cream)', borderRadius: 10, padding: '12px 14px' }}>
                                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text4)', marginBottom: 4, textTransform: 'uppercase' }}>Product</div>
                                <div style={{ fontWeight: 600, fontSize: 14 }}>🌿 {po.product?.name}</div>
                                <div style={{ fontSize: 12, color: 'var(--text4)' }}>{po.quantity} {po.product?.unit} × ₹{po.pricePerUnit}</div>
                              </div>
                              <div style={{ background: 'linear-gradient(135deg,var(--g9),var(--g8))', borderRadius: 10, padding: '12px 14px', border: '1px solid var(--g7)' }}>
                                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--g3)', marginBottom: 4, textTransform: 'uppercase' }}>Value</div>
                                <div style={{ fontWeight: 800, fontSize: 20, color: 'var(--g2)', fontFamily: 'Playfair Display,serif' }}>₹{po.totalAmount?.toFixed(2)}</div>
                              </div>
                              {harvest && (
                                <div style={{ background: 'var(--cream)', borderRadius: 10, padding: '12px 14px' }}>
                                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text4)', marginBottom: 4, textTransform: 'uppercase' }}>Harvest</div>
                                  <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--g2)' }}>🗓️ {harvest.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
                                </div>
                              )}
                            </div>
                            {po.deliveryAddress && <div style={{ marginTop: 10, fontSize: 13, color: 'var(--text4)' }}>📍 Deliver to: {po.deliveryAddress}</div>}
                            {po.notes && <div style={{ fontSize: 13, color: 'var(--text4)', marginTop: 4 }}>📝 {po.notes}</div>}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
