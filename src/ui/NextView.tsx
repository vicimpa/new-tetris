import type { Game } from "&core/Game";
import { array } from "&utils/array";
import { FigureView } from "./FigureView";
import { useSignals } from "@preact/signals-react/runtime";

export function NextView({ game }: { game: Game }) {
  useSignals();

  return (
    <section className="panel next-panel" aria-label="Upcoming pieces">
      <div className="panel-heading"><h2>Next</h2></div>
      <ol className="queue">
        {array(game.queue.size, i => (
          <li key={i} className={i === 0 ? 'next-piece imminent' : 'next-piece'}>
            <FigureView figure={game.queue.get(i)} />
          </li>
        ))}
      </ol>
    </section>
  );
}
