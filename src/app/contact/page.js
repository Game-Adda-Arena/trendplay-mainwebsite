export const metadata = {
  title: 'Contact TrendPlay',
  description: 'Contact TrendPlay for support, bug reports, feedback, or privacy inquiries.',
  alternates: { canonical: '/contact' }
};

export default function ContactPage() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 820 }}>
        <h1 style={{ fontSize: 'clamp(1.9rem, 3.8vw, 2.6rem)', marginBottom: 12 }}>Contact TrendPlay</h1>
        <p className="muted" style={{ marginBottom: 24 }}>
          Support, bug reports, feedback, and general inquiries.
        </p>

        <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14, lineHeight: 1.7 }}>
          <p>
            TrendPlay is an independently operated individual project based in India. For gameplay support, bug reports,
            content feedback, or privacy requests, please reach out via email:
          </p>
          <ul style={{ margin: 0, paddingLeft: 20, color: 'var(--muted)' }}>
            <li>
              <strong>Email:</strong>{' '}
              <a href="mailto:gamepuzzleadda@gmail.com" style={{ color: 'var(--cyan)' }}>
                gamepuzzleadda@gmail.com
              </a>
            </li>
            <li><strong>Website:</strong> https://trendplay.online</li>
          </ul>
          <p className="muted" style={{ fontSize: '0.88rem', marginTop: 8, marginBottom: 0 }}>
            Please include the game name and your browser/device type when reporting a bug so we can reproduce it quickly.
          </p>
        </div>
      </div>
    </section>
  );
}
