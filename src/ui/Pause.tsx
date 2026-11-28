import { gameModes, type Game, type GameMode } from "&core/Game";
import { useSignals } from "@preact/signals-react/runtime";
import { useEffect, useRef } from "react";
import { formatTime } from "./StatsView";

const modes = Object.keys(gameModes) as GameMode[];

export function Pause({ game, onPlay, restart, replay }: {
  game: Game;
  onPlay: () => void;
  restart: (mode?: GameMode, shuffle?: boolean, play?: boolean) => void;
  replay?: { done: boolean; restart: () => void; exit: () => void };
}) {
  useSignals();
  const button = useRef<HTMLButtonElement>(null);
  const visible = game.isStop || game.isEnd || replay?.done;
  const result = game.result;

  useEffect(() => {
    if (visible && !document.querySelector('dialog[open]'))
      button.current?.focus({ preventScroll: true });
  }, [visible]);

  if (!visible) return null;
  if (replay) return (
    <section className="board-overlay" data-result={result ?? undefined} aria-labelledby="overlay-title">
      <div className="overlay-content">
        <h2 id="overlay-title">{replay.done ? 'Replay complete' : 'Replay paused'}</h2>
        <p className="run-result">{gameModes[game.mode].name} · {formatTime(game.time, true)}</p>
        <button ref={button} className="primary-action" onClick={replay.done ? replay.restart : onPlay}>
          {replay.done ? 'Watch again' : 'Resume replay'}
        </button>
        <div className="overlay-actions">
          <button onClick={replay.exit}>Exit replay</button>
        </div>
      </div>
    </section>
  );
  const initial = !game.hasStarted;
  const title = result === 'cleared' ? 'Sprint complete' : result === 'lost' ? 'Game over' :
    initial ? 'Select mode' : 'Paused';

  return (
    <section className="board-overlay" data-result={result ?? undefined} aria-labelledby="overlay-title">
      <div className="overlay-content">
        <h2 id="overlay-title">{title}</h2>
        {initial && (
          <div className="mode-list" aria-label="Game mode">
            {modes.map(id => (
              <button
                className="mode-option"
                key={id}
                aria-pressed={id === game.mode}
                onClick={() => {
                  if (id !== game.mode) restart(id, false, false);
                }}
              >
                <span className="mode-cursor" aria-hidden="true">›</span>
                <span><strong>{gameModes[id].name}</strong><small>{gameModes[id].detail}</small></span>
              </button>
            ))}
          </div>
        )}
        {result && (
          <p className="run-result">
            {result === 'cleared' ? formatTime(game.time, true) : `${game.stats.score.toLocaleString('en-US')} points`}
            {' · '}
            {result === 'cleared' ? '40 lines' : `${game.stats.lines} lines`}
          </p>
        )}
        <button
          ref={button}
          className="primary-action"
          onClick={() => result ? restart() : onPlay()}
        >
          {result ? 'Play again' : initial ? 'Start game' : 'Resume game'}
        </button>
        {!initial && (
          <div className="overlay-actions">
            {!result && <button onClick={() => restart()}>Retry seed</button>}
            <button onClick={() => restart(game.mode, true)}>New seed</button>
            <button onClick={() => restart(game.mode, false, false)}>Modes</button>
          </div>
        )}
      </div>
    </section>
  );
}
