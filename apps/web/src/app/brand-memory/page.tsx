'use client';

import { useEffect, useState } from 'react';

interface Brand {
  id: number;
  name: string;
  tone_of_voice: string;
  target_audience: string;
  core_values: string[];
  brand_guidelines: string;
}

export default function BrandMemory() {
  const [brand, setBrand] = useState<Brand | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  // Editable fields
  const [name, setName] = useState('');
  const [toneOfVoice, setToneOfVoice] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [coreValues, setCoreValues] = useState('');
  const [guidelines, setGuidelines] = useState('');

  useEffect(() => {
    async function loadBrand() {
      try {
        const res = await fetch('/api/brands/');
        if (res.ok) {
          const list = await res.json();
          if (list.length > 0) {
            const b = list[0];
            setBrand(b);
            setName(b.name);
            setToneOfVoice(b.tone_of_voice);
            setTargetAudience(b.target_audience);
            setCoreValues(b.core_values.join(', '));
            setGuidelines(b.brand_guidelines || '');
          }
        }
      } catch (err) {
        console.error('Failed to load brand memory:', err);
      } finally {
        setLoading(false);
      }
    }
    loadBrand();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!brand) return;

    setSaving(true);
    setMessage('');
    try {
      const res = await fetch(`/api/brands/${brand.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          tone_of_voice: toneOfVoice,
          target_audience: targetAudience,
          core_values: coreValues.split(',').map(v => v.trim()).filter(Boolean),
          brand_guidelines: guidelines
        })
      });

      if (res.ok) {
        setMessage('✨ Brand memory updated successfully!');
      } else {
        setMessage('❌ Error: Failed to save changes.');
      }
    } catch (err) {
      console.error(err);
      setMessage('❌ Connection failure: Could not reach API backend.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ maxWidth: '800px' }}>
      <div style={{ marginBottom: '32px' }}>
        <h1 className="text-gradient-ai" style={{ fontSize: '2.5rem', marginBottom: '8px', fontFamily: 'var(--font-display)' }}>
          🧠 Brand Memory
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Review and tweak the core guidelines, brand values, tone of voice, and guidelines that direct the content generation agents.
        </p>
      </div>

      {loading ? (
        <div style={{ color: 'var(--text-secondary)' }}>Loading Brand Identity...</div>
      ) : !brand ? (
        <div className="glass-card">
          <p>No brand found. Please run seed script or populate db.</p>
        </div>
      ) : (
        <form onSubmit={handleSave} className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '0.95rem' }}>Brand Name</label>
            <input 
              type="text" 
              className="input-field" 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
              required
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '0.95rem' }}>Tone of Voice</label>
            <textarea 
              rows={3} 
              className="input-field" 
              value={toneOfVoice} 
              onChange={(e) => setToneOfVoice(e.target.value)}
              required
              style={{ resize: 'vertical' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '0.95rem' }}>Target Audience</label>
            <textarea 
              rows={3} 
              className="input-field" 
              value={targetAudience} 
              onChange={(e) => setTargetAudience(e.target.value)}
              required
              style={{ resize: 'vertical' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '0.95rem' }}>Core Values (comma separated)</label>
            <input 
              type="text" 
              className="input-field" 
              value={coreValues} 
              onChange={(e) => setCoreValues(e.target.value)}
              required
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '0.95rem' }}>Brand Guidelines / Rules</label>
            <textarea 
              rows={6} 
              className="input-field" 
              value={guidelines} 
              onChange={(e) => setGuidelines(e.target.value)}
              style={{ resize: 'vertical' }}
            />
          </div>

          {message && (
            <div style={{
              padding: '12px',
              borderRadius: '8px',
              background: message.includes('✨') ? 'hsla(160, 84%, 39%, 0.1)' : 'hsla(0, 84%, 50%, 0.1)',
              border: `1px solid ${message.includes('✨') ? 'var(--color-primary)' : 'rgba(255, 0, 0, 0.3)'}`,
              color: message.includes('✨') ? 'hsl(160, 84%, 45%)' : 'hsl(0, 84%, 60%)',
              fontSize: '0.95rem'
            }}>
              {message}
            </div>
          )}

          <div style={{ display: 'flex', gap: '16px', marginTop: '12px' }}>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Brand Memory'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
