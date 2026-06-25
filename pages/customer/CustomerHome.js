import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { productAPI } from '../../services/api';

export default function CustomerHome() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('');
  const [priceRange, setPriceRange] = useState({ min: '', max: '' });
  const [showFilters, setShowFilters] = useState(false);
  const [hoveredId, setHoveredId] = useState(null);

  useEffect(() => {
    Promise.all([productAPI.getAll(), productAPI.getCategories()])
      .then(([p, c]) => {
        setProducts((p.data.data || []).filter(pr => pr.status !== 'DELETED'));
        setCategories(c.data.data || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    let list = products.filter(p => p.status !== 'DELETED');
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(p =>
        p.name?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q) ||
        p.description?.toLowerCase().includes(q) ||
        p.farmer?.name?.toLowerCase().includes(q) ||
        p.farmer?.farmName?.toLowerCase().includes(q)
      );
    }
    if (selectedCat) list = list.filter(p => p.category === selectedCat);
    const priceField = (p) => p.effectivePrice ?? p.price;
    if (priceRange.min !== '') list = list.filter(p => priceField(p) >= parseFloat(priceRange.min));
    if (priceRange.max !== '') list = list.filter(p => priceField(p) <= parseFloat(priceRange.max));
    // Offers first, then by name
    return list.sort((a, b) => {
      if (a.currentlyOnOffer && !b.currentlyOnOffer) return -1;
      if (!a.currentlyOnOffer && b.currentlyOnOffer) return 1;
      return 0;
    });
  }, [products, search, selectedCat, priceRange]);

  const catIcons = { Vegetables:'🥦', Fruits:'🍎', Grains:'🌾', Dairy:'🥛', Pulses:'🫘', Spices:'🌶️', Oils:'🫙', Herbs:'🌿', Flowers:'🌸', Other:'📦' };
  const onOfferCount = filtered.filter(p => p.currentlyOnOffer).length;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--cream)' }}>
      {/* ── Hero Search ── */}
      <div style={{ background: 'linear-gradient(135deg,var(--g1) 0%,var(--g2) 45%,var(--g3) 80%,var(--g4) 100%)', padding: '56px 0 48px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(ellipse at 70% 40%,rgba(116,198,157,0.18) 0%,transparent 55%)' }} />
        <div className="container" style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ maxWidth: 700 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(116,198,157,0.2)', borderRadius: 30, padding: '6px 18px', marginBottom: 18, fontSize: 12, fontWeight: 700, color: '#74c69d', letterSpacing: '1px', textTransform: 'uppercase', border: '1px solid rgba(116,198,157,0.3)' }}>
              🌱 Fresh Produce Daily
            </div>
            <h1 style={{ fontSize: 46, fontFamily: 'Playfair Display,serif', color: 'white', marginBottom: 12, lineHeight: 1.15 }}>
              Farm Fresh, <span style={{ color: 'var(--g6)', fontStyle: 'italic' }}>Straight to You</span>
            </h1>
            <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: 17, marginBottom: 28, lineHeight: 1.65 }}>
              Discover seasonal vegetables, fruits, and grains from local farmers.
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              <div style={{ flex: 1, position: 'relative' }}>
                <span style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', fontSize: 17, pointerEvents: 'none' }}>🔍</span>
                <input className="field" placeholder="Search products, categories, farmers..."
                  value={search} onChange={e => setSearch(e.target.value)}
                  style={{ paddingLeft: 46, borderRadius: 12, border: 'none', fontSize: 16, boxShadow: '0 8px 30px rgba(0,0,0,0.2)', height: 52 }} />
              </div>
              <button onClick={() => setShowFilters(f => !f)} style={{
                height: 52, padding: '0 20px', borderRadius: 12, border: 'none', cursor: 'pointer',
                background: showFilters ? 'white' : 'rgba(255,255,255,0.15)',
                color: showFilters ? 'var(--g3)' : 'white', fontWeight: 700, fontSize: 14,
                display: 'flex', alignItems: 'center', gap: 8, transition: 'all 0.3s'
              }}>
                ⚙️ Filter {showFilters ? '▲' : '▼'}
              </button>
            </div>

            {showFilters && (
              <div style={{ marginTop: 14, background: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(20px)', borderRadius: 14, padding: 18, border: '1px solid rgba(255,255,255,0.15)', display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                <div style={{ flex: '1 1 130px' }}>
                  <label style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12, fontWeight: 700, marginBottom: 6, display: 'block', textTransform: 'uppercase', letterSpacing: '0.8px' }}>Min Price (₹)</label>
                  <input className="field" type="number" placeholder="0" value={priceRange.min} onChange={e => setPriceRange(p => ({ ...p, min: e.target.value }))} style={{ height: 42, fontSize: 14 }} />
                </div>
                <div style={{ flex: '1 1 130px' }}>
                  <label style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12, fontWeight: 700, marginBottom: 6, display: 'block', textTransform: 'uppercase', letterSpacing: '0.8px' }}>Max Price (₹)</label>
                  <input className="field" type="number" placeholder="Any" value={priceRange.max} onChange={e => setPriceRange(p => ({ ...p, max: e.target.value }))} style={{ height: 42, fontSize: 14 }} />
                </div>
                <button onClick={() => { setSearch(''); setSelectedCat(''); setPriceRange({ min: '', max: '' }); }} style={{ height: 42, padding: '0 18px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.3)', background: 'rgba(255,255,255,0.1)', color: 'white', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
                  ✕ Clear All
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="container" style={{ paddingTop: 36, paddingBottom: 60 }}>
        {/* Category Pills */}
        {categories.length > 0 && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 28 }}>
            <button onClick={() => setSelectedCat('')} className={`tag ${!selectedCat ? 'tag-active' : 'tag-inactive'}`}>All Products</button>
            {onOfferCount > 0 && (
              <button onClick={() => setSelectedCat('')} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 16px', borderRadius: 30, background: 'linear-gradient(135deg,#dc2626,#ef4444)', color: 'white', border: 'none', fontWeight: 700, fontSize: 13, cursor: 'pointer', boxShadow: '0 4px 12px rgba(220,38,38,0.3)', transition: 'all 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                onMouseLeave={e => e.currentTarget.style.transform = 'none'}>
                🔥 On Sale ({onOfferCount})
              </button>
            )}
            {categories.map(cat => (
              <button key={cat} onClick={() => setSelectedCat(selectedCat === cat ? '' : cat)} className={`tag ${selectedCat === cat ? 'tag-active' : 'tag-inactive'}`}>
                {catIcons[cat] || '🌿'} {cat}
              </button>
            ))}
          </div>
        )}

        {/* Results info */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
          <p style={{ color: 'var(--text3)', fontSize: 15, fontWeight: 500 }}>
            Showing <strong style={{ color: 'var(--g3)' }}>{filtered.length}</strong> product{filtered.length !== 1 ? 's' : ''}
            {selectedCat && <> in <strong style={{ color: 'var(--g3)' }}>{selectedCat}</strong></>}
            {search && <> for "<strong style={{ color: 'var(--g3)' }}>{search}</strong>"</>}
          </p>
          {onOfferCount > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#fff0f0', padding: '6px 14px', borderRadius: 20, border: '1px solid #fecaca' }}>
              <span style={{ fontSize: 14 }}>🔥</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#dc2626' }}>{onOfferCount} products on sale!</span>
            </div>
          )}
        </div>

        {loading ? (
          <div className="page-loading"><div className="spinner" /><p style={{ color: 'var(--text4)', marginTop: 12, fontSize: 15 }}>Loading fresh produce...</p></div>
        ) : filtered.length === 0 ? (
          <div className="empty card" style={{ padding: '72px 40px' }}>
            <span className="empty-icon">🌾</span>
            <h3>No products found</h3>
            <p>Try different search terms or categories.</p>
            <button onClick={() => { setSearch(''); setSelectedCat(''); setPriceRange({ min: '', max: '' }); }} className="btn btn-primary" style={{ marginTop: 20 }}>Clear filters</button>
          </div>
        ) : (
          <div className="grid-4 fade-in">
            {filtered.map(product => {
              const onOffer = product.currentlyOnOffer;
              const effPrice = product.effectivePrice ?? product.price;
              return (
                <Link to={`/product/${product.id}`} key={product.id} style={{ textDecoration: 'none' }}>
                  <div className="card card-hover product-card" onMouseEnter={() => setHoveredId(product.id)} onMouseLeave={() => setHoveredId(null)} style={{ position: 'relative' }}>
                    {/* Offer ribbon */}
                    {onOffer && (
                      <div style={{ position: 'absolute', top: 14, left: -4, zIndex: 3, background: 'linear-gradient(135deg,#dc2626,#ef4444)', color: 'white', padding: '5px 14px 5px 10px', fontWeight: 800, fontSize: 12, borderRadius: '0 20px 20px 0', boxShadow: '0 3px 10px rgba(220,38,38,0.4)', display: 'flex', alignItems: 'center', gap: 5 }}>
                        🏷️ {product.offerDiscountPercent}% OFF
                      </div>
                    )}

                    <div className="card-image" style={{ position: 'relative' }}>
                      {product.imageUrl
                        ? <img src={`http://localhost:8080${product.imageUrl}`} alt={product.name} />
                        : <div className="img-placeholder">{catIcons[product.category] || '🌿'}</div>
                      }
                      {/* Stars for offer */}
                      {onOffer && (
                        <div style={{ position: 'absolute', top: 10, right: 10, fontSize: 16, filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))' }}>⭐</div>
                      )}
                      {/* Pre-order badge */}
                      {product.preOrderEnabled && !onOffer && (
                        <div style={{ position: 'absolute', top: 10, left: 10, background: 'linear-gradient(135deg,#1D9E75,#085041)', borderRadius: 20, padding: '4px 10px', fontSize: 10, fontWeight: 700, color: 'white', boxShadow: '0 3px 10px rgba(29,158,117,0.5)' }}>
                          🌱 Pre-Order
                        </div>
                      )}
                      <div style={{ position: 'absolute', bottom: 10, left: 10 }}>
                        <span className={`badge ${product.status === 'AVAILABLE' ? 'badge-green' : 'badge-red'}`} style={{ fontSize: 11 }}>
                          {product.status === 'AVAILABLE' ? '✓ In Stock' : 'Out of Stock'}
                        </span>
                      </div>
                      {product.category && (
                        <div style={{ position: 'absolute', bottom: 10, right: 10 }}>
                          <span className="badge badge-earth" style={{ fontSize: 10 }}>{catIcons[product.category]}</span>
                        </div>
                      )}
                      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(0deg,rgba(10,46,26,0.65) 0%,transparent 55%)', opacity: hoveredId === product.id ? 1 : 0, transition: 'opacity 0.3s ease', display: 'flex', alignItems: 'flex-end', padding: 14 }}>
                        <span style={{ color: 'white', fontWeight: 700, fontSize: 14 }}>View Details →</span>
                      </div>
                    </div>

                    <div style={{ padding: '16px 18px 18px' }}>
                      <h3 style={{ fontSize: 17, marginBottom: 6, fontFamily: 'Playfair Display,serif', color: 'var(--text1)', lineHeight: 1.3 }}>{product.name}</h3>
                      {product.description && <p style={{ fontSize: 13, color: 'var(--text4)', marginBottom: 10, lineHeight: 1.5, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{product.description}</p>}

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                        <div>
                          {onOffer ? (
                            <div>
                              <div style={{ fontSize: 11, textDecoration: 'line-through', color: 'var(--text4)' }}>₹{product.price}/{product.unit || 'kg'}</div>
                              <div style={{ fontSize: 22, fontWeight: 800, color: '#dc2626', fontFamily: 'Playfair Display,serif', lineHeight: 1.1 }}>
                                ₹{effPrice}<span style={{ fontSize: 12, fontWeight: 400, color: 'var(--text4)' }}>/{product.unit || 'kg'}</span>
                              </div>
                            </div>
                          ) : (
                            <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--g2)', fontFamily: 'Playfair Display,serif' }}>
                              ₹{product.price}<span style={{ fontSize: 12, fontWeight: 400, color: 'var(--text4)' }}>/{product.unit || 'kg'}</span>
                            </div>
                          )}
                        </div>
                        <span style={{ fontSize: 12, color: product.quantity <= 5 ? '#dc2626' : 'var(--text4)', fontWeight: 600, background: product.quantity <= 5 ? '#fff0f0' : 'var(--cream)', padding: '3px 8px', borderRadius: 8 }}>
                          {product.quantity <= 5 ? `⚠️ ${product.quantity} left` : `📦 ${product.quantity}`}
                        </span>
                      </div>

                      {/* Offer name badge */}
                      {onOffer && product.offerName && (
                        <div style={{ background: 'linear-gradient(135deg,#fee2e2,#fecaca)', borderRadius: 8, padding: '5px 10px', marginBottom: 10, fontSize: 12, fontWeight: 700, color: '#dc2626', display: 'flex', alignItems: 'center', gap: 5 }}>
                          🔥 {product.offerName}
                          {product.offerEndDate && <span style={{ fontWeight: 400, marginLeft: 'auto', color: '#9f1239' }}>ends {new Date(product.offerEndDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>}
                        </div>
                      )}

                      {product.farmer && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                          <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'linear-gradient(135deg,var(--g8),var(--g7))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, flexShrink: 0 }}>👨‍🌾</div>
                          <div style={{ overflow: 'hidden' }}>
                            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--g3)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {product.farmer.farmName || product.farmer.name}
                            </div>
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
        )}
      </div>
    </div>
  );
}
