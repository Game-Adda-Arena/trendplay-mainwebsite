'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Icon from '@/components/Icon';
import {
  DAILY_TASKS_LIST,
  MILESTONE_CHESTS,
  getDailyTasksState,
  claimDailyTask,
  claimMilestoneChest
} from '@/lib/economy';

function getIstCountdown() {
  const now = new Date();
  const istNow = new Date(now.getTime() + 5.5 * 3600 * 1000);
  const nextMidnight = new Date(istNow);
  nextMidnight.setUTCHours(24, 0, 0, 0);
  const diff = Math.max(0, nextMidnight.getTime() - istNow.getTime());
  const h = String(Math.floor(diff / 3600000)).padStart(2, '0');
  const m = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
  const s = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export default function TasksPage() {
  const [state, setState] = useState(null);
  const [countdown, setCountdown] = useState('00:00:00');
  const [toast, setToast] = useState('');

  const refresh = () => setState(getDailyTasksState());

  useEffect(() => {
    refresh();
    setCountdown(getIstCountdown());
    const id = setInterval(() => setCountdown(getIstCountdown()), 1000);
    window.addEventListener('trendplay:economy-updated', refresh);
    return () => {
      clearInterval(id);
      window.removeEventListener('trendplay:economy-updated', refresh);
    };
  }, []);

  const points = state?.points || 0;

  return (
    <main className="tp-page-shell" style={{ paddingTop: 28, paddingBottom: 48 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div>
          <span className="pill active" style={{ marginBottom: 8, display: 'inline-block' }}>DAILY ACTIVITY</span>
          <h1 style={{ margin: 0, fontSize: 'clamp(1.6rem, 3vw, 2.2rem)' }}>Daily Tasks & Milestone Chests</h1>
          <p className="muted" style={{ marginTop: 6 }}>
            Complete quick daily tasks to earn activity points and unlock play-money coin chests. Resets at 00:00 IST ({countdown}).
          </p>
        </div>
        <div className="glass-card" style={{ padding: '12px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
          <Icon name="ui-coin" size={28} alt="" />
          <div>
            <div style={{ fontSize: '0.72rem', opacity: 0.75, fontWeight: 700 }}>PLAY-MONEY BALANCE</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#FDE68A' }}>{state?.coins ?? 0}</div>
          </div>
        </div>
      </div>

      {toast && (
        <div className="glass-card" style={{ padding: '10px 16px', marginBottom: 16, borderColor: '#22C55E', color: '#86EFAC', fontWeight: 700 }}>
          {toast}
        </div>
      )}

      {/* Milestone Progress Bar */}
      <section className="glass-card" style={{ padding: 20, marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <strong style={{ fontSize: '1rem' }}>Today’s Activity Points: {points} / 100</strong>
          <span className="muted" style={{ fontSize: '0.82rem' }}>Play-money only · No cash value</span>
        </div>

        <div style={{ height: 12, borderRadius: 99, background: 'rgba(255,255,255,0.08)', overflow: 'hidden', marginBottom: 16 }}>
          <div
            style={{
              width: `${Math.min(100, points)}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #FF2EA6, #FF9F1C, #00E5FF)',
              transition: 'width 0.3s ease'
            }}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
          {MILESTONE_CHESTS.map((chest) => {
            const claimed = state?.claimedChests?.includes(chest.points);
            const unlocked = points >= chest.points;
            return (
              <div
                key={chest.points}
                style={{
                  padding: 14,
                  borderRadius: 14,
                  border: unlocked ? '1px solid #FACC15' : '1px solid rgba(255,255,255,0.1)',
                  background: unlocked ? 'rgba(250, 204, 21, 0.08)' : 'rgba(255,255,255,0.02)',
                  textAlign: 'center'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 4 }}>
                  <Icon name={claimed ? 'nav-tasks' : unlocked ? 'ui-gift' : 'menu-privacy'} size={28} alt="" />
                </div>
                <div style={{ fontWeight: 800, fontSize: '0.9rem' }}>{chest.label} Chest</div>
                <div className="muted" style={{ fontSize: '0.78rem', marginBottom: 10 }}>
                  {chest.points} pts · +{chest.coins} coins
                </div>
                <button
                  type="button"
                  disabled={!unlocked || claimed}
                  className={`btn btn-sm ${unlocked && !claimed ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => {
                    const res = claimMilestoneChest(chest.points);
                    if (res.ok) {
                      setToast(`Opened ${chest.label} Chest! +${res.added} coins`);
                      refresh();
                    }
                  }}
                >
                  {claimed ? 'Claimed' : unlocked ? 'Open Chest' : `Need ${chest.points} pts`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Task Cards */}
      <section style={{ display: 'grid', gap: 12 }}>
        {DAILY_TASKS_LIST.map((task) => {
          const progress = state?.progressMap?.[task.id] || 0;
          const done = progress >= task.target;
          const claimed = state?.claimedTasks?.includes(task.id);
          return (
            <div
              key={task.id}
              className="glass-card"
              style={{ padding: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '1rem' }}>{task.title}</strong>
                  <span className="pill" style={{ fontSize: '0.72rem' }}>+{task.points} pts</span>
                  <span className="pill" style={{ fontSize: '0.72rem', color: '#FDE68A' }}>+{task.coins} coins</span>
                </div>
                <p className="muted" style={{ margin: '4px 0 0', fontSize: '0.84rem' }}>
                  {task.desc} ({progress}/{task.target})
                </p>
              </div>

              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {claimed ? (
                  <span className="pill active">Claimed ✓</span>
                ) : done ? (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      const res = claimDailyTask(task.id);
                      if (res.ok) {
                        setToast(`Completed "${task.title}"! +${res.added} coins & +${task.points} pts`);
                        refresh();
                      }
                    }}
                  >
                    Claim +{task.coins}
                  </button>
                ) : task.href ? (
                  <Link href={task.href} className="btn btn-secondary btn-sm">
                    Go Play →
                  </Link>
                ) : null}
              </div>
            </div>
          );
        })}
      </section>
    </main>
  );
}
