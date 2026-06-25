import React, { useState, useEffect } from 'react';
import { preOrderAPI } from '../../services/api';
import toast from 'react-hot-toast';

const grpMeta = {
  PENDING:   { label: '⏳ Awaiting Confirmation', color: '#92400e',      bg: '#fef3c7', border: '#f59e0b'   },
  CONFIRMED: { label: '✅ Confirmed Bookings',    color: '#065f46',      bg: '#e1f5ee', border: '#1D9E75'   },
  CONVERTED: { label: '🚚 Fulfilled',             color: '#3c3489',      bg: '#ede9fe', border: '#7c3aed'   },
  CANCELLED: { label: '❌ Cancelled',             color: 'var(--text3)', bg: 'var(--cream)', border: 'var(--border)' },
};

export default function FarmerPreOrders() {
  const [preOrders, setPreOrders] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [updatingPO, setUpdatingPO] = useState(null);
  const [filter, setFilter]       = useState('ALL');

  const load = async () => {
    try {
      const r = await preOrderAPI.myPreOrders();
      setPreOrders(r.data.data || []);
    } catch { toast.error('Failed to load pre-orders'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const updatePreOrder = async (id, status, label) => {
    setUpdatingPO(id + status);
    try {
      await preOrderAPI.updateStatus(id, status);
      toast.success(label + ' ✅');
      load();
    } catch (e) { toast.error(e.response?.data?.message || 'Update failed'); }
    finally { setUpdatingPO(null); }
  };

  const filterOptions = ['ALL', 'PENDING', 'CONFIRMED', 'CONVERTED', 'CANCELLED'];
  const filtered = filter === 'ALL' ? preOrders : preOrders.filter(p => p.status === filter);

  const pendingCount   = preOrders.filter(p => p.status === 'PENDING').length;
  const confirmedCount = preOrders.filter(p => p.status === 'CONFIRMED').length;
  const totalValue     = preOrders
    .filter(p => p.status === 'CONFIRMED' || p.status === 'CONVERTED')
    .reduce((s, p) => s + (p.totalAmount || 0), 0);

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--cream)', paddingBottom: 60 }}>
      <div className="container" style={{ paddingTop: 32 }}>

        {/* Header */}
        <div style={{ marginBottom: 32 }}>
          <h1 style={{ fontSize: 32, fontFamily: 'Playfair Display,serif', marginBottom: 6 }}>
            🌱 Pre-Orders
          </h1>
          <p style={{ color: 'var(--text4)', fontSize: 15 }}>
            Customers who've booked your upcoming harvests. Confirm or cancel their bookings below.
          </p>
        </div>

        {/* Summary Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 16, marginBottom: 28 }}>
          {[
            { label: 'Total Bookings', value: preOrders.length, icon: '📋', bg: 'white', color: 'var(--text1)' },
            { label: 'Awaiting Confirmation', value: pendingCount, icon: '⏳', bg: '#fef3c7', color: '#92400e', border: '#f59e0b' },
            { label: 'Confirmed',   value: confirmedCount, icon: '✅', bg: '#e1f5ee', color: '#065f46', border: '#1D9E75' },
            { label: 'Confirmed Value', value: `₹${totalValue.toFixed(0)}`, icon: '💰', bg: 'linear-gradient(135deg,var(--g9),var(--g8))', color: 'var(--g2)', border: 'var(--g7)' },
          ].map(stat => (
            <div key={stat.label} style={{
              background: stat.bg, borderRadius: 16, padding: '20px 22px',
              border: `1.5px solid ${stat.border || 'var(--border)'}`,
              boxShadow: 'var(--shadow-sm)',
            }}>
              <div style={{ fontSize: 28, marginBottom: 6 }}>{stat.icon}</div>
              <div style={{ fontSize: 26, fontWeight: 800, color: stat.color, fontFamily: 'Playfair Display,serif', lineHeight: 1.1 }}>{stat.value}</div>
              <div style={{ fontSize: 12, color: stat.color, fontWeight: 600, marginTop: 4, opacity: 0.75 }}>{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Pending alert */}
        {pendingCount > 0 && (
          <div style={{ background: 'linear-gradient(135deg,#fef3c7,#fde68a)', borderRadius: 14, padding: '16px 22px', marginBottom: 24, border: '2px solid #f59e0b', display: 'flex', alignItems: 'center', gap: 14 }}>
            <span style={{ fontSize: 28 }}>⏳</span>
            <div>
              <div style={{ fontWeight: 700, color: '#92400e', fontSize: 15 }}>
                {pendingCount} pre-order{pendingCount > 1 ? 's' : ''} waiting for your confirmation
              </div>
              <div style={{ color: '#b45309', fontSize: 13 }}>
                Confirm or cancel bookings below — customers are notified automatically.
              </div>
            </div>
          </div>
        )}

        {/* Filter tabs */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
          {filterOptions.map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              style={{
                padding: '8px 18px', borderRadius: 20, fontWeight: 600, fontSize: 13, cursor: 'pointer', transition: 'all 0.2s',
                background: filter === f ? 'var(--g3)' : 'white',
                color: filter === f ? 'white' : 'var(--text3)',
                border: filter === f ? '2px solid var(--g3)' : '2px solid var(--border)',
              }}
            >
              {f === 'ALL' ? `All (${preOrders.length})` : `${f[0] + f.slice(1).toLowerCase()} (${preOrders.filter(p => p.status === f).length})`}
            </button>
          ))}
        </div>

        {/* Empty state */}
        {filtered.length === 0 ? (
          <div className="card empty" style={{ padding: '72px 40px' }}>
            <span className="empty-icon">🌱</span>
            <h3>{filter === 'ALL' ? 'No pre-orders yet' : `No ${filter.toLowerCase()} pre-orders`}</h3>
            <p>
              {filter === 'ALL'
                ? 'When customers book your upcoming harvests, they\'ll appear here.'
                : 'Try selecting a different filter above.'}
            </p>
          </div>
        ) : (
          /* Grouped list */
          ['PENDING', 'CONFIRMED', 'CONVERTED', 'CANCELLED'].map(grpStatus => {
            const group = filtered.filter(p => p.status === grpStatus);
            if (group.length === 0) return null;
            const meta = grpMeta[grpStatus];
            return (
              <div key={grpStatus} style={{ marginBottom: 36 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                  <h2 style={{ fontSize: 17, fontWeight: 700, color: meta.color }}>{meta.label}</h2>
                  <span style={{ background: meta.bg, color: meta.color, border: `1px solid ${meta.border}`, borderRadius: 12, padding: '2px 10px', fontSize: 12, fontWeight: 700 }}>
                    {group.length}
                  </span>
                </div>

                {group.map(po => {
                  const harvest = po.product?.harvestDate ? new Date(po.product.harvestDate) : null;
                  return (
                    <div key={po.id} className="card" style={{ padding: 24, marginBottom: 14, borderLeft: `4px solid ${meta.border}`, transition: 'box-shadow 0.2s' }}
                      onMouseEnter={e => e.currentTarget.style.boxShadow = 'var(--shadow-md)'}
                      onMouseLeave={e => e.currentTarget.style.boxShadow = 'var(--shadow-sm)'}
                    >
                      {/* Top row */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 16, fontFamily: 'Playfair Display,serif', marginBottom: 3 }}>
                            {po.preOrderNumber}
                          </div>
                          <div style={{ fontSize: 13, color: 'var(--text4)' }}>
                            📅 Placed {new Date(po.placedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </div>
                        </div>

                        {/* Action buttons */}
                        <div style={{ display: 'flex', gap: 8 }}>
                          {grpStatus === 'PENDING' && (
                            <>
                              <button
                                onClick={() => updatePreOrder(po.id, 'CONFIRMED', 'Pre-order confirmed')}
                                disabled={!!updatingPO}
                                style={{ padding: '8px 18px', borderRadius: 10, border: 'none', background: 'linear-gradient(135deg,var(--g4),var(--g3))', color: 'white', fontWeight: 700, fontSize: 13, cursor: 'pointer', opacity: updatingPO ? 0.6 : 1 }}
                              >
                                {updatingPO === po.id + 'CONFIRMED' ? '⏳' : '✅ Confirm'}
                              </button>
                              <button
                                onClick={() => updatePreOrder(po.id, 'CANCELLED', 'Pre-order cancelled')}
                                disabled={!!updatingPO}
                                style={{ padding: '8px 14px', borderRadius: 10, border: '2px solid #fecaca', background: '#fff5f5', color: '#dc2626', fontWeight: 700, fontSize: 13, cursor: 'pointer', opacity: updatingPO ? 0.6 : 1 }}
                              >
                                {updatingPO === po.id + 'CANCELLED' ? '⏳' : '✕ Cancel'}
                              </button>
                            </>
                          )}
                          {grpStatus === 'CONFIRMED' && (
                            <button
                              onClick={() => updatePreOrder(po.id, 'CONVERTED', 'Marked as fulfilled')}
                              disabled={!!updatingPO}
                              style={{ padding: '8px 18px', borderRadius: 10, border: 'none', background: 'linear-gradient(135deg,#7c3aed,#5b21b6)', color: 'white', fontWeight: 700, fontSize: 13, cursor: 'pointer', opacity: updatingPO ? 0.6 : 1 }}
                            >
                              {updatingPO === po.id + 'CONVERTED' ? '⏳' : '🚚 Mark Fulfilled'}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Detail grid */}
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
                          <div style={{ fontSize: 11, color: 'var(--g4)' }}>Pay on delivery</div>
                        </div>

                        {harvest && (
                          <div style={{ background: 'var(--cream)', borderRadius: 10, padding: '12px 14px' }}>
                            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text4)', marginBottom: 4, textTransform: 'uppercase' }}>Harvest</div>
                            <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--g2)' }}>
                              🗓️ {harvest.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </div>
                          </div>
                        )}

                        {po.deliveryAddress && (
                          <div style={{ background: 'var(--cream)', borderRadius: 10, padding: '12px 14px', gridColumn: harvest ? undefined : 'span 2' }}>
                            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text4)', marginBottom: 4, textTransform: 'uppercase' }}>Delivery Address</div>
                            <div style={{ fontWeight: 500, fontSize: 13, color: 'var(--text2)', lineHeight: 1.4 }}>📍 {po.deliveryAddress}</div>
                          </div>
                        )}
                      </div>

                      {/* Notes */}
                      {po.notes && (
                        <div style={{ marginTop: 12, background: '#fef9ec', borderRadius: 10, padding: '10px 14px', border: '1px solid #fde68a' }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: '#92400e' }}>📝 Customer note: </span>
                          <span style={{ fontSize: 13, color: '#78350f' }}>{po.notes}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
