import { computed, signal } from "@angular/core";
import { centering, neighbour, openingAt, turningBetween, visiblePages, type Booklet, type Opening } from "./booklet";
import { PageTurn } from "./page-turn";

export type Direction = 1 | -1;
type Move = { from: Opening; to: Opening; target: number; direction: Direction };

const TURN_MS = 620;
/** Mesmo com a folha quase no lugar, ela pousa em vez de saltar. */
const LANDING_MS = 160;

/** Em que página o caderno está e que folha está virando. Não conhece gesto nem rede. */
export class BookletPages {
  readonly booklet = signal<Booklet | null>(null);
  /** Duas páginas lado a lado, ou uma por vez. */
  readonly spread = signal(false);
  readonly turn = new PageTurn();
  private readonly page = signal(1);
  private readonly move = signal<Move | null>(null);

  readonly total = computed(() => this.booklet()?.pages.length ?? 0);
  readonly opening = computed(() => openingAt(this.page(), this.total(), this.spread()));
  readonly leaf = computed(() => {
    const pair = this.inOrder();
    return pair && turningBetween(...pair);
  });
  /** As páginas paradas: durante a virada, as que ficam embaixo da folha. */
  readonly still = computed<Opening>(() => this.leaf() ?? this.opening());
  /** Onde o movimento vai chegar: rótulo e índice não esperam a folha. */
  readonly destination = computed(() => this.move()?.to ?? this.opening());
  readonly previous = computed(() => neighbour(this.destination(), this.total(), -1));
  readonly next = computed(() => neighbour(this.destination(), this.total(), 1));
  /** Fechado, o caderno fica no centro da mesa; ao abrir, quem vai para o centro é a dobra. */
  readonly shift = computed(() => {
    const [first, last] = this.inOrder() ?? [this.opening(), this.opening()];
    const progress = this.turn.position();
    return centering(first, this.spread()) * (1 - progress) + centering(last, this.spread()) * progress;
  });
  /** Quanto já foi lido, de 0 a 1: a espessura de cada lado. */
  readonly read = computed(() => (visiblePages(this.destination())[0] - 1) / Math.max(1, this.total() - 1));
  /** Os grampos ficam na folha do meio. */
  readonly stapled = computed(() => !this.move() && this.opening().left === this.total() / 2);

  constructor(private readonly motionless: () => boolean, private readonly settled: () => void) {}

  /** As duas aberturas do movimento, na ordem do caderno. */
  private inOrder(): [Opening, Opening] | null {
    const move = this.move();
    if (!move) return null;
    return move.direction > 0 ? [move.from, move.to] : [move.to, move.from];
  }

  /** Muda a página sem virar folha. */
  place(page: number) {
    this.page.set(page);
    this.move.set(null);
    this.settled();
  }

  step(direction: Direction) {
    const target = direction > 0 ? this.next() : this.previous();
    if (target) this.goTo(target);
  }

  goTo(target: number) {
    if (this.motionless()) return this.place(target);
    if (this.lift(target)) this.release(true);
  }

  /** Levanta a folha que leva até a página. Falso quando a página já está à vista. */
  lift(target: number): boolean {
    this.turn.finish();
    const from = this.opening();
    const to = openingAt(target, this.total(), this.spread());
    if (from.left === to.left && from.right === to.right) return false;
    const direction = target > this.page() ? 1 : -1;
    this.turn.hold(direction > 0 ? 0 : this.reach());
    this.move.set({ from, to, target, direction });
    return true;
  }

  /** Leva a folha com o dedo. `travel` é a distância em larguras de página; a borda da folha o acompanha. */
  carry(travel: number) {
    const move = this.move();
    if (!move) return;
    const start = move.direction > 0 ? 1 : this.spread() ? -1 : 0;
    const edge = Math.max(-1, Math.min(1, start + travel));
    this.turn.hold(Math.min(this.reach(), Math.acos(edge) / Math.PI));
  }

  /** De 0 a 1, quanto a folha já andou no sentido em que foi puxada. */
  progress(): number {
    const position = this.turn.position() / this.reach();
    return this.move()?.direction === -1 ? 1 - position : position;
  }

  /** Solta a folha: ela termina de virar ou volta. */
  release(turned: boolean) {
    const move = this.move();
    if (!move) return;
    const left = turned ? 1 - this.progress() : this.progress();
    const goal = turned === move.direction > 0 ? this.reach() : 0;
    this.turn.release(goal, Math.max(LANDING_MS, TURN_MS * left), () => this.place(turned ? move.target : this.page()));
  }

  /** Numa página só, a folha sai pela borda da tela ao ficar de perfil. */
  private reach() { return this.spread() ? 1 : 0.5; }
}
