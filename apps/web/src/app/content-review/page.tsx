'use client';

import { useEffect, useState } from 'react';

interface ContentItem {
  id: number;
  campaign_id: number;
  title: string;
  body_content: string;
  platform: string;
  status: string;
  generated_at: string;
}

export default function ContentReview() {
  const [items, setItems] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeItem, setActiveItem] = useState<ContentItem | null>(null);
  const [filter, setFilter] = useState<'Pending Approval' | 'Approved' | 'Rejected' | 'All'>('Pending Approval');

  // Decision state
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadContentItems();
  }, []);

  async function loadContentItems() {
    setLoading(true);
    try {
      const res = await fetch('/api/content-items/');
      if (res.ok) {
        const list = await res.json();
        setItems(list);
        
        // Find default active item matching current filter
        const pending = list.filter((i: ContentItem) => i.status === 'Pending Approval');
        if (pending.length > 0) {
          setActiveItem(pending[0]);
        } else if (list.length > 0) {
          setActiveItem(list[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load content review item queue:', err);
    } finally {
      setLoading(false);
    }
  }

  // Filter content
  const filteredItems = items.filter(item => {
    if (filter === 'All') return true;
    return item.status === filter;
  });

  async function submitDecision(status: 'Approved' | 'Rejected') {
    if (!activeItem) return;
    setSubmitting(true);

    try {
      const res = await fetch('/api/approvals/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content_item_id: activeItem.id,
          status,
          reviewer_feedback: feedback || `No feedback provided. Actioned as ${status}.`,
          reviewed_by: 'System Admin'
        })
      });

      if (res.ok) {
        // Clear forms and reload items
        setFeedback('');
        await loadContentItems();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <div style={{ marginBottom: '32px' }}>
        <h1 className="text-gradient-ai" style={{ fontSize: '2.5rem', marginBottom: '8px', fontFamily: 'var(--font-display)' }}>
          📝 Content Review
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Approve or reject generated marketing assets before they go live on external channels.
        </p>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
        {(['Pending Approval', 'Approved', 'Rejected', 'All'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => {
              setFilter(tab);
              // Set first active item in that tab
              const match = items.filter(i => tab === 'All' ? true : i.status === tab);
              setActiveItem(match.length > 0 ? match[0] : null);
            }}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              border: filter === tab ? '1px solid var(--color-primary)' : '1px solid var(--border-color)',
              background: filter === tab ? 'var(--color-primary-glow)' : 'transparent',
              color: filter === tab ? '#fff' : 'var(--text-secondary)',
              cursor: 'pointer',
              fontWeight: '600',
              fontSize: '0.85rem'
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ color: 'var(--text-secondary)' }}>Loading review queue...</div>
      ) : filteredItems.length === 0 ? (
        <div className="glass-card">
          <p style={{ color: 'var(--text-secondary)', textAlign: 'center' }}>No content drafts matching this filter.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '32px' }}>
          
          {/* Sidebar List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '600px', overflowY: 'auto', paddingRight: '8px' }}>
            {filteredItems.map((item) => (
              <div
                key={item.id}
                onClick={() => {
                  setActiveItem(item);
                  setFeedback('');
                }}
                className="glass-card"
                style={{
                  padding: '16px',
                  cursor: 'pointer',
                  borderColor: activeItem?.id === item.id ? 'var(--color-primary)' : 'var(--border-color)',
                  background: activeItem?.id === item.id ? 'hsla(230, 25%, 16%, 0.6)' : 'var(--bg-card)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{
                    fontSize: '0.75rem',
                    padding: '2px 6px',
                    background: 'hsla(230, 20%, 20%, 0.8)',
                    borderRadius: '4px',
                    color: 'var(--text-secondary)'
                  }}>{item.platform}</span>
                  <span className={`badge ${
                    item.status === 'Approved' ? 'badge-success' : 
                    item.status === 'Pending Approval' ? 'badge-pending' : 'badge-error'
                  }`} style={{ fontSize: '0.7rem' }}>
                    {item.status}
                  </span>
                </div>
                <h4 style={{ fontSize: '1rem', color: 'var(--text-primary)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>{item.title}</h4>
              </div>
            ))}
          </div>

          {/* Details Pane */}
          {activeItem ? (
            <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              
              {/* Header */}
              <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                  <span style={{
                    padding: '4px 10px',
                    background: 'var(--border-color)',
                    borderRadius: '4px',
                    fontSize: '0.8rem',
                    color: 'var(--text-secondary)'
                  }}>{activeItem.platform}</span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Generated on {new Date(activeItem.generated_at).toLocaleString()}
                  </span>
                </div>
                <h2 style={{ fontSize: '1.5rem', color: 'var(--text-primary)' }}>{activeItem.title}</h2>
              </div>

              {/* Body Content */}
              <div style={{
                background: 'hsla(230, 25%, 8%, 0.4)',
                padding: '24px',
                borderRadius: '8px',
                border: '1px solid var(--border-color)',
                fontSize: '1.05rem',
                lineHeight: '1.6',
                whiteSpace: 'pre-wrap',
                color: 'var(--text-primary)',
                minHeight: '200px'
              }}>
                {activeItem.body_content}
              </div>

              {/* Review Panel - Only display for Pending Approval items */}
              {activeItem.status === 'Pending Approval' ? (
                <div style={{
                  borderTop: '1px solid var(--border-color)',
                  paddingTop: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px'
                }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '0.9rem' }}>
                      Reviewer Feedback / Revision Request
                    </label>
                    <textarea
                      rows={3}
                      className="input-field"
                      placeholder="Add feedback for the AI generation logs..."
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '16px', justifyContent: 'flex-end' }}>
                    <button
                      className="btn-secondary"
                      onClick={() => submitDecision('Rejected')}
                      disabled={submitting}
                      style={{ borderColor: 'red', color: 'red' }}
                    >
                      Reject Draft
                    </button>
                    
                    <button
                      className="btn-primary"
                      onClick={() => submitDecision('Approved')}
                      disabled={submitting}
                    >
                      Approve & Publish
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{
                  borderTop: '1px solid var(--border-color)',
                  paddingTop: '16px',
                  fontSize: '0.9rem',
                  color: 'var(--text-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <span>✔️ This item is finalized and marked as <strong>{activeItem.status}</strong>.</span>
                </div>
              )}

            </div>
          ) : (
            <div className="glass-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '300px' }}>
              <p style={{ color: 'var(--text-muted)' }}>Select an item to review</p>
            </div>
          )}

        </div>
      )}
    </div>
  );
}
