import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
const execute = promisify(execFile);
export const MAX_PDF_BYTES = 10 * 1024 * 1024;

// download.inep.gov.br envia só o certificado final, sem o intermediário que o
// liga à raiz GlobalSign R46 (ADR-020). Para esse host, o curl recebe as
// autoridades do sistema mais esse intermediário público; a verificação continua.
export const INEP_HOST = "download.inep.gov.br";
export const INEP_INTERMEDIATE = path.resolve(
  "data/tls/rnp-icpedu-gr46-ov-tls-ca-2025.pem",
);
const SYSTEM_BUNDLES = [
  "/etc/ssl/certs/ca-certificates.crt",
  "/etc/pki/tls/certs/ca-bundle.crt",
  "/etc/ssl/cert.pem",
];

/** Conjunto de autoridades que o curl usaria sem `--cacert`. */
export function systemCaBundle(env = process.env, exists = existsSync) {
  const configured = env.CURL_CA_BUNDLE || env.SSL_CERT_FILE;
  if (configured) return configured;
  const found = SYSTEM_BUNDLES.find((file) => exists(file));
  if (!found) throw new Error("Conjunto de autoridades do sistema não encontrado.");
  return found;
}

let inepBundle;
/** Grava uma vez por processo o conjunto do sistema acrescido do intermediário do Inep. */
export function inepCaBundle() {
  inepBundle ??= (async () => {
    const [system, intermediate] = await Promise.all([
      readFile(systemCaBundle()),
      readFile(INEP_INTERMEDIATE),
    ]);
    const file = path.join(await mkdtemp(path.join(tmpdir(), "inep-ca-")), "bundle.pem");
    await writeFile(file, Buffer.concat([system, Buffer.from("\n"), intermediate]), {
      flag: "wx",
      mode: 0o600,
    });
    return file;
  })();
  return inepBundle;
}

async function caArgs(url, inepBundleFile) {
  return new URL(url).hostname === INEP_HOST ? ["--cacert", await inepBundleFile()] : [];
}

// Validate every redirect before fetching it; curl never follows redirects itself.
export async function downloadPdf(
  url,
  destination,
  validate,
  { run = execute, inepBundleFile = inepCaBundle } = {},
) {
  let current = validate(url);
  for (let redirects = 0; redirects <= 3; redirects++) {
    let output;
    try {
      output = (
        await run(
          "curl",
          [
            "--disable",
            "--silent",
            "--show-error",
            "--proto",
            "=https",
            "--connect-timeout",
            "10",
            "--max-time",
            "30",
            "--max-filesize",
            String(MAX_PDF_BYTES),
            ...(await caArgs(current, inepBundleFile)),
            "--output",
            destination,
            "--write-out",
            "%{http_code}\n%{redirect_url}",
            "--url",
            current,
          ],
          {
            timeout: 35000,
            killSignal: "SIGKILL",
            maxBuffer: 65536,
            encoding: "utf8",
          },
        )
      ).stdout;
    } catch {
      throw new Error(
        "Falha de rede, TLS ou limite de tempo/tamanho ao baixar o PDF.",
      );
    }
    const [status, redirect] = output.trim().split(/\r?\n/);
    if (status === "200") return current;
    if (!["301", "302", "303", "307", "308"].includes(status))
      throw new Error(
        `PDF indisponível: HTTP ${/^\d{3}$/.test(status) ? status : "inválido"}.`,
      );
    if (redirects === 3 || !redirect)
      throw new Error(
        "Limite de redirecionamentos excedido ou destino ausente.",
      );
    current = validate(redirect);
  }
  throw new Error("Não foi possível resolver o endereço do PDF.");
}
