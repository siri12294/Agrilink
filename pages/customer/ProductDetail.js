import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { productAPI, cartAPI, aiAPI, paymentAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import toast from 'react-hot-toast';

/* Load Razorpay script on demand */
const loadRazorpayScript = () =>
  new Promise(resolve => {
    if (window.Razorpay) { resolve(true); return; }
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload  = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });

export default function ProductDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [prediction, setPrediction] = useState(null);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [showAI, setShowAI] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const [showPreOrderModal, setShowPreOrderModal] = useState(false);
  const [preOrderForm, setPreOrderForm] = useState({ quantity: 1, deliveryAddress: '', deliveryPhone: '', notes: '' });
  const [preOrderPaymentMethod, setPreOrderPaymentMethod] = useState('COD');
  const [placingPreOrder, setPlacingPreOrder] = useState(false);
  const [canReview, setCanReview] = useState(false);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    const calls = [productAPI.getOne(id), productAPI.getReviews(id)];
    Promise.all(calls)
      .then(([p, r]) => { setProduct(p.data.data); setReviews(r.data.data || []); })
      .catch(() => toast.error('Failed to load product'))
      .finally(() => setLoading(false));
  }, [id]);

  // Check if this customer can review (only after DELIVERED order)
  useEffect(() => {
    if (user?.role === 'CUSTOMER') {
      productAPI.canReview(id)
        .then(r => setCanReview(r.data.data === true))
        .catch(() => setCanReview(false));
    }
  }, [id, user]);

  const loadAI = async () => {
    setShowAI(true); setAiLoading(true);
    try { const r = await aiAPI.predictPrice(id, 6); setPrediction(r.data.data); }
    catch { toast.error('AI prediction unavailable'); }
    finally { setAiLoading(false); }
  };

  const addToCart = async () => {
    if (!user) { navigate('/login/customer'); return; }
    if (user.role !== 'CUSTOMER') { toast.error('Only customers can add to cart'); return; }
    setAddingToCart(true);
    try {
      await cartAPI.add(product.id, qty);
      toast.success(`Added ${qty} ${product.unit || 'kg'} to cart! 🛒`);
    } catch(e) { toast.error(e.response?.data?.message || 'Failed to add to cart'); }
    finally { setAddingToCart(false); }
  };

  const placePreOrder = async () => {
    if (!user) { navigate('/login/customer'); return; }
    if (user.role !== 'CUSTOMER') { toast.error('Only customers can pre-order'); return; }
    if (!preOrderForm.deliveryAddress || !preOrderForm.deliveryPhone) {
      toast.error('Please fill delivery address and phone'); return;
    }
    const preOrderReq = {
      productId: product.id,
      ...preOrderForm,
      quantity: parseInt(preOrderForm.quantity),
    };

    setPlacingPreOrder(true);

    if (preOrderPaymentMethod === 'COD') {
      // COD — no token payment needed
      try {
        await paymentAPI.placeCodPreOrder(preOrderReq);
        toast.success('🌱 Pre-order booked! Pay on delivery.');
        setShowPreOrderModal(false);
        navigate('/my-preorders');
      } catch(e) {
        toast.error(e.response?.data?.message || 'Pre-order failed');
      } finally { setPlacingPreOrder(false); }
    } else {
      // Online — collect 20% token via Razorpay
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        toast.error('Could not load payment gateway. Check your internet.');
        setPlacingPreOrder(false); return;
      }
      try {
        // Step 1: create pre-order + Razorpay order for 20% token
        const createRes = await paymentAPI.createPreOrderPayment(preOrderReq);
        const { razorpayOrderId, amount, currency, keyId, dbPreOrderId, preOrderNumber, tokenAmount, totalAmount } = createRes.data.data;

        // Step 2: open Razorpay popup
        await new Promise((resolve, reject) => {
          const options = {
            key:         keyId,
            amount,
            currency,
            name:        'AgriLink',
            description: `Token for Pre-Order ${preOrderNumber} (20% advance)`,
            order_id:    razorpayOrderId,
            prefill: {
              name:    user.name,
              email:   user.email,
              contact: preOrderForm.deliveryPhone,
            },
            notes: {
              preOrderNumber,
              tokenAmount: `₹${tokenAmount}`,
              balanceDue:  `₹${(totalAmount - tokenAmount).toFixed(2)} on delivery`,
            },
            theme: { color: '#1D9E75' },
            handler: async function(response) {
              try {
                // Step 3: verify token payment
                await paymentAPI.verifyPreOrderPayment({
                  razorpayOrderId:   response.razorpay_order_id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpaySignature: response.razorpay_signature,
                  dbPreOrderId:      String(dbPreOrderId),
                });
                resolve();
              } catch { reject(new Error('Token payment verification failed')); }
            },
            modal: { ondismiss: () => reject(new Error('cancelled')) },
          };
          const rzp = new window.Razorpay(options);
          rzp.on('payment.failed', () => reject(new Error('Payment failed')));
          rzp.open();
        });

        toast.success(`🌱 Pre-order confirmed! ₹${tokenAmount} token paid. Balance on delivery.`);
        setShowPreOrderModal(false);
        navigate('/my-preorders');
      } catch(e) {
        if (e.message !== 'cancelled') toast.error(e.message || 'Pre-order payment failed');
      } finally { setPlacingPreOrder(false); }
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if (!canReview) { toast.error('You can only review after your order is delivered'); return; }
    setSubmittingReview(true);
    try {
      await productAPI.addReview({ productId: parseInt(id), ...reviewForm });
      const r = await productAPI.getReviews(id);
      setReviews(r.data.data || []);
      setReviewForm({ rating: 5, comment: '' });
      toast.success('Review submitted! ⭐');
    } catch { toast.error('Failed to submit review'); }
    finally { setSubmittingReview(false); }
  };

  const avgRating = reviews.length
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : null;

  const catIcons = { Vegetables: '🥦', Fruits: '🍎', Grains: '🌾', Dairy: '🥛', Pulses: '🫘', Spices: '🌶️', Oils: '🫙', Herbs: '🌿', Flowers: '🌸', Other: '📦' };

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;
  if (!product) return <div className="container" style={{ padding: 60 }}><h2>Product not found</h2></div>;

  // FIX 2: Compute pre-order deadline status
  const preOrderDeadlinePassed = product.preOrderDeadline
    ? new Date() > new Date(product.preOrderDeadline)
    : false;
  const preOrderOpen = product.preOrderEnabled && product.status !== 'DELETED' && !preOrderDeadlinePassed;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--cream)', paddingBottom: 60 }}>

      {/* FIX 1: Pre-order modal inline (not as a nested component) to prevent remount on every render */}
      {showPreOrderModal && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setShowPreOrderModal(false); }}>
          <div className="modal-box" style={{ maxWidth: 500 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
              <div>
                <h2 style={{ fontSize: 22, fontFamily: 'Playfair Display,serif' }}>🌱 Pre-Order Booking</h2>
                <p style={{ color: 'var(--text4)', fontSize: 13, marginTop: 4 }}>{product.name} — ₹{product.currentlyOnOffer ? product.effectivePrice : product.price}/{product.unit}</p>
              </div>
              <button onClick={() => setShowPreOrderModal(false)} style={{ background: 'var(--cream)', border: 'none', borderRadius: 8, width: 36, height: 36, fontSize: 18, cursor: 'pointer', color: 'var(--text3)' }}>✕</button>
            </div>

            <div style={{ background: 'linear-gradient(135deg,#e1f5ee,#9fe1cb)', borderRadius: 14, padding: '14px 18px', marginBottom: 20, border: '1px solid #1D9E75' }}>
              <div style={{ fontWeight: 700, color: '#085041', fontSize: 14, marginBottom: 4 }}>📋 What is a Pre-Order?</div>
              <div style={{ fontSize: 13, color: '#0f6e56', lineHeight: 1.6 }}>
                You're booking this produce <strong>before it's harvested</strong>. Lock in today's price and guarantee your quantity. You pay on delivery — nothing upfront!
              </div>
              {product.harvestDate && (
                <div style={{ marginTop: 8, fontWeight: 700, fontSize: 13, color: '#085041' }}>
                  🗓️ Expected harvest: {new Date(product.harvestDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                </div>
              )}
              {product.preOrderDeadline && (
                <div style={{ fontSize: 12, color: '#0f6e56', marginTop: 3 }}>
                  ⏰ Book before: {new Date(product.preOrderDeadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </div>
              )}
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: 'var(--text2)' }}>Quantity ({product.unit}) *</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <input className="field" type="number" min="1" max={product.preOrderMaxQuantity || 999}
                  value={preOrderForm.quantity}
                  onChange={e => setPreOrderForm(f => ({ ...f, quantity: e.target.value }))}
                  style={{ width: 100 }} />
                <div style={{ background: 'var(--g10)', borderRadius: 10, padding: '10px 16px', flex: 1 }}>
                  <div style={{ fontSize: 12, color: 'var(--text4)' }}>Estimated total</div>
                  <div style={{ fontWeight: 700, fontSize: 18, color: 'var(--g2)' }}>
                    ₹{((product.currentlyOnOffer ? product.effectivePrice : product.price) * (preOrderForm.quantity || 1)).toFixed(2)}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--g4)' }}>Payable on delivery</div>
                </div>
              </div>
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: 'var(--text2)' }}>Delivery Address *</label>
              <textarea className="field" rows={2} placeholder="House no, Street, Village, District..."
                value={preOrderForm.deliveryAddress}
                onChange={e => setPreOrderForm(f => ({ ...f, deliveryAddress: e.target.value }))}
                style={{ resize: 'vertical' }} />
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: 'var(--text2)' }}>Phone Number *</label>
              <input className="field" placeholder="+91 9876543210"
                value={preOrderForm.deliveryPhone}
                onChange={e => setPreOrderForm(f => ({ ...f, deliveryPhone: e.target.value }))} />
            </div>

            <div style={{ marginBottom: 22 }}>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: 'var(--text2)' }}>Special Instructions</label>
              <input className="field" placeholder="Any delivery instructions or notes..."
                value={preOrderForm.notes}
                onChange={e => setPreOrderForm(f => ({ ...f, notes: e.target.value }))} />
            </div>

            {/* Payment method for token */}
            <div style={{ marginBottom: 22 }}>
              <label style={{ display: 'block', marginBottom: 8, fontWeight: 600, fontSize: 14, color: 'var(--text2)' }}>Token Payment</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[
                  { id: 'COD',    icon: '💵', label: 'Pay on Delivery', desc: 'No advance — pay everything when your order arrives' },
                  { id: 'ONLINE', icon: '🔒', label: `Pay 20% Token Now (₹${Math.round((product.currentlyOnOffer ? product.effectivePrice : product.price) * (preOrderForm.quantity || 1) * 0.20)})`, desc: 'Secures your booking · Balance paid on delivery via Razorpay' },
                ].map(pm => (
                  <label key={pm.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderRadius: 12, cursor: 'pointer', border: `2px solid ${preOrderPaymentMethod === pm.id ? '#1D9E75' : 'var(--border)'}`, background: preOrderPaymentMethod === pm.id ? '#e1f5ee' : 'white', transition: 'all 0.2s' }}>
                    <input type="radio" name="preorder-payment" value={pm.id} checked={preOrderPaymentMethod === pm.id}
                      onChange={() => setPreOrderPaymentMethod(pm.id)} style={{ width: 16, height: 16, accentColor: '#1D9E75' }} />
                    <span style={{ fontSize: 20 }}>{pm.icon}</span>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13, color: preOrderPaymentMethod === pm.id ? '#085041' : 'var(--text1)' }}>{pm.label}</div>
                      <div style={{ fontSize: 12, color: 'var(--text4)', marginTop: 1 }}>{pm.desc}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12 }}>
              <button onClick={() => setShowPreOrderModal(false)} className="btn btn-outline" style={{ flex: 1 }}>Cancel</button>
              <button onClick={placePreOrder} disabled={placingPreOrder}
                style={{ flex: 2, padding: '14px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg,#1D9E75,#0f6e56)', color: 'white', fontWeight: 700, fontSize: 15, cursor: 'pointer' }}>
                {placingPreOrder ? '⏳ Processing...' : preOrderPaymentMethod === 'ONLINE' ? `🔒 Pay Token & Confirm` : '🌱 Confirm Pre-Order (COD)'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="container" style={{ paddingTop: 32 }}>
        {/* Back */}
        <button onClick={() => navigate(-1)} style={{
          background: 'none', border: 'none', cursor: 'pointer', color: 'var(--g3)',
          fontWeight: 600, marginBottom: 24, display: 'flex', alignItems: 'center', gap: 6,
          fontSize: 14, padding: '8px 0', transition: 'color 0.2s'
        }}
        onMouseEnter={e => e.currentTarget.style.color = 'var(--g2)'}
        onMouseLeave={e => e.currentTarget.style.color = 'var(--g3)'}>
          ← Back to Shop
        </button>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 48, marginBottom: 36 }}>
          {/* ── Image ── */}
          <div style={{ borderRadius: 24, overflow: 'hidden', boxShadow: 'var(--shadow-xl)', height: 460, position: 'relative' }}>
            {product.imageUrl ? (
              <img src={`http://localhost:8080${product.imageUrl}`} alt={product.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <div style={{ width: '100%', height: '100%', background: 'linear-gradient(135deg,var(--g9),var(--g7))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 110 }}>
                {catIcons[product.category] || '🌿'}
              </div>
            )}
            <div style={{ position: 'absolute', top: 16, left: 16 }}>
              <span className={`badge ${product.status === 'AVAILABLE' ? 'badge-green' : 'badge-red'}`}>
                {product.status === 'AVAILABLE' ? '✓ In Stock' : 'Out of Stock'}
              </span>
            </div>
            {product.currentlyOnOffer && (
              <div style={{ position: 'absolute', top: 16, right: 16, background: 'linear-gradient(135deg,#f59e0b,#d97706)', borderRadius: '50%', width: 48, height: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, boxShadow: '0 4px 14px rgba(245,158,11,0.55)' }}>
                ⭐
              </div>
            )}
          </div>

          {/* ── Details ── */}
          <div>
            {product.category && (
              <span className="badge badge-earth" style={{ marginBottom: 12, display: 'inline-block' }}>
                {catIcons[product.category]} {product.category}
              </span>
            )}
            <h1 style={{ fontSize: 36, marginBottom: 10, lineHeight: 1.15 }}>{product.name}</h1>

            {/* Rating */}
            {avgRating && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                <div style={{ display: 'flex', gap: 2 }}>
                  {[1,2,3,4,5].map(n => (
                    <span key={n} style={{ fontSize: 20, color: n <= Math.round(avgRating) ? '#f59e0b' : '#e0e0e0' }}>★</span>
                  ))}
                </div>
                <span style={{ fontWeight: 700, fontSize: 16 }}>{avgRating}</span>
                <span style={{ color: 'var(--text4)', fontSize: 14 }}>({reviews.length} review{reviews.length !== 1 ? 's' : ''})</span>
              </div>
            )}

            {/* Price */}
            <div style={{ marginBottom: 16 }}>
              {product.currentlyOnOffer ? (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                    <span style={{ fontSize: 42, fontWeight: 800, color: '#dc2626', fontFamily: 'Playfair Display,serif' }}>₹{product.effectivePrice}</span>
                    <span style={{ fontSize: 16, color: 'var(--text4)' }}>per {product.unit || 'kg'}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 16, textDecoration: 'line-through', color: 'var(--text4)' }}>₹{product.price}</span>
                    <span style={{ background: '#dc2626', color: 'white', borderRadius: 8, padding: '2px 10px', fontSize: 13, fontWeight: 800 }}>
                      {product.offerDiscountPercent}% OFF
                    </span>
                  </div>
                </div>
              ) : (
                <div>
                  <span style={{ fontSize: 42, fontWeight: 700, color: 'var(--g2)', fontFamily: 'Playfair Display,serif' }}>₹{product.price}</span>
                  <span style={{ fontSize: 16, color: 'var(--text4)', marginLeft: 8 }}>per {product.unit || 'kg'}</span>
                </div>
              )}
            </div>

            {/* Offer details banner for customers */}
            {product.currentlyOnOffer && (
              <div style={{ background: 'linear-gradient(135deg,#fee2e2,#fecaca)', borderRadius: 14, padding: '14px 18px', marginBottom: 18, border: '2px solid #f87171', display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                <span style={{ fontSize: 26, flexShrink: 0 }}>⭐</span>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 16, color: '#dc2626', marginBottom: 4 }}>
                    {product.offerName}
                  </div>
                  <div style={{ fontSize: 13, color: '#9f1239' }}>
                    Save ₹{Math.round((product.price - product.effectivePrice) * 100) / 100} per {product.unit || 'kg'} with this special offer!
                  </div>
                  {product.offerEndDate && (
                    <div style={{ fontSize: 12, color: '#9f1239', marginTop: 4, fontWeight: 600 }}>
                      ⏰ Offer ends: {new Date(product.offerEndDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {product.description && (
              <p style={{ color: 'var(--text3)', lineHeight: 1.75, fontSize: 15, marginBottom: 20 }}>{product.description}</p>
            )}

            {/* Info grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 22, background: 'var(--g10)', borderRadius: 14, padding: 18, border: '1px solid var(--g8)' }}>
              {[
                { label: 'Available', value: `${product.quantity} ${product.unit || 'kg'}` },
                product.location && { label: 'Origin', value: `📍 ${product.location}` },
                product.farmer && { label: 'Farmer', value: `👨‍🌾 ${product.farmer.name}` },
                product.farmer?.farmName && { label: 'Farm', value: `🌾 ${product.farmer.farmName}` },
              ].filter(Boolean).map(item => (
                <div key={item.label}>
                  <div style={{ fontSize: 11, color: 'var(--g3)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 3 }}>{item.label}</div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{item.value}</div>
                </div>
              ))}
            </div>

            {/* Qty + Add to cart */}
            {product.status === 'AVAILABLE' && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 10 }}>
                  {/* Stepper */}
                  <div style={{ display: 'flex', alignItems: 'center', border: '2px solid var(--g7)', borderRadius: 12, overflow: 'hidden', background: 'white' }}>
                    <button onClick={() => setQty(q => Math.max(1, q - 1))} style={{ width: 44, height: 44, background: 'none', border: 'none', cursor: 'pointer', fontSize: 22, fontWeight: 700, color: 'var(--g3)', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background 0.2s' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'var(--g9)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'none'}>−</button>
                    <span style={{ fontWeight: 700, fontSize: 20, padding: '0 20px', minWidth: 60, textAlign: 'center' }}>{qty}</span>
                    <button onClick={() => setQty(q => Math.min(product.quantity, q + 1))} style={{ width: 44, height: 44, background: 'none', border: 'none', cursor: 'pointer', fontSize: 22, fontWeight: 700, color: 'var(--g3)', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background 0.2s' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'var(--g9)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'none'}>+</button>
                  </div>
                  {/* Live price */}
                  <div style={{ background: 'var(--g10)', borderRadius: 12, padding: '10px 18px', border: '1px solid var(--g8)', flex: 1 }}>
                    <div style={{ fontSize: 12, color: 'var(--text4)', marginBottom: 2 }}>
                      ₹{product.currentlyOnOffer ? product.effectivePrice : product.price} × {qty} {product.unit || 'kg'}
                      {product.currentlyOnOffer && <span style={{ color: '#dc2626', marginLeft: 6, fontWeight: 700 }}>({product.offerDiscountPercent}% off)</span>}
                    </div>
                    <div style={{ fontSize: 24, fontWeight: 700, color: product.currentlyOnOffer ? '#dc2626' : 'var(--g2)', fontFamily: 'Playfair Display,serif', lineHeight: 1.2 }}>
                      ₹{((product.currentlyOnOffer ? product.effectivePrice : product.price) * qty).toFixed(2)}
                    </div>
                  </div>
                </div>
                <button onClick={addToCart} disabled={addingToCart} className="btn btn-primary"
                  style={{ width: '100%', padding: '14px', fontSize: 15, background: product.currentlyOnOffer ? 'linear-gradient(135deg,#dc2626,#ef4444)' : undefined }}>
                  {addingToCart ? '⏳ Adding...' : `🛒 Add to Cart — ₹${((product.currentlyOnOffer ? product.effectivePrice : product.price) * qty).toFixed(2)}`}
                </button>
              </div>
            )}

            {/* FIX 2: Pre-Order button — only shown when deadline has NOT passed */}
            {preOrderOpen ? (
              <button
                onClick={() => {
                  if (!user) { navigate('/login/customer'); return; }
                  setPreOrderForm(f => ({ ...f, quantity: 1, deliveryPhone: user.phone || '', deliveryAddress: user.address || '' }));
                  setPreOrderPaymentMethod('COD');
                  setShowPreOrderModal(true);
                }}
                style={{ width: '100%', padding: '13px', borderRadius: 12, background: 'linear-gradient(135deg,#e1f5ee,#9fe1cb)', border: '2px solid #1D9E75', color: '#085041', fontWeight: 700, fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, transition: 'all 0.3s', marginBottom: 12 }}
                onMouseEnter={e => { e.currentTarget.style.background = 'linear-gradient(135deg,#9fe1cb,#5dcaa5)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'linear-gradient(135deg,#e1f5ee,#9fe1cb)'; }}
              >
                🌱 Pre-Order — Book Before Harvest
                {product.preOrderDeadline && (
                  <span style={{ fontSize: 12, fontWeight: 500, opacity: 0.8 }}>
                    · Deadline: {new Date(product.preOrderDeadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  </span>
                )}
              </button>
            ) : product.preOrderEnabled && preOrderDeadlinePassed ? (
              <div style={{ width: '100%', padding: '13px', borderRadius: 12, background: '#f3f4f6', border: '2px solid #d1d5db', color: '#9ca3af', fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 12 }}>
                🔒 Pre-Order Closed
                <span style={{ fontSize: 12, fontWeight: 500 }}>· Booking deadline passed</span>
              </div>
            ) : null}

            {/* AI Forecast button */}
            <button onClick={loadAI} style={{
              width: '100%', padding: '13px', borderRadius: 12,
              background: showAI ? 'linear-gradient(135deg,#fef3c7,#fde68a)' : 'white',
              border: '2px solid #f59e0b', color: '#92400e',
              fontWeight: 700, fontSize: 14, cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              transition: 'all 0.3s', boxShadow: '0 4px 12px rgba(245,158,11,0.2)'
            }}
            onMouseEnter={e => { if (!showAI) { e.currentTarget.style.background = 'linear-gradient(135deg,#fef3c7,#fde68a)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(245,158,11,0.3)'; } }}
            onMouseLeave={e => { if (!showAI) { e.currentTarget.style.background = 'white'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(245,158,11,0.2)'; } }}>
              🤖 AI Price Forecast — Is now a good time to buy?
            </button>
          </div>
        </div>

        {/* ── AI Prediction ── */}
        {showAI && (
          <div className="card fade-up" style={{ padding: 36, marginBottom: 32 }}>
            <h2 style={{ marginBottom: 24, display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: 28 }}>🤖</span> AI Price Prediction — {product.name}
            </h2>
            {aiLoading ? (
              <div className="page-loading" style={{ minHeight: 160 }}><div className="spinner" /></div>
            ) : prediction && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 16, marginBottom: 28 }}>
                  <div style={{ background: 'var(--g10)', borderRadius: 14, padding: '18px 20px', border: '1px solid var(--g8)' }}>
                    <div style={{ fontSize: 12, color: 'var(--g3)', fontWeight: 700, marginBottom: 6, textTransform: 'uppercase' }}>Current Price</div>
                    <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--g2)', fontFamily: 'Playfair Display,serif' }}>₹{prediction.currentPrice}</div>
                  </div>
                  <div style={{ background: 'linear-gradient(135deg,#fef3c7,#fde68a)', borderRadius: 14, padding: '18px 20px', border: '1px solid #f59e0b', gridColumn: 'span 2' }}>
                    <div style={{ fontSize: 12, color: '#92400e', fontWeight: 700, marginBottom: 6, textTransform: 'uppercase' }}>🤖 AI Recommendation</div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: '#78350f', lineHeight: 1.4 }}>{prediction.advice}</div>
                  </div>
                </div>
                <ResponsiveContainer width="100%" height={280}>
                  <AreaChart data={prediction.predictions}>
                    <defs>
                      <linearGradient id="priceGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#40916c" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#40916c" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#7a9b83' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#7a9b83' }} tickFormatter={v => `₹${v}`} />
                    <Tooltip formatter={(v, n) => [`₹${v}`, n === 'predictedPrice' ? 'Predicted' : n === 'maxPrice' ? 'Max' : 'Min']}
                      contentStyle={{ borderRadius: 10, border: '1px solid var(--border)', fontSize: 13 }} />
                    <Area type="monotone" dataKey="maxPrice" stroke="transparent" fill="#d8f3dc" fillOpacity={0.4} />
                    <Area type="monotone" dataKey="predictedPrice" stroke="#2d6a4f" strokeWidth={2.5} fill="url(#priceGrad)"
                      dot={{ fill: '#2d6a4f', r: 4 }} activeDot={{ r: 6 }} />
                    <Area type="monotone" dataKey="minPrice" stroke="transparent" fill="#d8f3dc" fillOpacity={0.4} />
                  </AreaChart>
                </ResponsiveContainer>
                <p style={{ fontSize: 12, color: 'var(--text4)', marginTop: 10, textAlign: 'center' }}>
                  * Predictions based on seasonal trends and historical patterns. For informational purposes only.
                </p>
              </>
            )}
          </div>
        )}

        {/* FIX 3: Reviews — always visible to ALL users (customers, farmers, guests) */}
        <div className="card" style={{ padding: 36 }}>
          <h2 style={{ marginBottom: 28, display: 'flex', alignItems: 'center', gap: 10 }}>
            ⭐ Reviews
            {avgRating && (
              <span style={{ fontSize: 15, fontWeight: 400, color: 'var(--text4)' }}>
                — {avgRating} average · {reviews.length} review{reviews.length !== 1 ? 's' : ''}
              </span>
            )}
          </h2>

          {reviews.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '28px 0', color: 'var(--text4)' }}>
              <div style={{ fontSize: 40, marginBottom: 10 }}>⭐</div>
              <p style={{ fontSize: 15 }}>No reviews yet. Be the first to share your experience!</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 32 }}>
              {reviews.map(r => (
                <div key={r.id} style={{ padding: '18px 20px', background: 'var(--cream)', borderRadius: 14, border: '1px solid var(--border)', transition: 'box-shadow 0.2s' }}
                  onMouseEnter={e => e.currentTarget.style.boxShadow = 'var(--shadow-md)'}
                  onMouseLeave={e => e.currentTarget.style.boxShadow = 'none'}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                    <div style={{ width: 42, height: 42, borderRadius: '50%', background: 'linear-gradient(135deg,var(--g7),var(--g5))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: 'white', fontSize: 16 }}>
                      {r.customer?.name?.[0]?.toUpperCase() || 'U'}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{r.customer?.name || 'Customer'}</div>
                      <div style={{ display: 'flex', gap: 2 }}>
                        {[1,2,3,4,5].map(n => (
                          <span key={n} style={{ fontSize: 14, color: n <= r.rating ? '#f59e0b' : '#e0e0e0' }}>★</span>
                        ))}
                      </div>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text4)' }}>
                      {new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </div>
                  </div>
                  <p style={{ color: 'var(--text2)', fontSize: 14, lineHeight: 1.7 }}>{r.comment}</p>
                </div>
              ))}
            </div>
          )}

          {/* Write review — only for customers with a delivered order */}
          {user?.role === 'CUSTOMER' && (
            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 28 }}>
              {canReview ? (
                <>
                  <h3 style={{ fontSize: 18, marginBottom: 18, display: 'flex', alignItems: 'center', gap: 8 }}>
                    ✍️ Write a Review
                    <span style={{ fontSize: 12, background: 'var(--g9)', color: 'var(--g2)', padding: '3px 10px', borderRadius: 20, fontWeight: 600 }}>Verified Purchase</span>
                  </h3>
                  <form onSubmit={submitReview}>
                    <div style={{ marginBottom: 16 }}>
                      <label style={{ display: 'block', marginBottom: 8, fontWeight: 600, fontSize: 13, color: 'var(--text2)' }}>Your Rating</label>
                      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                        {[1,2,3,4,5].map(n => (
                          <button key={n} type="button" onClick={() => setReviewForm(f => ({ ...f, rating: n }))} style={{
                            background: 'none', border: 'none', cursor: 'pointer', fontSize: 32, padding: '0 2px',
                            color: n <= reviewForm.rating ? '#f59e0b' : '#ddd',
                            transition: 'all 0.15s', transform: n <= reviewForm.rating ? 'scale(1.1)' : 'scale(1)'
                          }}>★</button>
                        ))}
                        <span style={{ marginLeft: 8, fontSize: 14, color: 'var(--text4)' }}>
                          {['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'][reviewForm.rating]}
                        </span>
                      </div>
                    </div>
                    <div style={{ marginBottom: 18 }}>
                      <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13, color: 'var(--text2)' }}>Your Comment</label>
                      <textarea className="field" rows={3}
                        placeholder="Share your experience — taste, freshness, packaging, delivery..."
                        value={reviewForm.comment}
                        onChange={e => setReviewForm(f => ({ ...f, comment: e.target.value }))}
                        style={{ resize: 'vertical' }} required />
                    </div>
                    <button type="submit" className="btn btn-primary" style={{ padding: '12px 28px' }} disabled={submittingReview}>
                      {submittingReview ? '⏳ Submitting...' : '⭐ Submit Review'}
                    </button>
                  </form>
                </>
              ) : (
                <div style={{ background: '#fef9ec', borderRadius: 14, padding: '20px 24px', border: '2px solid #fde68a', display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                  <span style={{ fontSize: 28, flexShrink: 0 }}>🔒</span>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15, color: '#92400e', marginBottom: 4 }}>Review requires a verified purchase</div>
                    <div style={{ fontSize: 14, color: '#78350f', lineHeight: 1.6 }}>
                      You can write a review after your order for this product has been successfully delivered.
                      This ensures all reviews are authentic and helpful to other buyers.
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Prompt non-logged-in users to sign in to write a review */}
          {!user && (
            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 24, textAlign: 'center' }}>
              <p style={{ color: 'var(--text4)', fontSize: 14 }}>
                <a href="/login/customer" style={{ color: 'var(--g3)', fontWeight: 700 }}>Sign in as a customer</a> to write a review after your order is delivered.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
