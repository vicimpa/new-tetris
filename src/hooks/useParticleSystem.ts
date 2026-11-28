import type { Render } from "&core/Render";
import { signal } from "@preact/signals-react";
import { useMemo } from "react";
import { useEvent } from "./useEvent";

type Particle = (ctx: Render, delta: number) => boolean | void;

export function useParticleSystem<A extends unknown[]>(fn: (...args: A) => Particle) {
  const maker = useEvent(fn);
  return useMemo(() => {
    const items = new Set<Particle>();
    const active = signal(false);
    return {
      active,
      spawn(count: number, ...args: A) {
        while (count-- > 0) items.add(maker(...args));
        active.value = items.size > 0;
      },
      clear() {
        items.clear();
        active.value = false;
      },
      render(ctx: Render, delta: number) {
        items.forEach(run => {
          if (run(ctx, delta) === false) items.delete(run);
        });
        active.value = items.size > 0;
      },
    };
  }, [maker]);
}
