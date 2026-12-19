// PERF-1. Rodar apenas com uma cópia local do acervo, pois cada execução
// responde à Q1 em uma sessão visitante nova. Não faz parte da suíte de CI.
import { chromium } from "@playwright/test";

const [port = "3000", network = "4G", path = "/poscomp/2026", mode = "leitura"] = process.argv.slice(2);
const mapMs = mode === "imediato" ? 0 : 2400;
const profile = {
  "4G": { latency: 150, downloadThroughput: 200_000 },
  "3G": { latency: 300, downloadThroughput: 87_500 },
}[network];
if (!["leitura", "imediato"].includes(mode) || !profile || !/^\d+$/.test(port) || !/^\/[\w/-]+$/.test(path)) {
  throw new Error("Use node tests/performance/public-question.mjs 3000 4G /poscomp/2026 [leitura|imediato]");
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const devtools = await page.context().newCDPSession(page);
  await devtools.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await devtools.send("Network.enable");
  await devtools.send("Network.emulateNetworkConditions", { offline: false, uploadThroughput: 93_750, ...profile });
  await page.goto("http://localhost:" + port + path, { waitUntil: "domcontentloaded", timeout: 60_000 });
  const start = page.locator(".pe-start");
  await start.waitFor({ timeout: 60_000 });
  await page.evaluate(() => {
    // O Chromium informa o quadro em que cada elemento foi pintado. A chegada
    // dos dados e o evento load da imagem não medem o que o aluno viu.
    const paints = {};
    const clicks = [];
    window.sample = { paints, clicks };
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) paints[entry.identifier] ??= entry.renderTime;
    }).observe({ type: "element", buffered: true });
    document.addEventListener("click", event => {
      if (event.target.closest(".pe-start, app-study-reader .dock button[aria-label]")) clicks.push(performance.now());
    }, true);
    new MutationObserver(() => {
      const title = document.querySelector("app-study-reader h1");
      if (!title || title.hasAttribute("elementtiming")) return;
      const number = title.textContent.trim().split(" ").pop();
      title.setAttribute("elementtiming", "text" + number);
      document.querySelector("app-study-reader .question-images img")?.setAttribute("elementtiming", "image" + number);
    }).observe(document, { childList: true, subtree: true });
  });

  // Pausas constantes de leitura, fora dos intervalos medidos.
  if (mapMs) await page.waitForTimeout(mapMs);
  await start.tap();
  await page.getByRole("radio").first().waitFor();
  await page.waitForTimeout(2200);
  await page.getByRole("radio").first().check();
  await page.keyboard.press("Enter");
  await page.locator(".verdict").waitFor();
  await page.waitForTimeout(900);
  await page.getByRole("button", { name: /^Próxima questão/ }).tap();
  await page.waitForFunction(() => {
    const { paints } = window.sample;
    return paints.image1 && paints.image2 && paints.text1 && paints.text2;
  });
  const { clicks, paints } = await page.evaluate(() => window.sample);
  if (clicks.length !== 2) throw new Error("Não foi possível medir os dois cliques.");
  console.log(JSON.stringify({
    network, path, mapMs,
    startMs: Math.round(paints.image1 - clicks[0]),
    nextMs: Math.round(paints.image2 - clicks[1]),
    gapMs: [paints.image1 - paints.text1, paints.image2 - paints.text2],
  }));
} finally {
  await browser.close();
}
