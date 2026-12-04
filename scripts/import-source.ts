import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { db } from "../apps/api/src/database.js";
import { downloadPdf } from "./lib/source-download.mjs";
import { isExamFamilyId } from "../apps/api/src/exam-families.js";
import { COURSE_SLUG, DEFAULT_COURSE } from "../apps/api/src/exam-courses.js";
import { FIRST_EDITION_YEAR, MODALITIES, type Modality } from "../apps/api/src/source-store.js";

const run = promisify(execFile);
const MAX_BYTES = 10 * 1024 * 1024;
const HELP = `Importa um PDF oficial como IMPORTED, com revisão editorial pendente.

Uso:
  npm run import:source -- --url URL --kind EXAM|ANSWER_KEY|RESPONSE_STANDARD|EXAM_MAP \\
    --year ANO --area AREA \\
    --modality BACHARELADO|LICENCIATURA|CST|COMUM|POS_GRADUACAO|DOCENTE \\
    --title TITULO [--family ENADE|PND|POSCOMP] [--course SLUG] [--actor ID_DA_IDENTIDADE] \\
    [--mirror-url URL_COM_COMMIT | --file CAMINHO] [--sha256 HASH_ESPERADO]

--family indica a família da prova (padrão ENADE). A URL precisa ser HTTPS,
sem credenciais, porta, query ou fragmento, e começar por um dos endereços
da família em apps/api/src/exam-families.ts (ENADE e PND: Inep; POSCOMP: SBC).
--course indica o curso da prova (padrão computacao). O curso precisa estar
cadastrado; um curso novo entra por migration (docs/ADR-018).

--mirror-url baixa uma cópia raw.githubusercontent.com fixada em um commit.
--file importa um PDF local, sem afirmar que o servidor o baixou do Inep.
As duas opções preservam a URL oficial como referência e ficam pendentes
de conferência independente. COMUM identifica cadernos compartilhados.

O comando verifica o PDF, calcula tamanho/hash e arquiva o documento.
Redirecionamentos são validados antes de cada acesso; o limite é três.
Sem --actor, a importação administrativa é registrada sem atribuir revisão
humana. Com --actor, a identidade precisa possuir permissão de curadoria.
Importar um documento não revisa nem publica questões oficiais.
`;
class CliError extends Error {}

type Flags = {
  url: string;
  family: "ENADE" | "PND" | "POSCOMP";
  course: string;
  kind: "EXAM" | "ANSWER_KEY" | "RESPONSE_STANDARD" | "EXAM_MAP";
  year: number;
  area: string;
  modality: Modality;
  title: string;
  actorId?: string;
  mirrorUrl?: string;
  file?: string;
  sha256?: string;
};
function parse(args: string[]): Flags {
  const allowed = new Set([
    "--url",
    "--kind",
    "--year",
    "--area",
    "--modality",
    "--title",
    "--family",
    "--course",
    "--actor",
    "--mirror-url",
    "--file",
    "--sha256",
  ]);
  if (!args.length || args.length % 2)
    throw new CliError(
      "Informe os argumentos em pares. Use --help para consultar o formato.",
    );
  const values = new Map<string, string>();
  for (let i = 0; i < args.length; i += 2) {
    const flag = args[i],
      value = args[i + 1];
    if (
      !allowed.has(flag) ||
      values.has(flag) ||
      !value ||
      value.startsWith("--")
    )
      throw new CliError(
        "Há argumento desconhecido, repetido ou sem valor. Use --help.",
      );
    values.set(flag, value);
  }
  for (const flag of [
    "--url",
    "--kind",
    "--year",
    "--area",
    "--modality",
    "--title",
  ]) {
    if (!values.has(flag))
      throw new CliError("Faltam argumentos obrigatórios. Use --help.");
  }
  const text = (flag: string, max: number) => {
    const value = values.get(flag)!.trim();
    if (
      !value ||
      [...value].length > max ||
      /[\u0000-\u001f\u007f]/.test(value)
    )
      throw new CliError(
        "Título ou área inválidos: use texto dentro dos limites permitidos.",
      );
    return value;
  };
  const kind = values.get("--kind")!;
  if (!["EXAM", "ANSWER_KEY", "RESPONSE_STANDARD", "EXAM_MAP"].includes(kind))
    throw new CliError(
      "Tipo inválido. Use EXAM, ANSWER_KEY, RESPONSE_STANDARD ou EXAM_MAP.",
    );
  const modality = values.get("--modality")!;
  if (!(MODALITIES as readonly string[]).includes(modality))
    throw new CliError(`Modalidade inválida. Use ${MODALITIES.join(", ")}.`);
  const family = values.get("--family") ?? "ENADE";
  if (!isExamFamilyId(family))
    throw new CliError("Família inválida. Use ENADE, PND ou POSCOMP.");
  const course = values.get("--course") ?? DEFAULT_COURSE;
  if (!COURSE_SLUG.test(course))
    throw new CliError("Curso inválido. Use o slug de um curso cadastrado, como computacao.");
  const year = values.get("--year")!;
  const currentYear = new Date().getUTCFullYear();
  if (
    !/^\d{4}$/.test(year) ||
    Number(year) < FIRST_EDITION_YEAR ||
    Number(year) > currentYear
  )
    throw new CliError(`Informe uma edição entre ${FIRST_EDITION_YEAR} e ${currentYear}.`);
  const url = values.get("--url")!;
  if (url.length > 2000) throw new CliError("A URL excede o limite permitido.");
  const actorId = values.get("--actor");
  if (
    actorId &&
    !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(
      actorId,
    )
  )
    throw new CliError("A identidade de curadoria deve ser um UUID válido.");
  if (values.has("--mirror-url") && values.has("--file"))
    throw new CliError(
      "Escolha cópia remota ou arquivo local, sem combinar as opções.",
    );
  const sha256 = values.get("--sha256");
  if (sha256 && !/^[a-f0-9]{64}$/.test(sha256))
    throw new CliError("SHA-256 esperado inválido.");
  return {
    url,
    family,
    course,
    kind: kind as Flags["kind"],
    year: Number(year),
    area: text("--area", 120),
    modality: modality as Flags["modality"],
    title: text("--title", 200),
    ...(actorId ? { actorId } : {}),
    mirrorUrl: values.get("--mirror-url"),
    file: values.get("--file"),
    sha256,
  };
}

