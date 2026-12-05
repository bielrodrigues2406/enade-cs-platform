// Vídeos do laboratório: node lab-video.cjs [cena...]
// Grava cada cena com Playwright e converte para mp4 (H.264), cortando o início em branco.
// O cursor, o dedo e as teclas na tela são só da gravação: não fazem parte do produto.
const { chromium } = require("playwright");
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

// LAB_URL muda o endereço do laboratório; LAB_VIDEO, a pasta dos vídeos.
const BASE = process.env.LAB_URL ?? "http://127.0.0.1:4500/index.html";
const OUT = process.env.LAB_VIDEO ?? path.join(__dirname, "..", "video");

const OVERLAY = `(() => {
  const css = document.createElement("style");
  css.textContent = \`
    .rec-cursor { position: fixed; z-index: 2147483647; left: 0; top: 0; width: 22px; height: 22px; margin: -11px 0 0 -11px; border-radius: 50%;
      background: rgb(20 20 30 / 0.22); border: 2px solid rgb(20 20 30 / 0.7); pointer-events: none; transition: transform 90ms, background-color 90ms; }
    .rec-cursor.is-down { transform: scale(0.72); background: rgb(20 20 30 / 0.45); }
    .rec-touch { width: 40px; height: 40px; margin: -20px 0 0 -20px; background: rgb(20 20 30 / 0.18); border-color: rgb(20 20 30 / 0.45); opacity: 0; }
    .rec-touch.is-on { opacity: 1; }
    .rec-keys { position: fixed; z-index: 2147483647; left: 50%; bottom: 84px; transform: translateX(-50%); padding: 8px 14px; border-radius: 10px;
      background: rgb(20 20 30 / 0.86); color: #fff; font: 600 15px/1 system-ui, sans-serif; letter-spacing: 0.02em; pointer-events: none; opacity: 0; transition: opacity 160ms; }
    .rec-keys.is-on { opacity: 1; }\`;
  const cursor = document.createElement("div");
  const keys = document.createElement("div");
  keys.className = "rec-keys";
  addEventListener("DOMContentLoaded", () => {
    document.head.append(css);
    cursor.className = matchMedia("(pointer: coarse)").matches ? "rec-cursor rec-touch" : "rec-cursor";
    document.body.append(cursor, keys);
  });
  const place = (x, y) => { cursor.style.left = x + "px"; cursor.style.top = y + "px"; };
  addEventListener("mousemove", (e) => place(e.clientX, e.clientY), true);
  addEventListener("mousedown", () => cursor.classList.add("is-down"), true);
  addEventListener("mouseup", () => cursor.classList.remove("is-down"), true);
  addEventListener("touchstart", (e) => { place(e.touches[0].clientX, e.touches[0].clientY); cursor.classList.add("is-on", "is-down"); }, { capture: true, passive: true });
  addEventListener("touchmove", (e) => place(e.touches[0].clientX, e.touches[0].clientY), { capture: true, passive: true });
  addEventListener("touchend", () => { cursor.classList.remove("is-down"); setTimeout(() => cursor.classList.remove("is-on"), 180); }, { capture: true, passive: true });
  const names = { ArrowRight: "→", ArrowLeft: "←", ArrowDown: "↓", ArrowUp: "↑", Enter: "Enter", Escape: "Esc", " ": "Espaço" };
  let timer = 0;
  addEventListener("keydown", (e) => {
    if (["Shift", "Meta", "Control", "Alt"].includes(e.key) || e.target.matches?.("input")) return;
    const key = names[e.key] ?? (e.key.length === 1 ? e.key.toUpperCase() : e.key);
    keys.textContent = (e.metaKey ? "⌘" : "") + (e.shiftKey && e.key.length === 1 ? "Shift + " : "") + key;
    keys.classList.add("is-on");
    clearTimeout(timer);
    timer = setTimeout(() => keys.classList.remove("is-on"), 700);
  }, true);
})();`;

async function center(page, selector, nth = 0) {
  const box = await page.locator(selector).nth(nth).boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}
async function moveTo(page, selector, nth = 0, steps = 20) {
  const { x, y } = await center(page, selector, nth);
  await page.mouse.move(x, y, { steps });
  return { x, y };
}
async function click(page, selector, nth = 0) {
  await moveTo(page, selector, nth);
  await page.waitForTimeout(140);
  await page.mouse.down();
  await page.waitForTimeout(70);
  await page.mouse.up();
}
async function press(page, key, wait = 450) {
  await page.keyboard.press(key);
  await page.waitForTimeout(wait);
}
const smoothScroll = (page, top) => page.evaluate((y) => scrollTo({ top: y, behavior: "smooth" }), top);

