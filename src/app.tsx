import { useShaker } from "&hooks/useShaker";
import { useSounds } from "&hooks/useSounds";
import { GameMap } from "&ui/GameMap";
import { BoardHeading } from "&ui/BoardHeading";
import { ClearFeedback, StatsView } from "&ui/StatsView";
import { Helps, KeyHints } from "&ui/Helps";
import { Pause } from "&ui/Pause";
import { Settings } from "&ui/Settings";
import { HoldView } from "&ui/HoldView";
import { NextView } from "&ui/NextView";
import { TouchPad } from "&ui/TouchPad";
import { ReplayMenu } from "&ui/ReplayMenu";
import { Mesh } from "&ui/Mesh";
import { RenderProfiler } from "&ui/RenderProfiler";
import { useGame } from "&hooks/useGame";
import { useStats } from "&hooks/useStats";
import { useController } from "&hooks/useController";
import { useTouch } from "&hooks/useTouch";
import { useGamepad } from "&hooks/useGamepad";
import { useSignals } from "@preact/signals-react/runtime";
import { useEffect, useRef } from "react";

export function App() {
  useSignals();
  const { game, restart, player, snapshot, watch, stopWatching } = useGame();
  const replayEnded = player?.done.value ?? false;
  const records = useStats(game, !player);
  const board = useRef<HTMLDivElement>(null);
  const arcade = useRef<HTMLElement>(null);
  useShaker(game, arcade);

  function togglePause() {
    if (replayEnded) return;
    if (!game.pause()) board.current?.focus({ preventScroll: true });
  }

  function pauseForMenu() {
    if (!game.isStop && !game.isEnd && !replayEnded) game.pause();
  }

  const ctrl = useController(game, togglePause, !player);
  const gamepad = useGamepad(game, arcade, togglePause, !player, replayEnded);
  useTouch(game, board, !player);
  useSounds(game, replayEnded);

  useEffect(() => {
    if (game.hasStarted && !game.isStop) board.current?.focus({ preventScroll: true });
  }, [game]);

  const active = !game.isStop && !game.isEnd && !replayEnded;
  const status = player ? (replayEnded ? 'Complete' : game.isStop ? 'Paused' : 'Replay') : game.result === 'cleared' ? 'Complete' : game.result === 'lost' ? 'Game over' :
    game.isStop ? (game.hasStarted ? 'Paused' : 'Ready') : 'Playing';

  return (
    <main className="arcade" ref={arcade}>
      <Mesh game={game} board={board} />
      <header className="app-bar">
        <h1>New Tetris</h1>
        <div className="toolbar">
          <Helps ctrl={ctrl} gamepad={gamepad} onOpen={pauseForMenu} />
          <Settings ctrl={ctrl} onOpen={pauseForMenu} />
          {!player && <ReplayMenu snapshot={snapshot} watch={watch} onOpen={pauseForMenu} />}
          {player && (
            <button className="toolbar-button" aria-label="Exit replay" onClick={stopWatching}>
              <span className="toolbar-icon" aria-hidden="true">×</span><span className="button-label">Exit</span>
            </button>
          )}
          <button
            className="toolbar-button pause-button"
            disabled={game.isEnd || replayEnded}
            onClick={togglePause}
            aria-label={active ? 'Pause game' : game.hasStarted ? 'Resume game' : 'Start game'}
          >
            <span aria-hidden="true" className={active ? 'pause-icon' : 'play-icon'} />
            <span className="button-label">{active ? 'Pause' : game.hasStarted ? 'Resume' : 'Start'}</span>
          </button>
        </div>
      </header>

      <div className="cabinet">
        <aside className="left-rail">
          <HoldView game={game} />
          <ClearFeedback stats={game.stats} />
          <StatsView game={game} records={records} />
        </aside>

        <section className="board-column" aria-label="Game">
          <BoardHeading game={game} active={active} status={status} />
          <div className="board-shell" ref={board} tabIndex={-1} aria-label="Game board">
            <div className="playfield">
              <GameMap game={game} />
            </div>
            {!game.isEnd && <ClearFeedback stats={game.stats} toast />}
            <Pause
              game={game} onPlay={togglePause} restart={restart}
              replay={player ? { done: replayEnded, restart: () => watch(player.replay), exit: stopWatching } : undefined}
            />
          </div>
        </section>

        <aside className="right-rail">
          <NextView game={game} />
          {!player && <KeyHints ctrl={ctrl} />}
        </aside>
      </div>

      {!player && <TouchPad game={game} />}
      <footer className="arcade-footer">
        <span>Seed <b>{game.seed}</b></span>
        {gamepad === 'connected' && <span className="pad-status" role="status">Gamepad connected</span>}
        <a target="_blank" rel="noreferrer" href="https://github.com/vicimpa/new-tetris">
          GitHub <span aria-hidden="true">↗</span>
        </a>
      </footer>
      <RenderProfiler />
    </main>
  );
}
