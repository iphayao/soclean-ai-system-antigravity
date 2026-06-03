'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { fetchAPI } from '../../utils/api';
import { ContentItem } from '../../types';

export default function ContentCalendar() {
  const [contentItems, setContentItems] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlatform, setSelectedPlatform] = useState<string>('All');
  const [approvedOnly, setApprovedOnly] = useState<boolean>(true);

  useEffect(() => {
    async function loadContent() {
      try {
        const items = await fetchAPI('content-items/');
        // Sort by generated_at descending by default
        const sorted = (items || []).sort(
          (a: ContentItem, b: ContentItem) => new Date(b.generated_at).getTime() - new Date(a.generated_at).getTime()
        );
        setContentItems(sorted);
      } catch (err) {
        console.error('Failed to load calendar content:', err);
      } finally {
        setLoading(false);
      }
    }
    loadContent();
  }, []);

  // Filter content items
  const filteredItems = contentItems.filter((item) => {
    const platformMatch = selectedPlatform === 'All' || item.platform.toLowerCase() === selectedPlatform.toLowerCase();
    const statusMatch = !approvedOnly || item.status === 'Approved';
    return platformMatch && statusMatch;
  });

  return (
    <div>
      {/* Page Header */}
      <div style={{ marginBottom: '32px' }}>
        <h1 className="text-gradient-ai" style={{ fontSize: '2.5rem', marginBottom: '8px', fontFamily: 'var(--font-display)' }}>
          📅 Content Calendar
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Track and schedule approved marketing copy. Filter items to see what is ready for TikTok, Facebook, and LINE.
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="glass-card" style={{
        marginBottom: '32px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px',
        padding: '16px 24px'
      }}>
        {/* Platform Buttons */}
        <div style={{ display: 'flex', gap: '8px' }}>
          {['All', 'TikTok', 'Facebook', 'LINE'].map((platform) => (
            <button
              key={platform}
              onClick={() => setSelectedPlatform(platform)}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                border: selectedPlatform === platform ? '1px solid var(--color-primary)' : '1px solid var(--border-color)',
                background: selectedPlatform === platform ? 'var(--color-primary-glow)' : 'transparent',
                color: selectedPlatform === platform ? '#fff' : 'var(--text-secondary)',
                cursor: 'pointer',
                fontWeight: '600',
                fontSize: '0.85rem',
                transition: 'var(--transition-smooth)'
              }}
            >
              {platform}
            </button>
          ))}
        </div>

        {/* Status Toggle */}
        <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '0.9rem' }}>
          <input
            type="checkbox"
            checked={approvedOnly}
            onChange={(e) => setApprovedOnly(e.target.checked)}
            style={{
              width: '18px',
              height: '18px',
              accentColor: 'var(--color-primary)',
              cursor: 'pointer'
            }}
          />
          <span>Show Approved & Scheduled Only</span>
        </label>
      </div>

      {/* Calendar List View */}
      {loading ? (
        <div style={{ color: 'var(--text-secondary)' }}>Loading scheduled content...</div>
      ) : filteredItems.length === 0 ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📭</div>
          <h3 style={{ marginBottom: '8px' }}>No Scheduled Content Items</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '24px' }}>
            {approvedOnly 
              ? 'There are no approved items ready for publication. Go to Content Review to approve generated drafts.'
              : 'No generated items match the selected filters.'}
          </p>
          <Link href="/content-review" className="btn-primary">
            Review Drafts Queue
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {filteredItems.map((item) => {
            const pubDate = new Date(item.generated_at);
            return (
              <div 
                key={item.id} 
                className="glass-card" 
                style={{ 
                  display: 'grid', 
                  gridTemplateColumns: '150px 1fr 150px', 
                  gap: '24px', 
                  alignItems: 'center',
                  background: 'var(--bg-card)'
                }}
              >
                {/* Date column */}
                <div style={{
                  borderRight: '1px solid var(--border-color)',
                  paddingRight: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px'
                }}>
                  <span style={{ fontSize: '1.4rem', fontWeight: '700', fontFamily: 'var(--font-display)', color: 'var(--color-primary)' }}>
                    {pubDate.getDate()} {pubDate.toLocaleString('default', { month: 'short' })}
                  </span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {pubDate.getFullYear()} at {pubDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                {/* Content body column */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <span style={{
                      padding: '2px 6px',
                      background: 'hsla(230, 20%, 20%, 0.8)',
                      borderRadius: '4px',
                      fontSize: '0.75rem',
                      color: 'var(--text-secondary)',
                      textTransform: 'uppercase'
                    }}>{item.platform}</span>
                    <span className={`badge ${
                      item.status === 'Approved' ? 'badge-success' : 'badge-pending'
                    }`} style={{ fontSize: '0.7rem' }}>
                      {item.status}
                    </span>
                  </div>
                  <h3 style={{ fontSize: '1.25rem', marginBottom: '8px', color: 'var(--text-primary)' }}>
                    {item.title}
                  </h3>
                  <p style={{ 
                    fontSize: '0.9rem', 
                    color: 'var(--text-secondary)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    maxWidth: '600px'
                  }}>
                    {item.body_content}
                  </p>
                </div>

                {/* Action column */}
                <div style={{ textAlign: 'right' }}>
                  <Link href={`/content/${item.id}`} className="btn-secondary" style={{ padding: '8px 16px', fontSize: '0.85rem' }}>
                    Inspect Copy
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
