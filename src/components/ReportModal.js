'use client';

import { useState, useEffect } from 'react';
import { apiFetch } from '@/lib/api';

export default function ReportModal({ open, onClose, onSent, source = 'footer', gameSlug = '' }) {
  const [type, setType] = useState('bug');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [hp, setHp] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ticketId, setTicketId] = useState('');

  useEffect(() => {
    if (open) {
      setError('');
      setTicketId('');
    }
  }, [open]);

  if (!open) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    if (message.trim().length < 10) {
      setError('Please describe the issue in at least 10 characters.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await apiFetch('/api/reports', {
        method: 'POST',
        body: {
          type,
          message: message.trim(),
          email: email.trim(),
          gameSlug: gameSlug || '',
          pageUrl: typeof window !== 'undefined' ? window.location.href : '',
          source,
          hp
        }
      });
      setTicketId(res?.id || 'sent');
      setMessage('');
      onSent?.(res?.id);
    } catch (err) {
      setError(err.message || 'Could not send report. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="tp-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Report a problem">
      <div className="tp-modal-card" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h3 style={{ margin: 0 }}>Report a Problem</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>

        {ticketId ? (
          <div style={{ display: 'grid', gap: 12 }}>
            <p style={{ margin: 0, color: '#86EFAC', fontWeight: 700 }}>
              Thanks, ticket #{ticketId} sent! Our team will review it shortly.
            </p>
            <button type="button" className="btn btn-primary btn-sm" onClick={onClose}>Done</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 10 }}>
            <select className="input" value={type} onChange={(e) => setType(e.target.value)} aria-label="Issue type">
              <option value="bug">Game / Site Bug</option>
              <option value="shop">Shop / Coins / Gift</option>
              <option value="abuse">Player Abuse</option>
              <option value="other">Other</option>
            </select>

            <textarea
              className="input"
              rows={4}
              placeholder="What happened? (min 10 characters)"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
            />

            <input
              type="email"
              className="input"
              placeholder="Email (optional, if you want a reply)"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={hp}
              onChange={(e) => setHp(e.target.value)}
              style={{ position: 'absolute', left: '-9999px', width: 1, height: 1 }}
              aria-hidden="true"
            />

            {error && <p style={{ margin: 0, color: '#FDA4AF', fontSize: '0.82rem' }}>{error}</p>}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                {busy ? 'Sending...' : 'Send Report'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