async function download(
  url: string,
  destination: string,
  validate: (input: string) => string,
) {
  try {
    return await downloadPdf(url, destination, validate);
  } catch (error) {
    throw new CliError(
      error instanceof Error ? error.message : "Falha no download.",
    );
  }
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 1 && ["--help", "-h"].includes(args[0])) {
    console.log(HELP);
    return;
  }
  const flags = parse(args);
  const { validateOfficialUrl, validateMirrorUrl, importDocument } =
    await import("../apps/api/src/source-store.js");
  // Reject invalid URLs before creating files or attempting any network access.
  const method = flags.file ? "LOCAL" : flags.mirrorUrl ? "MIRROR" : "DIRECT";
  const validateFamilyUrl = (url: string, urlMethod: typeof method = "DIRECT") => {
    try {
      return validateOfficialUrl(url, flags.family, urlMethod);
    } catch (error) {
      // Mostra qual organizadora a família exige, em vez da mensagem genérica.
      throw new CliError(error instanceof Error ? error.message : "URL oficial inválida.");
    }
  };
  // Com cópia catalogada, a página oficial do exame vale como URL oficial (migration 038).
  const officialUrl = validateFamilyUrl(flags.url, method);
  if (flags.mirrorUrl) validateMirrorUrl(flags.mirrorUrl);
  const temporary = await mkdtemp(join(tmpdir(), "enade-source-"));
  try {
    const file = flags.file
      ? resolve(flags.file)
      : join(temporary, "document.pdf");
    const finalUrl = flags.file
      ? null
      : await download(
          flags.mirrorUrl ?? officialUrl,
          file,
          flags.mirrorUrl ? validateMirrorUrl : (url) => validateFamilyUrl(url),
        );
    const info = await stat(file);
    if (!info.isFile() || info.size < 5 || info.size > MAX_BYTES)
      throw new CliError("O arquivo recebido não atende ao limite de 10 MiB.");
    const bytes = await readFile(file);
    if (
      flags.sha256 &&
      createHash("sha256").update(bytes).digest("hex") !== flags.sha256
    )
      throw new CliError(
        "O PDF não corresponde ao SHA-256 esperado. Não foi importado.",
      );
    if (!bytes.subarray(0, 5).equals(Buffer.from("%PDF-", "ascii")))
      throw new CliError("O conteúdo recebido não é um PDF.");
    let output: string;
    try {
      output = (
        await run("pdfinfo", [file], {
          timeout: 10000,
          killSignal: "SIGKILL",
          maxBuffer: 65536,
          encoding: "utf8",
        })
      ).stdout;
    } catch {
      throw new CliError(
        "Não foi possível analisar o PDF. Confira sua integridade e a instalação de pdfinfo.",
      );
    }
    const pages = /^Pages:\s+(\d+)\s*$/m.exec(output);
    const pageCount = pages ? Number(pages[1]) : 0;
    if (!Number.isInteger(pageCount) || pageCount < 1 || pageCount > 1000)
      throw new CliError("O PDF deve informar de 1 a 1000 páginas.");
    const result = await importDocument({
      title: flags.title,
      officialUrl: flags.file || flags.mirrorUrl ? officialUrl : finalUrl!,
      acquisitionMethod: method,
      ...(flags.mirrorUrl ? { retrievalUrl: finalUrl! } : {}),
      kind: flags.kind,
      year: flags.year,
      area: flags.area,
      modality: flags.modality,
      family: flags.family,
      course: flags.course,
      pageCount,
      bytes,
      ...(flags.actorId ? { actorId: flags.actorId } : {}),
    });
    console.log(
      JSON.stringify({
        id: result.id,
        duplicate: result.duplicate,
        state: result.status,
      }),
    );
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
}

try {
  await main();
} catch (error) {
  console.error(
    error instanceof CliError
      ? error.message
      : "Não foi possível importar o documento. Confira os argumentos, a permissão de curadoria e a configuração do banco/arquivo. Use --help.",
  );
  process.exitCode = 1;
} finally {
  await db.end();
}
