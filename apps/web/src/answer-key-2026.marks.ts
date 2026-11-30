import { isLetter, type Marks } from "./answer-key-2026";

// As marcações de quem confere a própria prova ficam só neste navegador:
// a página é pública, não exige conta e não envia nada ao servidor.

const STORAGE_KEY = "enade-2026-gabarito:marcacoes";
const FIRST_QUESTION = 1;
const LAST_QUESTION = 45;

/** Lê as marcações guardadas, descartando qualquer entrada inválida. */
export function readMarks(): Marks {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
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

export function writeMarks(marks: Marks): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(marks));
  } catch {
    // Sem armazenamento, a conferência funciona até fechar a aba.
  }
}