// Toque com movimento real (CDP), para o gesto de arrastar.
async function touchDrag(page, cdp, from, to, ms = 260) {
  const steps = Math.max(6, Math.round(ms / 16));
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [from] });
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t }] });
    await page.waitForTimeout(16);
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

const SCENES = {
  // Landing 1440: primeiro quadro vivo, tooltip, abrir pelo radar, resolver, buscar, trocar escopo.
  async "landing-1440"(page) {
    await page.mouse.move(900, 600);
    await page.waitForTimeout(1300);
    await moveTo(page, ".radar .cell.on", 2, 30); await page.waitForTimeout(1100);
    await moveTo(page, ".radar .cell.on", 9, 16); await page.waitForTimeout(900);
    await click(page, ".radar .cell.on", 9); await page.waitForTimeout(1300);
    await click(page, '.lp-step [data-step="1"]'); await page.waitForTimeout(900);
    await click(page, '.lp-step [data-step="1"]'); await page.waitForTimeout(1100);
    await page.mouse.move(1000, 700, { steps: 10 });
    await press(page, "Shift+B", 600);
    await press(page, "d", 700);
    await press(page, "Enter", 2600);
    await smoothScroll(page, 0); await page.waitForTimeout(900);
    await click(page, "#ask"); await page.keyboard.press("ControlOrMeta+A");
    await page.keyboard.type("árvore", { delay: 120 }); await page.waitForTimeout(1600);
    await click(page, '.chip[data-try="grafo"]'); await page.waitForTimeout(1500);
    await click(page, ".lp-scope"); await page.waitForTimeout(1000);
    await click(page, '.sw-item[data-id="poscomp"]'); await page.waitForTimeout(1800);
  },

  // App 1440: cockpit, seletor, ⌘K, prova com riscar/conferir/explicação, troca interrompida, folha, ENADE 2011 Q16.
  async "app-1440"(page) {
    await page.mouse.move(700, 500);
    await page.waitForTimeout(1500);
    await click(page, '.seg [data-order="miss"]'); await page.waitForTimeout(1300);
    await click(page, ".side [data-ctx]"); await page.waitForTimeout(900);
    await page.keyboard.type("redes", { delay: 90 }); await page.waitForTimeout(900);
    await press(page, "Escape", 600);
    await press(page, "Meta+k", 500);
    await page.keyboard.type("dijkstra", { delay: 100 }); await page.waitForTimeout(700);
    await press(page, "ArrowDown", 500); await press(page, "ArrowDown", 700);
    await press(page, "Escape", 600);
    await click(page, ".resume-actions .btn-ink"); await page.waitForTimeout(1400);
    await page.mouse.move(1200, 560, { steps: 12 });
    await press(page, "Shift+B", 600);
    await press(page, "c", 700);
    await press(page, "Enter", 2600);
    await press(page, "ArrowRight", 1000);
    await press(page, "ArrowRight", 120); await press(page, "ArrowRight", 120); await press(page, "ArrowLeft", 1100);
    await press(page, "f", 1100);
    await click(page, '.as-bubble:text-is("40")'); await page.waitForTimeout(1300);
    await page.evaluate(() => { location.hash = "#/prova/enade/computacao/2011/16"; }); await page.waitForTimeout(1800);
    await press(page, "a", 700);
    await press(page, "Enter", 2400);
  },

  // Landing 390: dobra com radar e questão, chip, resolver com toque.
  async "landing-390"(page) {
    await page.waitForTimeout(1500);
    await page.tap('.chip[data-try="árvore"]'); await page.waitForTimeout(1700);
    await smoothScroll(page, 560); await page.waitForTimeout(1100);
    await page.tap('.opt-strike[data-letter="A"]'); await page.waitForTimeout(600);
    await page.tap('.opt[data-letter="B"]'); await page.waitForTimeout(600);
    await page.tap(".qv-check"); await page.waitForTimeout(2600);
    await smoothScroll(page, 0); await page.waitForTimeout(1200);
  },

  // App 390: início, seletor em gaveta, prova com toque, arrastar, folha de respostas, recorte ampliado.
  async "app-390"(page, cdp) {
    await page.waitForTimeout(1400);
    await smoothScroll(page, 520); await page.waitForTimeout(1100);
    await smoothScroll(page, 0); await page.waitForTimeout(800);
    await page.tap(".topbar [data-ctx]"); await page.waitForTimeout(1200);
    const grip = await center(page, ".panel-grip");
    await touchDrag(page, cdp, grip, { x: grip.x, y: grip.y + 320 }, 220); await page.waitForTimeout(800);
    await page.tap(".resume-actions .btn-ink"); await page.waitForTimeout(1300);
    await page.tap('.opt[data-letter="C"]'); await page.waitForTimeout(500);
    await page.tap(".qv-check"); await page.waitForTimeout(2400);
    await smoothScroll(page, 0); await page.waitForTimeout(700);
    await touchDrag(page, cdp, { x: 330, y: 330 }, { x: 120, y: 336 }, 240); await page.waitForTimeout(1000);
    await touchDrag(page, cdp, { x: 330, y: 330 }, { x: 110, y: 334 }, 220); await page.waitForTimeout(1000);
    await touchDrag(page, cdp, { x: 220, y: 330 }, { x: 175, y: 332 }, 300); await page.waitForTimeout(900);
    await page.tap(".exam-sheet-mobile"); await page.waitForTimeout(1200);
    const grip2 = await center(page, ".panel-grip");
    await touchDrag(page, cdp, grip2, { x: grip2.x, y: grip2.y + 360 }, 220); await page.waitForTimeout(800);
    await page.evaluate(() => { location.hash = "#/prova/poscomp/2024/34"; }); await page.waitForTimeout(1500);
    await page.tap('[data-action="zoom"]'); await page.waitForTimeout(1300);
    await page.evaluate(() => document.querySelector(".qv-zoom-scroll").scrollBy({ left: 260, top: 120, behavior: "smooth" })); await page.waitForTimeout(1200);
    await page.tap('[data-action="close-zoom"]'); await page.waitForTimeout(700);
    await page.evaluate(() => { location.hash = "#/prova/enade/computacao/2011/16"; }); await page.waitForTimeout(1800);
    await smoothScroll(page, 420); await page.waitForTimeout(1400);
  },
};

