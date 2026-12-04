// Respostas do gabarito para a extração: do texto do PDF ou, quando o PDF é só
// imagem, da transcrição visual versionada em data/answer-key-transcriptions/.
// Caso real: o gabarito do POSCOMP 2025 (docs/POSCOMP-INVENTORY.md §5.2), em
// que pdftotext não devolve texto. A transcrição fica presa ao SHA-256 do PDF
// catalogado e guarda cada leitura independente à parte, no texto que a imagem
// mostra. Cada leitura passa pelo mesmo leitor do gabarito em texto, e só valem
// leituras concordantes de pelo menos dois harnesses. Quando o PDF tem texto, o
// texto prevalece e uma transcrição registrada para ele é erro.
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

const DIRECTORY = "data/answer-key-transcriptions";
const REPOSITORY_ROOT = new URL("../../", import.meta.url);

/**
 * Transcrição registrada para o gabarito, com o caminho e o SHA-256 do arquivo.
 * Devolve null quando não há transcrição.
 */
export async function loadKeyTranscription(keyDoc, root = REPOSITORY_ROOT) {
  if (!/^[a-z0-9-]{1,150}$/.test(keyDoc.id)) throw new Error(`Id de gabarito inválido: ${keyDoc.id}.`);
  const file = `${DIRECTORY}/${keyDoc.id}.json`;
  let bytes;
  try {
    bytes = await readFile(new URL(file, root));
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
  return { file, sha256: createHash("sha256").update(bytes).digest("hex"), content: JSON.parse(bytes.toString("utf8")) };
}

/**
 * Respostas no formato de parseAnswerKey (`answers`, `definitive`), mais a
 * página do gabarito de cada questão (`pages`) e a procedência da transcrição
 * (`transcription`), que é null quando as respostas vêm do texto do PDF.
 */
export function answerKeyFrom({ keyDoc, keyText, transcription, readKey }) {
  const hasText = keyText.replace(/\f/g, "").trim() !== "";
  if (transcription && hasText)
    throw new Error(`${keyDoc.id}: o gabarito tem texto, que prevalece sobre a transcrição visual; remova ${transcription.file}.`);
  if (transcription) return transcribedKey(keyDoc, transcription, readKey);
  const { answers, definitive } = readKey(keyText);
  const pages = new Map();
  keyText.split("\f").forEach((page, index) => {
    for (const [key, answer] of readKey(page).answers)
      if (answers.get(key) === answer) pages.set(key, index + 1);
  });
  return { answers, definitive, pages, transcription: null };
}

function transcribedKey(keyDoc, { file, sha256, content }, readKey) {
  if (content?.schemaVersion !== 1 || content.document !== keyDoc.id || content.sha256 !== keyDoc.sha256)
    throw new Error(`${keyDoc.id}: ${file} não transcreve o arquivo de gabarito do catálogo (documento e SHA-256).`);
  if (!Number.isInteger(content.page) || content.page < 1 || content.page > (keyDoc.pageCount ?? 1))
    throw new Error(`${keyDoc.id}: a página da transcrição não existe no arquivo.`);
  const readings = Array.isArray(content.readings) ? content.readings : [];
  if (!readings.every(isReading) || new Set(readings.map((reading) => reading.harness)).size < 2)
    throw new Error(`${keyDoc.id}: a transcrição exige ao menos duas leituras independentes, de harnesses diferentes.`);
  const [first, ...others] = readings.map((reading) => readKey(reading.lines.join("\n")));
  if (!first.answers.size) throw new Error(`${keyDoc.id}: a transcrição não tem respostas.`);
  if (others.some((other) => !sameKey(first, other)))
    throw new Error(`${keyDoc.id}: as leituras da transcrição divergem; conferir a imagem de novo.`);
  return {
    answers: first.answers,
    definitive: first.definitive,
    pages: new Map([...first.answers.keys()].map((key) => [key, content.page])),
    transcription: {
      method: "VISUAL_TRANSCRIPTION",
      file,
      sha256,
      readers: readings.map(({ reader, harness, date }) => ({ reader, harness, date })),
    },
  };
}

const isReading = (reading) =>
  ["reader", "harness", "date"].every((field) => typeof reading?.[field] === "string" && reading[field] !== "") &&
  Array.isArray(reading.lines) && reading.lines.every((line) => typeof line === "string");

const sameKey = (a, b) => a.definitive === b.definitive && a.answers.size === b.answers.size &&
  [...a.answers].every(([key, answer]) => b.answers.get(key) === answer);
