import { gameModes } from "&core/Game";
import { parseReplay, type Replay } from "&core/Replay";
import { downloadReplay, readReplay, saveReplay } from "&data/replays";
import { useState } from "react";
import { Menu } from "./Menu";
import { formatTime } from "./StatsView";

export function ReplayMenu({ snapshot, watch, onOpen }: {
  snapshot: () => Replay | null;
  watch: (replay: Replay) => void;
  onOpen: () => void;
}) {
  const [last, setLast] = useState<Replay | null>(null);
  const [current, setCurrent] = useState<Replay | null>(null);
  const [message, setMessage] = useState('');
  const play = (replay: Replay, target: HTMLElement) => {
    target.closest('dialog')?.close();
    watch(replay);
  };

  return (
    <Menu title="Replays" icon="↻" onOpen={() => {
      onOpen();
      setLast(readReplay());
      setCurrent(snapshot());
      setMessage('');
    }}>
      <div className="settings-list">
        {last && (
          <button className="settings-entry" onClick={e => play(last, e.currentTarget)}>
            Watch saved replay · {gameModes[last.mode].name} · {formatTime(last.duration)}
          </button>
        )}
        {current && (
          <button className="settings-entry" onClick={() => {
            if (saveReplay(current)) {
              setLast(current);
              setMessage('Current run saved.');
            } else {
              setMessage('Local storage is full. Download this replay to keep it.');
            }
          }}>Save current run</button>
        )}
        {(current || last) && (
          <button className="settings-entry" onClick={() => downloadReplay((current || last)!)}>Download replay</button>
        )}
        <label className="replay-import">
          Open replay file
          <input type="file" accept=".json,application/json" onChange={async e => {
            const input = e.currentTarget;
            const file = input.files?.[0];
            if (!file) return;
            try {
              if (file.size > 3_000_000) throw new Error('Replay file is too large.');
              play(parseReplay(await file.text()), input);
            } catch (error) {
              setMessage(error instanceof Error ? error.message : 'Could not open replay.');
            } finally {
              input.value = '';
            }
          }} />
        </label>
        {message && <p className="gamepad-help" role="status">{message}</p>}
      </div>
    </Menu>
  );
}
