/** O identificador da API pode ser opaco. A letra impressa segue a ordem. */
export function optionLetter(position: number): string {
  return "ABCDE"[position] ?? String(position + 1);
}

export function hasOptionText(question: { options: readonly { text: string }[] }): boolean {
  return question.options.every(option => !!option.text.trim());
}
