'use client';

import { useState } from 'react';
import HowToPlayVisual from './HowToPlayVisual';
import GameCard from '@/components/GameCard';

export default function GameDetailTabs({ game, guide, pointsBreakdown, relatedGames }) {
  const [activeTab, setActiveTab] = useState('how');
  const [showAllRelated, setShowAllRelated] = useState(false);

  const tabs = [
    { id: 'how', label: 'How to Play' },
    { id: 'rules', label: 'Rules & Scoring' },
    { id: 'tips', label: 'Tips' },
    { id: 'faq', label: 'FAQ' }
  ];

  const visibleRelated = showAllRelated ? relatedGames : relatedGames.slice(0, 6);

  return (
    <div style={{ marginTop: 22 }}>
      {/* Desktop Tabs */}
      <div className="tp-tabs-desktop">
        <div className="pills" style={{ marginBottom: 14 }} role="tablist">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              className={`pill${activeTab === t.id ? ' active' : ''}`}
              onClick={() => setActiveTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="panel" style={{ padding: '18px 20px' }}>
          {activeTab === 'how' && (
            <>
              <HowToPlayVisual slug={game.slug} />
              <p className="muted" style={{ margin: '0 0 12px', lineHeight: 1.65 }}>
                {guide?.overview || game.description}
              </p>
              <ol style={{ margin: 0, paddingLeft: 20, lineHeight: 1.75, color: 'var(--text)', fontSize: '0.92rem' }}>
                {(guide?.steps || game.instructions || []).map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </>
          )}

          {activeTab === 'rules' && (
            <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.75, color: 'var(--muted)', fontSize: '0.92rem' }}>
              {(pointsBreakdown || []).map((line) => (
                <li key={line}>{line}</li>
              ))}
              {(guide?.bullets || []).map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          )}

          {activeTab === 'tips' && (
            <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.75, color: 'var(--muted)', fontSize: '0.92rem' }}>
              {(guide?.tips || [
                'Start in Practice or Daily mode anytime without signing up.',
                'Use sound and keyboard/touch controls for faster reactions.'
              ]).map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
              <li>{guide?.replay || 'Tap Play Again anytime to improve your high score and streak.'}</li>
            </ul>
          )}

          {activeTab === 'faq' && (
            <div style={{ display: 'grid', gap: 10, fontSize: '0.9rem' }}>
              {(guide?.faqs || []).map((f) => (
                <div key={f.q}>
                  <strong>{f.q}</strong>
                  <p className="muted" style={{ margin: '4px 0 0' }}>{f.a}</p>
                </div>
              ))}
              <div>
                <strong>Is {game.title} free to play as a guest?</strong>
                <p className="muted" style={{ margin: '4px 0 0' }}>Yes — play directly in your browser with no download or signup required.</p>
              </div>
              <div>
                <strong>When do daily challenges reset?</strong>
                <p className="muted" style={{ margin: '4px 0 0' }}>Daily challenges reset globally at 00:00 IST (Asia/Kolkata midnight).</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {Array.isArray(guide?.links) && guide.links.length > 0 && (
        <div className="pills" style={{ marginTop: 12 }}>
          {guide.links.map((lnk) => (
            <a key={lnk.href} href={lnk.href} className="pill" style={{ fontSize: '0.82rem' }}>
              {lnk.label} →
            </a>
          ))}
        </div>
      )}

      {/* Mobile Accordions (collapsed by default) */}
      <div className="tp-tabs-mobile">
        <details className="tp-footer-acc">
          <summary><span>How to Play {game.title}</span><span>▾</span></summary>
          <div style={{ paddingTop: 10 }}>
            <HowToPlayVisual slug={game.slug} />
            <p className="muted" style={{ fontSize: '0.88rem', lineHeight: 1.6 }}>{guide?.overview || game.description}</p>
          </div>
        </details>
        <details className="tp-footer-acc">
          <summary><span>Rules &amp; Scoring</span><span>▾</span></summary>
          <ul style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: '0.86rem', lineHeight: 1.65 }} className="muted">
            {(pointsBreakdown || []).map((line) => <li key={line}>{line}</li>)}
          </ul>
        </details>
      </div>

      {/* More Games Like This */}
      <div style={{ marginTop: 26 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 style={{ fontSize: '1.15rem', margin: 0 }}>More Games Like This</h2>
          {relatedGames.length > 6 && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowAllRelated((v) => !v)}>
              {showAllRelated ? 'Show less' : 'Show more'}
            </button>
          )}
        </div>
        <div className="tp-mosaic-grid">
          {visibleRelated.map((g, idx) => (
            <div key={g.slug} className={idx === 0 || idx === 3 ? 'tp-mosaic-featured' : undefined}>
              <GameCard game={g} variant="tile" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
