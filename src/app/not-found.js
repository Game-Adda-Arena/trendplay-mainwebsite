import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 560, textAlign: 'center', padding: '48px 20px' }}>
        <div className="panel" style={{ padding: '36px 24px', borderRadius: 22 }}>
          <span className="eyebrow">404 · Page Not Found</span>
          <h1 style={{ fontSize: 'clamp(2rem, 5vw, 3rem)', margin: '12px 0 10px' }}>Lost in the Arcade?</h1>
          <p className="muted" style={{ margin: '0 0 22px', lineHeight: 1.6 }}>
            We couldn&apos;t find that page, but all 26 free browser games and today&apos;s Daily Challenge are one click away.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            <Link href="/" className="btn btn-primary">Go Home →</Link>
            <Link href="/games" className="btn btn-secondary">Browse All Games</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
