'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { getGameBySlug } from '@/lib/games';
import { readLocalProgress } from '@/lib/storage';
import Icon from '@/components/Icon';

const VsComputerArena = dynamic(() => import('./VsComputerArena'), {
  loading: () => <div className="panel game-stage" style={{ textAlign: 'center', color: 'var(--muted)', padding: 48 }}>Loading Computer AI...</div>
});

const PassAndPlayArena = dynamic(() => import('./PassAndPlayArena'), {
  loading: () => <div className="panel game-stage" style={{ textAlign: 'center', color: 'var(--muted)', padding: 48 }}>Loading Pass &amp; Play...</div>
});

const PASS_AND_PLAY_SLUGS = new Set(['shabd-guess', 'lock-code', 'word-blanks', 'film-link']);

const VS_COMPUTER_SLUGS = new Set([
  'emoji-film',
  'flag-guess',
  'reaction-speed'
]);

const MODE_VISUALS = {
  play: { cls: 'is-bot', icon: 'nav-daily', sub: "Today's shared puzzle & fresh practice" },
  passplay: { cls: 'is-pass', icon: 'lobby-passplay', sub: 'Take turns together on one device' },
  computer: { cls: 'is-bot', icon: 'lobby-bot', sub: 'Challenge the AI opponent' },
  friends: { cls: 'is-friends', icon: 'lobby-online', sub: 'Create room or join with 6-letter code' },
  live: { cls: 'is-online', icon: 'lobby-quick', sub: 'Match with a live opponent' },
  custom: { cls: 'is-pass', icon: 'ui-roomcode', sub: 'Set custom rounds & private rules' }
};

export function getSupportedModes(slug) {
  const game = getGameBySlug(slug);
  if (!game) return ['play'];
  const modes = [];
  modes.push({ id: 'play', label: game.hasDaily ? 'Daily / Practice' : 'Practice' });
  if (PASS_AND_PLAY_SLUGS.has(slug)) {
    modes.push({ id: 'passplay', label: 'Pass & Play (1 Phone)' });
  }
  if (VS_COMPUTER_SLUGS.has(slug)) {
    modes.push({ id: 'computer', label: 'Play vs Computer' });
  }
  if (game.multiplayer) {
    const rounds = slug === 'shabd-guess' ? 5 : 3;
    modes.push({
      id: 'friends',
      label: slug === 'shabd-guess' ? 'Friend PvP (5 Words)' : 'Play with Friend',
      href: `/multiplayer?mode=friends&game=${slug}&rounds=${rounds}`
    });
    modes.push({
      id: 'live',
      label: 'Live Players',
      href: `/multiplayer?mode=live&game=${slug}&rounds=${rounds}`
    });
    modes.push({
      id: 'custom',
      label: 'Custom Room',
      href: `/multiplayer?mode=friends&game=${slug}`
    });
  }
  return modes;
}

export default function ModeRunner({ slug, children }) {
  const modes = getSupportedModes(slug);
  const game = getGameBySlug(slug);
  const [active, setActive] = useState(null);
  const [stats, setStats] = useState({ played: 0, wins: 0, bestScore: 0 });

  useEffect(() => {
    const p = readLocalProgress();
    const g = p.byGame?.[slug];
    if (g) setStats({ played: g.played || 0, wins: g.won || 0, bestScore: g.bestScore || 0 });
  }, [slug]);

  if (!active) {
    return (
      <div className="tp-lobby-wrap">
        <div className="tp-lobby-main">
          <div style={{ marginBottom: 14 }}>
            <h2 style={{ fontSize: '1.35rem', margin: '0 0 4px' }}>{game?.title || 'Game'} Lobby</h2>
            <p className="muted" style={{ margin: 0, fontSize: '0.86rem' }}>
              {game?.tagline || 'Choose How to Play — pick a mode below to begin.'}
            </p>
            <span className="sr-only">Choose How to Play</span>
          </div>

          <div className="tp-lobby-cards">
            {modes.map((m) => {
              const vis = MODE_VISUALS[m.id] || MODE_VISUALS.play;
              if (m.href) {
                return (
                  <Link key={m.id} href={m.href} className={`tp-lobby-card ${vis.cls}`}>
                    <div>
                      <div className="tp-lobby-card-title">{m.label}</div>
                      <div className="tp-lobby-card-sub">{vis.sub}</div>
                    </div>
                    <div className="tp-lobby-card-right">
                      <Icon name={vis.icon} size={30} alt="" />
                      <span className="tp-lobby-play-tag">Play ›</span>
                    </div>
                  </Link>
                );
              }
              return (
                <button
                  key={m.id}
                  type="button"
                  className={`tp-lobby-card ${vis.cls}`}
                  onClick={() => setActive(m.id)}
                >
                  <div>
                    <div className="tp-lobby-card-title">{m.label}</div>
                    <div className="tp-lobby-card-sub">
                      {m.id === 'play' && !game?.hasDaily ? 'Play solo & chase your personal best' : vis.sub}
                    </div>
                  </div>
                  <div className="tp-lobby-card-right">
                    <Icon name={m.id === 'play' && !game?.hasDaily ? 'nav-games' : vis.icon} size={30} alt="" />
                    <span className="tp-lobby-play-tag">Play ›</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <aside className="tp-lobby-side">
          <div className="panel" style={{ padding: '14px 16px' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--cyan)', marginBottom: 8 }}>
              How to play in 30 seconds
            </div>
            <ul className="muted" style={{ margin: 0, paddingLeft: 18, fontSize: '0.84rem', lineHeight: 1.6 }}>
              {(game?.instructions || ['Pick a mode to start playing.', 'Beat your personal best and earn coins.']).slice(0, 3).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>

          <div className="panel" style={{ padding: '14px 16px' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--magenta)', marginBottom: 10 }}>
              Your stats for {game?.title || 'this game'}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, textAlign: 'center' }}>
              <div>
                <div className="muted" style={{ fontSize: '0.7rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Icon name="stat-played" size={14} alt="" />
                  <span>PLAYED</span>
                </div>
                <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>{stats.played}</div>
              </div>
              <div>
                <div className="muted" style={{ fontSize: '0.7rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Icon name="ui-trophy" size={14} alt="" />
                  <span>WINS</span>
                </div>
                <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--magenta)' }}>{stats.wins}</div>
              </div>
              <div>
                <div className="muted" style={{ fontSize: '0.7rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Icon name="stat-best" size={14} alt="" />
                  <span>BEST</span>
                </div>
                <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--cyan)' }}>{stats.bestScore}</div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setActive(null)}>
          ← Change Mode
        </button>
        <span className="pill active" style={{ minHeight: 32, fontSize: '0.78rem' }}>
          {modes.find((m) => m.id === active)?.label || 'Playing'}
        </span>
      </div>

      {active === 'computer' ? (
        <VsComputerArena slug={slug} />
      ) : active === 'passplay' ? (
        <PassAndPlayArena slug={slug} />
      ) : (
        children
      )}
    </div>
  );
}
