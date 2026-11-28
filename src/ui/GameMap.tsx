import type { Game } from "&core/Game";
import type { Render } from "&core/Render";
import { cellColor } from "&data/colors";
import { dangerInterval, WARNING_ROWS } from "&data/danger";
import { useCallback } from "react";
import { useSignals } from "@preact/signals-react/runtime";
import type { CSSProperties } from "react";
import { Canvas } from "./Canvas";
import { Particles } from "./Particles";

const size = 36;
const warningRows = Array.from({ length: WARNING_ROWS }, (_, row) => row);

function StackWarning({ game }: { game: Game }) {
  useSignals();
  const pressure = game.pressure;
  const rows = pressure === 'clear' ? WARNING_ROWS : game.rowsToTopOut;
  return (
    <div
      className="stack-warning"
      data-pressure={pressure}
      data-paused={game.isStop}
      style={{
        top: `${-100 * (game.topOutY - game.visibleHeight) / game.visibleHeight}%`,
        '--warning-band': `${100 * WARNING_ROWS / game.topOutY}%`,
        '--warning-beat': `${dangerInterval(rows)}ms`,
      } as CSSProperties}
    >
      <div className="warning-limit" aria-hidden="true" />
      <div className="warning-meter" aria-hidden="true">
        {warningRows.map(row => <i key={row} data-filled={row >= rows} />)}
      </div>
      <div className="warning-label" role="status">
        {pressure !== 'clear' && (
          <>
            <strong>{pressure === 'critical' ? 'Top-out danger' : 'Stack high'}</strong>
            <span>{rows ? `${rows} ${rows === 1 ? 'row' : 'rows'} left` : 'At the limit'}</span>
          </>
        )}
      </div>
    </div>
  );
}

function RoundSweep({ game }: { game: Game }) {
  useSignals();
  const result = game.result;
  if (!result) return null;
  const reserve = result === 'lost' ? game.topOutY - game.visibleHeight : 0;
  return (
    <div
      className="round-sweep"
      data-result={result}
      style={{ top: `${-100 * reserve / game.visibleHeight}%` }}
      aria-hidden="true"
    />
  );
}

function clear(ctx: Render) {
  ctx.resetTransform();
  ctx.clearRect(0, 0, ctx.width, ctx.height);
  ctx.transform(1, 0, 0, -1, 0, ctx.height);
}

export function GameMap({ game }: { game: Game }) {
  const dimensions = { width: game.width * size, height: game.height * size };
  const surface = { height: `${100 * game.height / game.visibleHeight}%` };
  const stack = useCallback(() => {
    const map = game.map;
    return (ctx: Render) => {
      clear(ctx);
      for (let y = 0; y < map.height; y++) {
        for (let x = 0; x < game.width; x++) {
          const value = map.get(x, y);
          if (value) ctx.drawBlock(x, y, size, cellColor(value));
        }
      }
    };
  }, [game]);

  const active = useCallback(() => {
    const { now, x, y, lastY, isLastY, hasStarted } = game;
    const lock = isLastY && game.mode !== 'zen' ? game.waitTime / game.fixDelay : 0;
    return (ctx: Render) => {
      clear(ctx);
      if (!now || !hasStarted) return;
      if (lastY < y) now.each((v, dx, dy) => {
        if (v) ctx.drawGhost(x + dx, lastY + dy, size);
      });
      now.each((v, dx, dy) => {
        if (v) ctx.drawBlock(x + dx, y + dy, size, cellColor(v), lock);
      });
    };
  }, [game]);

  return (
    <>
      <div className="board-entry-area" aria-hidden="true" />
      <StackWarning game={game} />
      <Canvas className="board-canvas board-stack" aria-hidden="true" style={surface} {...dimensions} draw={stack} profile="stack" />
      <Canvas className="board-canvas board-active" aria-hidden="true" style={surface} {...dimensions} draw={active} profile="piece" />
      <Particles size={size} game={game} />
      <RoundSweep game={game} />
    </>
  );
}
