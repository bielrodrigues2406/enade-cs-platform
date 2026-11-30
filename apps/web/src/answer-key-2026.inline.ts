import { Pipe, type PipeTransform } from "@angular/core";

// Marcação mínima dos textos transcritos: *itálico*, **negrito** e `código`.
// Vira uma lista de trechos para o template, sem innerHTML.

export type InlineSegment = { text: string; style: "plain" | "em" | "strong" | "code" };

// Ordem importa: código primeiro (pode conter asteriscos, como `SOMA *=2`),
// depois negrito, depois itálico. Asterisco sem par fica como texto.
const INLINE_PATTERN = /`([^`]+)`|\*\*(.+?)\*\*|\*(\S(?:.*?\S)?)\*/g;

export function inlineSegments(text: string): InlineSegment[] {
  const segments: InlineSegment[] = [];
  let cursor = 0;
  for (const match of text.matchAll(INLINE_PATTERN)) {
    const start = match.index ?? 0;
    if (start > cursor) segments.push({ text: text.slice(cursor, start), style: "plain" });
    const [, code, strong, em] = match;
    if (code !== undefined) segments.push({ text: code, style: "code" });
    else if (strong !== undefined) segments.push({ text: strong, style: "strong" });
    else segments.push({ text: em, style: "em" });
    cursor = start + match[0].length;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor), style: "plain" });
  return segments;
}

/** Pipe puro: o Angular só refaz a lista quando o texto muda. */
@Pipe({ name: "inline" })
export class InlinePipe implements PipeTransform {
  transform(text: string): InlineSegment[] {
    return inlineSegments(text);
  }
}
