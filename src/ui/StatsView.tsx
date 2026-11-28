import { SPRINT_LINES, type Game } from "&core/Game";
import type { Stats } from "&core/Stats";
import { looper } from "&utils/looper";
import { effect, signal, untracked, useComputed, type Signal } from "@preact/signals-react";
import { useSignals } from "@preact/signals-react/runtime";
import { useEffect, useMemo } from "react";

const number = new Intl.NumberFormat('en-US');

function ScoreStat({ stats }: { stats: Stats }) {
  const shown = useMemo(() => signal(untracked(() => stats.score)), [stats]);
  const current = useComputed(() => number.format(shown.value));

  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let position = shown.peek();
    let target = position;
    let stop: (() => void) | undefined;

    function settle() {
      stop?.();
      stop = undefined;
      position = target;
      shown.value = target;
    }

    function reduce() {
      if (motion.matches) settle();
    }

    motion.addEventListener('change', reduce);
    const unsubscribe = effect(() => {
      const next = stats.score;
      if (next === target) return;
      const decreased = next < target;
      target = next;
      if (decreased || motion.matches) {
        settle();
        return;
      }

      stop ??= looper(delta => {
        position += (target - position) * (1 - Math.exp(-delta / 88));
        if (target - position <= .5) settle();
        else shown.value = Math.round(position);
      }, Infinity);
    });

    return () => {
      unsubscribe();
      motion.removeEventListener('change', reduce);
      stop?.();
    };
  }, [stats, shown]);

  return (
    <div className="stat score">
      <dt>Score</dt>
      <dd>{current}</dd>
    </div>
  );
}

export function formatTime(ms: number, precise = false) {
  const seconds = Math.floor(ms / 1000);
  const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');
  const rest = String(seconds % 60).padStart(2, '0');
  return `${minutes}:${rest}${precise ? '.' + String(Math.floor(ms % 1000 / 10)).padStart(2, '0') : ''}`;
}

export function StatsView({ game, records }: {
  game: Game;
  records: { hiscore: Signal<number>; sprintBest: Signal<number> };
}) {
  useSignals();
  const sprint = game.mode === 'sprint';
  const { stats } = game;
  const best = useComputed(() => sprint
    ? records.sprintBest.value && formatTime(records.sprintBest.value, true) || '—'
    : number.format(records.hiscore.value)
  );
  const elapsed = useComputed(() => formatTime(game.time));
  const lines = useComputed(() => sprint ? `${Math.min(stats.lines, SPRINT_LINES)}/${SPRINT_LINES}` : stats.lines);
  const level = useComputed(() => stats.level);
  const progress = useComputed(() => {
    const percent = sprint ? 100 * Math.min(stats.lines, SPRINT_LINES) / SPRINT_LINES : 10 * (stats.lines % 10);
    return `${percent}%`;
  });

  return (
    <section className="stats-panel" aria-label="Run statistics">
      <dl className="stats">
        <ScoreStat stats={stats} />
        {game.mode !== 'zen' && <div className="stat best"><dt>{sprint ? 'Best time' : 'Best score'}</dt><dd>{best}</dd></div>}
        {game.mode === 'marathon' && <div className="stat level"><dt>Level</dt><dd>{level}</dd></div>}
        <div className="stat lines"><dt>Lines</dt><dd>{lines}</dd></div>
        <div className="stat timer"><dt>Time</dt><dd>{elapsed}</dd></div>
      </dl>
      {game.mode !== 'zen' && <div className="progress-track" aria-hidden="true"><i style={{ width: progress.value }} /></div>}
    </section>
  );
}

export function ClearFeedback({ stats, toast = false }: { stats: Stats; toast?: boolean }) {
  useSignals();
  const last = stats.lastClear;
  const clear = toast && last?.piece !== stats.fixed ? null : last;
  return (
    <div className={toast ? 'clear-toast' : 'clear-panel'} aria-live={toast ? 'off' : 'polite'}>
      {clear ? (
        <div key={clear.piece} className="clear-event">
          <strong>{clear.name}</strong>
          <span>+{number.format(clear.points)}{clear.combo > 0 && ` · Combo ×${clear.combo}`}</span>
          {clear.backToBack && <small>Back-to-back</small>}
        </div>
      ) : null}
    </div>
  );
}
