/** O mínimo de uma questão para decidir como mostrar as alternativas. */
type OptionsSource = {
  presentation?: "TEXT" | "IMAGE";
  options: readonly { text: string }[];
};

/**
 * Alternativas mostradas como texto. Na questão em imagem (ADR-010), o texto
 * transcrito e conferido acompanha o recorte quando todas as alternativas o têm;
 * se alguma é figura (texto vazio), a folha volta a ser só de letras e a
 * leitura fica no original.
 */
export function optionsAsText(question: OptionsSource): boolean {
  if (question.presentation !== "IMAGE") return true;
  return question.options.length > 0 && question.options.every((option) => option.text.trim() !== "");
}

/**
 * Letra impressa da alternativa, pela posição. O id da alternativa nem sempre é
 * a letra (questões autorais e de curadoria usam ids próprios): a letra vem da ordem.
 */
export function optionLetter(position: number): string {
  return "ABCDE"[position] ?? String(position + 1);
}
