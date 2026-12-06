// Testes de interação do laboratório: node lab-test.cjs [cenário...]
// Cada cenário imprime verificações "ok"/"FALHA" e salva capturas em design/lab/shots/T-*.png.
// LAB_URL muda o endereço do laboratório; LAB_SHOTS, a pasta das capturas.
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const BASE = process.env.LAB_URL ?? "http://127.0.0.1:4500/index.html";
const OUT = process.env.LAB_SHOTS ?? path.join(__dirname, "..", "shots");
fs.mkdirSync(OUT, { recursive: true });
let failures = 0;
const check = (name, cond, detail = "") => {
  if (!cond) failures++;
  console.log(`${cond ? "ok   " : "FALHA"} ${name}${detail ? " · " + detail : ""}`);
};

// Amostra, a cada quadro, quantas páginas há no palco e a soma das opacidades visíveis.
const SAMPLER = `window.__frames = []; window.__sample = (ms) => new Promise((done) => {
  const t0 = performance.now();
  const step = () => {
    const pages = [...document.querySelectorAll(".qv-stage > .qv-page")];
    const visible = pages.map((p) => {
      const img = p.querySelector(".qv-crop img");
      const hasContent = img ? img.complete && img.naturalWidth > 0 : Boolean(p.querySelector(".qv-text"));
      return hasContent ? Number(getComputedStyle(p).opacity) : 0;
    });
    window.__frames.push({ t: performance.now() - t0, n: pages.length, sum: visible.reduce((a, b) => a + b, 0) });
    if (performance.now() - t0 < ms) requestAnimationFrame(step); else done(window.__frames);
  };
  requestAnimationFrame(step);
});`;

