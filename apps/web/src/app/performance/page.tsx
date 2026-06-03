'use client';

import { useEffect, useState } from 'react';
import { PerformanceMetric } from '../../types';
import { getApiBaseUrl } from '../../utils/api';

const INITIAL_METRICS: PerformanceMetric[] = [
  { id: 1, campaign_id: 1, platform: 'TikTok', views: 24500, clicks: 1820, conversions: 124, spend: 350.00, date: '2026-06-01' },
  { id: 2, campaign_id: 1, platform: 'Facebook', views: 18900, clicks: 920, conversions: 58, spend: 200.00, date: '2026-06-01' },
  { id: 3, campaign_id: 1, platform: 'LINE', views: 12000, clicks: 1450, conversions: 92, spend: 120.00, date: '2026-06-02' },
  { id: 4, campaign_id: 2, platform: 'TikTok', views: 42000, clicks: 3100, conversions: 210, spend: 500.00, date: '2026-06-02' },
  { id: 5, campaign_id: 2, platform: 'Facebook', views: 15400, clicks: 640, conversions: 38, spend: 150.00, date: '2026-06-03' }
];

export default function Performance() {
  const [metrics, setMetrics] = useState<PerformanceMetric[]>([]);
  const [csvText, setCsvText] = useState('');
  const [selectedPlatform, setSelectedPlatform] = useState('All');
  const [importMessage, setImportMessage] = useState('');
  const [importError, setImportError] = useState('');
  const [uploading, setUploading] = useState(false);

  // Load from local storage or fall back to initial metrics
  useEffect(() => {
    const saved = localStorage.getItem('soclean_performance_metrics');
    if (saved) {
      try {
        setMetrics(JSON.parse(saved));
      } catch (e) {
        setMetrics(INITIAL_METRICS);
      }
    } else {
      setMetrics(INITIAL_METRICS);
      localStorage.setItem('soclean_performance_metrics', JSON.stringify(INITIAL_METRICS));
    }
  }, []);

  function saveMetrics(newMetrics: PerformanceMetric[]) {
    setMetrics(newMetrics);
    localStorage.setItem('soclean_performance_metrics', JSON.stringify(newMetrics));
  }

  // Parse CSV helper for client-side syncing
  function parseCSV(text: string) {
    const lines = text.split('\n').map(line => line.trim()).filter(Boolean);
    if (lines.length < 2) {
      throw new Error('CSV must contain a header row and at least one data row.');
    }

    const headers = lines[0].toLowerCase().split(',').map(h => h.trim());
    
    // Check required columns
    const required = ['campaign_id', 'platform', 'views', 'clicks', 'spend'];
    const missing = required.filter(col => !headers.includes(col));
    if (missing.length > 0) {
      throw new Error(`Missing columns: ${missing.join(', ')}`);
    }

    const parsed: PerformanceMetric[] = [];
    let idCounter = Date.now();

    for (let i = 1; i < lines.length; i++) {
      const parts = lines[i].split(',').map(p => p.trim());
      if (parts.length !== headers.length) {
        throw new Error(`Row ${i + 1} does not match column count of header.`);
      }

      // Map values
      const row: any = {};
      headers.forEach((header, index) => {
        row[header] = parts[index];
      });

      const campaign_id = parseInt(row.campaign_id);
      const views = parseInt(row.views);
      const clicks = parseInt(row.clicks);
      const spend = parseFloat(row.spend);

      // Support conversions if present in CSV, else orders/add_to_cart
      let conversions = 0;
      if (row.conversions) {
        conversions = parseInt(row.conversions);
      } else if (row.orders) {
        conversions = parseInt(row.orders);
      } else if (row.revenue) {
        conversions = Math.ceil(parseFloat(row.revenue) / 50.0); // estimate conversions
      }

      if (isNaN(campaign_id) || isNaN(views) || isNaN(clicks) || isNaN(spend)) {
        throw new Error(`Invalid numeric data on row ${i + 1}.`);
      }

      parsed.push({
        id: idCounter++,
        campaign_id,
        platform: row.platform,
        views,
        clicks,
        conversions,
        spend,
        date: row.date || new Date().toISOString().split('T')[0]
      });
    }

    return parsed;
  }

  // Upload CSV Helper
  async function uploadCSV(csvContent: string | Blob, fileName: string = 'import.csv') {
    setUploading(true);
    setImportError('');
    setImportMessage('');
    
    try {
      const blob = typeof csvContent === 'string' 
        ? new Blob([csvContent], { type: 'text/csv' }) 
        : csvContent;
        
      const formData = new FormData();
      formData.append('file', blob, fileName);
      
      const baseUrl = getApiBaseUrl();
      const url = baseUrl ? `${baseUrl}/analytics/import-csv` : `/api/analytics/import-csv`;
      
      const response = await fetch(url, {
        method: 'POST',
        body: formData
      });
      
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || 'CSV upload failed');
      }
      
      setImportMessage(`✨ ${data.message}`);
      setCsvText('');
    } catch (err: any) {
      console.error(err);
      setImportError(err.message || 'Error occurred during CSV upload');
      throw err;
    } finally {
      setUploading(false);
    }
  }

  // Handle CSV Import Submit
  async function handleImport(e: React.FormEvent) {
    e.preventDefault();
    try {
      await uploadCSV(csvText, 'pasted_metrics.csv');
      try {
        const parsed = parseCSV(csvText);
        const updated = [...parsed, ...metrics];
        saveMetrics(updated);
      } catch (err) {
        // ignore client-side parsing error if DB update succeeded
      }
    } catch (err) {}
  }

  // Handle File upload
  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target?.result as string;
      try {
        await uploadCSV(file, file.name);
        try {
          const parsed = parseCSV(text);
          const updated = [...parsed, ...metrics];
          saveMetrics(updated);
        } catch (err) {}
      } catch (err) {}
    };
    reader.readAsText(file);
  }

  // Reset metrics to default mock data
  function handleReset() {
    if (window.confirm('Reset performance analytics to default data?')) {
      saveMetrics(INITIAL_METRICS);
      setImportMessage('Reset to initial metrics dataset.');
      setImportError('');
    }
  }

  // Statistics calculation
  const filteredMetrics = selectedPlatform === 'All'
    ? metrics
    : metrics.filter(m => m.platform.toLowerCase() === selectedPlatform.toLowerCase());

  const totalViews = filteredMetrics.reduce((sum, m) => sum + m.views, 0);
  const totalClicks = filteredMetrics.reduce((sum, m) => sum + m.clicks, 0);
  const totalConversions = filteredMetrics.reduce((sum, m) => sum + m.conversions, 0);
  const totalSpend = filteredMetrics.reduce((sum, m) => sum + m.spend, 0);

  const ctr = totalViews > 0 ? (totalClicks / totalViews) * 100 : 0;
  const convRate = totalClicks > 0 ? (totalConversions / totalClicks) * 100 : 0;
  const cpc = totalClicks > 0 ? totalSpend / totalClicks : 0;

  // Platform aggregations for SVG charts
  const platforms = ['TikTok', 'Facebook', 'LINE'];
  const platformSummary = platforms.map(p => {
    const platformRows = metrics.filter(m => m.platform.toLowerCase() === p.toLowerCase());
    return {
      name: p,
      views: platformRows.reduce((sum, m) => sum + m.views, 0),
      clicks: platformRows.reduce((sum, m) => sum + m.clicks, 0),
      conversions: platformRows.reduce((sum, m) => sum + m.conversions, 0),
      spend: platformRows.reduce((sum, m) => sum + m.spend, 0)
    };
  });

  const maxViews = Math.max(...platformSummary.map(ps => ps.views), 1);
  const maxConversions = Math.max(...platformSummary.map(ps => ps.conversions), 1);

  return (
    <div>
      {/* Page Header */}
      <div style={{ marginBottom: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="text-gradient-ai" style={{ fontSize: '2.5rem', marginBottom: '8px', fontFamily: 'var(--font-display)' }}>
            📈 Performance Analytics
          </h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Import marketing campaign metrics (views, clicks, conversion) and monitor platform efficiency.
          </p>
        </div>
        <button className="btn-secondary" onClick={handleReset} style={{ borderColor: 'rgba(255,0,0,0.3)', color: 'red' }}>
          Reset Data
        </button>
      </div>

      {/* Overview Stats */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '24px',
        marginBottom: '40px'
      }}>
        <div className="glass-card">
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', textTransform: 'uppercase', marginBottom: '4px' }}>Impressions / Views</h3>
          <p style={{ fontSize: '1.8rem', fontWeight: 'bold' }}>{totalViews.toLocaleString()}</p>
        </div>

        <div className="glass-card">
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', textTransform: 'uppercase', marginBottom: '4px' }}>Ad Click-Through (CTR)</h3>
          <p style={{ fontSize: '1.8rem', fontWeight: 'bold', color: 'var(--color-secondary)' }}>{ctr.toFixed(2)}%</p>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{totalClicks.toLocaleString()} total clicks</span>
        </div>

        <div className="glass-card">
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', textTransform: 'uppercase', marginBottom: '4px' }}>Conversions</h3>
          <p style={{ fontSize: '1.8rem', fontWeight: 'bold', color: 'var(--color-primary)' }}>{totalConversions.toLocaleString()}</p>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{convRate.toFixed(2)}% conv. rate</span>
        </div>

        <div className="glass-card">
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', textTransform: 'uppercase', marginBottom: '4px' }}>Total Spend</h3>
          <p style={{ fontSize: '1.8rem', fontWeight: 'bold' }}>${totalSpend.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Avg CPC: ${cpc.toFixed(2)}</span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px', marginBottom: '40px' }}>
        
        {/* Charts & Table */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          
          {/* Custom SVG Charts */}
          <div className="glass-card">
            <h2 style={{ fontSize: '1.3rem', marginBottom: '24px' }}>Platform Distribution (Views & Conversions)</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {platformSummary.map((ps) => {
                const viewsPct = (ps.views / maxViews) * 100;
                const convPct = (ps.conversions / maxConversions) * 100;
                return (
                  <div key={ps.name} style={{ display: 'grid', gridTemplateColumns: '100px 1fr', alignItems: 'center', gap: '16px' }}>
                    <strong style={{ fontSize: '0.95rem' }}>{ps.name}</strong>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {/* Views Bar */}
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '2px' }}>
                          <span>Views</span>
                          <span>{ps.views.toLocaleString()}</span>
                        </div>
                        <div style={{ height: '8px', background: 'hsla(230, 20%, 20%, 0.8)', borderRadius: '4px', overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${viewsPct}%`, background: 'var(--color-secondary)', borderRadius: '4px' }}></div>
                        </div>
                      </div>

                      {/* Conversions Bar */}
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '2px' }}>
                          <span>Conversions</span>
                          <span>{ps.conversions.toLocaleString()} (${ps.spend.toFixed(0)} spent)</span>
                        </div>
                        <div style={{ height: '8px', background: 'hsla(230, 20%, 20%, 0.8)', borderRadius: '4px', overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${convPct}%`, background: 'var(--color-primary)', borderRadius: '4px' }}></div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Table Breakdown */}
          <div className="glass-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
              <h2 style={{ fontSize: '1.25rem' }}>Metrics Ledger</h2>
              {/* Filter */}
              <div style={{ display: 'flex', gap: '6px' }}>
                {['All', 'TikTok', 'Facebook', 'LINE'].map((platform) => (
                  <button
                    key={platform}
                    onClick={() => setSelectedPlatform(platform)}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '6px',
                      border: selectedPlatform === platform ? '1px solid var(--color-primary)' : '1px solid var(--border-color)',
                      background: selectedPlatform === platform ? 'var(--color-primary-glow)' : 'transparent',
                      color: selectedPlatform === platform ? '#fff' : 'var(--text-secondary)',
                      cursor: 'pointer',
                      fontSize: '0.8rem'
                    }}
                  >
                    {platform}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                    <th style={{ padding: '12px' }}>Campaign ID</th>
                    <th style={{ padding: '12px' }}>Platform</th>
                    <th style={{ padding: '12px' }}>Views</th>
                    <th style={{ padding: '12px' }}>Clicks</th>
                    <th style={{ padding: '12px' }}>Conversions</th>
                    <th style={{ padding: '12px' }}>Spend ($)</th>
                    <th style={{ padding: '12px' }}>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMetrics.map((m) => (
                    <tr key={m.id} style={{ borderBottom: '1px solid hsla(230, 25%, 20%, 0.3)' }}>
                      <td style={{ padding: '12px' }}>#{m.campaign_id}</td>
                      <td style={{ padding: '12px' }}>
                        <span style={{
                          padding: '2px 8px',
                          background: 'hsla(230, 20%, 20%, 0.5)',
                          borderRadius: '4px',
                          fontSize: '0.8rem'
                        }}>{m.platform}</span>
                      </td>
                      <td style={{ padding: '12px' }}>{m.views.toLocaleString()}</td>
                      <td style={{ padding: '12px' }}>{m.clicks.toLocaleString()}</td>
                      <td style={{ padding: '12px' }}>{m.conversions.toLocaleString()}</td>
                      <td style={{ padding: '12px' }}>${m.spend.toFixed(2)}</td>
                      <td style={{ padding: '12px', color: 'var(--text-muted)' }}>{m.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* Import CSV Panel */}
        <div>
          <div className="glass-card" style={{ position: 'sticky', top: '100px' }}>
            <h2 style={{ fontSize: '1.3rem', marginBottom: '16px' }}>Import Performance CSV</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '20px' }}>
              Import external advertising dashboard sheets. Pasted inputs are validated and updated on the fly.
            </p>

            <form onSubmit={handleImport} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* File Uploader */}
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Upload CSV File
                </label>
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileUpload}
                  style={{
                    fontSize: '0.85rem',
                    color: 'var(--text-secondary)',
                    width: '100%'
                  }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '8px 0' }}>
                <div style={{ flexGrow: 1, height: '1px', background: 'var(--border-color)' }}></div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>or paste csv</span>
                <div style={{ flexGrow: 1, height: '1px', background: 'var(--border-color)' }}></div>
              </div>

              {/* Text Paste */}
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Pasted CSV String
                </label>
                <textarea
                  rows={6}
                  className="input-field"
                  placeholder="campaign_id,platform,views,clicks,conversions,spend,date&#10;1,TikTok,15000,600,42,120.00,2026-06-04"
                  style={{ fontFamily: 'monospace', fontSize: '0.8rem', resize: 'vertical' }}
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                />
              </div>

              {importMessage && (
                <div style={{
                  padding: '10px',
                  borderRadius: '6px',
                  background: 'hsla(160, 84%, 39%, 0.1)',
                  border: '1px solid var(--color-primary)',
                  color: 'hsl(160, 84%, 45%)',
                  fontSize: '0.85rem'
                }}>
                  {importMessage}
                </div>
              )}

              {importError && (
                <div style={{
                  padding: '10px',
                  borderRadius: '6px',
                  background: 'rgba(255,0,0,0.1)',
                  border: '1px solid red',
                  color: 'red',
                  fontSize: '0.85rem'
                }}>
                  ⚠️ {importError}
                </div>
              )}

              <button type="submit" className="btn-primary" disabled={!csvText.trim()} style={{ width: '100%' }}>
                📥 Import Parsed Rows
              </button>
            </form>

            <div style={{ marginTop: '24px', background: 'hsla(230, 25%, 8%, 0.3)', padding: '12px', borderRadius: '8px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              <strong>Expected Header Structure:</strong>
              <code style={{ display: 'block', marginTop: '4px', color: 'var(--text-secondary)' }}>
                campaign_id,platform,views,clicks,conversions,spend,date
              </code>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
