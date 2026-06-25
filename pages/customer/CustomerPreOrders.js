import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { preOrderAPI } from '../../services/api';
import toast from 'react-hot-toast';

const STATUS_META = {
  PENDING:   { label: '⏳ Pending Confirmation', cls: 'badge-earth', desc: 'Waiting for farmer to confirm your booking.' },
  CONFIRMED: { label: '✅ Confirmed', cls: 'badge-green', desc: 'Farmer confirmed your booking! Ready on harvest date.' },
  CANCELLED: { label: '❌ Cancelled', cls: 'badge-red', desc: 'This pre-order has been cancelled.' },
  CONVERTED: { label: '🚚 Fulfilled', cls: 'badge-purple', desc: 'Harvest done! Your order is now being delivered.' },
};

export default function CustomerPreOrders() {
  const navigate = useNavigate();
  const [preOrders, setPreOrders] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [cancelling, setCancelling] = useState(null);

  const load = async () => {
    try {
      const res = await preOrderAPI.myPreOrders();
      setPreOrders(res.data.data || []);
    } catch { toast.error('Failed to load pre-orders'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleCancel = async (id, num) => {
    if (!window.confirm(`Cancel pre-order ${num}?`)) return;
    setCancelling(id);
    try {
      await preOrderAPI.cancel(id);
      toast.success('Pre-order cancelled');
      load();
    } catch (e) { toast.error(e.response?.data?.message || 'Cancel failed'); }
    finally { setCancelling(null); }
  };

  const active   = preOrders.filter(p => p.status === 'PENDING' || p.status === 'CONFIRMED');
  const past     = preOrders.filter(p => p.status === 'CANCELLED' || p.status === 'CONVERTED');

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  const renderCard = (po) => {
    const meta = STATUS_META[po.status] || {};
    const harvest = po.product?.harvestDate ? new Date(po.product.harvestDate) : null;
    const daysLeft = harvest ? Math.ceil((harvest - new Date()) / (1000 * 60 * 60 * 24)) : null;

    return (
      <div key={po.id} className="card fade-up" style={{ padding: 28, marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
              <h3 style={{ fontSize: 18, fontFamily: 'Playfair Display,serif', margin: 0 }}>{po.preOrderNumber}</h3>
              <span className={`badge ${meta.cls}`}>{meta.label}</span>
            </div>
            <p style={{ color: 'var(--text4)', fontSize: 13, margin: 0 }}>
              📅 Booked on {new Date(po.placedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </p>
          </div>
          {(po.status === 'PENDING' || po.status === 'CONFIRMED') && (
            <button
              onClick={() => handleCancel(po.id, po.preOrderNumber)}
              disabled={cancelling === po.id}
              style={{ padding: '9px 18px', borderRadius: 10, border: '2px solid #fecaca', background: '#fff5f5', color: '#dc2626', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
            >
              {cancelling === po.id ? '⏳' : '✕ Cancel'}
            </button>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 12, marginBottom: 16 }}>
          {/* Product */}
          <div style={{ background: 'var(--cream)', borderRadius: 12, padding: '14px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text4)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Product</div>
            <div style={{ fontWeight: 700, fontSize: 15 }}>🌿 {po.product?.name}</div>
            <div style={{ fontSize: 13, color: 'var(--text4)', marginTop: 2 }}>
              {po.quantity} {po.product?.unit} × ₹{po.pricePerUnit}/{po.product?.unit}
            </div>
          </div>

          {/* Farmer */}
          <div style={{ background: 'var(--cream)', borderRadius: 12, padding: '14px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text4)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Farmer</div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>👨‍🌾 {po.farmer?.name}</div>
            <div style={{ fontSize: 12, color: 'var(--text4)', marginTop: 2 }}>{po.farmer?.farmName || 'Farm'}</div>
            {po.farmer?.farmLocation && <div style={{ fontSize: 12, color: 'var(--text4)' }}>📍 {po.farmer.farmLocation}</div>}
          </div>

          {/* Harvest date */}
          <div style={{ background: harvest && daysLeft > 0 ? 'linear-gradient(135deg,#e1f5ee,#9fe1cb)' : 'var(--cream)', borderRadius: 12, padding: '14px 16px', border: harvest && daysLeft > 0 ? '1px solid #5dcaa5' : 'none' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: harvest && daysLeft > 0 ? '#0f6e56' : 'var(--text4)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Expected Harvest</div>
            {harvest ? (
              <>
                <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--g2)' }}>
                  🗓️ {harvest.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </div>
                {daysLeft > 0
                  ? <div style={{ fontSize: 12, color: '#0f6e56', fontWeight: 600, marginTop: 3 }}>{daysLeft} day{daysLeft !== 1 ? 's' : ''} away</div>
                  : <div style={{ fontSize: 12, color: 'var(--text4)', marginTop: 3 }}>Harvest date passed</div>
                }
              </>
            ) : (
              <div style={{ fontSize: 13, color: 'var(--text4)' }}>TBD by farmer</div>
            )}
          </div>

          {/* Total */}
          <div style={{ background: 'linear-gradient(135deg,var(--g9),var(--g8))', borderRadius: 12, padding: '14px 16px', border: '1px solid var(--g7)' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--g3)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Booking Value</div>
            <div style={{ fontWeight: 800, fontSize: 22, color: 'var(--g2)', fontFamily: 'Playfair Display,serif' }}>₹{po.totalAmount?.toFixed(2)}</div>

            {po.tokenPaymentStatus === 'PAID' && po.tokenAmount && (
              <div style={{ marginTop: 6 }}>
                <span style={{ background: '#dcfce7', color: '#166534', borderRadius: 6, padding: '2px 8px', fontSize: 11, fontWeight: 700 }}>
                  ✅ ₹{po.tokenAmount?.toFixed(2)} token paid
                </span>
                <div style={{ fontSize: 11, color: 'var(--g4)', marginTop: 3 }}>
                  ₹{(po.totalAmount - po.tokenAmount).toFixed(2)} balance on delivery
                </div>
              </div>
            )}
            {po.tokenPaymentStatus === 'WAIVED' && (
              <div style={{ fontSize: 11, color: 'var(--g4)', marginTop: 2 }}>💵 Payable on delivery (COD)</div>
            )}
            {(!po.tokenPaymentStatus || po.tokenPaymentStatus === 'PENDING') && (
              <div style={{ fontSize: 11, color: '#b45309', marginTop: 2 }}>⏳ Token payment pending</div>
            )}
          </div>
        </div>

        {/* Status description */}
        <div style={{ background: po.status === 'CONFIRMED' ? 'var(--g10)' : po.status === 'CONVERTED' ? '#ede9fe' : 'var(--cream)', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: 'var(--text3)', border: '1px solid var(--border)' }}>
          ℹ️ {meta.desc}
        </div>
        {po.notes && <div style={{ marginTop: 8, fontSize: 13, color: 'var(--text4)' }}>📝 Note: {po.notes}</div>}
      </div>
    );
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--cream)', paddingBottom: 60 }}>
      <div style={{ background: 'linear-gradient(135deg,var(--g1),var(--g2),var(--g3))', padding: '44px 0 36px' }}>
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h1 style={{ color: 'white', fontSize: 28, fontFamily: 'Playfair Display,serif', marginBottom: 6 }}>🌱 My Pre-Orders</h1>
              <p style={{ color: 'var(--g6)', fontSize: 14 }}>Harvest bookings — lock in fresh produce before it's picked</p>
            </div>
            <button onClick={() => navigate('/preorders')} className="btn" style={{ background: 'white', color: 'var(--g2)', fontWeight: 700 }}>
              🌱 Browse Pre-Order Products
            </button>
          </div>
        </div>
      </div>

      <div className="container" style={{ paddingTop: 32 }}>
        {preOrders.length === 0 ? (
          <div className="card empty" style={{ padding: '72px 40px' }}>
            <span className="empty-icon">🌱</span>
            <h3>No pre-orders yet</h3>
            <p>Pre-order produce before harvest to guarantee freshness and lock in today's price.</p>
            <button onClick={() => navigate('/preorders')} className="btn btn-primary btn-lg" style={{ marginTop: 24 }}>
              🌱 Browse Pre-Order Products
            </button>
          </div>
        ) : (
          <>
            {active.length > 0 && (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                  <h2 style={{ fontSize: 20, fontFamily: 'Playfair Display,serif' }}>Active Bookings</h2>
                  <span className="badge badge-green">{active.length}</span>
                </div>
                {active.map(renderCard)}
              </>
            )}
            {past.length > 0 && (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '28px 0 16px' }}>
                  <h2 style={{ fontSize: 20, fontFamily: 'Playfair Display,serif', color: 'var(--text3)' }}>Past Bookings</h2>
                  <span className="badge badge-gray">{past.length}</span>
                </div>
                {past.map(renderCard)}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
