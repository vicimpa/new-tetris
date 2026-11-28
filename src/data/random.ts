export function newSeed() {
  return 1 + Math.floor(Math.random() * 999_999_999);
}

export function readSeed() {
  const hash = location.hash.slice(1);
  const seed = Number(hash);
  return /^-?\d+$/.test(hash) && Number.isSafeInteger(seed) && seed === (seed | 0) && seed
    ? seed
    : newSeed();
}

export function writeSeed(seed: number) {
  const hash = `#${seed}`;
  if (location.hash !== hash)
    history.replaceState(history.state, '', hash);
}
