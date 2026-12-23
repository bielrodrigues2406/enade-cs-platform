import { openEdition } from "./open-edition";
import { Component, computed, input, output } from "@angular/core";
import { isPlainClick } from "./public-pages";
import { plural, shelfLines, shelfNote, type Shelf, type ShelfBook, type ShelfLine } from "./landing-collection";

/** Atraso da onda que acende os traços: da esquerda para a direita, capa a capa. */
const WAVE_BOOK_MS = 28;
const WAVE_TICK_MS = 3;

/**
 * Estantes da página inicial: uma capa oficial por prova, em prateleiras por
 * trilha e, dentro dela, uma linha por curso. A busca acende as capas que têm questões sobre o assunto, marca na
 * faixa de traços onde elas estão no caderno e leva a capa à primeira delas.
 */
@Component({
  selector: "app-cover-shelf",
  templateUrl: "./cover-shelf.component.html",
  styleUrl: "./cover-shelf.component.css",
})
export class CoverShelfComponent {
  readonly shelves = input.required<readonly Shelf[]>();
  /** Números achados pela busca, por prova; null sem busca. */
  readonly hits = input<ReadonlyMap<string, readonly number[]> | null>(null);
  /** Assunto mostrado na contagem e nos rótulos durante a busca. */
  readonly query = input("");
  /** Trilha escolhida no escopo da busca, ou null para todas. */
  readonly scope = input<string | null>(null);
  /** O nome da prateleira leva à página do curso; na própria página do curso, não. */
  readonly linkShelves = input(true);
  /** Clique comum numa capa ou no nome da prateleira: a aplicação navega sem recarregar. */
  readonly navigate = output<string>();

  readonly searching = computed(() => this.hits() !== null);
  private readonly hitSets = computed(() =>
    new Map([...(this.hits() ?? new Map()).entries()].map(([path, numbers]) => [path, new Set(numbers)])));

  readonly note = shelfNote;
  readonly lines = computed(() => new Map(this.shelves().map((shelf) => [shelf, shelfLines(shelf)])));

  visible(shelf: Shelf): boolean {
    const scope = this.scope();
    return !scope || shelf.track.id === scope;
  }

  /** Com várias prateleiras, a que não tem o assunto vira uma linha; sozinha, as capas ficam. */
  empty(shelf: Shelf): boolean {
    const shown = this.shelves().filter((item) => this.visible(item)).length;
    return this.searching() && shown > 1 && !shelf.books.some((book) => this.found(book).length);
  }

  /** A busca recolhe as linhas dos cursos em que o assunto não caiu. */
  missed(line: ShelfLine): boolean {
    return this.searching() && !line.books.some((book) => this.found(book).length);
  }

  found(book: ShelfBook): readonly number[] {
    return this.hits()?.get(book.path) ?? [];
  }

  lit(book: ShelfBook, number: number): boolean {
    return this.hitSets().get(book.path)?.has(number) ?? false;
  }

  /** Sem busca, a capa abre a página da prova; com busca, a primeira questão achada. */
  href(book: ShelfBook): string {
    const found = this.found(book);
    return found.length ? `${book.path}/q${Math.min(...found)}` : book.path;
  }

  questions(book: ShelfBook): string {
    return plural(book.numbers.length, "questão", "questões");
  }

  waveDelay(bookIndex: number, tickIndex: number): number {
    return bookIndex * WAVE_BOOK_MS + tickIndex * WAVE_TICK_MS;
  }

  follow(event: MouseEvent, path: string) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    const book = event.currentTarget;
    const cover = book instanceof HTMLElement && book.dataset["path"] === path
      ? book.querySelector<HTMLImageElement>(".vt-cover img") : null;
    openEdition(cover, () => this.navigate.emit(path));
  }
}
