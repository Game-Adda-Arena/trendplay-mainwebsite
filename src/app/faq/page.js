import Link from 'next/link';

export const metadata = {
  title: 'FAQ — Frequently Asked Questions',
  description: 'Answers to common questions about TRENDPLAY guest mode, midnight IST daily resets, virtual coins, multiplayer rooms, and Google accounts.',
  alternates: { canonical: '/faq' }
};

const FAQ_ITEMS = [
  {
    q: 'Do I need an account or download to play games on TRENDPLAY?',
    a: 'No. Every single-player, Daily Challenge, and Practice game works immediately in your browser with Guest-first access—no download or registration required.'
  },
  {
    q: 'How does Guest Mode save my progress?',
    a: 'In Guest Mode, your streaks, recent games, coins, and unlocked shop items are saved locally on your device. If you clear browser storage or switch devices, local guest progress cannot be recovered unless you link Google.'
  },
  {
    q: 'When do Daily Challenges and Daily Missions reset?',
    a: 'All Daily Challenges and Daily Missions reset globally at 00:00 IST (Asia/Kolkata midnight).'
  },
  {
    q: 'Are TRENDPLAY coins real money?',
    a: 'No. TRENDPLAY is 100% free-to-play casual entertainment. Coins are virtual play-money only—there are no cash deposits, real-money wagers, or withdrawals.'
  },
  {
    q: 'How do I earn coins for the TrendPlay Shop?',
    a: 'You earn +25 coins for every game you win, plus daily check-in coins in the Shop (+50 daily for Guests, +100 daily and a +500 welcome bonus for Google-signed-in players).'
  },
  {
    q: 'How do I play with friends or join a Live PvP match?',
    a: 'Open Multiplayer or click Play with Friend on supported games to create a 6-character room code, share the WhatsApp/invite link, or queue in Live Players.'
  },
  {
    q: 'Can I switch from Guest to a Google account later?',
    a: 'Yes. Open your Profile anytime and choose Continue with Google to save your display name, streaks, and leaderboard rankings across devices.'
  },
  {
    q: 'Why does Film Link or Daily mode sometimes use Practice mode?',
    a: 'If the live daily backend is temporarily unreachable, games automatically fall back to local Practice mode so you can keep playing without interruption.'
  },
  {
    q: 'How do ads work on TRENDPLAY?',
    a: 'TRENDPLAY is free to play. When ads are enabled, only light, non-intrusive display slots are shown—there are no forced pop-up ad walls blocking gameplay, and you can manage cookie preferences anytime from Cookie Settings in the footer.'
  },
  {
    q: 'How do I delete my account or saved data?',
    a: 'Open your Profile page and click Delete Account & Data to permanently delete your cloud profile, stats, streaks, and leaderboard entries, and clear your local browser progress. You can also email gamepuzzleadda@gmail.com for assistance.'
  },
  {
    q: 'How can I report a bug or contact support?',
    a: 'Visit our Contact page, use Report a Problem in the footer, or email gamepuzzleadda@gmail.com. We review support messages within 24–48 hours.'
  }
];

export default function FaqPage() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 820 }}>
        <span className="eyebrow">Help &amp; Support</span>
        <h1 className="hero-title" style={{ fontSize: 'clamp(1.9rem, 3.6vw, 2.7rem)', margin: '10px 0 8px' }}>
          Frequently Asked Questions
        </h1>
        <p className="muted" style={{ margin: '0 0 24px', lineHeight: 1.6 }}>
          Everything you need to know about Guest Mode, Daily IST resets, virtual coins, and Multiplayer rooms.
        </p>

        <div style={{ display: 'grid', gap: 12 }}>
          {FAQ_ITEMS.map((item) => (
            <details key={item.q} className="panel" style={{ padding: '16px 20px' }}>
              <summary style={{ fontWeight: 700, cursor: 'pointer', listStyle: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <span>{item.q}</span>
                <span aria-hidden="true" style={{ color: 'var(--cyan)', fontSize: '1.1rem' }}>+</span>
              </summary>
              <p className="muted" style={{ margin: '12px 0 0', lineHeight: 1.65, fontSize: '0.92rem' }}>
                {item.a}
              </p>
            </details>
          ))}
        </div>

        <div style={{ marginTop: 24, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Link href="/games" className="btn btn-primary">Explore Games →</Link>
          <Link href="/contact" className="btn btn-secondary">Contact Support</Link>
        </div>
      </div>
    </section>
  );
}