async function open(browser, hash, width, options = {}) {
  const context = await browser.newContext({
    viewport: { width, height: options.height ?? (width > 800 ? 900 : 844) },
    hasTouch: width < 800,
    isMobile: width < 800,
    reducedMotion: options.reducedMotion ?? "no-preference",
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(`${BASE}${hash}`, { waitUntil: "networkidle" });
  await page.addScriptTag({ content: SAMPLER });
  await page.waitForTimeout(500);
  page.errors = errors;
  return page;
}

const shot = (page, name) => page.screenshot({ path: `${OUT}/T-${name}.png` });
const frames = async (page, ms = 520) => page.evaluate((m) => window.__sample(m), ms);
const noEmpty = (list) => list.every((f) => f.sum >= 0.95);

const scenarios = {
  async examDesktop(browser) {
    const page = await open(browser, "#/prova/poscomp/2024/24", 1440);
    const pos = () => page.textContent(".exam-pos");
    check("prova abre na questão 24", (await pos()).startsWith("Questão 24"), await pos());
    check("contexto da barra lateral é POSCOMP", (await page.textContent(".side .ctx-badge")) === "POS");
    const topA = await page.$eval('.opt-row[data-letter="A"]', (el) => el.getBoundingClientRect().top);
    await page.keyboard.press("Shift+B");
    check("Shift+B risca a B", await page.$eval('.opt-row[data-letter="B"]', (el) => el.classList.contains("is-struck")));
    await page.keyboard.press("b");
    check("B riscada não pode ser marcada", (await page.$eval('.opt[data-letter="B"]', (el) => el.getAttribute("aria-checked"))) === "false");
    await page.keyboard.press("c");
    check("C marca a C", (await page.$eval('.opt[data-letter="C"]', (el) => el.getAttribute("aria-checked"))) === "true");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(90);
    await shot(page, "exam-1440-reveal-mid");
    await page.waitForTimeout(700);
    check("conferir mostra C errada e E gabarito",
      await page.$eval('.opt-row[data-letter="C"]', (el) => el.classList.contains("is-wrong")) &&
      await page.$eval('.opt-row[data-letter="E"]', (el) => el.classList.contains("is-right")));
    const topA2 = await page.$eval('.opt-row[data-letter="A"]', (el) => el.getBoundingClientRect().top);
    check("revelar a explicação não move as alternativas", Math.abs(topA2 - topA) < 1, `${topA} → ${topA2}`);
    const why = await page.$eval(".qv-result", (el) => ({ hidden: el.hidden, h: el.getBoundingClientRect().height, text: el.textContent.length }));
    check("explicação aberta por inteiro", !why.hidden && why.h > 100 && why.text > 200, JSON.stringify(why));
    const verdict = await page.$eval(".qv-verdict", (el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
    check("veredito à vista, junto das alternativas", verdict);
    await shot(page, "exam-1440-checked");

    const sample = frames(page);
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(70);
    await shot(page, "exam-1440-transition");
    const f = await sample;
    check("troca de questão sem quadro vazio", noEmpty(f), `mín ${Math.min(...f.map((x) => x.sum)).toFixed(2)} em ${f.length} quadros`);
    check("palco volta a uma página", (await page.$$eval(".qv-stage > .qv-page", (l) => l.length)) === 1);
    check("cabeçalho anda junto", (await pos()).startsWith("Questão 25") && (await pos()).includes("23 de 68"), await pos());

    // Interrupção: duas para frente e uma para trás em sequência rápida.
    const sample2 = frames(page, 900);
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(40);
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(40);
    await page.keyboard.press("ArrowLeft");
    const f2 = await sample2;
    check("interrupção termina na questão certa", (await pos()).startsWith("Questão 26"), await pos());
    check("interrupção sem quadro vazio", noEmpty(f2), `mín ${Math.min(...f2.map((x) => x.sum)).toFixed(2)}`);
    check("interrupção deixa uma página só", (await page.$$eval(".qv-stage > .qv-page", (l) => l.length)) === 1);
    check("URL acompanha", page.url().endsWith("/poscomp/2024/26"), page.url());

    await page.keyboard.press("f");
    await page.waitForTimeout(450);
    check("F abre a folha de respostas", await page.$eval("dialog.answer-sheet", (d) => d.open));
    await shot(page, "exam-1440-sheet");
    await page.click('.as-bubble:text-is("40")');
    await page.waitForTimeout(600);
    check("bolha leva à questão 40", (await pos()).startsWith("Questão 40"), await pos());
    check("folha fecha ao escolher", (await page.$$("dialog[open]")).length === 0);

    await page.keyboard.press("a");
    await page.click(".qv-check");
    await page.waitForTimeout(300);
    check("clicar em Conferir confere", await page.$eval(".qv-result", (el) => !el.hidden));
    await page.click(".exam-clock");
    const t1 = await page.textContent(".exam-clock span");
    await page.waitForTimeout(1300);
    check("cronômetro pausa", t1 === (await page.textContent(".exam-clock span")), t1);
    check("sem erros no console", page.errors.length === 0, page.errors.join(" | "));
    await page.context().close();
  },

  async examMobile(browser) {
    const page = await open(browser, "#/prova/poscomp/2024/34", 390);
    const mode = await page.$eval(".qv-reading", (el) => el.dataset.mode);
    check("POSCOMP 2024 Q34 no celular abre em texto", mode === "text", mode);
    check("código em bloco monoespaçado", (await page.$$(".qv-code")).length > 0);
    await shot(page, "exam-390-q34-text");
    await page.click('[data-action="zoom"]');
    await page.waitForTimeout(500);
    const zoom = await page.$eval(".qv-zoom img", (img) => ({ shown: img.getBoundingClientRect().width, natural: img.naturalWidth }));
    check("recorte original ampliado em tamanho de leitura", zoom.shown / zoom.natural >= 0.6, JSON.stringify(zoom));
    await shot(page, "exam-390-q34-zoom");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(400);

    // Gesto: arrastar para a esquerda avança.
    const cdp = await page.context().newCDPSession(page);
    const touch = async (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
    const sample = frames(page, 900);
    await touch("touchStart", 300, 300);
    for (let x = 290; x >= 160; x -= 26) { await touch("touchMove", x, 302); await page.waitForTimeout(16); }
    await page.waitForTimeout(30);
    await shot(page, "exam-390-swipe-drag");
    await touch("touchEnd");
    const f = await sample;
    await page.waitForTimeout(200);
    check("arrastar para a esquerda avança", (await page.textContent(".exam-pos")).startsWith("Questão 35"), await page.textContent(".exam-pos"));
    check("gesto sem quadro vazio", noEmpty(f), `mín ${Math.min(...f.map((x) => x.sum)).toFixed(2)}`);

    // Arrasto curto: volta ao lugar.
    await touch("touchStart", 200, 300);
    for (let x = 190; x >= 160; x -= 10) { await touch("touchMove", x, 301); await page.waitForTimeout(40); }
    await page.waitForTimeout(120);
    await touch("touchEnd");
    await page.waitForTimeout(600);
    check("arrasto curto não troca", (await page.textContent(".exam-pos")).startsWith("Questão 35"));
    const transform = await page.$eval(".qv-page", (p) => getComputedStyle(p).transform);
    check("página volta ao lugar", transform === "none" || transform === "matrix(1, 0, 0, 1, 0, 0)", transform);

    // Arrasto que começa sobre uma alternativa troca de questão e não marca a alternativa.
    const opt = await page.$eval('.opt[data-letter="B"]', (el) => { const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await touch("touchStart", opt.x + 60, opt.y);
    for (let x = opt.x + 40; x >= opt.x - 120; x -= 32) { await touch("touchMove", x, opt.y + 2); await page.waitForTimeout(16); }
    await touch("touchEnd");
    await page.waitForTimeout(700);
    check("arrastar sobre alternativa avança", (await page.textContent(".exam-pos")).startsWith("Questão 36"), await page.textContent(".exam-pos"));
    check("arrasto não marcou alternativa", (await page.$$('.opt[aria-checked="true"]')).length === 0);
    await page.tap('.opt[data-letter="A"]');
    await page.tap(".qv-check");
    await page.waitForTimeout(400);
    check("tocar em Conferir confere", await page.$eval(".qv-result", (el) => !el.hidden));
    await page.click(".exam-sheet-mobile");
    await page.waitForTimeout(500);
    check("folha de respostas vira gaveta inferior", await page.$eval("dialog.answer-sheet", (d) => d.classList.contains("panel-sheet")));
    await shot(page, "exam-390-sheet");
    const grip = await page.$eval(".panel-grip", (el) => { const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await touch("touchStart", grip.x, grip.y);
    for (let y = grip.y; y <= grip.y + 260; y += 40) { await touch("touchMove", grip.x, y); await page.waitForTimeout(16); }
    await touch("touchEnd");
    await page.waitForTimeout(600);
    check("arrastar a gaveta para baixo fecha", (await page.$$("dialog[open]")).length === 0);
    check("sem erros no console", page.errors.length === 0, page.errors.join(" | "));
    await page.context().close();
  },

  async enade2011(browser) {
    for (const width of [1440, 390]) {
      const page = await open(browser, "#/prova/enade/computacao/2011/16", width);
      const img = await page.$eval(".qv-crop img", (el) => {
        const r = el.getBoundingClientRect();
        const fig = el.parentElement.getBoundingClientRect();
        return { w: r.width, h: r.height, natural: el.naturalWidth, naturalH: el.naturalHeight, inside: r.left >= fig.left - 0.5 && r.right <= fig.right + 0.5 && r.bottom <= fig.bottom + 0.5 };
      });
      const ratio = img.w / img.natural;
      check(`ENADE 2011 Q16 ${width}: recorte inteiro, sem corte`, img.inside && Math.abs(img.h / img.w - img.naturalH / img.natural) < 0.01, JSON.stringify(img));
      check(`ENADE 2011 Q16 ${width}: escala legível ≥ 0,45`, ratio >= 0.45, ratio.toFixed(2));
      check(`ENADE 2011 Q16 ${width}: barra lateral/topo em ENADE`, width > 900 ? (await page.textContent(".side .ctx-badge")) === "ENA" : true);
      await page.context().close();
    }
    const page = await open(browser, "#/prova/poscomp/2024/24", 1440);
    const img = await page.$eval(".qv-crop img", (el) => el.getBoundingClientRect().width / el.naturalWidth);
    check("POSCOMP 2024 Q24 1440: escala legível ≥ 0,45", img >= 0.45, img.toFixed(2));
    await page.context().close();

    // Questão com figura em modo texto: o aviso aparece antes do texto e abre o recorte.
    const phone = await open(browser, "#/prova/enade/computacao/2021-bacharelado/23", 390);
    check("ENADE 2021 Q23 390: texto avisa da figura", await phone.isVisible(".qv-figure"));
    await phone.tap(".qv-figure");
    await phone.waitForTimeout(400);
    check("aviso da figura abre o recorte original", await phone.$eval(".qv-zoom", (el) => el.open));
    await phone.context().close();
    const code = await open(browser, "#/prova/poscomp/2024/34", 390);
    check("POSCOMP 2024 Q34 390: sem aviso de figura falso", !(await code.$(".qv-figure")));
    await code.context().close();
  },

  async landing(browser) {
    const page = await open(browser, "#/", 1440);
    const lit = await page.$$eval(".radar .cell.on", (l) => l.length);
    check("primeiro quadro já mostra a busca acesa", lit === 19, `${lit} acesas`);
    const cell = await page.$$(".radar .cell.on");
    await cell[3].hover();
    await page.waitForTimeout(250);
    const tip = await page.$eval(".radar-tip", (el) => el.textContent);
    check("tooltip com edição, número, área e frase", /questão \d+/i.test(tip) && tip.length > 60, tip.slice(0, 90));
    await shot(page, "landing-1440-tip");
    const before = await page.textContent(".lp-question .qv-meta");
    const sample = frames(page);
    await cell[3].click();
    await page.waitForTimeout(80);
    await shot(page, "landing-1440-open");
    const f = await sample;
    check("abrir questão pelo radar troca a questão", before !== (await page.textContent(".lp-question .qv-meta")));
    check("abrir questão sem quadro vazio", noEmpty(f), `mín ${Math.min(...f.map((x) => x.sum)).toFixed(2)}`);

    await page.fill("#ask", "árvore");
    await page.waitForTimeout(110);
    await shot(page, "landing-1440-wave");
    await page.waitForTimeout(700);
    const count = await page.textContent(".lp-count");
    const litNow = await page.$$eval(".radar .cell.on", (l) => l.length);
    check("contagem e radar concordam", count.includes(String(litNow)), `${litNow} acesas · ${count.trim()}`);
    await page.click(".lp-scope");
    await page.waitForTimeout(400);
    await shot(page, "landing-1440-scope");
    await page.click('.sw-item[data-id="poscomp"]');
    await page.waitForTimeout(500);
    const scope = await page.$eval(".radar", (el) => el.dataset.scope);
    check("escopo POSCOMP aplicado", scope === "poscomp", scope);
    const qTrack = await page.textContent(".lp-question .qv-meta");
    check("questão aberta passa a ser do POSCOMP", qTrack.includes("POSCOMP"), qTrack.trim());
    await page.keyboard.press("Escape");
    await page.keyboard.press("Meta+k");
    check("⌘K foca a busca", await page.evaluate(() => document.activeElement?.id === "ask"));
    await page.fill("#ask", "");
    await page.evaluate(() => {
      window.__sawEmpty = false;
      const count = document.querySelector("#lp-count");
      new MutationObserver(() => { if (count.textContent.includes("Nada sobre")) window.__sawEmpty = true; }).observe(count, { childList: true, subtree: true, characterData: true });
    });
    await page.keyboard.type("pilha", { delay: 70 });
    await page.waitForTimeout(200);
    check("digitar do zero não pisca “Nada sobre”", !(await page.evaluate(() => window.__sawEmpty)), await page.textContent("#lp-count"));
    await page.fill("#ask", "kwyjibo");
    await page.waitForTimeout(200);
    check("palavra inteira sem resultado avisa", (await page.textContent("#lp-count")).includes("Nada sobre"));
    check("sem erros no console", page.errors.length === 0, page.errors.join(" | "));
    await page.context().close();
  },

  async vitrine(browser) {
    for (const covers of ["oficial", "caderno"]) {
      const page = await open(browser, `#/variacao/${covers}`, 1440);
      check(`vitrine ${covers}: uma capa por prova`, (await page.$$(".vt-book")).length === 13);
      const official = await page.$$eval(".vt-cover img", (l) => l.filter((img) => img.complete && img.naturalWidth > 0).length);
      check(`vitrine ${covers}: capas oficiais carregadas`, covers === "oficial" ? official === 13 : official === 0, `${official} imagens`);
      await page.click("#ask");
      await page.keyboard.type("á");
      await page.waitForTimeout(150);
      check(`vitrine ${covers}: primeira letra não acende o acervo`, (await page.$$(".vt-book.is-hit")).length === 0, await page.textContent("#lp-count"));
      await page.keyboard.type("rvore", { delay: 40 });
      await page.waitForTimeout(700);
      const lit = await page.$$eval(".vt-book.is-hit", (l) => l.length);
      const badges = await page.$$eval(".vt-book.is-hit .vt-badge", (l) => l.reduce((sum, b) => sum + Number(b.textContent), 0));
      const countText = await page.textContent("#lp-count");
      const [, total, provas] = countText.match(/(\d+) questões sobre .* em (\d+)/) ?? [];
      check(`vitrine ${covers}: capas acesas e contagem concordam`, lit === Number(provas) && badges === Number(total), `${lit} capas, ${badges} questões · ${countText}`);
      check(`vitrine ${covers}: capas sem resultado recuam`, (await page.$$(".vt-book.is-miss")).length === 13 - lit);
      const href = await page.$eval(".vt-book.is-hit", (el) => el.getAttribute("href"));
      await page.click(".vt-book.is-hit");
      await page.waitForTimeout(900);
      check(`vitrine ${covers}: capa abre a prova na primeira questão achada`, page.url().endsWith(href) && Boolean(await page.$(".exam-pos")), href);
      check(`vitrine ${covers}: sem erros no console`, page.errors.length === 0, page.errors.join(" | "));
      await page.context().close();
    }
    const page = await open(browser, "#/variacao/caderno?q=grafo", 1440);
    await page.click(".lp-scope");
    await page.waitForTimeout(500);
    const box = await page.locator('.sw-item[data-id="poscomp"]').boundingBox();
    const visible = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest(".sw-item")?.dataset.id, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
    check("seletor mostra o POSCOMP sem rolar", visible === "poscomp", visible);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(600);
    const shelves = await page.$$eval(".vt-shelf", (l) => l.filter((s) => !s.hidden).map((s) => s.dataset.track));
    check("escopo POSCOMP deixa só a prateleira do POSCOMP", shelves.join() === "poscomp", shelves.join());
    await page.click(".lp-scope");
    await page.waitForTimeout(400);
    await page.evaluate(() => { location.hash = "#/inicio"; });
    await page.waitForTimeout(700);
    check("trocar de página fecha o painel aberto", (await page.$$("dialog[open]")).length === 0);
    await page.context().close();

    const phone = await open(browser, "#/variacao/caderno?q=árvore", 390);
    const rows = await phone.$$eval(".vt-row", (l) => l.map((row) => row.scrollWidth > row.clientWidth + 10));
    const pageWidth = await phone.evaluate(() => document.documentElement.scrollWidth);
    check("vitrine 390: prateleiras rolam de lado, a página não", rows[0] && pageWidth === 390, `${rows} · página ${pageWidth}`);
    const fourth = await phone.$eval(".vt-shelf .vt-row li:nth-child(4) .vt-cover", (el) => el.getBoundingClientRect().left);
    check("vitrine 390: a ponta da quarta capa mostra que a prateleira continua", fourth > 300 && fourth < 370, `${Math.round(fourth)} px`);
    const firstCover = await phone.$eval(".vt-book .vt-cover", (el) => el.getBoundingClientRect().bottom);
    check("vitrine 390: primeira prateleira na dobra", firstCover < 844, `${Math.round(firstCover)} px`);
    await phone.tap(".vt-book.is-hit");
    await phone.waitForTimeout(900);
    check("vitrine 390: toque na capa abre a prova", Boolean(await phone.$(".exam-pos")));
    check("vitrine 390: sem erros no console", phone.errors.length === 0, phone.errors.join(" | "));
    await phone.context().close();
  },

  async intro(browser) {
    const HASH = "#/variacao/apresentacao";
    const flightState = (page) => page.evaluate(() => ({
      aloft: document.querySelectorAll(".vt-book.is-aloft").length,
      landed: document.querySelectorAll(".in-card.is-landed").length,
      shown: [...document.querySelectorAll(".in-card")].filter((c) => !c.classList.contains("is-landed") && getComputedStyle(c).opacity !== "0").length,
      pageWidth: document.documentElement.scrollWidth,
    }));
    const page = await open(browser, HASH, 1440);
    await page.waitForTimeout(1300);
    check("apresentação: a dobra diz o que é a plataforma", (await page.textContent("h1")).includes("provas que já caíram") && Boolean(await page.$(".in-hero .btn-ink")));
    let state = await flightState(page);
    check("apresentação: leque com cinco capas oficiais na dobra", state.shown === 5 && state.aloft === 13, JSON.stringify(state));
    const pile = await page.$eval(".in-pile", (el) => el.getBoundingClientRect().toJSON());
    const fanBox = await page.$$eval(".in-card", (cards) => cards.filter((c) => getComputedStyle(c).opacity !== "0").map((c) => c.getBoundingClientRect()).reduce((box, r) => ({ left: Math.min(box.left, r.left), right: Math.max(box.right, r.right), bottom: Math.max(box.bottom, r.bottom) }), { left: Infinity, right: -Infinity, bottom: -Infinity }));
    check("apresentação: leque dentro da coluna e acima da dobra", fanBox.left >= pile.left - 12 && fanBox.right <= pile.right + 12 && fanBox.bottom < 900, `${Math.round(fanBox.left)}–${Math.round(fanBox.right)} em ${Math.round(pile.left)}–${Math.round(pile.right)}, base ${Math.round(fanBox.bottom)}`);
    await page.click(".in-hero .btn-ink");
    await page.waitForTimeout(1600);
    state = await flightState(page);
    const askTop = await page.$eval(".in-ask", (el) => Math.round(el.getBoundingClientRect().top));
    check("apresentação: \"Escolher uma prova\" leva à estante e as capas pousam", state.aloft === 0 && state.landed === 13 && Math.abs(askTop - 72) < 6, `${JSON.stringify(state)} · seção a ${askTop} px`);
    await page.evaluate(() => scrollTo(0, 260));
    await page.waitForTimeout(250);
    state = await flightState(page);
    check("apresentação: no meio da rolagem as capas estão no ar", state.aloft > 0 && state.landed < 13, JSON.stringify(state));
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(1000);
    state = await flightState(page);
    check("apresentação: rolar de volta devolve as capas ao leque", state.shown === 5 && state.aloft === 13, JSON.stringify(state));
    await page.click('[data-go="busca"]');
    await page.waitForTimeout(1400);
    check("apresentação: \"Buscar um assunto\" põe o foco na busca", await page.evaluate(() => document.activeElement?.id === "ask"));
    await page.keyboard.type("grafo", { delay: 30 });
    await page.waitForTimeout(600);
    const lit = await page.$$eval(".vt-book.is-hit", (l) => l.length);
    check("apresentação: a busca acende as capas na estante", lit > 0 && (await page.$$(".vt-book.is-aloft")).length === 0, `${lit} capas`);
    const href = await page.$eval(".vt-book.is-hit", (el) => el.getAttribute("href"));
    const transitions = await page.evaluate(() => typeof document.startViewTransition === "function");
    await page.click(".vt-book.is-hit");
    await page.waitForTimeout(1200);
    check("apresentação: a capa abre a prova na questão achada", page.url().endsWith(href) && Boolean(await page.$(".exam-pos")), `${href} · transição ${transitions ? "ativa" : "indisponível"}`);
    check("apresentação: sem erros no console", page.errors.length === 0, page.errors.join(" | "));
    await page.context().close();

    const phone = await open(browser, HASH, 390);
    await phone.waitForTimeout(1300);
    state = await flightState(phone);
    const phoneFan = await phone.$$eval(".in-card", (cards) => cards.filter((c) => getComputedStyle(c).opacity !== "0").map((c) => c.getBoundingClientRect()).reduce((box, r) => ({ left: Math.min(box.left, r.left), right: Math.max(box.right, r.right), bottom: Math.max(box.bottom, r.bottom) }), { left: Infinity, right: -Infinity, bottom: -Infinity }));
    check("apresentação 390: leque inteiro na tela, sem rolagem lateral", phoneFan.left >= 0 && phoneFan.right <= 390 && state.pageWidth === 390, `${Math.round(phoneFan.left)}–${Math.round(phoneFan.right)} · página ${state.pageWidth}`);
    check("apresentação 390: título, botões e leque na primeira tela", phoneFan.bottom < 844 && (await phone.$eval(".in-hero .btn-ink", (el) => el.getBoundingClientRect().bottom)) < 844, `base do leque ${Math.round(phoneFan.bottom)}`);
    await phone.tap(".in-hero .btn-ink");
    await phone.waitForTimeout(1600);
    state = await flightState(phone);
    check("apresentação 390: as capas pousam na estante", state.aloft === 0 && state.pageWidth === 390, JSON.stringify(state));
    await phone.tap(".vt-book");
    await phone.waitForTimeout(1200);
    check("apresentação 390: toque na capa abre a prova", Boolean(await phone.$(".exam-pos")));
    check("apresentação 390: sem erros no console", phone.errors.length === 0, phone.errors.join(" | "));
    await phone.context().close();

    const calm = await open(browser, HASH, 1440, { reducedMotion: "reduce" });
    await calm.waitForTimeout(400);
    await calm.evaluate(() => scrollTo(0, 400));
    await calm.waitForTimeout(300);
    state = await flightState(calm);
    check("apresentação, movimento reduzido: o leque não voa e a estante fica completa", state.aloft === 0 && state.landed === 0, JSON.stringify(state));
    await calm.click(".vt-book");
    await calm.waitForTimeout(900);
    check("apresentação, movimento reduzido: a capa abre a prova sem transição", Boolean(await calm.$(".exam-pos")));
    await calm.context().close();

    const tall = await open(browser, HASH, 1440, { height: 1700 });
    await tall.waitForTimeout(600);
    state = await flightState(tall);
    check("apresentação, tela alta: com a estante à vista, as capas ficam no lugar", state.aloft === 0, JSON.stringify(state));
    await tall.context().close();
  },

  async scale(browser) {
    const fanCount = (page) => page.$$eval(".in-card", (cards) => cards.filter((c) => getComputedStyle(c).opacity !== "0" && !c.classList.contains("is-landed")).length);
    const askTop = (page) => page.$eval(".in-ask", (el) => Math.round(el.getBoundingClientRect().top));
    const enade = await open(browser, "#/curso/enade-computacao", 1440);
    await enade.waitForTimeout(1300);
    check("curso ENADE: título com o curso e estante só dele", (await enade.textContent(".in-kicker")).includes("Computação") && (await enade.$$(".vt-shelf")).length === 1 && (await enade.$$(".vt-book")).length === 9);
    check("curso ENADE: leque de cinco capas e busca no escopo do curso", (await fanCount(enade)) === 5 && (await enade.textContent(".lp-scope")).includes("ENADE Computação"));
    await enade.click(".in-hero .btn-ink");
    await enade.waitForTimeout(1600);
    check("curso ENADE: as nove capas pousam na estante", (await enade.$$(".vt-book.is-aloft")).length === 0 && (await enade.$$(".in-card.is-landed")).length === 9);
    await enade.click("#ask");
    await enade.keyboard.type("grafo", { delay: 30 });
    await enade.waitForTimeout(500);
    const countText = await enade.textContent("#lp-count");
    const badges = await enade.$$eval(".vt-book.is-hit .vt-badge", (l) => l.reduce((sum, b) => sum + Number(b.textContent), 0));
    check("curso ENADE: a busca conta só as questões do curso", countText.startsWith(String(badges)) && !countText.includes("POSCOMP"), `${badges} · ${countText}`);
    const enadeScroll = await enade.evaluate(() => scrollY);
    await enade.waitForTimeout(300);
    await enade.click(".lp-scope");
    await enade.waitForTimeout(400);
    await enade.click('.sw-item[data-id="poscomp"]');
    await enade.waitForTimeout(1200);
    check("troca de curso pela busca: abre o POSCOMP na busca, com o mesmo assunto",
      enade.url().endsWith("#/curso/poscomp?q=grafo") && (await enade.textContent(".in-kicker")).includes("POSCOMP")
      && (await enade.inputValue("#ask")) === "grafo" && Math.abs((await askTop(enade)) - 72) <= 2
      && (await enade.evaluate(() => document.activeElement.id)) === "ask" && (await enade.$$(".vt-book")).length === 4,
      `${enade.url().split("#")[1]} · seção a ${await askTop(enade)} px`);
    await enade.goBack();
    await enade.waitForTimeout(1000);
    const backScroll = await enade.evaluate(() => scrollY);
    check("voltar no histórico devolve a página do ENADE onde estava", enade.url().endsWith("#/curso/enade-computacao") && Math.abs(backScroll - enadeScroll) <= 2, `${backScroll} de ${enadeScroll}`);
    check("páginas de curso: sem erros no console", enade.errors.length === 0, enade.errors.join(" | "));
    await enade.context().close();

    const poscomp = await open(browser, "#/curso/poscomp", 1440);
    await poscomp.waitForTimeout(1200);
    check("curso POSCOMP: leque de três, sem a página de questões na frente", (await fanCount(poscomp)) === 3 && (await poscomp.$$(".vt-book")).length === 4);
    await poscomp.click(".in-hero .btn-ink");
    await poscomp.waitForTimeout(1500);
    await poscomp.click("#ask");
    await poscomp.keyboard.type("Dijkstra", { delay: 30 });
    await poscomp.waitForTimeout(600);
    const lonely = await poscomp.$eval(".vt-shelf", (s) => ({ empty: s.classList.contains("is-empty"), row: getComputedStyle(s.querySelector(".vt-row")).display, misses: s.querySelectorAll(".vt-book.is-miss").length }));
    check("curso POSCOMP: sem resultado, a estante única fica com as capas apagadas", !lonely.empty && lonely.row !== "none" && lonely.misses === 4, JSON.stringify(lonely));
    const pointer = await poscomp.textContent("#lp-count");
    check("curso POSCOMP: a contagem aponta o curso onde o assunto caiu", pointer.includes("Caiu em 4 questões do ENADE Computação"), pointer);
    await poscomp.click(".lp-elsewhere");
    await poscomp.waitForTimeout(1200);
    const badges4 = await poscomp.$$eval(".vt-book.is-hit .vt-badge", (l) => l.reduce((sum, b) => sum + Number(b.textContent), 0));
    check("curso POSCOMP: o link leva ao ENADE, na busca, com as 4 questões acesas", poscomp.url().endsWith("#/curso/enade-computacao?q=Dijkstra") && badges4 === 4 && Math.abs((await askTop(poscomp)) - 72) <= 2, `${poscomp.url().split("#")[1]} · ${badges4}`);
    check("curso POSCOMP: sem erros no console", poscomp.errors.length === 0, poscomp.errors.join(" | "));
    await poscomp.context().close();

    const hub = await open(browser, "#/variacao/apresentacao", 1440);
    await hub.waitForTimeout(1000);
    const exams = await hub.$$eval(".ix-exam h3", (l) => l.map((h) => h.textContent));
    const pages = await hub.$$eval(".ix-item.has-page a", (l) => l.map((a) => a.getAttribute("href")));
    const live = await hub.$$eval(".ix-item.is-live a", (l) => l.map((a) => a.getAttribute("href")));
    const items = (await hub.$$(".ix-item")).length;
    check("sumário: todas as provas, uma linha por exame, com o ENEM primeiro", exams.join() === "ENEM,ENADE,POSCOMP,PND", exams.join());
    check("sumário: link nos que têm página; questões só no ENADE Computação e no POSCOMP", items === 31 && pages.join() === "#/enem,#/curso/enade-computacao,#/curso/poscomp" && live.join() === "#/curso/enade-computacao,#/curso/poscomp", `${items} itens · ${pages.join(" ")}`);
    check("sumário: a simulação da expansão vem rotulada", (await hub.textContent(".ix-lab")).includes("simulação"));
    const visible = async (text) => {
      await hub.fill(".ix-filter input", text);
      await hub.waitForTimeout(150);
      return {
        exams: await hub.$$eval(".ix-exam", (l) => l.filter((e) => !e.hidden).map((e) => e.querySelector("h3").textContent).join()),
        groups: await hub.$$eval(".ix-group", (l) => l.filter((g) => !g.hidden && g.getAttribute("aria-label")).map((g) => g.getAttribute("aria-label")).join()),
        names: await hub.$$eval(".ix-item", (l) => l.filter((i) => !i.hidden).map((i) => i.querySelector(".ix-name").childNodes[0].textContent)),
      };
    };
    const saude = await visible("saude");
    check("sumário: filtro pela área", saude.exams === "ENADE" && saude.groups === "Saúde" && saude.names.length === 10, `${saude.exams} · ${saude.groups} · ${saude.names.length}`);
    const enf = await visible("enf");
    check("sumário: filtro pelo começo do nome", enf.names.join() === "Enfermagem", enf.names.join());
    const enem = await visible("enem");
    check("sumário: filtro pelo exame", enem.exams === "ENEM" && enem.names.length === 5, `${enem.exams} · ${enem.names.join()}`);
    const math = await visible("matematica");
    check("sumário: área do ENEM sem acento", math.exams === "ENEM" && math.names.join() === "Matemática", math.names.join());
    const lic = await visible("licenciatura");
    check("sumário: licenciaturas do ENADE e da PND", lic.exams === "ENADE,PND" && lic.names.length === 3, `${lic.exams} · ${lic.names.join()}`);
    await visible("astronomia");
    check("sumário: palavra no meio de outra não conta, e a lista vazia diz o que procurou", !(await hub.$eval(".ix-empty", (el) => el.hidden)) && (await hub.textContent(".ix-empty")).includes("astronomia"));
    await visible("");
    await hub.click('.ix-item.has-page a[href="#/enem"]');
    await hub.waitForTimeout(900);
    check("sumário: \"Cadernos oficiais\" abre a página do ENEM no topo", hub.url().endsWith("#/enem") && (await hub.evaluate(() => scrollY)) === 0, hub.url().split("#")[1]);
    await hub.goBack();
    await hub.waitForTimeout(1200);
    check("estante da inicial: título da prateleira leva à página do curso", (await hub.$eval(".vt-head h2 a", (a) => a.getAttribute("href"))) === "#/curso/enade-computacao");
    await hub.click(".in-hero .btn-ink");
    await hub.waitForTimeout(1500);
    await hub.click("#ask");
    await hub.keyboard.type("Dijkstra", { delay: 30 });
    await hub.waitForTimeout(600);
    const empty = await hub.$$eval(".vt-shelf.is-empty", (l) => l.map((s) => s.dataset.track));
    const rowHidden = await hub.$eval('.vt-shelf[data-track="poscomp"] .vt-row', (el) => getComputedStyle(el).display === "none");
    check("busca na inicial: prateleira sem o assunto vira uma linha", empty.join() === "poscomp" && rowHidden && (await hub.textContent('.vt-shelf[data-track="poscomp"] .vt-none')).includes("Dijkstra"), empty.join());
    await hub.click(".vt-head h2 a");
    await hub.waitForTimeout(1200);
    check("título da prateleira abre o curso no topo, com o leque", hub.url().endsWith("#/curso/enade-computacao") && (await hub.evaluate(() => scrollY)) === 0 && (await fanCount(hub)) === 5);
    check("sumário e escala: sem erros no console", hub.errors.length === 0, hub.errors.join(" | "));
    await hub.context().close();

    const phone = await open(browser, "#/curso/poscomp", 390);
    await phone.waitForTimeout(1200);
    check("curso POSCOMP 390: sem rolagem lateral", (await phone.evaluate(() => document.documentElement.scrollWidth)) === 390);
    await phone.context().close();
  },

  async enem(browser) {
    const fanCount = (page) => page.$$eval(".in-card", (cards) => cards.filter((c) => getComputedStyle(c).opacity !== "0" && !c.classList.contains("is-landed")).length);
    const top = (page, selector) => page.$eval(selector, (el) => Math.round(el.getBoundingClientRect().top));
    const page = await open(browser, "#/enem", 1440);
    await page.waitForTimeout(1200);
    check("ENEM: título, edições e leque de cinco cadernos", (await page.textContent("h1")).includes("provas que já caíram") && (await page.textContent(".in-facts")).includes("29 edições") && (await fanCount(page)) === 5, await page.textContent(".in-facts"));
    const shelves = await page.$$eval(".vt-shelf", (l) => l.map((s) => `${s.querySelector("h2").textContent}:${s.querySelectorAll(".vt-book").length}`));
    check("ENEM: estantes do 1º dia, do 2º dia e da prova única", shelves.join() === "1º dia:18,2º dia:18,Prova única:11", shelves.join());
    const links = await page.$$eval(".vt-book, .en-swatches a", (l) => l.map((a) => ({ href: a.getAttribute("href"), target: a.target, rel: a.rel, label: a.getAttribute("aria-label") })));
    const official = /^https:\/\/download\.inep\.gov\.br\/[\w./%-]+\.pdf$/;
    check("ENEM: cada capa abre o PDF do Inep em nova aba, e diz isso", links.length === 51 && links.every((a) => official.test(a.href) && a.target === "_blank" && a.rel === "noopener" && a.label.endsWith("abre em nova aba")), `${links.length} links`);
    const spans = await page.$$eval(".vt-shelf:first-child .en-areas li", (l) => l.map((li) => li.textContent));
    check("ENEM: áreas do 1º dia por período, como nas capas (2020 lida pelo miolo)", spans.length === 3 && spans[0].startsWith("2017–2026") && spans[1].startsWith("2010–2016") && spans[2].startsWith("2009"), spans.join(" | "));
    const clips = await page.$$eval(".en-clips img", (l) => l.map((img) => ({ alt: img.alt, ok: img.complete && img.naturalWidth > 0 })));
    check("ENEM: as cores mostram a mesma questão nos dois cadernos, com texto alternativo", clips.length === 2 && clips.every((c) => c.ok && c.alt.includes("Nos Estados Unidos")) && clips[0].alt.startsWith("Questão 70") && clips[1].alt.startsWith("Questão 85"), clips.map((c) => c.alt.slice(0, 32)).join(" | "));
    check("ENEM: a legenda traz a contagem conferida", (await page.textContent(".en-example figcaption")).includes("as 85 questões fora da língua estrangeira mudam de número"));
    await page.click('.in-actions [data-go="cores"]');
    await page.waitForTimeout(1200);
    // É a última seção: se a página acaba antes, ela para mais abaixo, mas inteira na tela.
    const colors = await page.evaluate(() => {
      const box = document.querySelector("#en-cores").getBoundingClientRect();
      return { top: Math.round(box.top), bottom: Math.round(box.bottom), end: Math.round(scrollY + innerHeight) === document.documentElement.scrollHeight };
    });
    check("ENEM: \"Entender as cores\" leva à seção das cores", (Math.abs(colors.top - 72) <= 4 || (colors.end && colors.top > 64 && colors.bottom <= 900)), JSON.stringify(colors));
    await page.goto(`${BASE}#/enem`, { waitUntil: "networkidle" });
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForTimeout(800);
    let focused = "";
    for (let i = 0; i < 14 && focused !== "Ver os cadernos"; i++) {
      await page.keyboard.press("Tab");
      focused = await page.evaluate(() => document.activeElement.textContent.trim());
    }
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1500);
    const aloft = await page.$$eval(".vt-book.is-aloft", (l) => l.length);
    check("ENEM: pelo teclado, \"Ver os cadernos\" leva à estante e as capas pousam", focused === "Ver os cadernos" && Math.abs((await top(page, "#en-cadernos")) - 72) <= 4 && aloft === 0, `foco em "${focused}" · ${aloft} no ar`);
    check("ENEM: sem erros no console", page.errors.length === 0, page.errors.join(" | "));
    await page.context().close();

    const still = await open(browser, "#/enem", 1440, { reducedMotion: "reduce" });
    await still.waitForTimeout(800);
    await still.click('.in-actions [data-go="cadernos"]');
    await still.waitForTimeout(120);
    const covers = await still.$$eval(".vt-book.is-aloft", (l) => l.length);
    check("ENEM com movimento reduzido: rola sem animação e as capas já estão na estante", Math.abs((await top(still, "#en-cadernos")) - 72) <= 4 && covers === 0, `${await top(still, "#en-cadernos")} px · ${covers} no ar`);
    await still.context().close();

    const phone = await open(browser, "#/enem", 390);
    await phone.waitForTimeout(1000);
    const row = await phone.$eval(".en-row", (el) => ({ scroll: el.scrollWidth > el.clientWidth, overflow: getComputedStyle(el).overflowX }));
    check("ENEM 390: sem rolagem lateral da página; a estante rola de lado", (await phone.evaluate(() => document.documentElement.scrollWidth)) === 390 && row.scroll && row.overflow === "auto", JSON.stringify(row));
    await phone.$eval("#en-cores", (el) => el.scrollIntoView());
    await phone.waitForTimeout(500);
    await shot(phone, "enem-390-cores");
    check("ENEM 390: sem erros no console", phone.errors.length === 0, phone.errors.join(" | "));
    await phone.context().close();
  },

  async shell(browser) {
    const page = await open(browser, "#/inicio", 1440);
    await page.click(".side [data-ctx]");
    await page.waitForTimeout(450);
    const items = await page.$$eval(".sw-item", (l) => l.map((x) => x.textContent.replace(/\s+/g, " ").trim()));
    check("seletor lista ENADE (6 cursos), POSCOMP e PND", items.length === 8, `${items.length} itens`);
    await shot(page, "shell-1440-switcher");
    await page.keyboard.type("redes");
    await page.waitForTimeout(150);
    const filtered = await page.$$eval(".sw-item", (l) => l.length);
    check("busca filtra o seletor", filtered === 1, `${filtered}`);
    await page.fill(".sw-search input", "");
    await page.click('.sw-item[data-id="enade-computacao"]');
    await page.waitForTimeout(500);
    check("troca para ENADE Computação", (await page.textContent(".side .ctx-badge")) === "ENA");
    check("home sem frame vazio após troca", (await page.$$eval(".ms-row", (l) => l.length)) > 0);
    await shot(page, "shell-1440-enade");
    await page.keyboard.press("Meta+k");
    await page.waitForTimeout(400);
    await page.evaluate(() => {
      window.__sawEmpty = false;
      new MutationObserver(() => { if (document.querySelector(".pl-empty")) window.__sawEmpty = true; }).observe(document.body, { childList: true, subtree: true });
    });
    await page.keyboard.type("dijkstra", { delay: 60 });
    await page.waitForTimeout(200);
    check("digitar no ⌘K não pisca o aviso de vazio", !(await page.evaluate(() => window.__sawEmpty)));
    await shot(page, "shell-1440-palette");
    const first = await page.$eval(".pl-item", (el) => el.dataset.href);
    await page.keyboard.press("Enter");
    await page.waitForTimeout(700);
    check("Enter no ⌘K abre a questão", page.url().includes(first), first);
    check("sem erros no console", page.errors.length === 0, page.errors.join(" | "));
    await page.context().close();

    const mobile = await open(browser, "#/inicio", 390);
    await mobile.click(".topbar [data-ctx]");
    await mobile.waitForTimeout(500);
    check("seletor no celular é gaveta inferior", await mobile.$eval("dialog.switcher", (d) => d.classList.contains("panel-sheet")));
    await shot(mobile, "shell-390-switcher");
    await mobile.keyboard.press("Escape");
    await mobile.waitForTimeout(400);
    await mobile.click(".tabbar [data-search]");
    await mobile.waitForTimeout(500);
    await mobile.keyboard.type("pilha");
    await mobile.waitForTimeout(200);
    await shot(mobile, "shell-390-palette");
    check("sem erros no console (celular)", mobile.errors.length === 0, mobile.errors.join(" | "));
    await mobile.context().close();
  },

  async reduced(browser) {
    const page = await open(browser, "#/prova/poscomp/2024/24", 1440, { reducedMotion: "reduce" });
    const sample = frames(page, 200);
    await page.keyboard.press("ArrowRight");
    const f = await sample;
    const multi = f.filter((x) => x.n > 1).length;
    check("movimento reduzido: troca sem animação", multi <= 1, `${multi} quadros com duas páginas`);
    await page.keyboard.press("a");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(50);
    const why = await page.$eval(".qv-result", (el) => el.getBoundingClientRect().height);
    check("movimento reduzido: explicação aparece de imediato", why > 40, String(why));
    await page.context().close();
  },

  async keyboard(browser) {
    const page = await open(browser, "#/", 1440);
    const stops = [];
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press("Tab");
      stops.push(await page.evaluate(() => {
        const el = document.activeElement;
        const ringed = el.matches("input") ? el.closest(".lp-search, .sw-search, .pl-search") ?? el : el;
        const style = getComputedStyle(ringed);
        return { tag: el.tagName, cls: el.className.toString().split(" ")[0], label: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 24), ring: style.outlineStyle !== "none" || style.boxShadow !== "none" };
      }));
    }
    const reachedOption = stops.some((s) => s.cls === "opt");
    check("Tab chega às alternativas", reachedOption);
    const noRing = stops.filter((s) => !s.ring);
    check("todo foco tem anel visível", noRing.length === 0, noRing.map((s) => `${s.tag}.${s.cls}`).join(", "));
    await page.focus('.opt[data-letter="A"]');
    await shot(page, "landing-1440-focus");
    await page.context().close();
  },
};

(async () => {
  const browser = await chromium.launch();
  const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(scenarios);
  for (const name of names) {
    console.log(`\n# ${name}`);
    try { await scenarios[name](browser); } catch (error) { failures++; console.log("FALHA exceção", error.message.split("\n")[0]); }
  }
  await browser.close();
  console.log(`\n${failures ? failures + " falha(s)" : "tudo ok"}`);
})();
