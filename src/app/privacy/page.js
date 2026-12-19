export const metadata = {
  title: 'Privacy Policy',
  description: 'TrendPlay Privacy Policy explaining local browser storage, optional accounts, and how your data is handled.',
  alternates: { canonical: '/privacy' }
};

export default function PrivacyPage() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 820 }}>
        <h1 style={{ fontSize: 'clamp(1.9rem, 3.8vw, 2.6rem)', marginBottom: 12 }}>Privacy Policy</h1>
        <p className="muted" style={{ marginBottom: 24 }}>
          Effective: December 2026 · TrendPlay (Independently operated individual project, India)
        </p>

        <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 16, lineHeight: 1.7 }}>
          <p>
            <strong>1. Overview:</strong> TrendPlay (<strong>https://trendplay.online</strong>) is a casual browser-based
            entertainment platform. We respect your privacy and collect only the minimum information required to operate gameplay features.
          </p>
          <p>
            <strong>2. Local Guest Storage:</strong> Single-player games work without creating an account. Your local display name,
            game progress, streaks, and scores are stored in your browser&apos;s <code>localStorage</code>. Clearing your browser
            storage removes this local-only data.
          </p>
          <p>
            <strong>3. Optional Accounts &amp; Multiplayer:</strong> When you choose to sign in, link an email account, submit
            server-verified daily challenges, or join multiplayer rooms, authentication and session tokens are managed via Supabase Auth
            and gameplay records are stored in our backend database to validate scores and display leaderboards.
          </p>
          <p>
            <strong>4. Advertising &amp; Third-Party Tracking:</strong> TrendPlay does not currently run third-party advertising
            networks or behavioural tracking scripts. If advertising or analytics tools are introduced in the future, this policy
            will be updated before activation.
          </p>
          <p>
            <strong>5. Data Requests &amp; Contact:</strong> To request access to or deletion of optional cloud account data, email{' '}
            <a href="mailto:gamepuzzleadda@gmail.com" style={{ color: 'var(--cyan)' }}>gamepuzzleadda@gmail.com</a>.
          </p>
        </div>
      </div>
    </section>
  );
}
