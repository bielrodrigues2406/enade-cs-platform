import { spawn, type ChildProcess } from "node:child_process";
import { createConnection } from "node:net";
import path from "node:path";

// API de produção própria de um spec: build otimizado (dist/web/browser), CSP
// real e as variáveis do teste. Sobe num grupo de processos só dela, porque o
// npx não repassa o sinal ao node que serve; ao encerrar, o grupo inteiro sai.
// Se a porta já estiver ocupada, falha em vez de testar o servidor de outra
// rodada, que serviria um index.html com assets que o build novo apagou.

export type ApiServer = { origin: string; stop: () => Promise<void> };

const HEALTH_TIMEOUT_MS = 30_000;

export async function startApiServer(port: number, env: Record<string, string> = {}): Promise<ApiServer> {
  if (await portInUse(port)) throw new Error(`A porta ${port} já está em uso: encerre o servidor de uma rodada anterior.`);
  const origin = `http://localhost:${port}`;
  const npx = process.platform === "win32" ? "npx.cmd" : "npx";
  const child = spawn(npx, ["tsx", "--tsconfig", "apps/api/tsconfig.json", "apps/api/src/serve.ts"], {
    env: {
      ...process.env,
      NODE_ENV: "test",
      PORT: String(port),
      HOST: "127.0.0.1",
      APP_ORIGIN: origin,
      WEB_DIST: path.resolve("dist/web/browser"),
      ...env,
    },
    stdio: "pipe",
    detached: process.platform !== "win32",
  });
  const exited = new Promise<number | null>((resolve) => child.once("exit", resolve));
  try {
    await waitForHealth(`http://127.0.0.1:${port}/api/health`, exited);
  } catch (error) {
    await stopProcess(child, exited);
    throw error;
  }
  return { origin, stop: () => stopProcess(child, exited) };
}

async function waitForHealth(url: string, exited: Promise<number | null>) {
  let exitCode: number | null | undefined;
  void exited.then((code) => (exitCode = code));
  const deadline = Date.now() + HEALTH_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (exitCode !== undefined) throw new Error(`A API de teste saiu (código ${exitCode}) antes de responder em ${url}.`);
    try {
      if ((await fetch(url)).ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`A API de teste não respondeu em ${url} dentro de ${HEALTH_TIMEOUT_MS} ms.`);
}

async function stopProcess(child: ChildProcess, exited: Promise<number | null>) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  try {
    if (child.pid && process.platform !== "win32") process.kill(-child.pid, "SIGTERM");
    else child.kill("SIGTERM");
  } catch {
    return;
  }
  await exited;
}

function portInUse(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = createConnection({ host: "127.0.0.1", port });
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });
}
