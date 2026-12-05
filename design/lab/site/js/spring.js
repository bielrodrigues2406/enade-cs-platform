// Mola amortecida (massa, rigidez, amortecimento) integrada a cada quadro.
// Interrompível: mudar o alvo no meio do caminho mantém posição e velocidade.
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

export const PRESETS = {
  // Troca de questão/exame: rápida e contida (~240 ms, sem passar do ponto).
  swift: { stiffness: 620, damping: 50, mass: 1 },
  // Gaveta e paleta: um leve assentamento.
  sheet: { stiffness: 420, damping: 38, mass: 1 },
  // Retorno tátil de botão e resultado.
  pop: { stiffness: 700, damping: 24, mass: 1 },
};

const STEP = 1 / 240;

export class Spring {
  /**
   * @param {number} value valor inicial
   * @param {{stiffness:number, damping:number, mass:number}} preset
   * @param {(value:number) => void} onUpdate
   */
  constructor(value, preset, onUpdate) {
    this.value = value;
    this.target = value;
    this.velocity = 0;
    this.preset = preset;
    this.onUpdate = onUpdate;
    this.frame = 0;
    this.waiters = [];
  }

  /** Vai até o alvo; devolve uma promessa resolvida quando a mola assenta. */
  to(target, velocity) {
    this.target = target;
    if (velocity !== undefined) this.velocity = velocity;
    if (reducedMotion.matches) {
      this.jump(target);
      return Promise.resolve();
    }
    if (!this.frame) {
      this.last = performance.now();
      this.frame = requestAnimationFrame((now) => this.tick(now));
    }
    return new Promise((resolve) => this.waiters.push(resolve));
  }

  /** Coloca no valor sem animar (e encerra a animação em curso). */
  jump(value) {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.value = this.target = value;
    this.velocity = 0;
    this.onUpdate(value);
    this.settle();
  }

  tick(now) {
    const { stiffness, damping, mass } = this.preset;
    let elapsed = Math.min((now - this.last) / 1000, 1 / 30);
    this.last = now;
    while (elapsed > 0) {
      const h = Math.min(STEP, elapsed);
      const force = -stiffness * (this.value - this.target) - damping * this.velocity;
      this.velocity += (force / mass) * h;
      this.value += this.velocity * h;
      elapsed -= h;
    }
    const span = Math.max(1, Math.abs(this.target));
    if (Math.abs(this.velocity) < 0.01 * span && Math.abs(this.value - this.target) < 0.001 * span) {
      this.frame = 0;
      this.value = this.target;
      this.velocity = 0;
      this.onUpdate(this.value);
      this.settle();
      return;
    }
    this.onUpdate(this.value);
    this.frame = requestAnimationFrame((t) => this.tick(t));
  }

  settle() {
    const waiters = this.waiters;
    this.waiters = [];
    waiters.forEach((resolve) => resolve());
  }
}

export function prefersReducedMotion() {
  return reducedMotion.matches;
}
