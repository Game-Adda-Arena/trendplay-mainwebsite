export const metadata = {
  title: 'Contact',
  description: 'Contact the TRENDPLAY team for support, bug reports, or business inquiries.',
  alternates: { canonical: '/contact' }
};

export default function ContactPage() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 820 }}>
        <h1 style={{ fontSize: 'clamp(1.9rem, 3.8vw, 2.6rem)', marginBottom: 12 }}>Contact TRENDPLAY</h1>
        <p className="muted" style={{ marginBottom: 24 }}>
          Support, bug reports, and general inquiries.
        </p>

        <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14, lineHeight: 1.7 }}>
          <p>
            Official support and legal contact channels will be published here prior to production launch:
          </p>
          <ul style={{ margin: 0, paddingLeft: 20, color: 'var(--muted)' }}>
            <li><strong>Support Email:</strong> [PLACEHOLDER: support@your-domain.example]</li>
            <li><strong>Business / Partnerships:</strong> [PLACEHOLDER: business@your-domain.example]</li>
            <li><strong>Privacy / Data Requests:</strong> [PLACEHOLDER: privacy@your-domain.example]</li>
            <li><strong>Mailing Address:</strong> [PLACEHOLDER: Registered Business Address]</li>
          </ul>
          <p className="muted" style={{ fontSize: '0.88rem', marginTop: 8, marginBottom: 0 }}>
            Note: Replace all placeholder contact details above before public deployment.
          </p>
        </div>
      </div>
    </section>
  );
}
