import { isLetter, type Marks } from "./answer-key-2026";

// As marcações de quem confere a própria prova ficam só neste navegador:
// a página é pública, não exige conta e não envia nada ao servidor.

/** Uma chave por caderno: a mesma questão tem números diferentes em cada um. */
const storageKey = (booklet: string) => `enade-2026-gabarito:marcacoes:${booklet}`;
const FIRST_QUESTION = 1;
const LAST_QUESTION = 45;

/** Lê as marcações guardadas, descartando qualquer entrada inválida. */
export function readMarks(booklet: string): Marks {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(storageKey(booklet)) ?? "{}");
    if (!parsed || typeof parsed !== "object") return {};
    const marks: Record<number, Marks[number]> = {};
    for (const [key, value] of Object.entries(parsed)) {
      const number = Number(key);
      if (Number.isInteger(number) && number >= FIRST_QUESTION && number <= LAST_QUESTION && isLetter(value))
        marks[number] = value;
    }
    return marks;
  } catch {
    // Armazenamento bloqueado (janela anônima, política do navegador): começa vazio.
    return {};
  }
}

export function writeMarks(booklet: string, marks: Marks): void {
  try {
    localStorage.setItem(storageKey(booklet), JSON.stringify(marks));
  } catch {
    // Sem armazenamento, a conferência funciona até fechar a aba.
  }
}
