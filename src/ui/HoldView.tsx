import { useSignals } from "@preact/signals-react/runtime";
import type { Game } from "&core/Game";
import { FigureView } from "./FigureView";

export function HoldView({ game }: { game: Game }) {
  useSignals();

  return (
    <section className="panel hold-panel" aria-label="Held piece">
      <div className="panel-heading">
        <h2>Hold</h2>
        <span className={game.canHold ? 'hold-state ready' : 'hold-state'}>
          {game.canHold ? 'Ready' : 'Used'}
        </span>
      </div>
      <div className={game.canHold ? 'hold-slot' : 'hold-slot used'}>
        <FigureView figure={game.holded} />
      </div>
    </section>
  );
}
