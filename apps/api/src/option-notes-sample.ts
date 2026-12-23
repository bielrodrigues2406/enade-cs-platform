import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

// Notas por alternativa ("Por que a B engana") do protótipo da Mesa de prova.
// São amostra escrita por IA e sem conferência: nunca saem em produção, nem
// entram na imagem de produção (.dockerignore). A versão definitiva passará
// pelo mesmo processo editorial das explicações.

type SampleFile = {
  credit: string;
  examSha256: string;
  items: { question: number; notes: Record<string, string> }[];
};
/** Notas pela letra impressa; a alternativa correta fica com a explicação publicada. */
export type OptionNotes = { credit: string; byLetter: Record<string, string> };

export const optionNotesEnabled = (env: NodeJS.ProcessEnv = process.env) =>
  env.OPTION_NOTES_SAMPLE === "1" && env.NODE_ENV !== "production";

export function readOptionNotes(directory: string): ReadonlyMap<string, OptionNotes> {
  if (!existsSync(directory)) return new Map();
  return new Map(readdirSync(directory).flatMap(file => {
    const { credit, examSha256, items } = JSON.parse(readFileSync(path.join(directory, file), "utf8")) as SampleFile;
    return items.map(({ question, notes }) => [noteKey(examSha256, question), { credit, byLetter: notes }] as const);
  }));
}

const noteKey = (examSha256: string, question: number | null) => `${examSha256}:${question}`;
let samples: ReadonlyMap<string, OptionNotes> | undefined;

export function optionNotesSample(examSha256: string, question: number | null): OptionNotes | undefined {
  samples ??= readOptionNotes(path.resolve("data", "option-notes-sample"));
  return samples.get(noteKey(examSha256, question));
}
