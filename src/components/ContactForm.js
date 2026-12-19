'use client';

import { useState } from 'react';
import { apiFetch } from '@/lib/api';

export default function ContactForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setStatus({ type: '', text: '' });
    try {
      await apiFetch('/api/contact', {
        method: 'POST',
        body: { name, email, subject, message }
      });
      setStatus({ type: 'ok', text: 'Message sent to our support inbox! We will reply to your email soon.' });
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setStatus({
        type: 'err',
        text: err.message || 'Could not send via form right now. Please email gamepuzzleadda@gmail.com directly.'
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 8 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" minLength={2} maxLength={80} required />
        <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email address" maxLength={160} required />
      </div>
      <input className="input" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject (e.g. Bug report, Feedback)" minLength={3} maxLength={120} required />
      <textarea className="input" rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Describe your question or issue (min 10 characters)" minLength={10} maxLength={2000} required style={{ resize: 'vertical' }} />
      <div>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Sending...' : 'Send Support Message'}
        </button>
      </div>
      {status.text && (
        <p style={{ margin: 0, fontSize: '0.9rem', color: status.type === 'ok' ? 'var(--lime)' : 'var(--amber)' }}>
          {status.text}
        </p>
      )}
    </form>
  );
}
