import { loadImage } from "&utils/image";
import boxSrc from "&img/box.svg";
import { makeStore } from "&utils/store";

const box = await loadImage(boxSrc, 32, 32, true);

export class Render extends CanvasRenderingContext2D {
  get width() { return this.canvas.width; }
  get height() { return this.canvas.height; }

  drawBlink(x: number, y: number, size: number, t: number) {
    const top = (y + 1) * size;
    const center = top - t * size;
    const gleam = this.createLinearGradient(0, center - size * .34, 0, center + size * .34);
    gleam.addColorStop(0, '#ffffff00');
    gleam.addColorStop(.45, '#ffffffdf');
    gleam.addColorStop(1, '#ffffff00');
    this.save();
    this.globalCompositeOperation = 'lighter';
    this.globalAlpha = Math.sin(Math.PI * t) * .8;
    this.fillStyle = gleam;
    this.fillRect(x * size, y * size, size, size);
    this.restore();
  }

  drawBlock(x: number, y: number, size: number, color: string, lock = 0) {
    const left = x * size;
    const bottom = y * size;
    if (lock > 0) {
      this.save();
      this.globalAlpha = .24 + lock ** .7 * .66;
      this.shadowColor = '#fff';
      this.shadowBlur = size * .4;
      this.fillStyle = '#fff';
      this.fillRect(left + 1, bottom + 1, size - 2, size - 2);
      this.restore();
    }
    this.globalAlpha = 1 - lock ** 2 * .88;
    this.fillStyle = color;
    this.fillRect(left, bottom, size, size);
    this.drawImage(box, left, bottom, size, size);
  }

  drawGhost(x: number, y: number, size: number) {
    this.globalAlpha = .26;
    this.fillStyle = '#d8dbe5';
    this.fillRect(x * size, y * size, size, size);
    this.drawImage(box, x * size, y * size, size, size);
  }

  static fromCanvas = makeStore((canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext('2d');
    return Object.setPrototypeOf(ctx, Render.prototype) as Render;
  });
}
