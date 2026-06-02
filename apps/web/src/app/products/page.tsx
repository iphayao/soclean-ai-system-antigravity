'use client';

import { useEffect, useState } from 'react';

interface Product {
  id: number;
  brand_id: number;
  name: string;
  description: string;
  key_benefits: string[];
  target_demographics: string;
}

export default function Products() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [brandId, setBrandId] = useState<number | null>(null);

  // New product form states
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [keyBenefits, setKeyBenefits] = useState('');
  const [targetDemographics, setTargetDemographics] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    async function loadData() {
      try {
        const brandRes = await fetch('/api/brands/');
        if (brandRes.ok) {
          const list = await brandRes.json();
          if (list.length > 0) {
            setBrandId(list[0].id);
          }
        }

        const productRes = await fetch('/api/products/');
        if (productRes.ok) {
          setProducts(await productRes.json());
        }
      } catch (err) {
        console.error('Failed to load products:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  async function handleAddProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!brandId) {
      setErrorMsg('No active brand found to link product.');
      return;
    }
    setErrorMsg('');

    try {
      const res = await fetch('/api/products/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brand_id: brandId,
          name,
          description,
          key_benefits: keyBenefits.split(',').map(b => b.trim()).filter(Boolean),
          target_demographics: targetDemographics
        })
      });

      if (res.ok) {
        const newProduct = await res.json();
        setProducts([newProduct, ...products]);
        // Reset states
        setName('');
        setDescription('');
        setKeyBenefits('');
        setTargetDemographics('');
        setShowModal(false);
      } else {
        const errorData = await res.json();
        setErrorMsg(errorData.detail || 'Failed to save product.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Connection error. Could not contact API.');
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div>
          <h1 className="text-gradient-ai" style={{ fontSize: '2.5rem', marginBottom: '8px', fontFamily: 'var(--font-display)' }}>
            📦 Product Catalog
          </h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Manage the brand catalog. Products are reference assets used by agentic writers.
          </p>
        </div>
        <button className="btn-primary" onClick={() => setShowModal(true)}>
          + Add Product
        </button>
      </div>

      {loading ? (
        <div style={{ color: 'var(--text-secondary)' }}>Loading catalog...</div>
      ) : products.length === 0 ? (
        <div className="glass-card">
          <p style={{ color: 'var(--text-secondary)', textAlign: 'center' }}>No products found in the catalog.</p>
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '24px'
        }}>
          {products.map((p) => (
            <div key={p.id} className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <h3 style={{ fontSize: '1.25rem', marginBottom: '8px', color: 'var(--text-primary)' }}>{p.name}</h3>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: '1.5' }}>{p.description}</p>
              </div>

              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Target:</span>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>{p.target_demographics}</span>
              </div>

              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>Benefits:</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {p.key_benefits.map((b, idx) => (
                    <span key={idx} style={{
                      padding: '4px 10px',
                      background: 'hsla(160, 84%, 39%, 0.12)',
                      border: '1px solid hsla(160, 84%, 39%, 0.25)',
                      borderRadius: '9999px',
                      fontSize: '0.75rem',
                      color: 'hsl(160, 84%, 45%)'
                    }}>{b}</span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Popup */}
      {showModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 100,
          backdropFilter: 'blur(4px)'
        }}>
          <div className="glass-card" style={{
            width: '100%',
            maxWidth: '500px',
            background: 'var(--bg-surface-opaque)',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '20px' }}>Add Product reference</h2>
            
            <form onSubmit={handleAddProduct} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.9rem' }}>Product Name</label>
                <input 
                  type="text" 
                  className="input-field" 
                  value={name} 
                  onChange={(e) => setName(e.target.value)} 
                  required
                  placeholder="e.g. SoClean Scented Detergent"
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.9rem' }}>Description</label>
                <textarea 
                  rows={3} 
                  className="input-field" 
                  value={description} 
                  onChange={(e) => setDescription(e.target.value)} 
                  required
                  placeholder="What makes this product special?"
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.9rem' }}>Key Benefits (comma separated)</label>
                <input 
                  type="text" 
                  className="input-field" 
                  value={keyBenefits} 
                  onChange={(e) => setKeyBenefits(e.target.value)} 
                  required
                  placeholder="e.g. Non-toxic, Biodegradable, Recyclable"
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.9rem' }}>Target Demographics</label>
                <input 
                  type="text" 
                  className="input-field" 
                  value={targetDemographics} 
                  onChange={(e) => setTargetDemographics(e.target.value)} 
                  required
                  placeholder="e.g. Young parents, Eco conscious shoppers"
                />
              </div>

              {errorMsg && (
                <div style={{ color: 'red', fontSize: '0.85rem' }}>{errorMsg}</div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
