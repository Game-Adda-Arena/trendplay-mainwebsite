'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import BrandMark from './BrandMark';
import { GAMES } from '@/lib/games';
import { getStorageAssetUrl } from '@/lib/assets';

const COLLAGE_GAMES = GAMES.slice(0, 12);

export default function AuthSplitScreen({
  onGoogle,
  onGuest,
  supabaseEnabled = true,
  loading = false,
  error = ''
}) {
  const router = useRouter();

  return (
    <div className="tp-auth-split">
      <button
        type="button"
        className="tp-auth-back-btn"
        aria-label="Go back"
        onClick={() => router.back()}
      >
        ←
      </button>

      {/* Left Panel (45% desktop) */}
      <div className="tp-auth-left">
        <div className="tp-auth-left-inner">
          <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <BrandMark size={40} showWordmark />
          </Link>

          <div style={{ marginTop: 24 }}>
            <h1 className="tp-auth-title">Join TRENDPLAY</h1>
            <p className="muted" style={{ margin: '8px 0 0', fontSize: '0.95rem', lineHeight: 1.55 }}>
              Save your streaks, coins and leaderboard rank across devices.
            </p>
          </div>

          {/* Mobile thumbnail strip */}
          <div className="tp-auth-mobile-strip" aria-hidden="true">
            {COLLAGE_GAMES.slice(0, 6).map((g) => (
              <div key={g.slug} className="tp-auth-strip-tile" style={{ '--accent': g.accent }}>
                <img
                  src={getStorageAssetUrl(`artwork/games/${g.slug}.webp`)}
                  alt=""
                  width="120"
                  height="80"
                  loading="eager"
                />
              </div>
            ))}
          </div>

          <div className="tp-auth-card">
            <button
              type="button"
              className="btn btn-primary tp-auth-pill-btn"
              onClick={onGoogle}
              disabled={!supabaseEnabled || loading}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#FFFFFF" d="M21.35 11.1h-9.17v2.92h5.27c-.45 2.38-2.55 4.08-5.27 4.08a5.74 5.74 0 1 1 0-11.48c1.49 0 2.84.56 3.87 1.48l2.18-2.18A8.73 8.73 0 0 0 12.18 3.5a8.75 8.75 0 1 0 0 17.5c5.05 0 8.42-3.55 8.42-8.55 0-.5-.06-.92-.15-1.35z" />
              </svg>
              <span>{loading ? 'Connecting…' : 'Continue with Google'}</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary tp-auth-pill-btn"
              onClick={onGuest}
              disabled={loading}
            >
              <span>Play as Guest</span>
            </button>

            <p className="muted" style={{ margin: '2px 0 0', fontSize: '0.78rem', textAlign: 'center' }}>
              Guest progress is saved on this device.
            </p>
            <p className="muted" style={{ margin: '6px 0 0', fontSize: '0.74rem', textAlign: 'center', lineHeight: 1.5 }}>
              By continuing you agree to our{' '}
              <Link href="/terms" style={{ color: 'var(--cyan)', textDecoration: 'underline' }}>Terms</Link> and{' '}
              <Link href="/privacy" style={{ color: 'var(--cyan)', textDecoration: 'underline' }}>Privacy Policy</Link>.
            </p>

            {error && (
              <p role="alert" style={{ margin: '8px 0 0', color: 'var(--danger)', fontSize: '0.84rem', textAlign: 'center', fontWeight: 600 }}>
                {error}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Right Decorative Collage (55% desktop) */}
      <div className="tp-auth-right" aria-hidden="true">
        <div className="tp-auth-collage">
          {COLLAGE_GAMES.map((g, i) => (
            <div
              key={g.slug}
              className={`tp-auth-collage-tile${i === 0 || i === 5 ? ' is-large' : ''}`}
              style={{ '--accent': g.accent }}
            >
              <img
                src={getStorageAssetUrl(`artwork/games/${g.slug}.webp`)}
                alt=""
                width="300"
                height="200"
                loading="lazy"
              />
            </div>
          ))}
        </div>
        <div className="tp-auth-collage-fade" />
      </div>
    </div>
  );
}
