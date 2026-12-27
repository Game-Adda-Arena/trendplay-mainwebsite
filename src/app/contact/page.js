import ContactForm from '@/components/ContactForm';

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
          <p style={{ margin: 0 }}>
            TrendPlay is an independently operated individual project based in India. Send us a message below or email{' '}
            <a href="mailto:gamepuzzleadda@gmail.com" style={{ color: 'var(--cyan)' }}>
              gamepuzzleadda@gmail.com
            </a>{' '}
            directly.
          </p>
          <ContactForm />
          <p className="muted" style={{ fontSize: '0.84rem', marginTop: 4, marginBottom: 0 }}>
            Website: https://www.trendplay.online · Please include the game name and your browser/device when reporting a bug.
          </p>
        </div>
      </div>
    </section>
  );
}
