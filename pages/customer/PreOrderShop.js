import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { productAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function PreOrderShop() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('');
  const [hoveredId, setHoveredId] = useState(null);

  useEffect(() => {
    productAPI.getAll()
      .then(res => {
        const now = new Date();
        const all = (res.data.data || []).filter(
          p => p.status !== 'DELETED' && p.preOrderEnabled &&
               (!p.preOrderDeadline || new Date(p.preOrderDeadline) > now)
        );
        setProducts(all);
      })
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const cats = [...new Set(products.map(p => p.category).filter(Boolean))];
    return cats.sort();
  }, [products]);

  const filtered = useMemo(() => {
    let list = [...products];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(p =>
        p.name?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q) ||
        p.description?.toLowerCase().includes(q) ||
        p.farmer?.name?.toLowerCase().includes(q)
      );
    }
    if (selectedCat) list = list.filter(p => p.category === selectedCat);
    return list;
  }, [products, search, selectedCat]);

  const catIcons = { Vegetables: '🥦', Fruits: '🍎', Grains: '🌾', Dairy: '🥛', Pulses: '🫘', Spices: '🌶️', Oils: '🫙', Herbs: '🌿', Flowers: '🌸', Other: '📦' };

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--cream)' }}>

      {/* ── Hero ── */}
      <div style={{ background: 'linear-gradient(135deg,#085041 0%,#0f6e56 45%,#1D9E75 80%,#5dcaa5 100%)', padding: '56px 0 48px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(ellipse at 70% 40%,rgba(93,202,165,0.25) 0%,transparent 55%)' }} />
        <div className="container" style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ maxWidth: 720 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.15)', borderRadius: 30, padding: '6px 18px', marginBottom: 18, fontSize: 12, fontWeight: 700, color: 'rgba(255,255,255,0.9)', letterSpacing: '1px', textTransform: 'uppercase', border: '1px solid rgba(255,255,255,0.2)' }}>
              🌱 Pre-Order Season
            </div>
            <h1 style={{ fontSize: 44, fontFamily: 'Playfair Display,serif', color: 'white', marginBottom: 12, lineHeight: 1.15 }}>
              Book Before the Harvest
            </h1>
            <p style={{ color: 'rgba(255,255,255,0.82)', fontSize: 16, marginBottom: 28, lineHeight: 1.7 }}>
              Reserve fresh produce directly from farmers — lock in today's price and guarantee your quantity before the crop is picked. Pay only on delivery.
            </p>

            {/* Search */}
            <div style={{ display: 'flex', gap: 10 }}>
              <div style={{ flex: 1, position: 'relative' }}>
                <span style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', fontSize: 17, pointerEvents: 'none' }}>🔍</span>
                <input className="field" placeholder="Search pre-order products or farmers..."
                  value={search} onChange={e => setSearch(e.target.value)}
                  style={{ paddingLeft: 46, borderRadius: 12, border: 'none', fontSize: 15, boxShadow: '0 8px 30px rgba(0,0,0,0.2)', height: 50 }} />
              </div>
            </div>
          </div>

          {/* Stats bar */}
          <div style={{ display: 'flex', gap: 28, marginTop: 28, flexWrap: 'wrap' }}>
            {[
              { icon: '🌾', label: `${products.length} Products Available` },
              { icon: '🔒', label: 'Price Locked at Booking' },
              { icon: '💳', label: 'Pay on Delivery' },
            ].map(s => (
              <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'rgba(255,255,255,0.85)', fontSize: 14, fontWeight: 600 }}>
                <span style={{ fontSize: 18 }}>{s.icon}</span>{s.label}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="container" style={{ paddingTop: 36, paddingBottom: 60 }}>

        {/* Category pills + My Pre-Orders link */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 28 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              onClick={() => setSelectedCat('')}
              style={{ padding: '7px 16px', borderRadius: 20, border: `2px solid ${selectedCat === '' ? '#1D9E75' : 'var(--border)'}`, background: selectedCat === '' ? '#1D9E75' : 'white', color: selectedCat === '' ? 'white' : 'var(--text2)', fontWeight: 600, fontSize: 13, cursor: 'pointer', transition: 'all 0.2s' }}>
              All
            </button>
            {categories.map(cat => (
              <button key={cat}
                onClick={() => setSelectedCat(cat === selectedCat ? '' : cat)}
                style={{ padding: '7px 16px', borderRadius: 20, border: `2px solid ${selectedCat === cat ? '#1D9E75' : 'var(--border)'}`, background: selectedCat === cat ? '#1D9E75' : 'white', color: selectedCat === cat ? 'white' : 'var(--text2)', fontWeight: 600, fontSize: 13, cursor: 'pointer', transition: 'all 0.2s' }}>
                {catIcons[cat] || '📦'} {cat}
              </button>
            ))}
          </div>
          {user?.role === 'CUSTOMER' && (
            <button onClick={() => navigate('/my-preorders')}
              style={{ padding: '9px 20px', borderRadius: 10, border: '2px solid #1D9E75', background: 'white', color: '#085041', fontWeight: 700, fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, transition: 'all 0.2s' }}
              onMouseEnter={e => { e.currentTarget.style.background = '#e1f5ee'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'white'; }}>
              📋 My Pre-Orders
            </button>
          )}
        </div>

        {/* Empty state */}
        {filtered.length === 0 && (
          <div className="card empty" style={{ padding: '72px 40px', textAlign: 'center' }}>
            <span style={{ fontSize: 60, display: 'block', marginBottom: 16 }}>🌱</span>
            <h3 style={{ fontSize: 20, marginBottom: 8 }}>No Pre-Order Products Found</h3>
            <p style={{ color: 'var(--text4)', fontSize: 14 }}>
              {search || selectedCat ? 'Try adjusting your filters.' : 'Farmers havent opened any pre-orders yet. Check back soon!'}
            </p>
            <button onClick={() => navigate('/shop')} className="btn btn-primary" style={{ marginTop: 20 }}>
              🛍️ Browse Regular Shop
            </button>
          </div>
        )}

        {/* Product grid */}
        {filtered.length > 0 && (
          <>
            <p style={{ color: 'var(--text4)', fontSize: 13, marginBottom: 20 }}>
              Showing {filtered.length} pre-order product{filtered.length !== 1 ? 's' : ''}
            </p>
            <div className="product-grid">
              {filtered.map(product => {
                const effPrice = product.effectivePrice ?? product.price;
                const harvest = product.harvestDate ? new Date(product.harvestDate) : null;
                const daysLeft = harvest ? Math.ceil((harvest - new Date()) / (1000 * 60 * 60 * 24)) : null;

                return (
                  <Link to={`/product/${product.id}`} key={product.id} style={{ textDecoration: 'none' }}>
                    <div
                      className="card card-hover product-card"
                      onMouseEnter={() => setHoveredId(product.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      style={{ position: 'relative', border: '2px solid #b7e4c7', overflow: 'hidden' }}
                    >
                      {/* Pre-order badge */}
                      <div style={{ position: 'absolute', top: 10, left: 10, zIndex: 3, background: 'linear-gradient(135deg,#1D9E75,#085041)', color: 'white', borderRadius: 8, padding: '4px 10px', fontSize: 11, fontWeight: 700, letterSpacing: '0.4px', boxShadow: '0 2px 8px rgba(8,80,65,0.4)' }}>
                        🌱 PRE-ORDER
                      </div>

                      {/* Offer badge */}
                      {product.currentlyOnOffer && (
                        <div style={{ position: 'absolute', top: 10, right: 10, zIndex: 3, background: 'linear-gradient(135deg,#dc2626,#ef4444)', color: 'white', borderRadius: 8, padding: '4px 10px', fontSize: 11, fontWeight: 700 }}>
                          🏷️ {product.offerDiscountPercent}% OFF
                        </div>
                      )}

                      {/* Image */}
                      <div className="product-img">
                        {product.imageUrl
                          ? <img src={`http://localhost:8080${product.imageUrl}`} alt={product.name} />
                          : <div className="img-placeholder">{catIcons[product.category] || '🌿'}</div>
                        }
                        {/* Hover overlay */}
                        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(0deg,rgba(8,80,65,0.7) 0%,transparent 55%)', opacity: hoveredId === product.id ? 1 : 0, transition: 'opacity 0.3s ease', display: 'flex', alignItems: 'flex-end', padding: 14 }}>
                          <span style={{ color: 'white', fontWeight: 700, fontSize: 14 }}>🌱 View & Pre-Order →</span>
                        </div>
                      </div>

                      {/* Info */}
                      <div className="product-info">
                        {product.category && (
                          <div style={{ marginBottom: 6 }}>
                            <span className="badge badge-earth" style={{ fontSize: 10 }}>{catIcons[product.category]} {product.category}</span>
                          </div>
                        )}
                        <h3 style={{ fontSize: 17, marginBottom: 6, fontFamily: 'Playfair Display,serif', color: 'var(--text1)', lineHeight: 1.3 }}>{product.name}</h3>
                        {product.description && (
                          <p style={{ fontSize: 13, color: 'var(--text4)', marginBottom: 10, lineHeight: 1.5, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                            {product.description}
                          </p>
                        )}

                        {/* Price */}
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 8 }}>
                          {product.currentlyOnOffer ? (
                            <>
                              <div style={{ fontSize: 11, textDecoration: 'line-through', color: 'var(--text4)' }}>₹{product.price}/{product.unit || 'kg'}</div>
                              <span style={{ fontSize: 20, fontWeight: 800, color: '#dc2626', fontFamily: 'Playfair Display,serif' }}>
                                ₹{effPrice}<span style={{ fontSize: 12, fontWeight: 400, color: 'var(--text4)' }}>/{product.unit || 'kg'}</span>
                              </span>
                            </>
                          ) : (
                            <span style={{ fontSize: 20, fontWeight: 800, color: 'var(--g2)', fontFamily: 'Playfair Display,serif' }}>
                              ₹{product.price}<span style={{ fontSize: 12, fontWeight: 400, color: 'var(--text4)' }}>/{product.unit || 'kg'}</span>
                            </span>
                          )}
                        </div>

                        {/* Harvest info */}
                        {harvest && (
                          <div style={{ background: daysLeft > 0 ? 'linear-gradient(135deg,#e1f5ee,#b7e4c7)' : 'var(--cream)', borderRadius: 8, padding: '7px 10px', marginBottom: 8, border: '1px solid #b7e4c7' }}>
                            <div style={{ fontSize: 11, fontWeight: 700, color: '#085041' }}>
                              🗓️ Harvest: {harvest.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </div>
                            {daysLeft !== null && (
                              <div style={{ fontSize: 11, color: daysLeft > 0 ? '#1D9E75' : 'var(--text4)', fontWeight: 600, marginTop: 2 }}>
                                {daysLeft > 0 ? `⏳ ${daysLeft} days away` : 'Harvest date passed'}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Deadline warning */}
                        {product.preOrderDeadline && (() => {
                          const deadline = new Date(product.preOrderDeadline);
                          const dLeft = Math.ceil((deadline - new Date()) / (1000 * 60 * 60 * 24));
                          return dLeft <= 7 && dLeft > 0 ? (
                            <div style={{ background: '#fff7ed', borderRadius: 8, padding: '6px 10px', marginBottom: 8, border: '1px solid #fed7aa' }}>
                              <span style={{ fontSize: 11, color: '#c2410c', fontWeight: 700 }}>
                                ⏰ Booking closes in {dLeft} day{dLeft !== 1 ? 's' : ''}
                              </span>
                            </div>
                          ) : null;
                        })()}

                        {/* Farmer */}
                        {product.farmer && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6 }}>
                            <div style={{ width: 22, height: 22, borderRadius: '50%', background: 'var(--g7)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: 'var(--g2)' }}>
                              {product.farmer.name?.[0]?.toUpperCase()}
                            </div>
                            <div>
                              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text2)' }}>{product.farmer.farmName || product.farmer.name}</div>
                              {product.location && <div style={{ fontSize: 11, color: 'var(--text4)' }}>📍 {product.location}</div>}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
