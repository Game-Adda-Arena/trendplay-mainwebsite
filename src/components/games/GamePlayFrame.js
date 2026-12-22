'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import GameRunner from './GameRunner';
import { getStorageAssetUrl } from '@/lib/assets';
import { isSoundEnabled, setSoundEnabled, playSound } from '@/lib/sound';
import { useGameStatus } from '@/components/GameStatusProvider';
import Icon from '@/components/Icon';
import ReportModal from '@/components/ReportModal';

const VOTE_KEY_PREFIX = 'trendplay_vote_v1_';

export default function GamePlayFrame({ game }) {
  const frameRef = useRef(null);
  const [runKey, setRunKey] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [vote, setVote] = useState(null); // 'like' | 'dislike' | null
  const [reported, setReported] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [shareMsg, setShareMsg] = useState('');
  const [bannerFailed, setBannerFailed] = useState(false);
  const [challengeTarget, setChallengeTarget] = useState(null);
  const [showSplash, setShowSplash] = useState(true);
  const [splashUseCover, setSplashUseCover] = useState(false);
  const liveStatus = useGameStatus(game.slug);
  const adsEnabled = process.env.NEXT_PUBLIC_ADS_ENABLED === 'true';

  useEffect(() => {
    setShowSplash(true);
    setSplashUseCover(false);
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setShowSplash(false);
      return undefined;
    }
    const id = setTimeout(() => setShowSplash(false), 1000);
    return () => clearTimeout(id);
  }, [game.slug, runKey]);

  useEffect(() => {
    setSoundOn(isSoundEnabled());
    try {
      const saved = window.localStorage.getItem(`${VOTE_KEY_PREFIX}${game.slug}`);
      if (saved === 'like' || saved === 'dislike') setVote(saved);
      const sp = new URLSearchParams(window.location.search);
      const ch = Number(sp.get('challenge'));
      if (Number.isFinite(ch) && ch > 0) setChallengeTarget(Math.round(ch));
    } catch {
      // ignore storage errors
    }
  }, [game.slug]);

  function handleVote(nextVote) {
    const finalVote = vote === nextVote ? null : nextVote;
    setVote(finalVote);
    playSound('tap');
    try {
      if (finalVote) window.localStorage.setItem(`${VOTE_KEY_PREFIX}${game.slug}`, finalVote);
      else window.localStorage.removeItem(`${VOTE_KEY_PREFIX}${game.slug}`);
    } catch {
      // ignore storage errors
    }
  }

  function handleFullscreen() {
    const el = frameRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (el.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    }
  }

  function handleToggleSound() {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
    if (next) playSound('tap');
  }

  async function handleShare() {
    const url = typeof window !== 'undefined' ? window.location.href : `https://www.trendplay.online/games/${game.slug}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${game.title} — TRENDPLAY`, text: game.tagline, url });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        setShareMsg('Link copied!');
        setTimeout(() => setShareMsg(''), 2000);
      }
    } catch {
      // user cancelled share
    }
  }

  return (
    <div>
      {liveStatus.status === 'maintenance' && (
        <div className="glass-card" style={{ padding: '10px 14px', marginBottom: 10, borderColor: '#F59E0B', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.84rem', color: '#FDE047', fontWeight: 700 }}>
            This game just went under maintenance. Your progress up to now is saved on this device.
          </span>
          <Link href="/games" className="btn btn-secondary btn-sm">Other Games →</Link>
        </div>
      )}
      {/* Mobile Compact Header */}
      <div className="tp-game-mobile-head">
        <Link href="/games" className="icon-btn" aria-label="Back to All Games">←</Link>
        <div style={{ minWidth: 0, flex: 1 }}>
          <h1 style={{ fontSize: '1.02rem', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{game.title}</h1>
        </div>
        <div className="tp-mobile-frame-actions">
          <button type="button" className={`tp-frame-btn${!soundOn ? ' is-muted' : ''}`} onClick={handleToggleSound} title={soundOn ? 'Mute Sound' : 'Unmute Sound'} aria-label="Toggle Sound">
            <Icon name="ui-sound" size={18} alt="" />
          </button>
          <button type="button" className="tp-frame-btn" onClick={() => setRunKey((k) => k + 1)} title="Restart Game" aria-label="Restart Game">
            <Icon name="ui-restart" size={18} alt="" />
          </button>
          <button type="button" className="tp-frame-btn" onClick={handleFullscreen} title="Toggle Fullscreen" aria-label="Toggle Fullscreen">
            <Icon name="ui-fullscreen" size={18} alt="" />
          </button>
        </div>
      </div>

      {challengeTarget !== null && (
        <div
          className="tp-glass"
          style={{
            marginBottom: 10,
            padding: '10px 14px',
            borderColor: 'var(--magenta)',
            background: 'rgba(255, 46, 166, 0.12)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            fontSize: '0.88rem',
            fontWeight: 700
          }}
        >
          <span>🔥 Friend Challenge:</span>
          <span style={{ color: 'var(--lime)' }}>Beat {challengeTarget} pts in {game.title}!</span>
        </div>
      )}

      {/* Player Frame */}
      <div className="tp-player-frame" ref={frameRef}>
        {showSplash && (
          <div
            className="tp-game-splash"
            role="button"
            tabIndex={0}
            aria-label={`Starting ${game.title}. Tap to skip intro.`}
            onClick={() => setShowSplash(false)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setShowSplash(false); }}
          >
            <img
              src={getStorageAssetUrl(splashUseCover ? `artwork/games/${game.slug}.webp` : `artwork/banners/${game.slug}.webp`)}
              alt={game.title}
              className="tp-game-splash-art"
              onError={() => {
                if (!splashUseCover) setSplashUseCover(true);
              }}
            />
            <div className="tp-game-splash-scrim" />
            <div className="tp-game-splash-content">
              <span className="tp-chip" style={{ marginBottom: 8 }}>{game.categoryLabel}</span>
              <div className="tp-game-splash-title">{game.title}</div>
              <p className="muted" style={{ margin: '6px 0 0', fontSize: '0.88rem', maxWidth: 420 }}>{game.tagline}</p>
            </div>
          </div>
        )}

        <div className="tp-player-controls">
          <div className="tp-player-brand">
            {!bannerFailed ? (
              <img
                src={getStorageAssetUrl(`artwork/games/${game.slug}.webp`)}
                alt=""
                width="36"
                height="24"
                className="tp-player-brand-thumb"
                onError={() => setBannerFailed(true)}
              />
            ) : (
              <span className="tp-player-brand-fallback" aria-hidden="true">{game.title.slice(0, 1)}</span>
            )}
            <span className="tp-player-brand-title">{game.title}</span>
            <span className="tp-chip tp-player-brand-cat">{game.categoryLabel}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button type="button" className={`tp-frame-btn${!soundOn ? ' is-muted' : ''}`} onClick={handleToggleSound} title={soundOn ? 'Mute Sound' : 'Unmute Sound'} aria-label="Toggle Sound">
              <Icon name="ui-sound" size={18} alt="" />
            </button>
            <button type="button" className="tp-frame-btn" onClick={() => setRunKey((k) => k + 1)} title="Restart Game" aria-label="Restart Game">
              <Icon name="ui-restart" size={18} alt="" />
            </button>
            <button type="button" className="tp-frame-btn" onClick={handleFullscreen} title="Toggle Fullscreen" aria-label="Toggle Fullscreen">
              <Icon name="ui-fullscreen" size={18} alt="" />
            </button>
          </div>
        </div>

        <GameRunner key={runKey} slug={game.slug} />
      </div>

      {/* Info Bar Under Frame */}
      <div className="tp-info-bar">
        <div className="tp-info-bar-left">
          {!bannerFailed ? (
            <img
              src={getStorageAssetUrl(`artwork/games/${game.slug}.webp`)}
              alt={game.title}
              width="48"
              height="48"
              className="tp-info-thumb"
              onError={() => setBannerFailed(true)}
            />
          ) : (
            <div
              className="tp-info-thumb"
              style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                background: `linear-gradient(135deg, ${game.accent || '#FF2EA6'}55, #140D24)`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 900,
                fontSize: '1.1rem'
              }}
              aria-hidden="true"
            >
              {game.title.slice(0, 1)}
            </div>
          )}
          <div>
            <h1 className="tp-info-title">{game.title}</h1>
            <div className="muted" style={{ fontSize: '0.8rem' }}>
              by TRENDPLAY · {game.categoryLabel}
            </div>
          </div>
        </div>

        <div className="tp-info-actions">
          <button
            type="button"
            className={`tp-act-btn${vote === 'like' ? ' is-liked' : ''}`}
            onClick={() => handleVote('like')}
            aria-pressed={vote === 'like'}
            aria-label="Like game"
          >
            <Icon name="ui-thumbs-up" size={18} alt="" /> <span>Like</span>
          </button>
          <button
            type="button"
            className={`tp-act-btn${vote === 'dislike' ? ' is-disliked' : ''}`}
            onClick={() => handleVote('dislike')}
            aria-pressed={vote === 'dislike'}
            aria-label="Dislike game"
          >
            <Icon name="ui-thumbs-down" size={18} alt="" />
          </button>
          <button
            type="button"
            className="tp-act-btn"
            onClick={() => setReportOpen(true)}
            aria-label="Report issue"
            title={reported ? 'Thanks! Reported.' : 'Report a bug'}
          >
            <Icon name="ui-resign" size={18} alt="" /> {reported && <span style={{ fontSize: '0.72rem' }}>Sent</span>}
          </button>
          <button
            type="button"
            className="tp-act-btn is-share"
            onClick={handleShare}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
          >
            <Icon name={shareMsg ? 'ui-copied' : 'ui-share'} size={18} alt="" />
            <span>{shareMsg || 'Share'}</span>
          </button>
        </div>
      </div>

      {adsEnabled && (
        <div className="tp-ad-slot" aria-label="Advertisement">
          <span>Sponsored</span>
        </div>
      )}

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        onSent={() => setReported(true)}
        source="game"
        gameSlug={game.slug}
      />
    </div>
  );
}
