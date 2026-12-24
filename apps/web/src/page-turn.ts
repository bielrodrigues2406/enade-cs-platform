import { signal } from "@angular/core";

const easeOut = (time: number) => 1 - (1 - time) ** 3;

/** Posição da folha entre 0 (à direita) e 1 (à esquerda), levada pelo dedo ou por animação. */
export class PageTurn {
  readonly position = signal(0);
  private frame = 0;
  private settle: (() => void) | null = null;

  hold(position: number) {
    cancelAnimationFrame(this.frame);
    this.position.set(position);
  }

  /** `done` roda uma vez, no fim ou quando outro movimento apressa este. */
  release(target: number, duration: number, done: () => void) {
    cancelAnimationFrame(this.frame);
    const from = this.position();
    const start = performance.now();
    this.settle = done;
    const step = (now: number) => {
      const time = Math.min(1, Math.max(0, now - start) / duration);
      this.position.set(from + (target - from) * easeOut(time));
      if (time < 1) this.frame = requestAnimationFrame(step);
      else this.finish();
    };
    this.frame = requestAnimationFrame(step);
  }

  /** Termina já o movimento em curso: quem folheia rápido não espera a folha. */
  finish() {
    cancelAnimationFrame(this.frame);
    const done = this.settle;
    this.settle = null;
    done?.();
  }
}
