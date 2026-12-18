/** O identificador da API pode ser opaco. A letra impressa segue a ordem. */
export function optionLetter(position: number): string {
  return "ABCDE"[position] ?? String(position + 1);
}

export function hasOptionText(question: { presentation?: string; options: readonly { text: string }[] }): boolean {
  // A transcrição automática pode achatar frações e matrizes do original.
  return question.presentation !== "IMAGE" && question.options.every(option => !!option.text.trim());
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

/** Preserva os dois textos literais. Só marca diferenças entre trechos em comum. */
export function compareWording(left: string, right: string) {
  const a = left.split(/(\s+)/), b = right.split(/(\s+)/);
  const limit = Math.min(a.length, b.length);
  let start = 0, end = 0;
  while (start < limit && a[start] === b[start]) start++;
  while (end < limit - start && a.at(-1 - end) === b.at(-1 - end)) end++;
  const split = (parts: string[]) => ({
    before: parts.slice(0, start).join(""),
    change: parts.slice(start, parts.length - end).join(""),
    after: parts.slice(parts.length - end).join(""),
  });
  const l = split(a), r = split(b);
  // Sem segmento comum ou se quase toda a alternativa mudaria de cor, apenas leia.
  if (!(l.before + l.after).trim() || left === right ||
      l.change.length + r.change.length > .75 * (left.length + right.length)) return null;
  return { left: l, right: r };
}
