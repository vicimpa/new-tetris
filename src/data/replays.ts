import { parseReplay, type Replay } from "&core/Replay";

const KEY = 'lastReplay';

export function readReplay() {
  try {
    const saved = localStorage.getItem(KEY);
    return saved ? parseReplay(saved) : null;
  } catch {
    return null;
  }
}

export function saveReplay(replay: Replay) {
  try {
    localStorage.setItem(KEY, JSON.stringify(replay));
    return true;
  } catch {
    return false;
  }
}

export function downloadReplay(replay: Replay) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(replay)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.download = `new-tetris-${replay.seed}.json`;
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
