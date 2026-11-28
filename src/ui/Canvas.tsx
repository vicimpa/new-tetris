import { Render } from "&core/Render";
import { cancelPaint, invalidatePaint, looper } from "&utils/looper";
import type { RenderTask } from "&utils/renderProfile";
import { effect } from "@preact/signals-react";
import { type JSX, useEffect, useRef } from "react";
import { useEvent } from "&hooks/useEvent";

type Paint = (ctx: Render) => void;

export type CanvasProps = {
  draw?: () => Paint;
  loop?: (ctx: Render, delta: number, time: number) => void | false;
  loopWhen?: () => boolean;
  profile?: RenderTask;
} & Omit<JSX.IntrinsicElements['canvas'], 'ref' | 'children'>;

export function Canvas({ draw, loop, loopWhen, profile, width, height, ...props }: CanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const animate = useEvent(loop ?? (() => {}));
  const animated = Boolean(loop);

  useEffect(() => {
    if (!ref.current || !draw) return;
    const ctx = Render.fromCanvas(ref.current);
    let latest: Paint;
    const paint = () => latest(ctx);
    // Collect reactive reads immediately and keep only the latest paint for the next frame.
    const unsubscribe = effect(() => {
      latest = draw();
      invalidatePaint(paint, profile);
    });
    return () => {
      unsubscribe();
      cancelPaint(paint);
    };
  }, [draw, profile, width, height]);

  useEffect(() => {
    if (!ref.current || !animated) return;
    const ctx = Render.fromCanvas(ref.current);
    return effect(() => {
      if (loopWhen && !loopWhen()) return;
      const stop = looper((delta, time) => animate(ctx, delta, time), 100, profile);
      return () => {
        stop();
        ctx.resetTransform();
        ctx.clearRect(0, 0, ctx.width, ctx.height);
      };
    });
  }, [animated, animate, loopWhen, profile, width, height]);

  return <canvas ref={ref} width={width} height={height} {...props} />;
}
