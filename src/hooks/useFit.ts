import { useEffect } from "react";

const { min, max } = Math;

export function useFit(padding = 24) {
  useEffect(() => {
    const app = document.getElementById('app');
    const game = app?.querySelector('.game');
    const root = document.documentElement;
    if (!app || !game) return;

    const nodes = () => [game, ...game.querySelectorAll('.side, .stats, .helps')];

    const fit = () => {
      app.style.transform = 'none';

      const vw = root.clientWidth;
      const vh = root.clientHeight;

      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const node of nodes()) {
        const r = node.getBoundingClientRect();
        if (!r.width && !r.height) continue;
        minX = min(minX, r.left);
        minY = min(minY, r.top);
        maxX = max(maxX, r.right);
        maxY = max(maxY, r.bottom);
      }
      if (!isFinite(minX)) return;

      const map = (game.querySelector('.map') ?? game).getBoundingClientRect();
      const bx = map.left + map.width / 2;
      const by = map.top + map.height / 2;
      minY = min(minY, map.top - map.height * 0.14);

      const halfW = max(bx - minX, maxX - bx);
      const halfH = max(by - minY, maxY - by);
      if (!halfW || !halfH) return;

      const s = min((vw / 2 - padding) / halfW, (vh / 2 - padding) / halfH);

      app.style.transformOrigin = '0 0';
      app.style.transform = `translate(${vw / 2 - bx * s}px, ${vh / 2 - by * s}px) scale(${s})`;
    };

    fit();
    const raf = requestAnimationFrame(() => (fit(), requestAnimationFrame(fit)));
    const timers = [50, 150, 400, 800].map(t => setTimeout(fit, t));

    addEventListener('resize', fit);
    addEventListener('load', fit);

    const ro = new ResizeObserver(fit);
    for (const node of nodes()) ro.observe(node);

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      removeEventListener('resize', fit);
      removeEventListener('load', fit);
      ro.disconnect();
    };
  }, []);
}
