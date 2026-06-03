'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { fetchAPI } from '../../utils/api';
import { AgentRun, AgentRunStep, Campaign } from '../../types';

export default function AgentRuns() {
  const [runs, setRuns] = useState<AgentRun[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedRun, setSelectedRun] = useState<AgentRun | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedSteps, setExpandedSteps] = useState<Record<number, boolean>>({});

  async function loadData() {
    try {
      const [allRuns, allCampaigns] = await Promise.all([
        fetchAPI('agent-runs/'),
        fetchAPI('campaigns/')
      ]);

      // Sort runs by created_at descending (latest runs first)
      const sortedRuns = (allRuns || []).sort(
        (a: AgentRun, b: AgentRun) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );

      setRuns(sortedRuns);
      setCampaigns(allCampaigns || []);

      if (sortedRuns.length > 0) {
        setSelectedRun(sortedRuns[0]);
      }
    } catch (err) {
      console.error('Failed to load agent runs:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const getCampaignName = (campaignId: number) => {
    const campaign = campaigns.find(c => c.id === campaignId);
    return campaign ? campaign.name : `Campaign #${campaignId}`;
  };

  const toggleStep = (stepId: number) => {
    setExpandedSteps(prev => ({
      ...prev,
      [stepId]: !prev[stepId]
    }));
  };

  // Helper to safely format JSON
  const formatJSON = (jsonStr?: string) => {
    if (!jsonStr) return 'No data';
    try {
      const parsed = JSON.parse(jsonStr);
      return JSON.stringify(parsed, null, 2);
    } catch (e) {
      return jsonStr;
    }
  };

  // Calculate total tokens for a run
  const calculateTotalTokens = (run: AgentRun) => {
    if (!run.llm_logs || run.llm_logs.length === 0) return 0;
    return run.llm_logs.reduce((sum, log) => sum + log.total_tokens, 0);
  };

  return (
    <div>
      {/* Page Header */}
      <div style={{ marginBottom: '32px' }}>
        <h1 className="text-gradient-ai" style={{ fontSize: '2.5rem', marginBottom: '8px', fontFamily: 'var(--font-display)' }}>
          🤖 Agent Workflow Run Telemetry
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Inspect step-by-step executions of the LangGraph AI content generator. View node inputs, outputs, and token usage log.
        </p>
      </div>

      {loading ? (
        <div style={{ color: 'var(--text-secondary)' }}>Loading telemetry logs...</div>
      ) : runs.length === 0 ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '48px' }}>
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>⚙️</div>
          <h3>No Agent Runs Found</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '8px' }}>
            Launch a campaign content generation workflow to populate telemetry step logs.
          </p>
          <Link href="/campaigns" className="btn-primary" style={{ marginTop: '16px', display: 'inline-block' }}>
            Go to Campaigns
          </Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2.2fr', gap: '32px' }}>
          
          {/* Left panel: Run Logs List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h2 style={{ fontSize: '1.25rem' }}>Workflow Runs</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '70vh', overflowY: 'auto', paddingRight: '8px' }}>
              {runs.map((run) => {
                const isActive = selectedRun?.id === run.id;
                const totalTokens = calculateTotalTokens(run);
                return (
                  <div
                    key={run.id}
                    onClick={() => {
                      setSelectedRun(run);
                      setExpandedSteps({});
                    }}
                    className="glass-card"
                    style={{
                      padding: '16px',
                      cursor: 'pointer',
                      borderColor: isActive ? 'var(--color-primary)' : 'var(--border-color)',
                      background: isActive ? 'hsla(230, 25%, 16%, 0.6)' : 'var(--bg-card)'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <strong style={{ fontSize: '1.05rem', color: isActive ? 'var(--color-primary)' : 'var(--text-primary)' }}>
                        Run #{run.id}
                      </strong>
                      <span className={`badge ${
                        run.status === 'Completed' ? 'badge-success' : 
                        run.status === 'Running' ? 'badge-pending' : 'badge-error'
                      }`} style={{ fontSize: '0.7rem' }}>
                        {run.status}
                      </span>
                    </div>

                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                      {getCampaignName(run.campaign_id)}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      <span>{new Date(run.created_at).toLocaleString()}</span>
                      {totalTokens > 0 && (
                        <span style={{ color: 'var(--color-secondary)' }}>⚡ {totalTokens.toLocaleString()} tokens</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right panel: Active Run Steps Inspector */}
          {selectedRun ? (
            <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              
              {/* Selected Run Title */}
              <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '16px' }}>
                <span className={`badge ${
                  selectedRun.status === 'Completed' ? 'badge-success' : 
                  selectedRun.status === 'Running' ? 'badge-pending' : 'badge-error'
                }`} style={{ marginBottom: '8px' }}>
                  {selectedRun.status}
                </span>
                <h2 style={{ fontSize: '1.5rem', marginBottom: '4px' }}>Run #{selectedRun.id} Detailed Telemetry</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  Campaign: <strong>{getCampaignName(selectedRun.campaign_id)}</strong> | Date: {new Date(selectedRun.created_at).toLocaleString()}
                </p>
              </div>

              {/* LLM usage breakdown */}
              {selectedRun.llm_logs && selectedRun.llm_logs.length > 0 && (
                <div style={{
                  background: 'hsla(190, 90%, 45%, 0.05)',
                  border: '1px solid hsla(190, 90%, 45%, 0.25)',
                  padding: '16px',
                  borderRadius: '8px',
                  fontSize: '0.9rem'
                }}>
                  <strong style={{ color: 'var(--color-secondary)', display: 'block', marginBottom: '8px' }}>
                    💡 LLM Model Usage Logs
                  </strong>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
                    {selectedRun.llm_logs.map((log) => (
                      <div key={log.id} style={{
                        background: 'hsla(230, 25%, 8%, 0.4)',
                        padding: '8px 12px',
                        borderRadius: '6px',
                        border: '1px solid var(--border-color)',
                        flexGrow: 1
                      }}>
                        <div style={{ fontWeight: '600', color: 'var(--text-primary)', marginBottom: '4px' }}>
                          {log.model_name}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          Prompt: {log.prompt_tokens} | Completion: {log.completion_tokens} | Total: {log.total_tokens}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Steps Timeline List */}
              <div>
                <h3 style={{ fontSize: '1.2rem', marginBottom: '16px' }}>Execution Node Checklist</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {(!selectedRun.steps || selectedRun.steps.length === 0) ? (
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No steps recorded for this run.</p>
                  ) : (
                    selectedRun.steps
                      .sort((a, b) => a.id - b.id) // Sort chronological
                      .map((step, idx) => {
                        const isExpanded = !!expandedSteps[step.id];
                        return (
                          <div
                            key={step.id}
                            style={{
                              border: '1px solid var(--border-color)',
                              borderRadius: '8px',
                              overflow: 'hidden',
                              background: 'hsla(230, 25%, 8%, 0.25)'
                            }}
                          >
                            {/* Step Header Accordion Toggle */}
                            <div
                              onClick={() => toggleStep(step.id)}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '12px 16px',
                                cursor: 'pointer',
                                background: 'hsla(230, 25%, 12%, 0.5)',
                                userSelect: 'none'
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <span style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  width: '24px',
                                  height: '24px',
                                  borderRadius: '50%',
                                  background: step.status === 'Completed' ? 'var(--color-primary-glow)' : 'rgba(255,0,0,0.1)',
                                  color: step.status === 'Completed' ? 'var(--color-primary)' : 'red',
                                  fontSize: '0.8rem',
                                  fontWeight: 'bold'
                                }}>
                                  {idx + 1}
                                </span>
                                <strong style={{ fontSize: '0.95rem', fontFamily: 'monospace' }}>
                                  {step.node_name}
                                </strong>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <span className={`badge ${step.status === 'Completed' ? 'badge-success' : 'badge-error'}`} style={{ fontSize: '0.65rem' }}>
                                  {step.status}
                                </span>
                                <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                                  {isExpanded ? '▲' : '▼'}
                                </span>
                              </div>
                            </div>

                            {/* Step Details Panels */}
                            {isExpanded && (
                              <div style={{
                                padding: '16px',
                                borderTop: '1px solid var(--border-color)',
                                background: 'hsla(230, 25%, 6%, 0.75)',
                                display: 'grid',
                                gridTemplateColumns: '1fr 1fr',
                                gap: '16px'
                              }}>
                                {/* Inputs */}
                                <div>
                                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px', fontWeight: 'bold' }}>
                                    📥 Input State
                                  </span>
                                  <pre style={{
                                    fontSize: '0.75rem',
                                    color: 'var(--text-secondary)',
                                    background: 'hsla(230, 25%, 8%, 0.8)',
                                    border: '1px solid var(--border-color)',
                                    borderRadius: '6px',
                                    padding: '12px',
                                    overflowX: 'auto',
                                    maxHeight: '300px',
                                    whiteSpace: 'pre-wrap'
                                  }}>{formatJSON(step.inputs)}</pre>
                                </div>

                                {/* Outputs */}
                                <div>
                                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px', fontWeight: 'bold' }}>
                                    📤 Output Mutations
                                  </span>
                                  <pre style={{
                                    fontSize: '0.75rem',
                                    color: 'var(--text-secondary)',
                                    background: 'hsla(230, 25%, 8%, 0.8)',
                                    border: '1px solid var(--border-color)',
                                    borderRadius: '6px',
                                    padding: '12px',
                                    overflowX: 'auto',
                                    maxHeight: '300px',
                                    whiteSpace: 'pre-wrap'
                                  }}>{formatJSON(step.outputs)}</pre>
                                </div>
                              </div>
                            )}

                          </div>
                        );
                      })
                  )}
                </div>
              </div>

            </div>
          ) : (
            <div className="glass-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '300px' }}>
              <p style={{ color: 'var(--text-muted)' }}>Select a workflow run to view details.</p>
            </div>
          )}

        </div>
      )}
    </div>
  );
}
