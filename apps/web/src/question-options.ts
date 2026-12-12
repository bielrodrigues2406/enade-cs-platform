/** O identificador da API pode ser opaco. A letra impressa segue a ordem. */
export function optionLetter(position: number): string {
  return "ABCDE"[position] ?? String(position + 1);
}

export function hasOptionText(question: { options: readonly { text: string }[] }): boolean {
  return question.options.every(option => !!option.text.trim());
}

/** Compara listas de pares impressos (A: 5 B: -1). Nunca infere um passo da resolução. */
export function compareValues(left: string, right: string) {
  const pattern = /^(?:[A-Z]: -?\d{1,3} ){1,6}[A-Z]: -?\d{1,3}$/;
  if (!pattern.test(left) || !pattern.test(right)) return null;
  const pairs = (value: string) => value.split(/ (?=[A-Z]:)/).map(pair => pair.split(": "));
  const a = pairs(left), b = pairs(right);
  if (a.length !== b.length || new Set(a.map(([name]) => name)).size !== a.length) return null;
  if (a.some(([name], i) => name !== b[i][0])) return null;
  return a.map(([name, value], i) => ({ name, value, key: b[i][1], different: value !== b[i][1] }));
}