// Variações da página inicial com vitrine de cadernos.
SCENES["vitrine-1440"] = async (page) => {
  await page.mouse.move(900, 500);
  await page.waitForTimeout(1300);
  await click(page, "#ask");
  await page.keyboard.type("recursão", { delay: 110 }); await page.waitForTimeout(1500);
  await moveTo(page, ".vt-book.is-hit", 2, 24); await page.waitForTimeout(1000);
  await click(page, '.chip[data-try="árvore"]'); await page.waitForTimeout(1600);
  await click(page, '.chip[data-try="grafo"]'); await page.waitForTimeout(1600);
  await click(page, ".lp-scope"); await page.waitForTimeout(900);
  await click(page, '.sw-item[data-id="poscomp"]'); await page.waitForTimeout(1500);
  await page.evaluate(() => { location.hash = "#/variacao/oficial?q=grafo"; }); await page.waitForTimeout(1800);
  await moveTo(page, ".vt-book.is-hit", 1, 24); await page.waitForTimeout(900);
  await click(page, ".vt-book.is-hit", 1); await page.waitForTimeout(1800);
};

SCENES["vitrine-390"] = async (page) => {
  await page.waitForTimeout(1300);
  await page.tap("#ask");
  await page.keyboard.type("árvore", { delay: 120 }); await page.waitForTimeout(1500);
  await smoothScroll(page, 330); await page.waitForTimeout(1000);
  await page.evaluate(() => document.querySelector(".vt-row").scrollBy({ left: 380, behavior: "smooth" })); await page.waitForTimeout(1200);
  await page.evaluate(() => document.querySelector(".vt-row").scrollBy({ left: 380, behavior: "smooth" })); await page.waitForTimeout(1200);
  await page.evaluate(() => document.querySelector(".vt-row").scrollTo({ left: 0, behavior: "smooth" })); await page.waitForTimeout(1000);
  await page.evaluate(() => { location.hash = "#/variacao/oficial?q=árvore"; scrollTo(0, 330); }); await page.waitForTimeout(1600);
  await page.tap(".vt-book.is-hit"); await page.waitForTimeout(1800);
};

// Página de apresentação: leque na dobra, rolagem que pousa as capas, volta, busca e abertura da prova.
async function wheel(page, total, steps, ms) {
  for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, total / steps); await page.waitForTimeout(ms); }
}
async function fingerScroll(page, total, steps, ms) {
  for (let i = 0; i < steps; i++) { await page.evaluate((dy) => scrollBy(0, dy), total / steps); await page.waitForTimeout(ms); }
}

SCENES["intro-1440"] = async (page) => {
  await page.mouse.move(420, 700);
  await page.waitForTimeout(1600);
  await moveTo(page, ".in-pile", 0, 28); await page.waitForTimeout(1300);
  await page.mouse.move(700, 760, { steps: 16 }); await page.waitForTimeout(600);
  await wheel(page, 720, 48, 40); await page.waitForTimeout(1100);
  await wheel(page, -720, 40, 40); await page.waitForTimeout(1200);
  await click(page, ".in-hero .btn-ink"); await page.waitForTimeout(1700);
  await click(page, "#ask");
  await page.keyboard.type("grafo", { delay: 120 }); await page.waitForTimeout(1500);
  await moveTo(page, ".vt-book.is-hit", 1, 24); await page.waitForTimeout(900);
  await click(page, ".vt-book.is-hit", 1); await page.waitForTimeout(2000);
};

