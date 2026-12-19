export const metadata = {
  title: 'Privacy Policy',
  description: 'TRENDPLAY Privacy Policy draft covering local guest storage, optional accounts, and multiplayer sessions.',
  alternates: { canonical: '/privacy' }
};

export default function PrivacyPage() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 820 }}>
        <h1 style={{ fontSize: 'clamp(1.9rem, 3.8vw, 2.6rem)', marginBottom: 12 }}>Privacy Policy (Draft)</h1>
        <p className="muted" style={{ marginBottom: 24 }}>
          Last updated: [PLACEHOLDER: Effective Date] · Operator: [PLACEHOLDER: Legal Entity Name]
        </p>

        <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 16, lineHeight: 1.7 }}>
          <p>
            <strong>1. Local Guest Storage:</strong> Single-player progress, streaks, and preferences are stored locally in your
            browser&apos;s storage (`localStorage`) so you can play without creating an account. Clearing browser storage removes local-only progress.
          </p>
          <p>
            <strong>2. Optional Accounts &amp; Multiplayer:</strong> When you participate in cloud-synced daily challenges or multiplayer
            rooms, authentication and session tokens are handled via Supabase Auth, and gameplay submissions are validated server-side.
          </p>
          <p>
            <strong>3. Advertising &amp; Analytics (Placeholder):</strong> [PLACEHOLDER: Disclose exact third-party advertising/analytics
            providers, cookie consent mechanisms, and opt-out links once configured. No external ad scripts are active in this build.]
          </p>
          <p>
            <strong>4. Data Rights &amp; Contact:</strong> To request access, correction, or deletion of account data, contact{' '}
            [PLACEHOLDER: privacy@your-domain.example].
          </p>
        </div>
      </div>
    </section>
  );
}
