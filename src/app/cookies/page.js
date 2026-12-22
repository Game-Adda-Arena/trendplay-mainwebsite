export const metadata = {
  title: 'Cookie Policy',
  description: 'How TrendPlay uses essential browser storage, analytics, and advertising cookies.',
  alternates: { canonical: '/cookies' }
};

export default function CookiesPage() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 820 }}>
        <h1 style={{ fontSize: 'clamp(1.9rem, 3.8vw, 2.6rem)', marginBottom: 10 }}>Cookie Policy</h1>
        <p className="muted" style={{ marginBottom: 22 }}>
          Clear details on browser storage and cookies used on TRENDPLAY.
        </p>

        <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 16, lineHeight: 1.75 }}>
          <p style={{ margin: 0 }}>
            <strong>1. Essential Storage (Always Active):</strong> TRENDPLAY uses browser <code>localStorage</code> and
            essential session cookies to save your game progress, daily streaks, unlocked virtual items, sound
            preferences, and optional login session. Without these, core gameplay features cannot work.
          </p>
          <p style={{ margin: 0 }}>
            <strong>2. Analytics Cookies (Optional):</strong> If you accept all cookies, we may use Google Analytics /
            Google Tag Manager to understand overall traffic and improve game performance without selling personal data.
          </p>
          <p style={{ margin: 0 }}>
            <strong>3. Advertising Cookies (Optional — Google AdSense):</strong> With your consent, Google AdSense and
            its partners may use cookies to serve relevant ads and measure ad performance. If you choose &ldquo;Essential
            Only&rdquo;, non-essential ad personalization is declined.
          </p>
          <p style={{ margin: 0 }}>
            <strong>4. Managing Your Choice:</strong> You can update your cookie preference anytime using the{' '}
            <strong>Cookie Settings</strong> link in the footer, or clear cookies from your browser settings.
          </p>
        </div>
      </div>
    </section>
  );
}
