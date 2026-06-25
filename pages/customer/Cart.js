import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { cartAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export default function Cart() {
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  const loadCart = async () => {
    try { const r = await cartAPI.get(); setCart(r.data.data || []); }
    catch { toast.error('Failed to load cart'); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadCart(); }, []);

  const updateQty = async (id, qty) => {
    try { await cartAPI.update(id, qty); loadCart(); }
    catch { toast.error('Update failed'); }
  };

  const remove = async (id) => {
    try { await cartAPI.remove(id); toast.success('Item removed'); loadCart(); }
    catch { toast.error('Remove failed'); }
  };

  const subtotal = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  const effectiveSubtotal = cart.reduce((sum, item) => {
    const ep = item.product.effectivePrice ?? item.product.price;
    return sum + ep * item.quantity;
  }, 0);
  const transport = parseFloat((effectiveSubtotal * 0.1).toFixed(2));
  const total = parseFloat((effectiveSubtotal + transport).toFixed(2));

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--cream)', paddingBottom: 60 }}>
      <div className="page-hero">
        <div className="container">
          <h1 style={{ color: 'white', fontSize: 32, fontFamily: 'Playfair Display,serif', marginBottom: 6 }}>🛒 Shopping Cart</h1>
          <p style={{ color: 'var(--g6)', fontSize: 15 }}>{cart.length} item{cart.length !== 1 ? 's' : ''} in your cart</p>
        </div>
      </div>

      <div className="container" style={{ paddingTop: 32 }}>
        {cart.length === 0 ? (
          <div className="card empty" style={{ padding: '72px 40px' }}>
            <span className="empty-icon">🛒</span>
            <h3>Your cart is empty</h3>
            <p>Discover fresh farm produce and add them to your cart.</p>
            <Link to="/shop" className="btn btn-primary btn-lg" style={{ marginTop: 24, display: 'inline-flex' }}>🛍️ Start Shopping</Link>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 28, alignItems: 'start' }}>
            {/* Cart Items */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {cart.map(item => {
                const origPrice = item.product.price;
                const effPrice = item.product.effectivePrice ?? origPrice;
                const onOffer = item.product.currentlyOnOffer;
                const lineTotal = effPrice * item.quantity;
                return (
                  <div key={item.id} className="card fade-up" style={{ padding: '20px 24px' }}>
                    <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                      {/* Thumbnail */}
                      <div style={{ width: 90, height: 90, borderRadius: 12, overflow: 'hidden', flexShrink: 0, background: 'var(--g9)', position: 'relative' }}>
                        {item.product.imageUrl
                          ? <img src={`http://localhost:8080${item.product.imageUrl}`} alt={item.product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 38 }}>🌿</div>
                        }
                        {onOffer && <div style={{ position: 'absolute', top: 4, left: 4, background: '#ef4444', color: 'white', borderRadius: 6, padding: '2px 6px', fontSize: 10, fontWeight: 700 }}>SALE</div>}
                      </div>

                      {/* Info */}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <h3 style={{ fontSize: 17, fontFamily: 'Playfair Display,serif', marginBottom: 4 }}>{item.product.name}</h3>
                        <p style={{ fontSize: 13, color: 'var(--text4)', marginBottom: 4 }}>
                          👨‍🌾 {item.product.farmer?.farmName || item.product.farmer?.name}
                        </p>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          {onOffer ? (
                            <>
                              <span style={{ fontSize: 16, fontWeight: 700, color: '#dc2626' }}>₹{effPrice}</span>
                              <span style={{ fontSize: 13, color: 'var(--text4)', textDecoration: 'line-through' }}>₹{origPrice}</span>
                              <span style={{ fontSize: 11, background: '#fee2e2', color: '#dc2626', padding: '2px 8px', borderRadius: 10, fontWeight: 700 }}>
                                {item.product.offerDiscountPercent}% OFF
                              </span>
                            </>
                          ) : (
                            <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--g3)' }}>₹{origPrice}/{item.product.unit || 'kg'}</span>
                          )}
                        </div>
                      </div>

                      {/* Controls */}
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 10, flexShrink: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', border: '2px solid var(--g7)', borderRadius: 10, overflow: 'hidden', background: 'white' }}>
                          <button onClick={() => item.quantity > 1 ? updateQty(item.id, item.quantity - 1) : remove(item.id)}
                            style={{ width: 38, height: 38, background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, fontWeight: 700, color: 'var(--g3)', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background 0.15s' }}
                            onMouseEnter={e => e.currentTarget.style.background = 'var(--g9)'}
                            onMouseLeave={e => e.currentTarget.style.background = 'none'}>−</button>
                          <span style={{ padding: '0 14px', fontWeight: 700, fontSize: 16, minWidth: 42, textAlign: 'center' }}>{item.quantity}</span>
                          <button onClick={() => updateQty(item.id, item.quantity + 1)}
                            style={{ width: 38, height: 38, background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, fontWeight: 700, color: 'var(--g3)', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background 0.15s' }}
                            onMouseEnter={e => e.currentTarget.style.background = 'var(--g9)'}
                            onMouseLeave={e => e.currentTarget.style.background = 'none'}>+</button>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: 12, color: 'var(--text4)', marginBottom: 2 }}>₹{effPrice} × {item.quantity}</div>
                          <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--g2)', fontFamily: 'Playfair Display,serif' }}>₹{lineTotal.toFixed(2)}</div>
                        </div>
                        <button onClick={() => remove(item.id)}
                          style={{ fontSize: 12, color: '#dc2626', background: '#fff5f5', border: '1px solid #fecaca', borderRadius: 8, padding: '5px 12px', cursor: 'pointer', fontWeight: 600, transition: 'all 0.2s' }}
                          onMouseEnter={e => { e.currentTarget.style.background = '#fee2e2'; e.currentTarget.style.borderColor = '#fca5a5'; }}
                          onMouseLeave={e => { e.currentTarget.style.background = '#fff5f5'; e.currentTarget.style.borderColor = '#fecaca'; }}>
                          🗑️ Remove
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Summary */}
            <div className="card" style={{ padding: 28, position: 'sticky', top: 88 }}>
              <h2 style={{ fontSize: 20, marginBottom: 20 }}>Order Summary</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
                {cart.map(item => {
                  const ep = item.product.effectivePrice ?? item.product.price;
                  return (
                    <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                      <span style={{ color: 'var(--text4)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '65%' }}>
                        {item.product.name} × {item.quantity}
                      </span>
                      <span style={{ fontWeight: 600 }}>₹{(ep * item.quantity).toFixed(2)}</span>
                    </div>
                  );
                })}
              </div>
              <div style={{ height: 1, background: 'var(--border)', margin: '14px 0' }} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15 }}>
                  <span style={{ color: 'var(--text4)' }}>Products subtotal</span>
                  <span style={{ fontWeight: 600 }}>₹{effectiveSubtotal.toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15 }}>
                  <span style={{ color: 'var(--text4)' }}>Transport (10%)</span>
                  <span style={{ fontWeight: 600 }}>₹{transport.toFixed(2)}</span>
                </div>
                <div style={{ height: 1, background: 'var(--border)' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, fontSize: 18 }}>Total</span>
                  <span style={{ fontWeight: 800, fontSize: 26, color: 'var(--g2)', fontFamily: 'Playfair Display,serif' }}>₹{total.toFixed(2)}</span>
                </div>
              </div>
              <div style={{ background: 'var(--g10)', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: 'var(--g3)', marginBottom: 18, border: '1px solid var(--g8)' }}>
                ℹ️ 90% to farmer · 10% to transporter. Fair trade!
              </div>
              <button onClick={() => navigate('/checkout')} className="btn btn-primary" style={{ width: '100%', padding: '15px', fontSize: 16 }}>
                Proceed to Checkout →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
