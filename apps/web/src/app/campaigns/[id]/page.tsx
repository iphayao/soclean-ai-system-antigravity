'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { fetchAPI } from '../../../utils/api';
import { Campaign, ContentItem, AgentRun } from '../../../types';

export default function CampaignDetail({ params }: { params: { id: string } }) {
  const campaignId = parseInt(params.id);

  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [contentItems, setContentItems] = useState<ContentItem[]>([]);
  const [agentRuns, setAgentRuns] = useState<AgentRun[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Content generation states
  const [generating, setGenerating] = useState(false);
  const [genMessage, setGenMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  async function loadCampaignData() {
    try {
      const c = await fetchAPI(`campaigns/${campaignId}`);
      setCampaign(c);

      // Fetch related items
      const items: ContentItem[] = await fetchAPI('content-items/');
      setContentItems(items.filter(item => item.campaign_id === campaignId));

      // Fetch campaign runs
      const runs: AgentRun[] = await fetchAPI('agent-runs/');
      setAgentRuns((runs || []).filter(run => run.campaign_id === campaignId));
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to load campaign data.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCampaignData();
  }, [campaignId]);

  async function handleGenerate() {
    setGenerating(true);
    setGenMessage('⚡ Initializing background content generation task... Please wait.');
    setErrorMsg('');

    try {
      const initRes = await fetchAPI(`campaigns/${campaignId}/generate-content`, {
        method: 'POST',
      });
      
      if (!initRes || !initRes.job_id) {
        throw new Error('Failed to retrieve a valid job ID from queue.');
      }
      
      const jobId = initRes.job_id;
      setGenMessage(`⚡ Job queued. Starting status polling...`);
      
      // Start polling status
      const pollInterval = setInterval(async () => {
        try {
          const statusRes = await fetchAPI(`jobs/${jobId}`);
          if (statusRes.status === 'queued') {
            setGenMessage('⚡ Content generation task is queued in the background...');
          } else if (statusRes.status === 'running') {
            setGenMessage('🤖 AI agents are running: planning campaign, copywriting, and auditing compliance rules...');
          } else if (statusRes.status === 'completed') {
            clearInterval(pollInterval);
            setGenMessage('✨ Agent workflow executed successfully! Re-routing drafts created.');
            setGenerating(false);
            await loadCampaignData();
          } else if (statusRes.status === 'failed') {
            clearInterval(pollInterval);
            setErrorMsg(`Generation failed: ${statusRes.error || 'Unknown error occurred in worker.'}`);
            setGenMessage('');
            setGenerating(false);
          }
        } catch (pollErr: any) {
          console.error('Polling error:', pollErr);
        }
      }, 1500);
      
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Error occurred while starting AI workflow.');
      setGenerating(false);
    }
  }

  if (loading) {
    return <div style={{ color: 'var(--text-secondary)' }}>Loading campaign details...</div>;
  }

  if (!campaign) {
    return (
      <div className="glass-card">
        <p style={{ color: 'red' }}>Campaign not found.</p>
        <Link href="/campaigns" className="btn-secondary" style={{ marginTop: '16px', display: 'inline-block' }}>
          Back to Campaigns
        </Link>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px' }}>
      
      {/* Left panel: Info and items */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
          <div>
            <span className={`badge ${
              campaign.status === 'Active' ? 'badge-success' : 'badge-pending'
            }`} style={{ marginBottom: '8px' }}>{campaign.status}</span>
            <h1 className="text-gradient-ai" style={{ fontSize: '2.5rem', marginBottom: '8px', fontFamily: 'var(--font-display)' }}>
              {campaign.name}
            </h1>
            <p style={{ color: 'var(--text-secondary)' }}>{campaign.description}</p>
          </div>
        </div>

        {/* Generate Trigger Card */}
        <div className="glass-card" style={{ marginBottom: '32px', borderColor: 'var(--color-primary-glow)' }}>
          <h3 style={{ fontSize: '1.2rem', marginBottom: '8px' }}>🤖 Agentic AI Content Writer</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '16px' }}>
            Run the compiled LangGraph workflow to autonomously plan, generate, compliance-audit, and revise Thai copy drafts for TikTok, Facebook, and LINE.
          </p>

          {genMessage && (
            <div style={{
              padding: '12px',
              borderRadius: '8px',
              background: 'hsla(160, 84%, 39%, 0.1)',
              border: '1px solid var(--color-primary)',
              color: 'hsl(160, 84%, 45%)',
              marginBottom: '16px',
              fontSize: '0.9rem'
            }}>
              {genMessage}
            </div>
          )}

          {errorMsg && (
            <div style={{
              padding: '12px',
              borderRadius: '8px',
              background: 'rgba(255, 0, 0, 0.1)',
              border: '1px solid red',
              color: 'red',
              marginBottom: '16px',
              fontSize: '0.9rem'
            }}>
              {errorMsg}
            </div>
          )}

          <button 
            className="btn-primary" 
            onClick={handleGenerate} 
            disabled={generating}
            style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            {generating ? 'Processing AI Nodes...' : '⚡ Generate Campaign Copy'}
          </button>
        </div>

        {/* Generated drafts list */}
        <div className="glass-card">
          <h2 style={{ fontSize: '1.3rem', marginBottom: '16px' }}>Generated Content Drafts</h2>
          {contentItems.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No drafts generated for this campaign yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {contentItems.map((item) => (
                <div key={item.id} style={{
                  padding: '16px',
                  background: 'hsla(230, 25%, 8%, 0.3)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '8px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <span style={{
                      padding: '2px 6px',
                      background: 'var(--border-color)',
                      borderRadius: '4px',
                      fontSize: '0.75rem',
                      color: 'var(--text-secondary)',
                      marginRight: '8px'
                    }}>{item.platform}</span>
                    <Link href={`/content/${item.id}`} style={{
                      fontWeight: 600,
                      color: 'var(--text-primary)',
                      textDecoration: 'none',
                      fontSize: '1rem'
                    }}>{item.title}</Link>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span className={`badge ${
                      item.status === 'Approved' ? 'badge-success' : 
                      item.status === 'Pending Approval' ? 'badge-pending' : 'badge-error'
                    }`} style={{ fontSize: '0.75rem' }}>
                      {item.status}
                    </span>
                    <Link href={`/content/${item.id}`} className="btn-secondary" style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
                      View Details
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right panel: Meta and runs */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
        
        {/* Campaign Info */}
        <div className="glass-card">
          <h2 style={{ fontSize: '1.2rem', marginBottom: '16px' }}>Campaign Meta</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.9rem' }}>
            <div>
              <span style={{ color: 'var(--text-muted)', display: 'block' }}>Objective:</span>
              <strong>{campaign.objective}</strong>
            </div>
            {campaign.start_date && (
              <div>
                <span style={{ color: 'var(--text-muted)', display: 'block' }}>Start Date:</span>
                <strong>{new Date(campaign.start_date).toLocaleDateString()}</strong>
              </div>
            )}
            {campaign.end_date && (
              <div>
                <span style={{ color: 'var(--text-muted)', display: 'block' }}>End Date:</span>
                <strong>{new Date(campaign.end_date).toLocaleDateString()}</strong>
              </div>
            )}
          </div>
        </div>

        {/* Campaign Run History */}
        <div className="glass-card">
          <h2 style={{ fontSize: '1.2rem', marginBottom: '16px' }}>Agent Run Logs</h2>
          {agentRuns.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No runs logged for this campaign.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {agentRuns.map((run) => (
                <div key={run.id} style={{
                  padding: '12px',
                  background: 'hsla(230, 25%, 12%, 0.4)',
                  borderRadius: '6px',
                  fontSize: '0.85rem',
                  borderLeft: `3px solid ${run.status === 'Completed' ? 'var(--color-primary)' : 'red'}`
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <strong>Run #{run.id}</strong>
                    <span style={{ color: run.status === 'Completed' ? 'var(--color-primary)' : 'red' }}>{run.status}</span>
                  </div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                    {new Date(run.created_at).toLocaleString()}
                  </div>
                  <Link href="/agent-runs" style={{ display: 'block', marginTop: '6px', color: 'var(--color-secondary)', textDecoration: 'none' }}>
                    View step details →
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
