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

const CHEST_ICON_BY_PTS = {
  10: 'chest-bronze',
  40: 'chest-silver',
  70: 'chest-gold',
  100: 'chest-grand'
};

const TASK_ICON_BY_ID = {
  checkin: 'ui-gift',
  play_any: 'nav-games',
  win_any: 'task-win',
  explore_3: 'task-explore',
  multiplayer: 'nav-multiplayer'
};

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
  const [openedChest, setOpenedChest] = useState(null);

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

  const sortedTasks = state
    ? [...DAILY_TASKS_LIST].sort((a, b) => {
        const aDone = (state.progressMap?.[a.id] || 0) >= a.target;
        const bDone = (state.progressMap?.[b.id] || 0) >= b.target;
        const aClaimed = state.claimedTasks?.includes(a.id);
        const bClaimed = state.claimedTasks?.includes(b.id);
        const aReady = aDone && !aClaimed ? 0 : aClaimed ? 2 : 1;
        const bReady = bDone && !bClaimed ? 0 : bClaimed ? 2 : 1;
        return aReady - bReady;
      })
    : DAILY_TASKS_LIST;

  return (
    <main className="tp-page-shell tp-tasks-shell">
      <div className="tp-tasks-header">
        <div>
          <span className="tp-chip">DAILY ACTIVITY</span>
          <h1 style={{ margin: '10px 0 6px', fontSize: 'clamp(1.65rem, 3vw, 2.25rem)' }}>
            Daily Tasks &amp; Milestone Chests
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <span className="muted" style={{ fontSize: '0.9rem' }}>
              Earn activity points to unlock play-money coin chests. Resets at 00:00 IST
            </span>
            <span className="tp-tasks-timer">
              <Icon name="ui-timer" size={16} alt="" />
              <span>{countdown}</span>
            </span>
          </div>
        </div>

        <div className="tp-glass tp-tasks-balance">
          <Icon name="ui-coin" size={28} alt="" />
          <div>
            <div style={{ fontSize: '0.72rem', opacity: 0.78, fontWeight: 700, letterSpacing: '0.06em' }}>
              PLAY-MONEY BALANCE
            </div>
            <div style={{ fontSize: '1.3rem', fontWeight: 900, color: '#FDE68A' }}>
              {state === null ? '—' : state.coins}
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <div className="tp-glass tp-tasks-toast" role="status">
          {toast}
        </div>
      )}

      {state === null ? (
        <div className="tp-tasks-skeleton" aria-busy="true" aria-label="Loading daily tasks">
          <div className="tp-glass" style={{ height: 220, opacity: 0.55 }} />
          <div className="tp-glass" style={{ height: 88, opacity: 0.45 }} />
          <div className="tp-glass" style={{ height: 88, opacity: 0.35 }} />
        </div>
      ) : (
        <>
          {/* Progress Hero + Milestone Bar */}
          <section className="tp-glass tp-tasks-hero">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8, marginBottom: 24 }}>
              <div>
                <div className="muted" style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.06em' }}>
                  TODAY&apos;S PROGRESS
                </div>
                <div style={{ fontSize: 'clamp(1.7rem, 3.2vw, 2.3rem)', fontWeight: 900, lineHeight: 1.15 }}>
                  <span style={{ color: 'var(--cyan)' }}>{points}</span>{' '}
                  <span className="muted" style={{ fontSize: '1.05rem', fontWeight: 700 }}>/ 100 points</span>
                </div>
              </div>
              <span className="muted" style={{ fontSize: '0.8rem' }}>Play-money only · No cash value</span>
            </div>

            <div className="tp-milestone-track-wrap">
              <div className="tp-milestone-track" role="progressbar" aria-valuenow={Math.min(100, points)} aria-valuemin={0} aria-valuemax={100}>
                <div className="tp-milestone-fill" style={{ width: `${Math.min(100, points)}%` }} />
              </div>

              {MILESTONE_CHESTS.map((chest) => {
                const claimed = state.claimedChests?.includes(chest.points);
                const unlocked = points >= chest.points;
                const baseIcon = CHEST_ICON_BY_PTS[chest.points] || 'chest-gold';
                const iconName = claimed ? `${baseIcon}-open` : baseIcon;
                return (
                  <div
                    key={chest.points}
                    className={`tp-milestone-pin${unlocked ? ' is-unlocked' : ''}${claimed ? ' is-claimed' : ''}`}
                    style={{ left: `${chest.points}%` }}
                  >
                    <Icon name={iconName} size={28} alt={`${chest.label} milestone`} />
                    <span className="tp-milestone-pts">{chest.points}</span>
                  </div>
                );
              })}
            </div>

            <div className="tp-chests-grid">
              {MILESTONE_CHESTS.map((chest) => {
                const claimed = state.claimedChests?.includes(chest.points);
                const unlocked = points >= chest.points;
                const ready = unlocked && !claimed;
                const baseIcon = CHEST_ICON_BY_PTS[chest.points] || 'chest-gold';
                const iconName = claimed ? `${baseIcon}-open` : baseIcon;
                const isAnimating = openedChest === chest.points;

                return (
                  <div
                    key={chest.points}
                    className={`tp-glass tp-chest-card${ready ? ' is-ready' : ''}${claimed ? ' is-claimed' : ''}${isAnimating ? ' is-opening' : ''}`}
                  >
                    {!unlocked && (
                      <span className="tp-chest-lock" aria-label="Locked">
                        <Icon name="task-lock" size={16} alt="" />
                      </span>
                    )}
                    <div className={`tp-chest-icon-wrap${!unlocked ? ' is-dim' : ''}`}>
                      <Icon name={iconName} size={46} alt={`${chest.label} Chest`} />
                    </div>
                    <div style={{ fontWeight: 800, fontSize: '0.96rem' }}>{chest.label} Chest</div>
                    <div className="muted" style={{ fontSize: '0.8rem', marginBottom: 12 }}>
                      {chest.points} pts · +{chest.coins} coins
                    </div>
                    <button
                      type="button"
                      disabled={!ready}
                      className={`btn btn-sm ${ready ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ width: '100%', minHeight: 44 }}
                      onClick={() => {
                        const res = claimMilestoneChest(chest.points);
                        if (res.ok) {
                          setOpenedChest(chest.points);
                          setTimeout(() => setOpenedChest(null), 420);
                          setToast(`+${res.added} coins from ${chest.label} Chest!`);
                          refresh();
                        }
                      }}
                    >
                      {claimed ? 'Claimed ✓' : ready ? `Open chest +${chest.coins} coins` : `Need ${chest.points} pts`}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Task List */}
          <section className="tp-tasks-list" aria-label="Daily tasks">
            {sortedTasks.map((task) => {
              const progress = Math.min(task.target, state.progressMap?.[task.id] || 0);
              const done = progress >= task.target;
              const claimed = state.claimedTasks?.includes(task.id);
              const ready = done && !claimed;
              const pct = Math.round((progress / Math.max(1, task.target)) * 100);
              const iconName = TASK_ICON_BY_ID[task.id] || 'nav-tasks';

              return (
                <div key={task.id} className={`tp-glass tp-task-row${ready ? ' is-ready' : ''}`}>
                  <div className="tp-task-main">
                    <div className="tp-task-icon">
                      <Icon name={iconName} size={32} alt="" />
                    </div>
                    <div className="tp-task-copy">
                      <strong style={{ fontSize: '1rem', display: 'block' }}>{task.title}</strong>
                      <p className="muted" style={{ margin: '2px 0 8px', fontSize: '0.84rem' }}>
                        {task.desc} ({progress}/{task.target})
                      </p>
                      <div className="tp-task-mini-bar">
                        <div className="tp-task-mini-fill" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </div>

                  <div className="tp-task-actions">
                    <div className="tp-task-rewards">
                      <span className="tp-reward-pill">
                        <Icon name="task-points" size={16} alt="" />
                        <span>+{task.points} pts</span>
                      </span>
                      <span className="tp-reward-pill is-coin">
                        <Icon name="ui-coin" size={16} alt="" />
                        <span>+{task.coins}</span>
                      </span>
                    </div>

                    {claimed ? (
                      <span className="tp-task-done">Claimed ✓</span>
                    ) : ready ? (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm tp-task-btn"
                        onClick={() => {
                          const res = claimDailyTask(task.id);
                          if (res.ok) {
                            setToast(`+${res.added} coins & +${task.points} pts!`);
                            refresh();
                          }
                        }}
                      >
                        Claim +{task.coins}
                      </button>
                    ) : task.href ? (
                      <Link href={task.href} className="btn btn-secondary btn-sm tp-task-btn">
                        Go Play
                      </Link>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </section>
        </>
      )}
    </main>
  );
}
