'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { getGameBySlug } from '@/lib/games';
import { readLocalProgress } from '@/lib/storage';
import Icon from '@/components/Icon';

const SUPPORTS_4P = new Set(['ludo', 'jackaroo']);

export default function GameLobby({ slug, children }) {
  const game = getGameBySlug(slug);
  const supports4P = SUPPORTS_4P.has(slug);
  const [selected, setSelected] = useState(null); // { mode: 'bot'|'passplay', playerCount: 2|4, difficulty: 'easy'|'medium'|'hard' }
  const [playerCount, setPlayerCount] = useState(supports4P ? 2 : 2);
  const [difficulty, setDifficulty] = useState('medium');
  const [stats, setStats] = useState({ played: 0, wins: 0, bestScore: 0 });

  useEffect(() => {
    const p = readLocalProgress();
    const g = p.byGame?.[slug];
    if (g) setStats({ played: g.played || 0, wins: g.wins || 0, bestScore: g.bestScore || 0 });
  }, [slug]);

  if (selected) {
    return (
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ minHeight: 34, padding: '0 12px', fontSize: '0.78rem' }}
            onClick={() => setSelected(null)}
          >
            ← Lobby
          </button>
          <span className="muted" style={{ fontSize: '0.78rem', fontWeight: 600 }}>
            {selected.mode === 'bot' ? `vs Bot (${selected.difficulty})` : 'Pass & Play'} · {selected.playerCount} Players
          </span>
        </div>
        {typeof children === 'function' ? children(selected) : children}
      </div>
    );
  }

  return (
    <div className="tp-lobby-wrap">
      <div className="tp-lobby-main">
        <div style={{ marginBottom: 14 }}>
          <h2 style={{ fontSize: '1.35rem', margin: '0 0 4px' }}>{game?.title || 'Game'} Lobby</h2>
          <p className="muted" style={{ margin: 0, fontSize: '0.86rem' }}>
            {game?.tagline || 'Pick a mode below to jump onto the board.'}
          </p>
        </div>

        {/* Options bar */}
        <div className="tp-lobby-opts">
          {supports4P && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className="muted" style={{ fontSize: '0.78rem', fontWeight: 600 }}>Players:</span>
              {[2, 4].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  className={`pill pill-compact${playerCount === cnt ? ' active' : ''}`}
                  style={{ gap: 6, fontSize: '0.76rem' }}
                  onClick={() => setPlayerCount(cnt)}
                >
                  <Icon name={cnt === 2 ? 'lobby-2p' : 'lobby-4p'} size={16} alt="" />
                  <span>{cnt}P</span>
                </button>
              ))}
            </div>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="muted" style={{ fontSize: '0.78rem', fontWeight: 600 }}>Bot AI:</span>
            {['easy', 'medium', 'hard'].map((d) => (
              <button
                key={d}
                type="button"
                className={`pill pill-compact${difficulty === d ? ' active' : ''}`}
                style={{ gap: 6, fontSize: '0.76rem', textTransform: 'capitalize' }}
                onClick={() => setDifficulty(d)}
              >
                <Icon name={`diff-${d}`} size={16} alt="" />
                <span>{d}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Wide Mode Cards */}
        <div className="tp-lobby-cards">
          <button
            type="button"
            className="tp-lobby-card is-bot"
            onClick={() => setSelected({ mode: 'bot', playerCount, difficulty })}
          >
            <div>
              <div className="tp-lobby-card-title">Play vs Bot</div>
              <div className="tp-lobby-card-sub">
                Challenge {difficulty} AI ({playerCount} Players)
              </div>
            </div>
            <div className="tp-lobby-card-right">
              <Icon name="lobby-bot" size={32} alt="" />
              <span className="tp-lobby-play-tag">Play ›</span>
            </div>
          </button>

          <button
            type="button"
            className="tp-lobby-card is-pass"
            onClick={() => setSelected({ mode: 'passplay', playerCount, difficulty })}
          >
            <div>
              <div className="tp-lobby-card-title">Pass &amp; Play</div>
              <div className="tp-lobby-card-sub">
                Play together on one device ({playerCount} Players)
              </div>
            </div>
            <div className="tp-lobby-card-right">
              <Icon name="lobby-passplay" size={32} alt="" />
              <span className="tp-lobby-play-tag">Play ›</span>
            </div>
          </button>

          {game?.multiplayer ? (
            <>
              <Link href={`/multiplayer?mode=live&game=${slug}`} className="tp-lobby-card is-online">
                <div>
                  <div className="tp-lobby-card-title">Quick Match (Online)</div>
                  <div className="tp-lobby-card-sub">Match with a live opponent</div>
                </div>
                <div className="tp-lobby-card-right">
                  <Icon name="lobby-quick" size={32} alt="" />
                  <span className="tp-lobby-play-tag">Play ›</span>
                </div>
              </Link>
              <Link href={`/multiplayer?mode=friends&game=${slug}`} className="tp-lobby-card is-friends">
                <div>
                  <div className="tp-lobby-card-title">Play with Friends</div>
                  <div className="tp-lobby-card-sub">Create room or join with 6-letter code</div>
                </div>
                <div className="tp-lobby-card-right">
                  <Icon name="lobby-online" size={32} alt="" />
                  <span className="tp-lobby-play-tag">Play ›</span>
                </div>
              </Link>
            </>
          ) : (
            <div className="tp-lobby-card is-disabled" aria-disabled="true">
              <div>
                <div className="tp-lobby-card-title">Online Rooms &amp; Quick Match</div>
                <div className="tp-lobby-card-sub">Online board rooms coming soon — play vs Bot or Pass &amp; Play now!</div>
              </div>
              <div className="tp-lobby-card-right">
                <span className="badge">Coming soon</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Info Column */}
      <aside className="tp-lobby-side">
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--cyan)', marginBottom: 8 }}>
            How to play in 30 seconds
          </div>
          <ul className="muted" style={{ margin: 0, paddingLeft: 18, fontSize: '0.84rem', lineHeight: 1.6 }}>
            {(game?.instructions || []).slice(0, 3).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>

        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--lime)', marginBottom: 8 }}>
            Your Stats for {game?.title}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, textAlign: 'center' }}>
            <div>
              <div className="muted" style={{ fontSize: '0.68rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Icon name="stat-played" size={14} alt="" /> PLAYED
              </div>
              <div style={{ fontWeight: 800, fontSize: '1.1rem' }}>{stats.played}</div>
            </div>
            <div>
              <div className="muted" style={{ fontSize: '0.68rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Icon name="ui-trophy" size={14} alt="" /> WINS
              </div>
              <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--lime)' }}>{stats.wins}</div>
            </div>
            <div>
              <div className="muted" style={{ fontSize: '0.68rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Icon name="stat-best" size={14} alt="" /> BEST
              </div>
              <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--cyan)' }}>{stats.bestScore}</div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
