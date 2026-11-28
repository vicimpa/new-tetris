import type { Game } from "&core/Game";
import { useCallback, useEffect } from "react";
import { batch } from "@preact/signals-react";
import { Canvas } from "./Canvas";
import { cellColor } from "&data/colors";
import { useParticleSystem } from "&hooks/useParticleSystem";
import { rand } from "&utils/math";
import { effects } from "&data/config";

const SIDE_MARGIN = 8;
const LOWER_MARGIN = 8;
const UPPER_MARGIN = 12;

type Shard = {
  x: number; y: number; vx: number; vy: number;
  color: string; edge?: boolean; scale: number;
  life: number; gravity: number; opacity: number;
};

export function Particles({ size, game }: { size: number; game: Game }) {
  const shards = useParticleSystem(({ x, y, vx, vy, color, edge, scale, life, gravity, opacity }: Shard) => {
    let age = 0;
    const extent = scale * size;

    return (ctx, delta) => {
      age += delta;
      if (age >= life) return false;
      const step = delta / 1000;
      vx *= Math.exp(-step * 1.45);
      vy -= gravity * step;
      x += vx * step;
      y += vy * step;
      const alpha = opacity * (1 - age / life) ** 1.1;
      const left = x * size - extent / 2;
      const bottom = y * size - extent / 2;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.fillRect(left, bottom, extent, extent);
      if (edge) {
        ctx.globalAlpha = alpha * .47;
        ctx.fillStyle = '#fff';
        ctx.fillRect(left, bottom + extent * .72, extent, extent * .28);
      }
    };
  });

  const trails = useParticleSystem((columns: readonly number[], bottom: number, top: number, color: string, intensity: number) => {
    const start = bottom * size;
    const end = top * size;
    let age = 0;

    return (ctx, delta) => {
      age += delta;
      if (age >= 245) return false;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = .62 * intensity * (1 - age / 245) ** 2;
      const light = ctx.createLinearGradient(0, start, 0, end);
      light.addColorStop(0, '#fff');
      light.addColorStop(.17, color);
      light.addColorStop(1, '#ffffff00');
      ctx.fillStyle = light;
      const half = size * (.36 - age / 1500);
      for (const x of columns) ctx.fillRect((x + .5) * size - half, start, half * 2, end - start);
      ctx.restore();
    };
  });

  const flashes = useParticleSystem((blocks: { x: number; y: number }[]) => {
    let age = 0;
    return (ctx, delta) => {
      age += delta;
      if (age >= 400) return false;
      for (const { x, y } of blocks) ctx.drawBlink(x, y, size, age / 400);
    };
  });

  const waves = useParticleSystem((y: number, intensity: number) => {
    let age = 0;
    return (ctx, delta) => {
      age += delta;
      if (age >= 260) return false;
      const progress = age / 260;
      const center = (y + .5) * size;
      const spread = size * (.3 + progress * 1.4);
      const halo = ctx.createLinearGradient(0, center - spread, 0, center + spread);
      halo.addColorStop(0, '#acffff00');
      halo.addColorStop(.5, '#eeffff');
      halo.addColorStop(1, '#acffff00');
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(.86, .76 * intensity) * (1 - progress) ** 2;
      ctx.fillStyle = halo;
      const extension = 1.8 * progress * size;
      ctx.fillRect(-extension, center - spread, game.width * size + extension * 2, spread * 2);
      ctx.restore();
    };
  });

  const rings = useParticleSystem((
    x: number, y: number, color: string, reach: number, intensity: number, special: boolean,
  ) => {
    const life = special ? 440 : 215;
    let age = 0;

    return (ctx, delta) => {
      age += delta;
      if (age >= life) return false;
      const progress = age / life;
      const radius = reach * size * (.1 + .9 * (1 - (1 - progress) ** 2));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(.87, .65 * intensity) * (1 - progress) ** 2;
      ctx.strokeStyle = color;
      ctx.lineWidth = (special ? .06 : .04) * size;
      ctx.beginPath();
      ctx.ellipse(x * size, y * size, radius, radius * (special ? .6 : .22), 0, 0, Math.PI * 2);
      ctx.stroke();
      if (special) {
        ctx.lineWidth *= .5;
        ctx.beginPath();
        ctx.ellipse(x * size, y * size, radius * .76, radius * .43, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    };
  });

  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const clear = () => batch(() => {
      shards.clear();
      trails.clear();
      flashes.clear();
      waves.clear();
      rings.clear();
    });
    const reduce = () => { if (motion.matches) clear(); };
    motion.addEventListener('change', reduce);

    const unsubscribe = game.subscribeMany({
      dropLines(_map, rows) {
        const intensity = effects.drop.peek();
        if (!rows.size || motion.matches || !intensity) return;
        batch(() => rows.forEach((row, y) => {
          waves.spawn(1, y, intensity);
          row.forEach((value, x) => {
            const color = cellColor(value);
            const count = Math.round(rand(13, 24) * intensity);
            for (let i = 0; i < count; i++) {
              shards.spawn(1, {
                x: x + rand(1), y: y + rand(1), color, edge: i % 3 === 0,
                vx: rand(-13, 13) + (x - (game.width - 1) / 2) * .65,
                vy: rand(7, 36), gravity: rand(44, 75),
                scale: rand(.10, .29), life: rand(580, 1030), opacity: 1,
              });
            }
          });
        }));
      },
      dash(drop) {
        const intensity = effects.dash.peek();
        if (!drop || motion.matches || !intensity) return;
        const [figure, x, y, landing] = drop;
        const travel = y - landing;
        if (travel < 1) return;
        const rect = figure.rect();
        const columns = new Set<number>();

        batch(() => {
          figure.each((value, dx, dy) => {
            if (!value) return;
            const color = cellColor(value);
            columns.add(x + dx);
            const count = Math.ceil((3 + travel * 1.15) * intensity);
            for (let i = 0; i < count; i++) {
              shards.spawn(1, {
                x: x + dx + rand(.05, .95), y: landing + dy + rand(travel + 1),
                color: i % 4 === 0 ? '#fff' : color,
                vx: rand(-3.4, 3.4), vy: rand(4, 17), gravity: 9,
                scale: rand(.045, .145), life: rand(290, 590), opacity: .85,
              });
            }
            const impact = Math.ceil(Math.min(7, travel / 2) * intensity);
            for (let i = 0; i < impact; i++) {
              shards.spawn(1, {
                x: x + dx + rand(1), y: landing + dy + .2,
                color, edge: true, vx: rand(-16, 16), vy: rand(1, 7), gravity: 36,
                scale: rand(.065, .16), life: rand(260, 470), opacity: .9,
              });
            }
          });
          trails.spawn(1, [...columns], landing + rect.y, y + rect.bottom + 1,
            cellColor(figure.raw.flat().find(Boolean)!), Math.min(1.4, intensity));
          if (travel >= 5)
            rings.spawn(1, x + rect.left + rect.width / 2, landing + rect.y + .15,
              '#d7f9ff', Math.min(3.4, 1 + travel * .12), intensity, false);
        });
      },
      newBlocks(blocks) {
        if (!motion.matches && blocks.length) flashes.spawn(1, blocks);
      },
      finish(result) {
        const intensity = effects.drop.peek();
        if (motion.matches || !intensity) return;
        const won = result === 'cleared';
        const y = won ? 1 : game.topOutY;
        const color = won ? '#ffcc67' : '#ff526d';
        const highlight = won ? '#fff0bd' : '#ffb5a8';
        const count = Math.round((won ? 76 : 60) * intensity);

        batch(() => {
          rings.spawn(1, game.width / 2, y, highlight, 8, intensity, true);
          for (let i = 0; i < count; i++) {
            shards.spawn(1, {
              x: rand(0, game.width), y: y + rand(-.35, .35),
              vx: rand(-11, 11), vy: won ? rand(14, 35) : rand(-10, 3),
              color: i % 3 === 0 ? highlight : color, edge: i % 4 === 0,
              gravity: won ? 27 : 42, scale: rand(.06, .21), life: rand(470, 1160), opacity: .94,
            });
          }
        });
      },
    });

    const stopSpecials = game.stats.subscribe('lock', (count, spin, perfect) => {
      const intensity = effects.drop.peek();
      if ((!spin && !perfect && count !== 4) || !intensity || motion.matches) return;
      const x = spin && !perfect ? game.x + 1.5 : game.width / 2;
      const y = game.y + (spin ? 1.5 : .5);
      const color = perfect ? '#91ffce' : spin ? '#e3aaff' : '#56edeb';
      rings.spawn(1, x, y, color, perfect ? 7.5 : spin ? 4.2 : 6, intensity, true);
    });

    return () => {
      unsubscribe();
      stopSpecials();
      motion.removeEventListener('change', reduce);
      clear();
    };
  }, [game, shards, trails, flashes, waves, rings]);

  const running = useCallback(() => (
    shards.active.value || trails.active.value || flashes.active.value || waves.active.value || rings.active.value
  ), [shards, trails, flashes, waves, rings]);

  const columnCount = game.width + 2 * SIDE_MARGIN;
  const rowCount = game.height + LOWER_MARGIN + UPPER_MARGIN;

  return (
    <Canvas
      className="board-canvas board-particles"
      aria-hidden="true"
      profile="particles"
      width={columnCount * size}
      height={rowCount * size}
      style={{
        left: `${-100 * SIDE_MARGIN / game.width}%`,
        bottom: `${-100 * LOWER_MARGIN / game.visibleHeight}%`,
        width: `${100 * columnCount / game.width}%`,
        height: `${100 * rowCount / game.visibleHeight}%`,
      }}
      loopWhen={running}
      loop={(ctx, delta) => batch(() => {
        ctx.resetTransform();
        ctx.clearRect(0, 0, ctx.width, ctx.height);
        ctx.transform(1, 0, 0, -1, SIDE_MARGIN * size, ctx.height - LOWER_MARGIN * size);
        waves.render(ctx, delta);
        trails.render(ctx, delta);
        rings.render(ctx, delta);
        flashes.render(ctx, delta);
        shards.render(ctx, delta);
      })}
    />
  );
}
