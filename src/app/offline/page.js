import Link from 'next/link';

export const metadata = { title: 'Offline' };

export default function OfflinePage() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 560, textAlign: 'center', padding: '64px 0' }}>
        <span className="eyebrow">Offline Mode</span>
        <h1 style={{ fontSize: '2.2rem', margin: '16px 0 10px' }}>Signal Lost</h1>
        <p className="muted" style={{ marginBottom: 24 }}>
          You’re currently offline. Private player data and daily leaderboard scores are not cached publicly for security. Reconnect to continue.
        </p>
        <Link href="/" className="btn btn-primary">Retry Arena</Link>
      </div>
    </section>
  );
}