SCENES["intro-390"] = async (page) => {
  await page.waitForTimeout(1700);
  await fingerScroll(page, 680, 46, 40); await page.waitForTimeout(1000);
  await fingerScroll(page, -680, 40, 40); await page.waitForTimeout(1100);
  await page.tap(".in-hero .btn-ink"); await page.waitForTimeout(1700);
  await page.tap("#ask");
  await page.keyboard.type("árvore", { delay: 120 }); await page.waitForTimeout(1500);
  await page.evaluate(() => document.querySelector(".vt-row").scrollBy({ left: 300, behavior: "smooth" })); await page.waitForTimeout(1100);
  await page.evaluate(() => document.querySelector(".vt-row").scrollTo({ left: 0, behavior: "smooth" })); await page.waitForTimeout(900);
  await page.tap(".vt-book.is-hit"); await page.waitForTimeout(2000);
};

// Escala: o sumário de todos os cursos, a página de um curso e a busca que troca de curso.
SCENES["scale-1440"] = async (page) => {
  await page.mouse.move(420, 700);
  await page.waitForTimeout(1300);
  await page.evaluate(() => document.querySelector(".ci").scrollIntoView({ behavior: "smooth" }));
  await page.waitForTimeout(2200);
  await click(page, ".ci-filter input");
  await page.keyboard.type("saude", { delay: 110 }); await page.waitForTimeout(1400);
  await page.keyboard.press("Control+A");
  await page.keyboard.type("enf", { delay: 130 }); await page.waitForTimeout(1200);
  await page.keyboard.press("Control+A");
  await page.keyboard.press("Backspace"); await page.waitForTimeout(700);
  await click(page, ".ci-item.is-live a"); await page.waitForTimeout(2000);
  await click(page, ".in-hero .btn-ink"); await page.waitForTimeout(1800);
  await click(page, "#ask");
  await page.keyboard.type("grafo", { delay: 120 }); await page.waitForTimeout(1400);
  await click(page, ".lp-scope"); await page.waitForTimeout(700);
  await click(page, '.sw-item[data-id="poscomp"]'); await page.waitForTimeout(2000);
  await page.keyboard.press("Control+A");
  await page.keyboard.type("Dijkstra", { delay: 110 }); await page.waitForTimeout(1800);
  await click(page, ".lp-elsewhere"); await page.waitForTimeout(2200);
  await click(page, ".lp-scope"); await page.waitForTimeout(700);
  await click(page, '.sw-item[data-id="all"]'); await page.waitForTimeout(2400);
};

const SETUP = {
  "intro-1440": { hash: "#/variacao/apresentacao", width: 1440 },
  "intro-390": { hash: "#/variacao/apresentacao", width: 390 },
  "scale-1440": { hash: "#/variacao/apresentacao", width: 1440 },
  "vitrine-1440": { hash: "#/variacao/caderno", width: 1440 },
  "vitrine-390": { hash: "#/variacao/caderno", width: 390 },
  "landing-1440": { hash: "#/", width: 1440 },
  "app-1440": { hash: "#/inicio", width: 1440 },
  "landing-390": { hash: "#/", width: 390 },
  "app-390": { hash: "#/inicio", width: 390 },
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SCENES);
  for (const name of names) {
    const { hash, width } = SETUP[name];
    const mobile = width < 800;
    const viewport = mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 };
    const size = mobile ? { width: 780, height: 1688 } : viewport;
    const context = await browser.newContext({
      viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1,
      recordVideo: { dir: OUT, size },
    });
    await context.addInitScript(OVERLAY);
    const started = Date.now();
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(`${BASE}${hash}`, { waitUntil: "networkidle" });
    const offset = (Date.now() - started) / 1000;
    const cdp = mobile ? await context.newCDPSession(page) : null;
    await SCENES[name](page, cdp);
    const video = page.video();
    await context.close();
    const webm = `${OUT}/${name}.webm`;
    fs.renameSync(await video.path(), webm);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", offset.toFixed(2), "-i", webm, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "medium", "-movflags", "+faststart", `${OUT}/${name}.mp4`]);
    console.log(name, "ok", `início ${offset.toFixed(2)}s`, errors.length ? `erros: ${errors.join(" | ")}` : "sem erros");
  }
  await browser.close();
})();
