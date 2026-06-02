'use client';

import { useEffect, useState } from 'react';

interface Campaign {
  id: number;
  brand_id: number;
  name: string;
  description: string;
  objective: string;
  start_date: string;
  end_date: string;
  status: string;
}

export default function Campaigns() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [brandId, setBrandId] = useState<number | null>(null);

  // Form fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [objective, setObjective] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [status, setStatus] = useState('Draft');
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

        const campaignRes = await fetch('/api/campaigns/');
        if (campaignRes.ok) {
          setCampaigns(await campaignRes.json());
        }
      } catch (err) {
        console.error('Failed to load campaigns:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!brandId) {
      setErrorMsg('No brand context loaded.');
      return;
    }
    setErrorMsg('');

    try {
      const res = await fetch('/api/campaigns/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brand_id: brandId,
          name,
          description,
          objective,
          start_date: startDate || null,
          end_date: endDate || null,
          status
        })
      });

      if (res.ok) {
        const newCampaign = await res.json();
        setCampaigns([newCampaign, ...campaigns]);
        setName('');
        setDescription('');
        setObjective('');
        setStartDate('');
        setEndDate('');
        setStatus('Draft');
      } else {
        const errorData = await res.json();
        setErrorMsg(errorData.detail || 'Could not save campaign.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error occurred.');
    }
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '32px' }}>
      
      {/* Campaigns Listing */}
      <div>
        <div style={{ marginBottom: '32px' }}>
          <h1 className="text-gradient-ai" style={{ fontSize: '2.5rem', marginBottom: '8px', fontFamily: 'var(--font-display)' }}>
            📢 Marketing Campaigns
          </h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Monitor and execute marketing campaigns driving automated content generation.
          </p>
        </div>

        {loading ? (
          <div style={{ color: 'var(--text-secondary)' }}>Loading campaigns...</div>
        ) : campaigns.length === 0 ? (
          <div className="glass-card">
            <p style={{ color: 'var(--text-secondary)', textAlign: 'center' }}>No campaigns found.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {campaigns.map((c) => (
              <div key={c.id} className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <h3 style={{ fontSize: '1.2rem' }}>{c.name}</h3>
                  <span className={`badge ${
                    c.status === 'Active' ? 'badge-success' : 
                    c.status === 'Draft' ? 'badge-pending' : 'badge-error'
                  }`}>{c.status}</span>
                </div>
                
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{c.description}</p>
                
                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '12px', marginTop: '4px', display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  <span>Objective: <strong style={{ color: 'var(--text-secondary)' }}>{c.objective}</strong></span>
                  {c.start_date && (
                    <span>Timeline: {new Date(c.start_date).toLocaleDateString()} - {c.end_date ? new Date(c.end_date).toLocaleDateString() : 'Ongoing'}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Creation form */}
      <div>
        <div className="glass-card" style={{ position: 'sticky', top: '100px' }}>
          <h2 style={{ fontSize: '1.4rem', marginBottom: '20px' }}>Launch New Campaign</h2>
          
          <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.9rem' }}>Campaign Name</label>
              <input 
                type="text" 
                className="input-field" 
                value={name} 
                onChange={(e) => setName(e.target.value)} 
                required
                placeholder="e.g. Zero-Waste Clean Room"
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
                placeholder="Details of the product or values to highlight..."
              />
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.9rem' }}>Objective</label>
              <input 
                type="text" 
                className="input-field" 
                value={objective} 
                onChange={(e) => setObjective(e.target.value)} 
                required
                placeholder="e.g. Grow followers, sales conversion"
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.9rem' }}>Start Date</label>
                <input 
                  type="date" 
                  className="input-field" 
                  value={startDate} 
                  onChange={(e) => setStartDate(e.target.value)} 
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.9rem' }}>End Date</label>
                <input 
                  type="date" 
                  className="input-field" 
                  value={endDate} 
                  onChange={(e) => setEndDate(e.target.value)} 
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.9rem' }}>Status</label>
              <select className="input-field" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="Draft">Draft</option>
                <option value="Active">Active</option>
                <option value="Completed">Completed</option>
              </select>
            </div>

            {errorMsg && (
              <div style={{ color: 'red', fontSize: '0.85rem' }}>{errorMsg}</div>
            )}

            <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: '12px' }}>
              Launch Campaign
            </button>
          </form>
        </div>
      </div>

    </div>
  );
}
