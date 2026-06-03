'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { fetchAPI } from '../../utils/api';
import { Brand, Product, Campaign, ContentItem } from '../../types';

export default function Dashboard() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [contentItems, setContentItems] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchStats() {
      try {
        const [brandData, productData, campaignData, contentData] = await Promise.all([
          fetchAPI('brands/'),
          fetchAPI('products/'),
          fetchAPI('campaigns/'),
          fetchAPI('content-items/')
        ]);

        setBrands(brandData || []);
        setProducts(productData || []);
        setCampaigns(campaignData || []);
        setContentItems(contentData || []);
      } catch (err: any) {
        console.error('Failed to load dashboard data:', err);
        setError(err.message || 'Failed to communicate with API backend.');
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, []);

  const pendingCount = contentItems.filter(item => item.status === 'Pending Approval').length;

  return (
    <div>
      <div style={{ marginBottom: '32px' }}>
        <h1 className="text-gradient-ai" style={{ fontSize: '2.5rem', marginBottom: '8px', fontFamily: 'var(--font-display)' }}>
          Welcome back, Admin
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Overview of the SoClean Agentic AI Content System.
        </p>
      </div>

      {error && (
        <div style={{
          padding: '16px',
          borderRadius: '8px',
          background: 'rgba(255, 0, 0, 0.1)',
          border: '1px solid rgba(255, 0, 0, 0.2)',
          color: 'red',
          marginBottom: '24px'
        }}>
          ⚠️ Connection Error: {error}. Check your configured base url in Settings.
        </div>
      )}

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
          Loading statistics...
        </div>
      ) : (
        <>
          {/* Stats Grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '24px',
            marginBottom: '40px'
          }}>
            <div className="glass-card">
              <div style={{ fontSize: '2rem', marginBottom: '12px' }}>🌿</div>
              <h3 style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', textTransform: 'uppercase', marginBottom: '4px' }}>Active Brand</h3>
              <p style={{ fontSize: '1.8rem', fontWeight: 'bold' }}>{brands[0]?.name || 'SoClean'}</p>
            </div>

            <div className="glass-card">
              <div style={{ fontSize: '2rem', marginBottom: '12px' }}>📦</div>
              <h3 style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', textTransform: 'uppercase', marginBottom: '4px' }}>Total Products</h3>
              <p style={{ fontSize: '1.8rem', fontWeight: 'bold' }}>{products.length}</p>
            </div>

            <div className="glass-card">
              <div style={{ fontSize: '2rem', marginBottom: '12px' }}>📢</div>
              <h3 style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', textTransform: 'uppercase', marginBottom: '4px' }}>Campaigns</h3>
              <p style={{ fontSize: '1.8rem', fontWeight: 'bold' }}>{campaigns.length}</p>
            </div>

            <div className="glass-card">
              <div style={{ fontSize: '2rem', marginBottom: '12px' }}>⏳</div>
              <h3 style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', textTransform: 'uppercase', marginBottom: '4px' }}>Pending Review</h3>
              <p style={{ fontSize: '1.8rem', fontWeight: 'bold', color: 'var(--color-secondary)' }}>{pendingCount}</p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px' }}>
            
            {/* Recent generated content */}
            <div className="glass-card" style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2 style={{ fontSize: '1.25rem' }}>Recent Content Pipeline</h2>
                <Link href="/content-review" className="btn-secondary" style={{ padding: '6px 12px', fontSize: '0.85rem' }}>
                  Review All
                </Link>
              </div>

              {contentItems.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '24px' }}>No content drafts generated yet.</p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                        <th style={{ padding: '12px' }}>Title</th>
                        <th style={{ padding: '12px' }}>Platform</th>
                        <th style={{ padding: '12px' }}>Status</th>
                        <th style={{ padding: '12px' }}>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {contentItems.slice(0, 5).map((item) => (
                        <tr key={item.id} style={{ borderBottom: '1px solid hsla(230, 25%, 20%, 0.3)' }}>
                          <td style={{ padding: '12px', fontWeight: 500 }}>
                            <Link href={`/content/${item.id}`} style={{ color: 'var(--text-primary)', textDecoration: 'none' }}>
                              {item.title}
                            </Link>
                          </td>
                          <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>
                            <span style={{
                              padding: '2px 8px',
                              background: 'hsla(230, 20%, 20%, 0.5)',
                              borderRadius: '4px',
                              fontSize: '0.8rem'
                            }}>{item.platform}</span>
                          </td>
                          <td style={{ padding: '12px' }}>
                            <span className={`badge ${
                              item.status === 'Approved' ? 'badge-success' : 
                              item.status === 'Pending Approval' ? 'badge-pending' : 'badge-error'
                            }`}>
                              {item.status}
                            </span>
                          </td>
                          <td style={{ padding: '12px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                            {new Date(item.generated_at).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Campaign Overview Panel */}
            <div className="glass-card">
              <h2 style={{ fontSize: '1.25rem', marginBottom: '20px' }}>Active Campaigns</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {campaigns.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No active campaigns.</p>
                ) : (
                  campaigns.map((c) => (
                    <div key={c.id} style={{
                      padding: '12px 16px',
                      background: 'hsla(230, 25%, 16%, 0.4)',
                      borderRadius: '8px',
                      borderLeft: `4px solid ${c.status === 'Active' ? 'var(--color-primary)' : 'var(--text-muted)'}`
                    }}>
                      <h4 style={{ fontSize: '0.95rem', marginBottom: '4px' }}>{c.name}</h4>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Status: {c.status}</span>
                        <Link href={`/campaigns/${c.id}`} style={{ fontSize: '0.8rem', color: 'var(--color-primary)', textDecoration: 'none' }}>
                          Manage →
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>
        </>
      )}
    </div>
  );
}
