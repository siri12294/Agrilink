import React, { useState, useEffect } from 'react';
import { productAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const UNITS = ['kg', 'gram', 'dozen', 'piece', 'litre', 'bundle', 'bag', 'box'];
const CATS  = ['Vegetables','Fruits','Grains','Dairy','Pulses','Spices','Oils','Herbs','Flowers','Other'];
const CAT_ICONS = { Vegetables:'🥦', Fruits:'🍎', Grains:'🌾', Dairy:'🥛', Pulses:'🫘', Spices:'🌶️', Oils:'🫙', Herbs:'🌿', Flowers:'🌸', Other:'📦' };

const emptyForm = {
  name:'', description:'', price:'', quantity:'', unit:'kg', category:'', location:'',
  offerName:'', offerDiscountPercent:'', offerStartDate:'', offerEndDate:'', offerActive: false,
  preOrderEnabled: false, preOrderDeadline:'', preOrderMaxQuantity:'',
};

const emptyOffer = { offerName:'', offerDiscountPercent:'', offerStartDate:'', offerEndDate:'', offerActive: false };

export default function FarmerProducts() {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [showOfferFields, setShowOfferFields] = useState(false);
  const [showPreOrderFields, setShowPreOrderFields] = useState(false);

  // Open Offers modal state
  const [offerProduct, setOfferProduct] = useState(null);
  const [offerForm, setOfferForm] = useState(emptyOffer);
  const [savingOffer, setSavingOffer] = useState(false);

  const load = async () => {
    if (!user?.id) return;
    try {
      const res = await productAPI.getByFarmer(user.id);
      setProducts((res.data.data || []).filter(p => p.status !== 'DELETED'));
    } catch { toast.error('Failed to load products'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [user?.id]);

  const openAdd = () => {
    setForm(emptyForm); setEditProduct(null);
    setImage(null); setImagePreview(null);
    setShowOfferFields(false); setShowPreOrderFields(false); setShowForm(true);
  };

  const openEdit = (p) => {
    setForm({
      name: p.name, description: p.description || '',
      price: p.price, quantity: p.quantity, unit: p.unit || 'kg',
      category: p.category || '', location: p.location || '',
      offerName: p.offerName || '', offerDiscountPercent: p.offerDiscountPercent || '',
      offerStartDate: p.offerStartDate ? p.offerStartDate.slice(0,16) : '',
      offerEndDate: p.offerEndDate ? p.offerEndDate.slice(0,16) : '',
      offerActive: p.offerActive || false,
      preOrderEnabled: p.preOrderEnabled || false,
      preOrderDeadline: p.preOrderDeadline ? p.preOrderDeadline.slice(0,16) : '',
      preOrderMaxQuantity: p.preOrderMaxQuantity || '',
    });
    setEditProduct(p);
    setImage(null);
    setImagePreview(p.imageUrl ? `http://localhost:8080${p.imageUrl}` : null);
    setShowOfferFields(!!(p.offerName || p.offerDiscountPercent));
    setShowPreOrderFields(!!(p.preOrderEnabled));
    setShowForm(true);
  };

  const openOfferModal = (p) => {
    setOfferProduct(p);
    setOfferForm({
      offerName: p.offerName || '',
      offerDiscountPercent: p.offerDiscountPercent || '',
      offerStartDate: p.offerStartDate ? p.offerStartDate.slice(0,16) : '',
      offerEndDate: p.offerEndDate ? p.offerEndDate.slice(0,16) : '',
      offerActive: p.offerActive || false,
    });
  };

  const closeOfferModal = () => { setOfferProduct(null); setOfferForm(emptyOffer); };

  const handleSaveOffer = async () => {
    if (!offerProduct) return;
    if (offerForm.offerDiscountPercent && (parseFloat(offerForm.offerDiscountPercent) < 1 || parseFloat(offerForm.offerDiscountPercent) > 90)) {
      toast.error('Discount must be between 1% and 90%'); return;
    }
    setSavingOffer(true);
    try {
      const productData = {
        name: offerProduct.name,
        description: offerProduct.description || '',
        price: offerProduct.price,
        quantity: offerProduct.quantity,
        unit: offerProduct.unit || 'kg',
        category: offerProduct.category || '',
        location: offerProduct.location || '',
        offerName: offerForm.offerName || null,
        offerDiscountPercent: offerForm.offerDiscountPercent ? parseFloat(offerForm.offerDiscountPercent) : null,
        offerStartDate: offerForm.offerStartDate || null,
        offerEndDate: offerForm.offerEndDate || null,
        offerActive: offerForm.offerActive,
      };
      await productAPI.update(offerProduct.id, productData, null);
      toast.success('Offer saved! 🏷️');
      closeOfferModal();
      await load();
    } catch(e) { toast.error(e.response?.data?.message || 'Failed to save offer'); }
    finally { setSavingOffer(false); }
  };

  const handleRemoveOffer = async () => {
    if (!offerProduct) return;
    if (!window.confirm('Remove offer from this product?')) return;
    setSavingOffer(true);
    try {
      const productData = {
        name: offerProduct.name, description: offerProduct.description || '',
        price: offerProduct.price, quantity: offerProduct.quantity,
        unit: offerProduct.unit || 'kg', category: offerProduct.category || '',
        location: offerProduct.location || '',
        offerName: null, offerDiscountPercent: null,
        offerStartDate: null, offerEndDate: null, offerActive: false,
      };
      await productAPI.update(offerProduct.id, productData, null);
      toast.success('Offer removed');
      closeOfferModal();
      await load();
    } catch { toast.error('Failed to remove offer'); }
    finally { setSavingOffer(false); }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) { setImage(file); setImagePreview(URL.createObjectURL(file)); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const productData = {
        ...form,
        price: parseFloat(form.price),
        quantity: parseInt(form.quantity),
        offerDiscountPercent: form.offerDiscountPercent ? parseFloat(form.offerDiscountPercent) : null,
        offerStartDate: form.offerStartDate || null,
        offerEndDate: form.offerEndDate || null,
        offerActive: form.offerActive,
        preOrderEnabled: form.preOrderEnabled,
        preOrderDeadline: form.preOrderDeadline || null,
        preOrderMaxQuantity: form.preOrderMaxQuantity ? parseInt(form.preOrderMaxQuantity) : null,
      };
      if (editProduct) {
        await productAPI.update(editProduct.id, productData, image);
        toast.success('Product updated! ✅');
      } else {
        await productAPI.create(productData, image);
        toast.success('Product added! 🌿');
      }
      setShowForm(false);
      await load();
    } catch(e) { toast.error(e.response?.data?.message || 'Save failed. Please try again.'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    setDeletingId(id);
    try { await productAPI.delete(id); toast.success('Product deleted'); await load(); }
    catch { toast.error('Delete failed'); }
    finally { setDeletingId(null); }
  };

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--cream)', paddingBottom: 60 }}>
      <div className="page-hero">
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 style={{ color: 'white', fontSize: 30, fontFamily: 'Playfair Display,serif', marginBottom: 6 }}>🌿 My Products</h1>
            <p style={{ color: 'var(--g6)', fontSize: 15 }}>{products.length} products listed</p>
          </div>
          <button onClick={openAdd} className="btn btn-lg" style={{ background: 'white', color: 'var(--g2)', fontWeight: 700 }}>+ Add Product</button>
        </div>
      </div>

      <div className="container" style={{ paddingTop: 32 }}>

        {/* Add/Edit Product Modal */}
        {showForm && (
          <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setShowForm(false); }}>
            <div className="modal-box" style={{ maxWidth: 640 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 26 }}>
                <h2 style={{ fontSize: 24 }}>{editProduct ? '✏️ Edit Product' : '🌿 Add New Product'}</h2>
                <button onClick={() => setShowForm(false)} style={{ background: 'var(--cream)', border: 'none', borderRadius: 8, width: 36, height: 36, fontSize: 18, cursor: 'pointer', color: 'var(--text3)' }}>✕</button>
              </div>

              <form onSubmit={handleSubmit}>
                <label style={{ display: 'block', marginBottom: 20, cursor: 'pointer' }}>
                  <div style={{ height: 180, borderRadius: 14, border: `2px dashed ${imagePreview ? 'var(--g4)' : 'var(--border)'}`, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', background: imagePreview ? 'none' : 'var(--g10)', transition: 'all 0.3s' }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--g4)'; if (!imagePreview) e.currentTarget.style.background = 'var(--g9)'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = imagePreview ? 'var(--g4)' : 'var(--border)'; if (!imagePreview) e.currentTarget.style.background = 'var(--g10)'; }}>
                    {imagePreview
                      ? <img src={imagePreview} alt="preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      : <div style={{ textAlign: 'center' }}><div style={{ fontSize: 44, marginBottom: 8 }}>📷</div><p style={{ color: 'var(--text3)', fontWeight: 600, fontSize: 15 }}>Click to upload product photo</p><p style={{ color: 'var(--text4)', fontSize: 13, marginTop: 4 }}>JPG, PNG up to 10MB</p></div>
                    }
                  </div>
                  <input type="file" accept="image/*" onChange={handleImageChange} style={{ display: 'none' }} />
                </label>

                <div className="grid-2" style={{ gap: 14, marginBottom: 14 }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: 'var(--text2)' }}>Product Name *</label>
                    <input className="field" placeholder="e.g. Organic Tomatoes" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: 'var(--text2)' }}>Category</label>
                    <select className="field" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                      <option value="">Select category</option>
                      {CATS.map(c => <option key={c} value={c}>{CAT_ICONS[c]} {c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: 'var(--text2)' }}>Price per unit (₹) *</label>
                    <input className="field" type="number" step="0.01" min="0.01" placeholder="0.00" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} required />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: 'var(--text2)' }}>Unit</label>
                    <select className="field" value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))}>
                      {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: 'var(--text2)' }}>Available Quantity *</label>
                    <input className="field" type="number" min="1" placeholder="0" value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))} required />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: 'var(--text2)' }}>Harvest Location</label>
                    <input className="field" placeholder="Village/District" value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} />
                  </div>
                </div>
                <div style={{ marginBottom: 20 }}>
                  <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: 'var(--text2)' }}>Description</label>
                  <textarea className="field" rows={3} placeholder="Describe your product — how it's grown, quality, taste..." value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} style={{ resize: 'vertical' }} />
                </div>

                <div style={{ background: showOfferFields ? 'linear-gradient(135deg,#fef9ec,#fef3c7)' : 'var(--cream)', borderRadius: 14, padding: 18, marginBottom: 20, border: `2px solid ${showOfferFields ? '#f59e0b' : 'var(--border)'}`, transition: 'all 0.3s' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: showOfferFields ? 18 : 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 22 }}>🏷️</span>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 15, color: showOfferFields ? '#92400e' : 'var(--text2)' }}>Special Offer</div>
                        <div style={{ fontSize: 12, color: 'var(--text4)' }}>Add a discount offer for your customers</div>
                      </div>
                    </div>
                    <button type="button" onClick={() => setShowOfferFields(o => !o)} style={{
                      padding: '7px 16px', borderRadius: 20, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 13,
                      background: showOfferFields ? '#f59e0b' : 'var(--g3)', color: 'white', transition: 'all 0.2s'
                    }}>
                      {showOfferFields ? '✕ Remove Offer' : '+ Add Offer'}
                    </button>
                  </div>
                  {showOfferFields && (
                    <div>
                      <div className="grid-2" style={{ gap: 12, marginBottom: 12 }}>
                        <div>
                          <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13, color: '#92400e' }}>Offer Name *</label>
                          <input className="field" placeholder='e.g. "Harvest Festival Sale"' value={form.offerName} onChange={e => setForm(f => ({ ...f, offerName: e.target.value }))} />
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13, color: '#92400e' }}>Discount % *</label>
                          <input className="field" type="number" min="1" max="90" placeholder="e.g. 20" value={form.offerDiscountPercent} onChange={e => setForm(f => ({ ...f, offerDiscountPercent: e.target.value }))} />
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13, color: '#92400e' }}>Start Date &amp; Time</label>
                          <input className="field" type="datetime-local" value={form.offerStartDate} onChange={e => setForm(f => ({ ...f, offerStartDate: e.target.value }))} />
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13, color: '#92400e' }}>End Date &amp; Time *</label>
                          <input className="field" type="datetime-local" value={form.offerEndDate} onChange={e => setForm(f => ({ ...f, offerEndDate: e.target.value }))} />
                        </div>
                      </div>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', background: 'white', padding: '10px 14px', borderRadius: 10, border: '1px solid #f59e0b' }}>
                        <input type="checkbox" checked={form.offerActive} onChange={e => setForm(f => ({ ...f, offerActive: e.target.checked }))} style={{ width: 18, height: 18, accentColor: '#f59e0b' }} />
                        <span style={{ fontWeight: 700, fontSize: 14, color: '#92400e' }}>Activate this offer now</span>
                        {form.offerDiscountPercent && form.price && (
                          <span style={{ marginLeft: 'auto', fontWeight: 700, color: '#dc2626', fontSize: 13 }}>
                            Offer Price: ₹{Math.round(parseFloat(form.price) * (1 - parseFloat(form.offerDiscountPercent)/100) * 100)/100}
                          </span>
                        )}
                      </label>
                    </div>
                  )}
                </div>

                {/* ── Pre-Order Section ── */}
                <div style={{ background: showPreOrderFields ? 'linear-gradient(135deg,#e1f5ee,#d1fae5)' : 'var(--cream)', borderRadius: 14, padding: 18, marginBottom: 20, border: `2px solid ${showPreOrderFields ? '#1D9E75' : 'var(--border)'}`, transition: 'all 0.3s' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: showPreOrderFields ? 18 : 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 22 }}>🌱</span>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 15, color: showPreOrderFields ? '#085041' : 'var(--text2)' }}>Pre-Order / Harvest Booking</div>
                        <div style={{ fontSize: 12, color: 'var(--text4)' }}>Let customers book produce before harvest</div>
                      </div>
                    </div>
                    <button type="button" onClick={() => { setShowPreOrderFields(o => !o); setForm(f => ({ ...f, preOrderEnabled: !showPreOrderFields })); }}
                      style={{ padding: '7px 16px', borderRadius: 20, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 13, background: showPreOrderFields ? '#1D9E75' : 'var(--g3)', color: 'white', transition: 'all 0.2s' }}>
                      {showPreOrderFields ? '✕ Disable' : '+ Enable'}
                    </button>
                  </div>
                  {showPreOrderFields && (
                    <div>
                      <div style={{ background: 'rgba(255,255,255,0.7)', borderRadius: 10, padding: '10px 14px', marginBottom: 14, fontSize: 13, color: '#085041', lineHeight: 1.6 }}>
                        📋 Customers will see a <strong>"Pre-Order"</strong> button on this product. They can book a quantity now and pay on delivery after harvest. You control the booking deadline and max quantity.
                      </div>
                      <div className="grid-2" style={{ gap: 12 }}>
                        <div>
                          <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13, color: '#085041' }}>Booking Deadline</label>
                          <input className="field" type="datetime-local" value={form.preOrderDeadline}
                            onChange={e => setForm(f => ({ ...f, preOrderDeadline: e.target.value }))} />
                          <div style={{ fontSize: 11, color: '#0f6e56', marginTop: 4 }}>Last date customers can pre-order</div>
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13, color: '#085041' }}>Max Bookable Quantity ({form.unit})</label>
                          <input className="field" type="number" min="1" placeholder="e.g. 200"
                            value={form.preOrderMaxQuantity}
                            onChange={e => setForm(f => ({ ...f, preOrderMaxQuantity: e.target.value }))} />
                          <div style={{ fontSize: 11, color: '#0f6e56', marginTop: 4 }}>Total quantity available for pre-orders</div>
                        </div>
                      </div>
                      <div style={{ marginTop: 12, padding: '10px 14px', background: 'rgba(29,158,117,0.1)', borderRadius: 10, fontSize: 13, color: '#085041', fontWeight: 600 }}>
                        ✅ Pre-orders are active — customers can book this product right now!
                      </div>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: 12 }}>
                  <button type="button" onClick={() => setShowForm(false)} className="btn btn-outline" style={{ flex: 1 }}>Cancel</button>
                  <button type="submit" className="btn btn-primary" style={{ flex: 2, padding: '14px' }} disabled={saving}>
                    {saving ? '⏳ Saving...' : editProduct ? '✅ Update Product' : '🌿 Add Product'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ── Open Offers Modal ── */}
        {offerProduct && (
          <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) closeOfferModal(); }}>
            <div className="modal-box" style={{ maxWidth: 520 }}>

              {/* Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                    <span style={{ fontSize: 28 }}>🏷️</span>
                    <h2 style={{ fontSize: 22, fontFamily: 'Playfair Display,serif', color: 'var(--text1)' }}>Open Offers</h2>
                  </div>
                  <p style={{ fontSize: 13, color: 'var(--text4)', marginLeft: 38 }}>
                    {offerProduct.name} — ₹{offerProduct.price}/{offerProduct.unit}
                  </p>
                </div>
                <button onClick={closeOfferModal} style={{ background: 'var(--cream)', border: 'none', borderRadius: 8, width: 36, height: 36, fontSize: 18, cursor: 'pointer', color: 'var(--text3)', flexShrink: 0 }}>✕</button>
              </div>

              {/* Status banner */}
              {offerProduct.currentlyOnOffer ? (
                <div style={{ background: 'linear-gradient(135deg,#dc2626,#ef4444)', borderRadius: 12, padding: '12px 18px', marginBottom: 22, display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontSize: 22 }}>⭐</span>
                  <div>
                    <div style={{ color: 'white', fontWeight: 800, fontSize: 14 }}>Active Offer: {offerProduct.offerDiscountPercent}% OFF</div>
                    <div style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12 }}>"{offerProduct.offerName}" — customers can see this offer right now!</div>
                  </div>
                </div>
              ) : (offerProduct.offerName || offerProduct.offerDiscountPercent) ? (
                <div style={{ background: 'linear-gradient(135deg,#fef3c7,#fde68a)', borderRadius: 12, padding: '12px 18px', marginBottom: 22, display: 'flex', alignItems: 'center', gap: 12, border: '1px solid #f59e0b' }}>
                  <span style={{ fontSize: 20 }}>⏸️</span>
                  <div>
                    <div style={{ color: '#92400e', fontWeight: 700, fontSize: 14 }}>Offer is set but not active</div>
                    <div style={{ color: '#92400e', fontSize: 12, opacity: 0.8 }}>Activate it below to make it visible to customers</div>
                  </div>
                </div>
              ) : (
                <div style={{ background: 'var(--cream)', borderRadius: 12, padding: '12px 18px', marginBottom: 22, border: '2px dashed var(--border)', display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontSize: 20 }}>📭</span>
                  <div style={{ fontSize: 13, color: 'var(--text4)' }}>No offer set for this product. Create one below!</div>
                </div>
              )}

              {/* Quick pick templates */}
              <div style={{ marginBottom: 18 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 10 }}>Quick Offer Templates</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {[
                    { label: '🎉 Buy 1 Get 1', name: 'Buy 1 Get 1 Free', pct: 50 },
                    { label: '🔥 Flash 20% Off', name: 'Flash Sale', pct: 20 },
                    { label: '🌾 Harvest Special', name: 'Harvest Special', pct: 30 },
                    { label: '💚 Loyalty 10%', name: 'Loyalty Discount', pct: 10 },
                  ].map(t => (
                    <button key={t.label} type="button"
                      onClick={() => setOfferForm(f => ({ ...f, offerName: t.name, offerDiscountPercent: t.pct }))}
                      style={{ padding: '6px 13px', borderRadius: 20, border: '1.5px solid var(--g7)', background: 'white', fontSize: 12, fontWeight: 600, cursor: 'pointer', color: 'var(--g2)', transition: 'all 0.2s' }}
                      onMouseEnter={e => { e.currentTarget.style.background = 'var(--g9)'; e.currentTarget.style.borderColor = 'var(--g5)'; }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'white'; e.currentTarget.style.borderColor = 'var(--g7)'; }}>
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Offer form */}
              <div style={{ background: 'linear-gradient(135deg,#fef9ec,#fef3c7)', borderRadius: 14, padding: 18, border: '2px solid #f59e0b', marginBottom: 20 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13, color: '#92400e' }}>Offer Name *</label>
                    <input className="field" placeholder='e.g. "Diwali Special", "Buy 1 Get 1"'
                      value={offerForm.offerName}
                      onChange={e => setOfferForm(f => ({ ...f, offerName: e.target.value }))} />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13, color: '#92400e' }}>Discount % *</label>
                    <input className="field" type="number" min="1" max="90" placeholder="e.g. 20"
                      value={offerForm.offerDiscountPercent}
                      onChange={e => setOfferForm(f => ({ ...f, offerDiscountPercent: e.target.value }))} />
                    {offerForm.offerDiscountPercent && offerProduct.price && (
                      <div style={{ marginTop: 6, fontSize: 12, color: '#dc2626', fontWeight: 700 }}>
                        Offer Price: ₹{Math.round(offerProduct.price * (1 - parseFloat(offerForm.offerDiscountPercent)/100) * 100)/100}/{offerProduct.unit}
                        <span style={{ color: 'var(--text4)', fontWeight: 400, marginLeft: 4 }}>(was ₹{offerProduct.price})</span>
                      </div>
                    )}
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13, color: '#92400e' }}>Start Date &amp; Time</label>
                    <input className="field" type="datetime-local"
                      value={offerForm.offerStartDate}
                      onChange={e => setOfferForm(f => ({ ...f, offerStartDate: e.target.value }))} />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13, color: '#92400e' }}>End Date &amp; Time *</label>
                    <input className="field" type="datetime-local"
                      value={offerForm.offerEndDate}
                      onChange={e => setOfferForm(f => ({ ...f, offerEndDate: e.target.value }))} />
                    {offerForm.offerStartDate && offerForm.offerEndDate && new Date(offerForm.offerEndDate) > new Date(offerForm.offerStartDate) && (
                      <div style={{ marginTop: 6, fontSize: 11, color: '#92400e', fontWeight: 600 }}>
                        ⏱️ Duration: {Math.ceil((new Date(offerForm.offerEndDate) - new Date(offerForm.offerStartDate)) / (1000*60*60*24))} day(s)
                      </div>
                    )}
                  </div>
                </div>

                {/* Active toggle */}
                <div onClick={() => setOfferForm(f => ({ ...f, offerActive: !f.offerActive }))}
                  style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', background: 'white', padding: '12px 16px', borderRadius: 10, border: `2px solid ${offerForm.offerActive ? '#f59e0b' : 'var(--border)'}`, transition: 'border-color 0.2s', userSelect: 'none' }}>
                  <div style={{ position: 'relative', width: 44, height: 24, flexShrink: 0 }}>
                    <div style={{
                      position: 'absolute', inset: 0, borderRadius: 12,
                      background: offerForm.offerActive ? '#f59e0b' : '#d1d5db', transition: 'background 0.2s'
                    }}>
                      <div style={{
                        position: 'absolute', top: 3, left: offerForm.offerActive ? 23 : 3,
                        width: 18, height: 18, borderRadius: '50%', background: 'white',
                        boxShadow: '0 1px 4px rgba(0,0,0,0.2)', transition: 'left 0.2s'
                      }} />
                    </div>
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: offerForm.offerActive ? '#92400e' : 'var(--text3)' }}>
                      {offerForm.offerActive ? '✅ Offer is ACTIVE — customers will see ⭐' : '⏸️ Offer is INACTIVE'}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text4)' }}>
                      {offerForm.offerActive
                        ? 'Product is starred so customers know it is on offer'
                        : 'Toggle on to show this offer to customers'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Buttons */}
              <div style={{ display: 'flex', gap: 10 }}>
                {(offerProduct.offerName || offerProduct.offerDiscountPercent) && (
                  <button type="button" onClick={handleRemoveOffer} disabled={savingOffer}
                    style={{ padding: '11px 18px', borderRadius: 10, border: '2px solid #fecaca', background: '#fff5f5', color: '#dc2626', fontWeight: 700, fontSize: 14, cursor: 'pointer', transition: 'all 0.2s' }}
                    onMouseEnter={e => e.currentTarget.style.background = '#fee2e2'}
                    onMouseLeave={e => e.currentTarget.style.background = '#fff5f5'}>
                    🗑️ Remove
                  </button>
                )}
                <button type="button" onClick={closeOfferModal}
                  style={{ flex: 1, padding: '11px 0', borderRadius: 10, border: '2px solid var(--border)', background: 'var(--cream)', color: 'var(--text2)', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="button" onClick={handleSaveOffer} disabled={savingOffer}
                  style={{ flex: 2, padding: '11px 0', borderRadius: 10, border: 'none', background: 'linear-gradient(135deg,#f59e0b,#d97706)', color: 'white', fontWeight: 700, fontSize: 15, cursor: 'pointer', boxShadow: '0 4px 14px rgba(245,158,11,0.35)', opacity: savingOffer ? 0.7 : 1 }}>
                  {savingOffer ? '⏳ Saving...' : '🏷️ Save Offer'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Product Grid ── */}
        {products.length === 0 ? (
          <div className="card empty" style={{ padding: '72px 40px' }}>
            <span className="empty-icon">🌾</span>
            <h3>No products yet</h3>
            <p>Start adding your farm products to sell online.</p>
            <button onClick={openAdd} className="btn btn-primary btn-lg" style={{ marginTop: 24 }}>+ Add First Product</button>
          </div>
        ) : (
          <div className="grid-4">
            {products.map(p => {
              const onOffer = p.currentlyOnOffer;
              const hasOffer = !!(p.offerName || p.offerDiscountPercent);
              return (
                <div key={p.id} className="card card-hover fade-up" style={{ position: 'relative' }}>
                  {/* Offer banner */}
                  {onOffer && (
                    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 2, background: 'linear-gradient(135deg,#dc2626,#ef4444)', color: 'white', padding: '6px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 700, fontSize: 12 }}>🏷️ {p.offerName}</span>
                      <span style={{ fontWeight: 800, fontSize: 13 }}>{p.offerDiscountPercent}% OFF</span>
                    </div>
                  )}
                  <div style={{ height: 190, overflow: 'hidden', position: 'relative', marginTop: onOffer ? 32 : 0 }}>
                    {p.imageUrl
                      ? <img src={`http://localhost:8080${p.imageUrl}`} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.4s' }}
                          onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.06)'}
                          onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'} />
                      : <div style={{ width: '100%', height: '100%', background: 'linear-gradient(135deg,var(--g9),var(--g7))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 60 }}>{CAT_ICONS[p.category] || '🌿'}</div>
                    }

                    {/* 🌱 Pre-order badge */}
                    {p.preOrderEnabled && !onOffer && (
                      <div style={{ position: 'absolute', top: 10, left: 10, zIndex: 3,
                        background: 'linear-gradient(135deg,#1D9E75,#085041)',
                        borderRadius: 20, padding: '4px 10px',
                        display: 'flex', alignItems: 'center', gap: 5,
                        fontSize: 11, fontWeight: 700, color: 'white',
                        boxShadow: '0 3px 10px rgba(29,158,117,0.45)' }}>
                        🌱 Pre-Order Open
                      </div>
                    )}
                  {/* ⭐ STAR badge — visible to farmer so they know customers see it */}
                    {onOffer && (
                      <div style={{ position: 'absolute', top: 10, left: 10, zIndex: 3,
                        background: 'linear-gradient(135deg,#f59e0b,#d97706)',
                        borderRadius: '50%', width: 34, height: 34,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 18, boxShadow: '0 3px 10px rgba(245,158,11,0.55)' }}>
                        ⭐
                      </div>
                    )}

                    <div style={{ position: 'absolute', top: 10, right: 10 }}>
                      <span className={`badge ${p.status === 'AVAILABLE' ? 'badge-green' : p.status === 'OUT_OF_STOCK' ? 'badge-red' : 'badge-gray'}`}>
                        {p.status === 'AVAILABLE' ? '✓ Active' : p.status?.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </div>

                  <div style={{ padding: '16px 18px' }}>
                    {p.category && <span className="badge badge-earth" style={{ marginBottom: 8, display: 'inline-block', fontSize: 11 }}>{CAT_ICONS[p.category]} {p.category}</span>}
                    <h3 style={{ fontSize: 17, marginBottom: 8, fontFamily: 'Playfair Display,serif' }}>{p.name}</h3>
                    {p.description && <p style={{ fontSize: 13, color: 'var(--text4)', marginBottom: 10, lineHeight: 1.5, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{p.description}</p>}

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, padding: '10px 0', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
                      <div>
                        {onOffer ? (
                          <div>
                            <div style={{ fontSize: 11, textDecoration: 'line-through', color: 'var(--text4)' }}>₹{p.price}/{p.unit}</div>
                            <div style={{ fontWeight: 800, color: '#dc2626', fontSize: 20, fontFamily: 'Playfair Display,serif' }}>₹{p.effectivePrice}<span style={{ fontWeight: 400, fontSize: 12, color: 'var(--text4)' }}>/{p.unit}</span></div>
                          </div>
                        ) : (
                          <span style={{ fontWeight: 700, color: 'var(--g2)', fontSize: 20, fontFamily: 'Playfair Display,serif' }}>₹{p.price}<span style={{ fontWeight: 400, fontSize: 12, color: 'var(--text4)' }}>/{p.unit}</span></span>
                        )}
                      </div>
                      <span style={{ fontSize: 13, color: p.quantity <= 5 ? '#dc2626' : 'var(--text4)', fontWeight: 500 }}>
                        📦 {p.quantity} {p.unit}
                      </span>
                    </div>

                    {onOffer && p.offerEndDate && (
                      <div style={{ fontSize: 11, color: '#dc2626', fontWeight: 600, marginBottom: 10 }}>
                        ⏰ Offer ends {new Date(p.offerEndDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      </div>
                    )}

                    {/* Action buttons */}
                    <div style={{ display: 'flex', gap: 8, flexDirection: 'column' }}>
                      {/* ─── Open Offers button ─── */}
                      <button
                        onClick={() => openOfferModal(p)}
                        style={{
                          width: '100%', padding: '9px 0',
                          border: `2px solid ${onOffer ? '#f59e0b' : hasOffer ? '#fde68a' : 'var(--g7)'}`,
                          background: onOffer ? 'linear-gradient(135deg,#fef9ec,#fef3c7)' : hasOffer ? '#fffbeb' : 'var(--cream)',
                          borderRadius: 8, cursor: 'pointer', fontWeight: 700, fontSize: 13,
                          color: onOffer ? '#92400e' : hasOffer ? '#b45309' : 'var(--text3)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                          transition: 'all 0.2s'
                        }}
                        onMouseEnter={e => { e.currentTarget.style.background = '#fef3c7'; e.currentTarget.style.borderColor = '#f59e0b'; }}
                        onMouseLeave={e => {
                          e.currentTarget.style.background = onOffer ? 'linear-gradient(135deg,#fef9ec,#fef3c7)' : hasOffer ? '#fffbeb' : 'var(--cream)';
                          e.currentTarget.style.borderColor = onOffer ? '#f59e0b' : hasOffer ? '#fde68a' : 'var(--g7)';
                        }}>
                        {onOffer ? '⭐ Offer Active' : hasOffer ? '⏸️ Open Offers' : '🏷️ Open Offers'}
                      </button>

                      <div style={{ display: 'flex', gap: 8 }}>
                        <button onClick={() => openEdit(p)} style={{ flex: 1, padding: '9px 0', border: '2px solid var(--g8)', background: 'var(--g10)', borderRadius: 8, cursor: 'pointer', fontWeight: 600, fontSize: 13, color: 'var(--g2)', transition: 'all 0.2s' }}
                          onMouseEnter={e => { e.currentTarget.style.background = 'var(--g9)'; e.currentTarget.style.borderColor = 'var(--g5)'; }}
                          onMouseLeave={e => { e.currentTarget.style.background = 'var(--g10)'; e.currentTarget.style.borderColor = 'var(--g8)'; }}>✏️ Edit</button>
                        <button onClick={() => handleDelete(p.id)} disabled={deletingId === p.id} style={{ flex: 1, padding: '9px 0', border: '2px solid #fecaca', background: '#fff5f5', borderRadius: 8, cursor: 'pointer', fontWeight: 600, fontSize: 13, color: '#dc2626', transition: 'all 0.2s' }}
                          onMouseEnter={e => { e.currentTarget.style.background = '#fee2e2'; e.currentTarget.style.borderColor = '#fca5a5'; }}
                          onMouseLeave={e => { e.currentTarget.style.background = '#fff5f5'; e.currentTarget.style.borderColor = '#fecaca'; }}>
                          {deletingId === p.id ? '⏳' : '🗑️'} Delete</button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
