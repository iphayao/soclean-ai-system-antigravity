'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { fetchAPI } from '../../../utils/api';
import { ContentItem, Approval, AgentRun, AgentRunStep } from '../../../types';

export default function ContentDetail({ params }: { params: { id: string } }) {
  const contentItemId = parseInt(params.id);

  const [contentItem, setContentItem] = useState<ContentItem | null>(null);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [visualBrief, setVisualBrief] = useState<string>('');
  const [loading, setLoading] = useState(true);

  // Editing state
  const [title, setTitle] = useState('');
  const [bodyContent, setBodyContent] = useState('');
  const [platform, setPlatform] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  // Review submission state
  const [reviewStatus, setReviewStatus] = useState('Approved');
  const [feedback, setFeedback] = useState('');
  const [reviewerName, setReviewerName] = useState('System Admin');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewMessage, setReviewMessage] = useState('');

  async function loadData() {
    try {
      // 1. Fetch content item
      const item: ContentItem = await fetchAPI(`content-items/${contentItemId}`);
      setContentItem(item);
      setTitle(item.title);
      setBodyContent(item.body_content);
      setPlatform(item.platform);

      // 2. Fetch approvals and filter for this content item
      const allApprovals: Approval[] = await fetchAPI('approvals/');
      const filteredApprovals = (allApprovals || [])
        .filter((app) => app.content_item_id === contentItemId)
        .sort((a, b) => new Date(b.reviewed_at).getTime() - new Date(a.reviewed_at).getTime());
      setApprovals(filteredApprovals);

      // 3. Extract visual brief from agent run logs
      try {
        const runs: AgentRun[] = await fetchAPI('agent-runs/');
        const campaignRuns = (runs || []).filter((r) => r.campaign_id === item.campaign_id);
        
        if (campaignRuns.length > 0) {
          // Sort runs by created_at descending to get the latest run
          campaignRuns.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
          const latestRun = campaignRuns[0];

          // Fetch run steps if not already embedded
          let steps: AgentRunStep[] = latestRun.steps || [];
          if (steps.length === 0) {
            // Get steps from api if available. Since there's no direct steps endpoint, we filter runs or fetch the run
            const detailedRun: AgentRun = await fetchAPI(`agent-runs/${latestRun.id}`);
            steps = detailedRun.steps || [];
          }

          // Find the visual brief step
          const visualStep = steps.find((s) => s.node_name === 'generate_visual_briefs');
          if (visualStep && visualStep.outputs) {
            const outputsObj = JSON.parse(visualStep.outputs);
            const briefs = outputsObj.visual_briefs || [];
            // Match by platform (case-insensitive)
            const matchedBrief = briefs.find(
              (b: any) => b.platform && b.platform.toLowerCase() === item.platform.toLowerCase()
            );
            if (matchedBrief) {
              setVisualBrief(matchedBrief.brief);
            }
          }
        }
      } catch (runErr) {
        console.warn('Could not extract visual brief from agent runs:', runErr);
      }

    } catch (err: any) {
      console.error(err);
      setSaveMessage(`⚠️ Error loading content: ${err.message || err}`);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [contentItemId]);

  const [exporting, setExporting] = useState(false);

  async function handleExportN8n() {
    setExporting(true);
    setSaveMessage('');
    try {
      const res = await fetchAPI(`content/${contentItemId}/export`, {
        method: 'POST'
      });
      if (res && res.status === 'success') {
        setSaveMessage('✨ Content exported to n8n successfully! Status set to Exported.');
        await loadData();
      }
    } catch (err: any) {
      console.error(err);
      setSaveMessage(`❌ Export failed: ${err.message || err}`);
    } finally {
      setExporting(false);
    }
  }

  async function handleSaveChanges(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveMessage('');

    try {
      const updated = await fetchAPI(`content-items/${contentItemId}`, {
        method: 'PUT',
        body: JSON.stringify({
          title,
          body_content: bodyContent,
          platform,
        }),
      });
      setContentItem(updated);
      setSaveMessage('✨ Changes saved successfully!');
    } catch (err: any) {
      console.error(err);
      setSaveMessage(`❌ Save failed: ${err.message || err}`);
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingReview(true);
    setReviewMessage('');

    try {
      const res = await fetchAPI('approvals/', {
        method: 'POST',
        body: JSON.stringify({
          content_item_id: contentItemId,
          status: reviewStatus,
          reviewer_feedback: feedback || `Reviewed and set to ${reviewStatus}.`,
          reviewed_by: reviewerName,
        }),
      });

      if (res) {
        setReviewMessage(`✨ Review submitted successfully! Status set to ${reviewStatus}.`);
        setFeedback('');
        await loadData();
      }
    } catch (err: any) {
      console.error(err);
      setReviewMessage(`❌ Review submission failed: ${err.message || err}`);
    } finally {
      setSubmittingReview(false);
    }
  }

  if (loading) {
    return <div style={{ color: 'var(--text-secondary)' }}>Loading content item details...</div>;
  }

  if (!contentItem) {
    return (
      <div className="glass-card">
        <p style={{ color: 'red' }}>Content item not found.</p>
        <Link href="/content-review" className="btn-secondary" style={{ marginTop: '16px', display: 'inline-block' }}>
          Back to Review Queue
        </Link>
      </div>
    );
  }

  return (
    <div>
      {/* Page Header */}
      <div style={{ marginBottom: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
            <span style={{
              padding: '2px 8px',
              background: 'var(--border-color)',
              borderRadius: '4px',
              fontSize: '0.8rem',
              color: 'var(--text-secondary)'
            }}>{contentItem.platform}</span>
            <span className={`badge ${
              contentItem.status === 'Approved' ? 'badge-success' : 
              contentItem.status === 'Exported' ? 'badge-success' :
              contentItem.status === 'Pending Approval' ? 'badge-pending' : 'badge-error'
            }`} style={{
              background: contentItem.status === 'Exported' ? 'hsla(190, 90%, 45%, 0.15)' : undefined,
              color: contentItem.status === 'Exported' ? 'var(--color-secondary)' : undefined
            }}>
              {contentItem.status}
            </span>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Generated: {new Date(contentItem.generated_at).toLocaleString()}
            </span>
          </div>
          <h1 className="text-gradient-ai" style={{ fontSize: '2.5rem', fontFamily: 'var(--font-display)' }}>
            Content Details & Edit
          </h1>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          {(contentItem.status === 'Approved' || contentItem.status === 'Exported') && (
            <button
              onClick={handleExportN8n}
              disabled={exporting}
              className="btn-primary"
              style={{
                background: contentItem.status === 'Exported' ? 'hsla(190, 90%, 45%, 0.2)' : undefined,
                border: contentItem.status === 'Exported' ? '1px solid var(--color-secondary)' : undefined,
                color: contentItem.status === 'Exported' ? 'var(--color-secondary)' : '#fff',
                padding: '8px 16px',
                fontSize: '0.9rem'
              }}
            >
              {exporting ? 'Exporting...' : contentItem.status === 'Exported' ? '🔁 Re-export to n8n' : '📤 Export to n8n'}
            </button>
          )}
          <Link href={`/campaigns/${contentItem.campaign_id}`} className="btn-secondary" style={{ padding: '8px 16px', fontSize: '0.9rem' }}>
            ← Back to Campaign
          </Link>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px' }}>
        
        {/* Left Column: Edit Form */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <h2 style={{ fontSize: '1.4rem' }}>Manual Edits & Copywriter</h2>
          
          <form onSubmit={handleSaveChanges} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '0.9rem' }}>Title / Headline</label>
              <input
                type="text"
                className="input-field"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '0.9rem' }}>Platform</label>
                <select className="input-field" value={platform} onChange={(e) => setPlatform(e.target.value)}>
                  <option value="TikTok">TikTok</option>
                  <option value="Facebook">Facebook</option>
                  <option value="LINE">LINE</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '0.9rem' }}>Campaign ID</label>
                <input
                  type="text"
                  className="input-field"
                  value={contentItem.campaign_id}
                  disabled
                  style={{ opacity: 0.6 }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '0.9rem' }}>Body Content</label>
              <textarea
                rows={12}
                className="input-field"
                style={{ fontFamily: 'monospace', fontSize: '0.95rem', resize: 'vertical', lineHeight: '1.5' }}
                value={bodyContent}
                onChange={(e) => setBodyContent(e.target.value)}
                required
              />
            </div>

            {saveMessage && (
              <div style={{
                padding: '12px',
                borderRadius: '8px',
                background: saveMessage.includes('✨') ? 'hsla(160, 84%, 39%, 0.1)' : 'rgba(255, 0, 0, 0.1)',
                border: `1px solid ${saveMessage.includes('✨') ? 'var(--color-primary)' : 'red'}`,
                color: saveMessage.includes('✨') ? 'hsl(160, 84%, 45%)' : 'red',
                fontSize: '0.9rem'
              }}>
                {saveMessage}
              </div>
            )}

            <button type="submit" className="btn-primary" disabled={saving} style={{ alignSelf: 'flex-start' }}>
              {saving ? 'Saving...' : '💾 Save Changes'}
            </button>
          </form>
        </div>

        {/* Right Column: Visual Brief, Submit Review, Audit Log */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          
          {/* Visual Brief Display */}
          <div className="glass-card">
            <h3 style={{ fontSize: '1.25rem', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              🎨 Visual Brief
            </h3>
            {visualBrief ? (
              <div style={{
                background: 'hsla(230, 25%, 8%, 0.4)',
                padding: '16px',
                borderRadius: '8px',
                border: '1px solid var(--border-color)',
                fontSize: '0.9rem',
                lineHeight: '1.5',
                whiteSpace: 'pre-wrap',
                color: 'var(--text-secondary)'
              }}>
                {visualBrief}
              </div>
            ) : (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                No visual brief found in logs for this platform.
              </p>
            )}
          </div>

          {/* Review Submission Card */}
          <div className="glass-card">
            <h3 style={{ fontSize: '1.25rem', marginBottom: '16px' }}>Submit Review Decision</h3>
            
            <form onSubmit={handleSubmitReview} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem' }}>Review Action</label>
                <select 
                  className="input-field" 
                  value={reviewStatus} 
                  onChange={(e) => setReviewStatus(e.target.value)}
                >
                  <option value="Approved">Approve & Publish</option>
                  <option value="Rejected">Reject & Revision</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem' }}>Reviewer Name</label>
                <input
                  type="text"
                  className="input-field"
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem' }}>Feedback / Comments</label>
                <textarea
                  rows={3}
                  className="input-field"
                  placeholder="Enter changes requested or approval notes..."
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                />
              </div>

              {reviewMessage && (
                <div style={{
                  padding: '12px',
                  borderRadius: '8px',
                  background: reviewMessage.includes('✨') ? 'hsla(160, 84%, 39%, 0.1)' : 'rgba(255, 0, 0, 0.1)',
                  border: `1px solid ${reviewMessage.includes('✨') ? 'var(--color-primary)' : 'red'}`,
                  color: reviewMessage.includes('✨') ? 'hsl(160, 84%, 45%)' : 'red',
                  fontSize: '0.9rem'
                }}>
                  {reviewMessage}
                </div>
              )}

              <button 
                type="submit" 
                className="btn-primary" 
                disabled={submittingReview} 
                style={{ width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center' }}
              >
                {submittingReview ? 'Submitting...' : '✔️ Submit Decision'}
              </button>
            </form>
          </div>

          {/* Approvals Audit Log */}
          <div className="glass-card">
            <h3 style={{ fontSize: '1.2rem', marginBottom: '16px' }}>Approvals Audit History</h3>
            
            {approvals.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No approval logs recorded for this draft.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '300px', overflowY: 'auto' }}>
                {approvals.map((app) => (
                  <div key={app.id} style={{
                    padding: '12px',
                    background: 'hsla(230, 25%, 12%, 0.4)',
                    borderRadius: '8px',
                    borderLeft: `3px solid ${app.status === 'Approved' ? 'var(--color-primary)' : 'red'}`,
                    fontSize: '0.85rem'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span className={`badge ${app.status === 'Approved' ? 'badge-success' : 'badge-error'}`} style={{ fontSize: '0.7rem' }}>
                        {app.status}
                      </span>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                        {new Date(app.reviewed_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p style={{ margin: '4px 0', color: 'var(--text-primary)' }}>{app.reviewer_feedback}</p>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', textAlign: 'right' }}>
                      — {app.reviewed_by}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
