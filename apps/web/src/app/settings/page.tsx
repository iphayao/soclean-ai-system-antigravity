'use client';

import { useEffect, useState } from 'react';
import { getApiBaseUrl, fetchAPI } from '../../utils/api';

export default function Settings() {
  const [apiUrl, setApiUrl] = useState('');
  const [envUrl, setEnvUrl] = useState('');
  const [saveMsg, setSaveMsg] = useState('');
  
  // Connectivity Test State
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; msg: string } | null>(null);

  useEffect(() => {
    // Load current configured URL
    setApiUrl(getApiBaseUrl());
    
    // Read fallback environment URL safely
    const fallback = process.env.NEXT_PUBLIC_API_BASE_URL || '';
    setEnvUrl(fallback);
  }, []);

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaveMsg('');
    setTestResult(null);

    const trimmed = apiUrl.trim();
    if (trimmed) {
      localStorage.setItem('NEXT_PUBLIC_API_BASE_URL', trimmed);
      setSaveMsg('✨ API base URL override saved to local browser storage.');
    } else {
      localStorage.removeItem('NEXT_PUBLIC_API_BASE_URL');
      setApiUrl(envUrl);
      setSaveMsg('🧹 Removed local override. Falling back to project environment variables.');
    }
  }

  function handleClear() {
    localStorage.removeItem('NEXT_PUBLIC_API_BASE_URL');
    setApiUrl(envUrl);
    setSaveMsg('🧹 Local override cleared. Fallback values restored.');
    setTestResult(null);
  }

  async function handleTestConnection() {
    setTesting(true);
    setTestResult(null);
    try {
      // Fetch /health endpoint
      const res = await fetchAPI('health');
      if (res && res.status === 'healthy') {
        setTestResult({
          success: true,
          msg: `✔️ Success! Backend is online and reports health as: "${res.project}"`
        });
      } else {
        setTestResult({
          success: false,
          msg: '❌ Backend reachable, but returned unexpected health response.'
        });
      }
    } catch (err: any) {
      console.error(err);
      setTestResult({
        success: false,
        msg: `❌ Connection failed: ${err.message || 'Check endpoint configuration and ensure CORS is enabled.'}`
      });
    } finally {
      setTesting(false);
    }
  }

  return (
    <div style={{ maxWidth: '700px' }}>
      {/* Page Header */}
      <div style={{ marginBottom: '32px' }}>
        <h1 className="text-gradient-ai" style={{ fontSize: '2.5rem', marginBottom: '8px', fontFamily: 'var(--font-display)' }}>
          ⚙️ Connection Settings
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Configure connection settings for the API gateway and manage client options.
        </p>
      </div>

      <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <h2 style={{ fontSize: '1.3rem' }}>API Endpoint Configuration</h2>
        
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '0.9rem' }}>
              Target API Base URL
            </label>
            <input
              type="url"
              className="input-field"
              placeholder="e.g. http://localhost:8000"
              value={apiUrl}
              onChange={(e) => setApiUrl(e.target.value)}
            />
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginTop: '6px' }}>
              Default environment config: <code style={{ color: 'var(--text-secondary)' }}>{envUrl || 'None (using relative proxy /api)'}</code>
            </span>
          </div>

          {saveMsg && (
            <div style={{
              padding: '12px',
              borderRadius: '8px',
              background: 'hsla(160, 84%, 39%, 0.1)',
              border: '1px solid var(--color-primary)',
              color: 'hsl(160, 84%, 45%)',
              fontSize: '0.9rem'
            }}>
              {saveMsg}
            </div>
          )}

          <div style={{ display: 'flex', gap: '16px' }}>
            <button type="submit" className="btn-primary">
              Save Override
            </button>
            <button type="button" className="btn-secondary" onClick={handleClear}>
              Reset to Default
            </button>
          </div>
        </form>

        {/* Diagnostic Tool */}
        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '24px', marginTop: '8px' }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '8px' }}>Connectivity Diagnostics</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '16px' }}>
            Ping the backend service health route to ensure your API configurations resolve correctly.
          </p>

          <button 
            type="button" 
            className="btn-secondary" 
            onClick={handleTestConnection}
            disabled={testing}
          >
            {testing ? 'Testing connection...' : '⚡ Test Connection'}
          </button>

          {testResult && (
            <div style={{
              marginTop: '16px',
              padding: '12px',
              borderRadius: '8px',
              background: testResult.success ? 'hsla(160, 84%, 39%, 0.1)' : 'rgba(255, 0, 0, 0.1)',
              border: `1px solid ${testResult.success ? 'var(--color-primary)' : 'red'}`,
              color: testResult.success ? 'hsl(160, 84%, 45%)' : 'red',
              fontSize: '0.9rem',
              fontWeight: '500'
            }}>
              {testResult.msg}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
