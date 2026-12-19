export const metadata = {
  title: 'Terms of Service',
  description: 'TRENDPLAY Terms of Service draft for daily challenges, multiplayer rooms, and fair play.',
  alternates: { canonical: '/terms' }
};

export default function TermsPage() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 820 }}>
        <h1 style={{ fontSize: 'clamp(1.9rem, 3.8vw, 2.6rem)', marginBottom: 12 }}>Terms of Service (Draft)</h1>
        <p className="muted" style={{ marginBottom: 24 }}>
          Last updated: [PLACEHOLDER: Effective Date] · Operator: [PLACEHOLDER: Legal Entity Name]
        </p>

        <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 16, lineHeight: 1.7 }}>
          <p>
            <strong>1. Acceptance:</strong> By accessing TRENDPLAY, you agree to these draft Terms of Service. Replace all
            placeholder operator and governing-law fields prior to commercial launch.
          </p>
          <p>
            <strong>2. Fair Play &amp; Anti-Cheat:</strong> Automated scraping, score manipulation, replay attacks, or abuse of
            multiplayer rooms and daily challenge endpoints is prohibited and may result in score invalidation or access restriction.
          </p>
          <p>
            <strong>3. Availability:</strong> Games and daily puzzles are provided on an &ldquo;as is&rdquo; basis. Daily puzzles reset
            at 00:00 IST (Asia/Kolkata).
          </p>
          <p>
            <strong>4. Governing Law &amp; Contact:</strong> [PLACEHOLDER: Governing Jurisdiction] · Contact:{' '}
            [PLACEHOLDER: legal@your-domain.example].
          </p>
        </div>
      </div>
    </section>
  );
}
