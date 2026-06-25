import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { cartAPI, paymentAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const PAYMENT_METHODS = [
  { id: 'COD',    icon: '💵', label: 'Cash on Delivery',        desc: 'Pay in cash when your order arrives' },
  { id: 'ONLINE', icon: '📱', label: 'Pay Online (UPI / Card)', desc: 'Instant & secure — powered by Razorpay' },
];

/* Load Razorpay checkout script on demand */
const loadRazorpayScript = () =>
  new Promise(resolve => {
    if (window.Razorpay) { resolve(true); return; }
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload  = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });

export default function Checkout() {
  const { user } = useAuth();
  const navigate  = useNavigate();
  const [step,        setStep]       = useState(1);
  const [cart,        setCart]       = useState([]);
  const [loading,     setLoading]    = useState(true);
  const [placing,     setPlacing]    = useState(false);
  const [placedOrder, setPlacedOrder]= useState(null);
  const [paymentDone, setPaymentDone]= useState(null); // 'COD' | 'ONLINE'
  const [form, setForm] = useState({
    name: '', phone: '', email: '', address: '', city: '', pincode: '', notes: '',
    paymentMethod: 'COD',
  });
  const [locationMode, setLocationMode] = useState('manual');
  const [gpsCoords,    setGpsCoords]    = useState(null);
  const [locating,     setLocating]     = useState(false);

  useEffect(() => {
    if (user) {
      setForm(f => ({ ...f, name: user.name||'', phone: user.phone||'', email: user.email||'', address: user.address||'' }));
    }
    cartAPI.get()
      .then(r => {
        const items = r.data.data || [];
        if (items.length === 0) { navigate('/cart'); return; }
        setCart(items);
      })
      .catch(() => toast.error('Failed to load cart'))
      .finally(() => setLoading(false));
  }, [user]);

  const subtotal  = cart.reduce((s, i) => s + (i.product.effectivePrice ?? i.product.price) * i.quantity, 0);
  const transport = parseFloat((subtotal * 0.1).toFixed(2));
  const total     = parseFloat((subtotal + transport).toFixed(2));

  const shareLocation = () => {
    if (!navigator.geolocation) { toast.error('Geolocation not supported'); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        const { latitude: lat, longitude: lng } = pos.coords;
        fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`)
          .then(r => r.json())
          .then(d => setGpsCoords({ lat, lng, label: d.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}` }))
          .catch(() => setGpsCoords({ lat, lng, label: `${lat.toFixed(5)}, ${lng.toFixed(5)}` }))
          .finally(() => { setLocationMode('gps'); toast.success('📍 Location captured!'); setLocating(false); });
      },
      () => { setLocating(false); toast.error('Could not get location. Allow access or enter manually.'); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const goToPayment = e => {
    e.preventDefault();
    if (!form.name || !form.phone) { toast.error('Please fill all required fields'); return; }
    if (locationMode === 'manual' && !form.address) { toast.error('Enter your address or use GPS'); return; }
    if (locationMode === 'gps' && !gpsCoords) { toast.error('Share your GPS location or switch to manual'); return; }
    setStep(2);
    window.scrollTo(0, 0);
  };

  /* Build order request objects grouped by farmer */
  const buildOrderRequests = () => {
    const deliveryAddress = locationMode === 'gps' && gpsCoords
      ? gpsCoords.label
      : `${form.address}${form.city ? ', ' + form.city : ''}${form.pincode ? ' - ' + form.pincode : ''}`;
    const deliveryLat = locationMode === 'gps' && gpsCoords ? gpsCoords.lat : null;
    const deliveryLng = locationMode === 'gps' && gpsCoords ? gpsCoords.lng : null;
    const farmerGroups = {};
    cart.forEach(item => {
      const fid = item.product.farmer?.id || 'x';
      if (!farmerGroups[fid]) farmerGroups[fid] = [];
      farmerGroups[fid].push({ productId: item.product.id, quantity: item.quantity });
    });
    return Object.values(farmerGroups).map(items => ({
      deliveryAddress, deliveryLat, deliveryLng,
      deliveryPhone: form.phone,
      paymentMethod: form.paymentMethod,
      notes: form.notes,
      items,
    }));
  };

  /* ── COD path ─────────────────────────────────────────────────── */
  const placeCodOrder = async () => {
    setPlacing(true);
    try {
      const reqs = buildOrderRequests();
      const orders = [];
      for (const req of reqs) {
        const res = await paymentAPI.placeCodOrder(req);
        orders.push(res.data.data);
      }
      setPlacedOrder(orders[0]);
      setPaymentDone('COD');
      setStep(3);
      window.scrollTo(0, 0);
    } catch(e) {
      toast.error(e.response?.data?.message || 'Order failed. Please try again.');
    } finally { setPlacing(false); }
  };

  /* ── Razorpay online path ─────────────────────────────────────── */
  const placeOnlineOrder = async () => {
    const loaded = await loadRazorpayScript();
    if (!loaded) { toast.error('Could not load payment gateway. Check your internet connection.'); return; }

    setPlacing(true);
    try {
      const reqs = buildOrderRequests();
      // For simplicity, process each farmer group sequentially
      for (const req of reqs) {
        // Step 1: create Razorpay order + DB order
        const createRes = await paymentAPI.createOrderPayment(req);
        const { razorpayOrderId, amount, currency, keyId, dbOrderId, orderNumber } = createRes.data.data;

        // Step 2: open Razorpay popup
        await new Promise((resolve, reject) => {
          const options = {
            key:          keyId,
            amount,
            currency,
            name:         'AgriLink',
            description:  `Order ${orderNumber}`,
            order_id:     razorpayOrderId,
            prefill: {
              name:    form.name,
              email:   form.email,
              contact: form.phone,
            },
            theme: { color: '#1D9E75' },
            handler: async function(response) {
              try {
                // Step 3: verify payment on backend
                const verifyRes = await paymentAPI.verifyOrderPayment({
                  razorpayOrderId:   response.razorpay_order_id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpaySignature: response.razorpay_signature,
                  dbOrderId:         String(dbOrderId),
                });
                setPlacedOrder(verifyRes.data.data);
                resolve();
              } catch(err) {
                reject(new Error('Payment verification failed'));
              }
            },
            modal: {
              ondismiss: () => reject(new Error('Payment cancelled by user')),
            },
          };
          const rzp = new window.Razorpay(options);
          rzp.on('payment.failed', () => reject(new Error('Payment failed')));
          rzp.open();
        });
      }
      setPaymentDone('ONLINE');
      setStep(3);
      window.scrollTo(0, 0);
    } catch(e) {
      if (e.message !== 'Payment cancelled by user') {
        toast.error(e.message || 'Payment failed. Please try again.');
      }
    } finally { setPlacing(false); }
  };

  const handlePlaceOrder = () => {
    if (form.paymentMethod === 'COD') placeCodOrder();
    else placeOnlineOrder();
  };

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  /* ── Step 3: Success ─────────────────────────────────────────── */
  if (step === 3) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--cream)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div style={{ background: 'white', borderRadius: 28, padding: '56px 48px', maxWidth: 520, width: '100%', textAlign: 'center', boxShadow: 'var(--shadow-xl)' }}>
          <div style={{ width: 100, height: 100, borderRadius: '50%', background: 'linear-gradient(135deg,var(--g5),var(--g3))', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 28px', boxShadow: '0 12px 40px rgba(45,106,79,0.35)', animation: 'popIn 0.5s cubic-bezier(0.175,0.885,0.32,1.275)' }}>
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
              <path d="M10 24L20 34L38 14" stroke="white" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round"
                style={{ strokeDasharray: 50, strokeDashoffset: 0, animation: 'drawCheck 0.6s ease 0.2s both' }} />
            </svg>
          </div>
          <style>{`
            @keyframes popIn { from{transform:scale(0);opacity:0} to{transform:scale(1);opacity:1} }
            @keyframes drawCheck { from{stroke-dashoffset:50} to{stroke-dashoffset:0} }
            @keyframes fadeSlideUp { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }
          `}</style>

          <h1 style={{ fontSize: 32, color: 'var(--g2)', marginBottom: 10, animation: 'fadeSlideUp 0.5s ease 0.3s both' }}>Order Placed!</h1>
          <p style={{ color: 'var(--text4)', fontSize: 17, marginBottom: 28, lineHeight: 1.6, animation: 'fadeSlideUp 0.5s ease 0.4s both' }}>
            {paymentDone === 'ONLINE'
              ? '✅ Payment successful! Your order is confirmed and the farmer has been notified.'
              : 'Your order has been placed. Pay cash when the order arrives at your door.'}
          </p>

          {placedOrder && (
            <div style={{ background: 'var(--g10)', borderRadius: 16, padding: '20px 24px', marginBottom: 28, border: '1px solid var(--g8)', textAlign: 'left', animation: 'fadeSlideUp 0.5s ease 0.5s both' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                {[
                  { label: 'Order ID', value: placedOrder.orderNumber },
                  { label: 'Payment',  value: paymentDone === 'ONLINE' ? '✅ Paid Online' : '💵 Cash on Delivery' },
                  { label: 'Total',    value: `₹${total.toFixed(2)}` },
                  { label: 'Status',   value: '⏳ Pending confirmation' },
                ].map(r => (
                  <div key={r.label}>
                    <div style={{ fontSize: 11, color: 'var(--text4)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 3 }}>{r.label}</div>
                    <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text1)' }}>{r.value}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, animation: 'fadeSlideUp 0.5s ease 0.6s both' }}>
            <button onClick={() => navigate('/orders')} className="btn btn-primary" style={{ padding: '14px', fontSize: 15, width: '100%' }}>
              📦 Track My Order
            </button>
            <button onClick={() => navigate('/shop')} className="btn btn-outline" style={{ padding: '13px', fontSize: 15, width: '100%' }}>
              🛍️ Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ── Order summary sidebar ──────────────────────────────────── */
  const OrderSummary = () => (
    <div className="card" style={{ padding: 24, position: 'sticky', top: 88 }}>
      <h3 style={{ fontSize: 18, marginBottom: 16 }}>Order Summary</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
        {cart.map(item => (
          <div key={item.id} style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <div style={{ width: 46, height: 46, borderRadius: 8, overflow: 'hidden', background: 'var(--g9)', flexShrink: 0 }}>
              {item.product.imageUrl
                ? <img src={`http://localhost:8080${item.product.imageUrl}`} alt={item.product.name} style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                : <div style={{ width:'100%', height:'100%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:20 }}>🌿</div>}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 1 }}>{item.product.name}</div>
              <div style={{ fontSize: 12, color: 'var(--text4)' }}>
                {item.quantity} × {item.product.currentlyOnOffer
                  ? <><span style={{ textDecoration:'line-through' }}>₹{item.product.price}</span> <span style={{ color:'#dc2626', fontWeight:700 }}>₹{item.product.effectivePrice}</span></>
                  : `₹${item.product.price}`}
              </div>
            </div>
            <div style={{ fontWeight:700, fontSize:14, color: item.product.currentlyOnOffer ? '#dc2626' : 'var(--g2)', flexShrink:0 }}>
              ₹{((item.product.effectivePrice ?? item.product.price) * item.quantity).toFixed(2)}
            </div>
          </div>
        ))}
      </div>
      <div style={{ height:1, background:'var(--border)', margin:'14px 0' }} />
      {[['Subtotal', `₹${subtotal.toFixed(2)}`], ['Transport (10%)', `₹${transport.toFixed(2)}`]].map(([l,v]) => (
        <div key={l} style={{ display:'flex', justifyContent:'space-between', fontSize:14, marginBottom:8 }}>
          <span style={{ color:'var(--text4)' }}>{l}</span>
          <span style={{ fontWeight:600 }}>{v}</span>
        </div>
      ))}
      <div style={{ height:1, background:'var(--border)', margin:'12px 0' }} />
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
        <span style={{ fontWeight:700, fontSize:17 }}>Total</span>
        <span style={{ fontWeight:800, fontSize:24, color:'var(--g2)', fontFamily:'Playfair Display,serif' }}>₹{total.toFixed(2)}</span>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight:'100vh', background:'var(--cream)', paddingBottom:60 }}>
      {/* Progress header */}
      <div style={{ background:'linear-gradient(135deg,var(--g1),var(--g2),var(--g3))', padding:'32px 0 28px' }}>
        <div className="container">
          <h1 style={{ color:'white', fontSize:26, fontFamily:'Playfair Display,serif', marginBottom:18 }}>Checkout</h1>
          <div style={{ display:'flex', alignItems:'center', gap:0, maxWidth:380 }}>
            {[['1','Delivery Details'],['2','Payment'],['3','Confirm']].map(([num, label], idx) => {
              const done   = parseInt(num) < step;
              const active = parseInt(num) === step;
              return (
                <React.Fragment key={num}>
                  <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:5 }}>
                    <div style={{ width:36, height:36, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, fontSize:15, background: done ? 'var(--g5)' : active ? 'white' : 'rgba(255,255,255,0.2)', color: done ? 'white' : active ? 'var(--g2)' : 'rgba(255,255,255,0.5)', border: active ? '3px solid white' : 'none', transition:'all 0.3s' }}>{done ? '✓' : num}</div>
                    <span style={{ fontSize:11, color: active ? 'white' : 'rgba(255,255,255,0.5)', fontWeight: active ? 700 : 400, whiteSpace:'nowrap' }}>{label}</span>
                  </div>
                  {idx < 2 && <div style={{ flex:1, height:2, background: done ? 'var(--g5)' : 'rgba(255,255,255,0.2)', margin:'0 8px', marginBottom:22, transition:'background 0.3s' }} />}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>

      <div className="container" style={{ paddingTop:32 }}>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 360px', gap:28, alignItems:'start' }}>

          {/* ── Step 1: Delivery Details ── */}
          {step === 1 && (
            <div className="card fade-up" style={{ padding:'36px 40px' }}>
              <h2 style={{ fontSize:22, marginBottom:6 }}>📍 Delivery Details</h2>
              <p style={{ color:'var(--text4)', fontSize:15, marginBottom:28 }}>Tell us where to deliver your fresh produce</p>
              <form onSubmit={goToPayment}>
                <div className="grid-2" style={{ gap:16, marginBottom:16 }}>
                  <div>
                    <label style={{ display:'block', marginBottom:7, fontWeight:600, fontSize:14, color:'var(--text2)' }}>Full Name *</label>
                    <input className="field" placeholder="Your full name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
                  </div>
                  <div>
                    <label style={{ display:'block', marginBottom:7, fontWeight:600, fontSize:14, color:'var(--text2)' }}>Phone Number *</label>
                    <input className="field" placeholder="+91 9876543210" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} required />
                  </div>
                </div>
                <div style={{ marginBottom:16 }}>
                  <label style={{ display:'block', marginBottom:7, fontWeight:600, fontSize:14, color:'var(--text2)' }}>Email Address</label>
                  <input className="field" type="email" placeholder="your@email.com" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>

                {/* Location Mode */}
                <div style={{ marginBottom:16 }}>
                  <label style={{ display:'block', marginBottom:7, fontWeight:600, fontSize:14, color:'var(--text2)' }}>Delivery Location *</label>
                  <div style={{ display:'flex', gap:10, marginBottom:14 }}>
                    {[['manual','✏️ Enter Manually'],['gps','📍 Share Live Location']].map(([mode, lbl]) => (
                      <button key={mode} type="button" onClick={() => setLocationMode(mode)}
                        style={{ flex:1, padding:'11px 16px', borderRadius:12, border:`2px solid ${locationMode === mode ? 'var(--g4)' : 'var(--border)'}`, background: locationMode === mode ? 'var(--g10)' : 'white', color: locationMode === mode ? 'var(--g2)' : 'var(--text3)', fontWeight:700, fontSize:14, cursor:'pointer', transition:'all 0.2s' }}>
                        {lbl}
                      </button>
                    ))}
                  </div>
                  {locationMode === 'manual' && (
                    <>
                      <textarea className="field" rows={2} placeholder="House no, Street, Landmark..." value={form.address}
                        onChange={e => setForm(f => ({ ...f, address: e.target.value }))} style={{ resize:'vertical', marginBottom:12 }} required />
                      <div className="grid-2" style={{ gap:12 }}>
                        <input className="field" placeholder="City / Town" value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} />
                        <input className="field" placeholder="Pincode" value={form.pincode} onChange={e => setForm(f => ({ ...f, pincode: e.target.value }))} />
                      </div>
                    </>
                  )}
                  {locationMode === 'gps' && (
                    <div style={{ background: gpsCoords ? 'var(--g10)' : '#f0f9ff', border:`2px solid ${gpsCoords ? 'var(--g6)' : '#bae6fd'}`, borderRadius:14, padding:'18px 20px' }}>
                      {!gpsCoords ? (
                        <>
                          <p style={{ color:'var(--text3)', fontSize:14, marginBottom:14, lineHeight:1.5 }}>📡 Your live GPS location will be shared with the transporter for accurate navigation.</p>
                          <button type="button" onClick={shareLocation} disabled={locating}
                            style={{ background:'linear-gradient(135deg,var(--g4),var(--g3))', color:'white', border:'none', borderRadius:10, padding:'12px 24px', fontWeight:700, fontSize:14, cursor: locating ? 'wait' : 'pointer', display:'flex', alignItems:'center', gap:8 }}>
                            {locating ? '⏳ Getting location...' : '📍 Share My Location'}
                          </button>
                        </>
                      ) : (
                        <div style={{ display:'flex', alignItems:'flex-start', gap:12 }}>
                          <span style={{ fontSize:28, flexShrink:0 }}>📍</span>
                          <div style={{ flex:1 }}>
                            <div style={{ fontWeight:700, color:'var(--g2)', fontSize:14, marginBottom:4 }}>Location Captured ✓</div>
                            <div style={{ fontSize:13, color:'var(--text3)', lineHeight:1.5 }}>{gpsCoords.label}</div>
                          </div>
                          <button type="button" onClick={shareLocation} disabled={locating}
                            style={{ background:'var(--g8)', border:'none', borderRadius:8, padding:'6px 12px', fontSize:12, fontWeight:600, color:'var(--g2)', cursor:'pointer' }}>🔄 Refresh</button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <div style={{ marginBottom:28 }}>
                  <label style={{ display:'block', marginBottom:7, fontWeight:600, fontSize:14, color:'var(--text2)' }}>Special Instructions</label>
                  <input className="field" placeholder="Gate code, preferred delivery time, etc." value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
                </div>
                <button type="submit" className="btn btn-primary" style={{ width:'100%', padding:'15px', fontSize:16 }}>
                  Continue to Payment →
                </button>
              </form>
            </div>
          )}

          {/* ── Step 2: Payment ── */}
          {step === 2 && (
            <div className="card fade-up" style={{ padding:'36px 40px' }}>
              <button onClick={() => setStep(1)} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--g3)', fontWeight:600, fontSize:14, marginBottom:20, display:'flex', alignItems:'center', gap:6, padding:0 }}>
                ← Back to Delivery Details
              </button>
              <h2 style={{ fontSize:22, marginBottom:6 }}>💳 Payment Method</h2>
              <p style={{ color:'var(--text4)', fontSize:15, marginBottom:28 }}>Choose how you'd like to pay</p>

              <div style={{ display:'flex', flexDirection:'column', gap:14, marginBottom:28 }}>
                {PAYMENT_METHODS.map(pm => (
                  <label key={pm.id} style={{ display:'flex', alignItems:'center', gap:16, padding:'18px 22px', borderRadius:14, cursor:'pointer', border:`2px solid ${form.paymentMethod === pm.id ? 'var(--g4)' : 'var(--border)'}`, background: form.paymentMethod === pm.id ? 'var(--g10)' : 'white', transition:'all 0.2s' }}
                    onMouseEnter={e => { if (form.paymentMethod !== pm.id) e.currentTarget.style.borderColor = 'var(--g7)'; }}
                    onMouseLeave={e => { if (form.paymentMethod !== pm.id) e.currentTarget.style.borderColor = 'var(--border)'; }}>
                    <input type="radio" name="payment" value={pm.id} checked={form.paymentMethod === pm.id}
                      onChange={() => setForm(f => ({ ...f, paymentMethod: pm.id }))} style={{ width:18, height:18, accentColor:'var(--g4)' }} />
                    <span style={{ fontSize:28 }}>{pm.icon}</span>
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:700, fontSize:15, color: form.paymentMethod === pm.id ? 'var(--g2)' : 'var(--text1)' }}>{pm.label}</div>
                      <div style={{ fontSize:13, color:'var(--text4)', marginTop:2 }}>{pm.desc}</div>
                    </div>
                    {form.paymentMethod === pm.id && (
                      <div style={{ width:24, height:24, borderRadius:'50%', background:'var(--g4)', display:'flex', alignItems:'center', justifyContent:'center' }}>
                        <span style={{ color:'white', fontSize:14, fontWeight:700 }}>✓</span>
                      </div>
                    )}
                  </label>
                ))}
              </div>

              {/* Online pay info box */}
              {form.paymentMethod === 'ONLINE' && (
                <div style={{ background:'linear-gradient(135deg,#eff6ff,#dbeafe)', borderRadius:12, padding:'14px 18px', marginBottom:24, border:'1px solid #93c5fd', display:'flex', gap:12, alignItems:'flex-start' }}>
                  <span style={{ fontSize:24, flexShrink:0 }}>🔒</span>
                  <div>
                    <div style={{ fontWeight:700, fontSize:14, color:'#1d4ed8', marginBottom:4 }}>Secure Payment via Razorpay</div>
                    <div style={{ fontSize:13, color:'#1e40af', lineHeight:1.6 }}>
                      Pay ₹{total.toFixed(2)} now using UPI, Debit/Credit Card, Net Banking, or Wallet.
                      Your payment is encrypted and protected.
                    </div>
                  </div>
                </div>
              )}

              {/* Delivery summary */}
              <div style={{ background:'var(--cream)', borderRadius:12, padding:'14px 18px', marginBottom:24, border:'1px solid var(--border)' }}>
                <div style={{ fontSize:12, fontWeight:700, color:'var(--text4)', textTransform:'uppercase', letterSpacing:'0.5px', marginBottom:6 }}>Delivering To</div>
                <div style={{ fontWeight:600, fontSize:14 }}>👤 {form.name} · 📞 {form.phone}</div>
                <div style={{ fontSize:13, color:'var(--text3)', marginTop:3 }}>
                  📍 {locationMode === 'gps' && gpsCoords
                    ? gpsCoords.label
                    : `${form.address}${form.city ? ', ' + form.city : ''}${form.pincode ? ' - ' + form.pincode : ''}`}
                </div>
              </div>

              <button onClick={handlePlaceOrder} disabled={placing} className="btn btn-primary" style={{ width:'100%', padding:'16px', fontSize:16, background: form.paymentMethod === 'ONLINE' ? 'linear-gradient(135deg,#1d4ed8,#2563eb)' : undefined }}>
                {placing
                  ? '⏳ Processing...'
                  : form.paymentMethod === 'ONLINE'
                    ? `🔒 Pay ₹${total.toFixed(2)} Securely`
                    : `✅ Place Order — ₹${total.toFixed(2)} (COD)`}
              </button>
              <p style={{ textAlign:'center', fontSize:13, color:'var(--text4)', marginTop:12 }}>
                {form.paymentMethod === 'ONLINE'
                  ? '🔐 Payments secured by Razorpay · PCI DSS compliant'
                  : '🔒 Your order and personal details are secure'}
              </p>
            </div>
          )}

          {/* Summary sidebar */}
          <OrderSummary />
        </div>
      </div>
    </div>
  );
}
