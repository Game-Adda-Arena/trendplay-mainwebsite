export const metadata = {
  title: 'Privacy Policy',
  description: 'How TrendPlay handles local browser progress and optional Google or email account sync.',
  alternates: { canonical: '/privacy' }
};

export default function PrivacyPage() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 820 }}>
        <h1 style={{ fontSize: 'clamp(1.9rem, 3.8vw, 2.6rem)', marginBottom: 10 }}>Privacy Policy</h1>
        <p className="muted" style={{ marginBottom: 22 }}>
          Simple, transparent privacy for TrendPlay players.
        </p>

        <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 16, lineHeight: 1.75 }}>
          <p style={{ margin: 0 }}>
            <strong>1. Play as a Guest:</strong> You can play TrendPlay without creating an account. Your display name,
            avatar, streaks, and recent scores are saved right in your browser&apos;s <code>localStorage</code>. Clearing
            your browser data removes this local history.
          </p>
          <p style={{ margin: 0 }}>
            <strong>2. Optional Cloud Sync &amp; Leaderboards:</strong> If you sign in with Google or link an email, we store
            your profile details (name, username, avatar, and game scores) so your progress syncs across devices and appears
            on global leaderboards.
          </p>
          <p style={{ margin: 0 }}>
            <strong>3. Third-Party Services &amp; SDKs:</strong> TRENDPLAY uses{' '}
            <strong>Supabase</strong> (optional authentication &amp; cloud sync), <strong>Google OAuth</strong> (optional
            sign-in), <strong>Google Analytics / Tag Manager</strong> (aggregate traffic metrics),{' '}
            <strong>Google AdSense</strong> (advertising), and the <strong>TMDB API</strong> (movie metadata &amp;
            posters in Film Link). Each provider processes data under its own privacy policy.
          </p>
          <p style={{ margin: 0 }}>
            <strong>4. Cookies &amp; Consent:</strong> You can accept all cookies or choose &ldquo;Essential Only&rdquo;
            using our cookie banner or the <strong>Cookie Settings</strong> link in the footer. Read more in our{' '}
            <a href="/cookies" style={{ color: 'var(--cyan)' }}>Cookie Policy</a>.
          </p>
          <p style={{ margin: 0 }}>
            <strong>5. Ages 13+ &amp; Data Minimization:</strong> TRENDPLAY is intended for players aged 13 and older
            and does not knowingly collect personal data from children under 13. We do not require age, gender, or phone
            numbers to play.
          </p>
          <p style={{ margin: 0 }}>
            <strong>6. Data Deletion &amp; Questions:</strong> You can delete your account and cloud data directly from
            your <a href="/profile" style={{ color: 'var(--cyan)' }}>Profile</a> page anytime, or email us at{' '}
            <a href="mailto:gamepuzzleadda@gmail.com" style={{ color: 'var(--cyan)' }}>gamepuzzleadda@gmail.com</a>.
          </p>
        </div>
      </div>
    </section>
  );
}
