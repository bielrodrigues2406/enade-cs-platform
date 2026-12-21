import { test, expect } from "@playwright/test";

const MOCK_TRACKS = [
  {
    id: "enade-computacao",
    path: "/enade/computacao",
    name: "ENADE · Computação",
    description: "Provas oficiais do ENADE de Computação (Bacharelado, Licenciatura e caderno compartilhado).",
    family: {
      id: "ENADE",
      slug: "enade",
      name: "ENADE",
      fullName: "Exame Nacional de Desempenho dos Estudantes",
      authorCredit: "Inep",
    },
    course: { slug: "computacao", name: "Computação" },
    counts: { official: 246, authored: 0, generated: 120, discursive: 39, editions: 6, fullExams: 6 },
    years: { first: 2005, last: 2021 },
    available: true,
  },
  {
    id: "poscomp",
    path: "/poscomp",
    name: "POSCOMP",
    description: "Exame Nacional para Ingresso na Pós-Graduação em Computação organizado pela SBC.",
    family: {
      id: "POSCOMP",
      slug: "poscomp",
      name: "POSCOMP",
      fullName: "Exame Nacional para Ingresso na Pós-Graduação em Computação",
      authorCredit: "SBC",
    },
    course: { slug: "computacao", name: "Computação" },
    counts: { official: 68, authored: 0, generated: 0, discursive: 0, editions: 1, fullExams: 1 },
    years: { first: 2024, last: 2024 },
    available: true,
  },
];

const POSCOMP_DOSSIER = {
  track: MOCK_TRACKS[1],
  areas: [
    { slug: "matematica", name: "Matemática", scope: "COURSE", official: 18, authored: 0, generated: 0 },
    { slug: "algoritmos", name: "Algoritmos", scope: "COURSE", official: 16, authored: 2, generated: 0 },
    { slug: "redes", name: "Redes", scope: "COURSE", official: 10, authored: 0, generated: 0 },
  ],
  formats: [
    {
      id: "poscomp-computacao-2022-2025",
      yearFrom: 2022,
      yearTo: 2025,
      modality: null,
      minutes: 240,
      questionCount: 70,
      optionCount: 5,
      blocks: [
        { label: "Matemática", first: 1, last: 20 },
        { label: "Fundamentos da Computação", first: 21, last: 50 },
        { label: "Tecnologia de Computação", first: 51, last: 70 },
      ],
    },
  ],
  editions: [
    {
      id: "11111111-1111-4111-8111-111111111111",
      year: 2024,
      modality: "POS_GRADUACAO",
      area: "Computação",
      title: "POSCOMP 2024 · Prova",
      officialUrl: "https://www.sbc.org.br/wp-content/uploads/2025/02/0905.001_Exame_POSCOMP_2024.pdf",
      objectives: 68,
      general: 0,
      discursive: 0,
      fullExam: true,
      minutes: 240,
      questionCount: 70,
    },
    {
      id: "33333333-3333-4333-8333-333333333333",
      year: 2019,
      modality: "POS_GRADUACAO",
      area: "Computação",
      title: "POSCOMP 2019 · Prova",
      officialUrl: "https://www.sbc.org.br/wp-content/uploads/2025/02/0518.002_Exame_POSCOMP_2019.pdf",
      objectives: 5,
      general: 0,
      discursive: 0,
      fullExam: false,
      minutes: null,
      questionCount: null,
    },
  ],
  years: { first: 2019, last: 2024 },
};

/** GET /api/tracks/poscomp/editions/2024: a página da prova, de onde sai "Prova com tempo". */
const POSCOMP_2024_EDITION = {
  path: "/poscomp/2024",
  segment: "2024",
  label: "POSCOMP 2024",
  shortLabel: "2024",
  year: 2024,
  modality: "POS_GRADUACAO",
  area: "Computação",
  exam: { title: "POSCOMP 2024 · Prova", url: "https://www.sbc.org.br/wp-content/uploads/2025/02/0905.001_Exame_POSCOMP_2024.pdf" },
  answerKey: { title: "POSCOMP 2024 · Gabarito", url: "https://www.sbc.org.br/gabarito-2024.pdf", finality: null },
  questionCount: 68,
  pageTitle: "POSCOMP 2024: prova oficial com gabarito · Caderno",
  track: { id: "poscomp", path: "/poscomp", name: "POSCOMP" },
  family: { id: "POSCOMP", name: "POSCOMP", fullName: "Exame Nacional para Ingresso na Pós-Graduação em Computação", authorCredit: "SBC" },
  editionId: "11111111-1111-4111-8111-111111111111",
  fullExam: true,
  minutes: 240,
  questions: [
    { number: 1, path: "/poscomp/2024/q1", canonicalPath: "/poscomp/2024/q1", title: "POSCOMP 2024 · Questão 1", topic: "Matemática", excerpt: "TEST ONLY" },
  ],
};

const POSCOMP_ATTEMPT_ID = "22222222-2222-4222-8222-222222222222";
const POSCOMP_COMPLETED_ATTEMPT = {
  id: POSCOMP_ATTEMPT_ID,
  state: "COMPLETED",
  size: 2,
  area: null,
  createdAt: "2026-12-02T14:00:00Z",
  finishedAt: "2026-12-02T17:00:00Z",
  answered: 2,
  kind: "EDITION",
  edition: {
    year: 2024,
    modality: "POS_GRADUACAO",
    title: "POSCOMP 2024 · Prova",
    officialUrl: "https://www.sbc.org.br/wp-content/uploads/2025/02/0905.001_Exame_POSCOMP_2024.pdf",
    examFamily: "POSCOMP",
  },
  summary: {
    total: 2,
    correct: 1,
    incorrect: 1,
    unanswered: 0,
    official: 2,
    author: 0,
    demonstration: 0,
    byTopic: [
      { topic: "Matemática", total: 1, correct: 1, incorrect: 0, unanswered: 0 },
      { topic: "Algoritmos", total: 1, correct: 0, incorrect: 1, unanswered: 0 },
    ],
    byBlueprintBlock: [
      { label: "Matemática", first: 1, last: 20, total: 1, correct: 1, incorrect: 0, unanswered: 0 },
      { label: "Fundamentos da Computação", first: 21, last: 50, total: 1, correct: 0, incorrect: 1, unanswered: 0 },
      { label: "Tecnologia de Computação", first: 51, last: 70, total: 0, correct: 0, incorrect: 0, unanswered: 0 },
    ],
  },
  items: [
    {
      position: 1,
      question: {
        id: "poscomp-2024-q1-v1",
        title: "POSCOMP 2024 · Questão 1",
        topic: "Matemática",
        origin: "OFFICIAL",
        authorCredit: "SBC",
        demonstration: false,
        versionNumber: 1,
        prompt: "Questão retirada do acervo. A tentativa e as respostas continuam registradas.",
        options: [
          { id: "A", text: "" },
          { id: "B", text: "" },
          { id: "C", text: "" },
          { id: "D", text: "" },
          { id: "E", text: "" },
        ],
        presentation: "TEXT",
        withdrawn: true,
        provenance: null,
      },
      answer: { optionId: "D", marked: false, revision: 1 },
      result: { correct: true, correctOptionId: "D", explanation: "", explanationCredit: null },
    },
    {
      position: 2,
      question: {
        id: "poscomp-2024-q21-v1",
        title: "POSCOMP 2024 · Questão 21",
        topic: "Algoritmos",
        origin: "OFFICIAL",
        authorCredit: "SBC",
        demonstration: false,
        versionNumber: 1,
        prompt: "Questão de teste do POSCOMP 2024.",
        options: [
          { id: "A", text: "Opção A" },
          { id: "B", text: "Opção B" },
          { id: "C", text: "Opção C" },
          { id: "D", text: "Opção D" },
          { id: "E", text: "Opção E" },
        ],
        presentation: "TEXT",
        provenance: null,
      },
      answer: { optionId: "B", marked: false, revision: 1 },
      result: { correct: false, correctOptionId: "A", explanation: "Comentário didático.", explanationCredit: "IA" },
    },
  ],
};

test("exam shelf switches exam context, opens the /poscomp course page, and preserves layout across viewports", async ({ page }) => {
  const seenCatalogTracks: (string | null)[] = [];
  await page.route("**/api/tracks", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ tracks: MOCK_TRACKS }) }),
  );
  await page.route("**/api/tracks/poscomp", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(POSCOMP_DOSSIER) }),
  );
  await page.route("**/api/catalog*", async (route) => {
    const url = new URL(route.request().url());
    seenCatalogTracks.push(url.searchParams.get("track"));
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        items: [
          {
            id: "poscomp-2024-q1",
            title: "POSCOMP 2024 · Questão 1",
            topic: "Matemática",
            origin: "OFFICIAL",
            answered: false,
            demonstration: false,
            versionNumber: 1,
            area: "Matemática",
            year: 2024,
            modality: "POS_GRADUACAO",
            questionNumber: 1,
          },
        ],
        total: 1,
        answeredTotal: 0,
        offset: 0,
        limit: 20,
        facets: {
          areas: [{ name: "Matemática", count: 1 }],
          unclassified: 0,
          topics: ["Álgebra Linear"],
          years: [2024],
        },
      }),
    });
  });

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/questoes");
  await expect(page.getByRole("heading", { name: "Banco de questões", exact: true })).toBeVisible();

  // O caderno aberto no topo abre a estante pelo teclado; Esc fecha e devolve o foco.
  const trigger = page.locator("header").getByRole("button", { name: "Prova aberta: ENADE Computação. Trocar de prova" });
  await expect(trigger).toBeVisible();
  await trigger.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Escolha a prova" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("heading", { name: /ENADE/, level: 3 })).toBeVisible();
  await expect(dialog.getByRole("button", { name: /^Estudar .*ENADE Computação.*246 questões oficiais/ })).toHaveAttribute("aria-current", "true");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();

  // Menu lateral: ficha da prova aberta e itens que só o ENADE oferece.
  const sidebar = page.getByRole("navigation", { name: "Estudo" });
  await expect(sidebar.getByRole("link", { name: "Discursivas" })).toBeVisible();
  await expect(sidebar.getByRole("link", { name: "Gabarito ENADE 2026" })).toBeVisible();

  // Trocar para o POSCOMP muda a cor da família, envia ?track=poscomp e tira do menu o que ele não tem.
  const changeExam = sidebar.getByRole("button", { name: "ENADE Computação Trocar de prova", exact: true });
  await expect(changeExam).toHaveAccessibleDescription("");
  await changeExam.click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: /^Estudar .*POSCOMP Computação.*68 questões oficiais, 1 edição/ }).click();
  await expect(page.locator("app-root")).toHaveAttribute("data-exam", "poscomp");
  await expect.poll(() => seenCatalogTracks.includes("poscomp")).toBe(true);
  await expect(page.locator("header").getByRole("button", { name: /^Prova aberta: POSCOMP Computação\./ })).toBeVisible();
  await expect(sidebar.getByRole("link", { name: "Discursivas" })).toHaveCount(0);
  await expect(sidebar.getByRole("link", { name: "Gabarito ENADE 2026" })).toHaveCount(0);
  await expect(sidebar.getByRole("link", { name: "Biblioteca" })).toBeVisible();

  // Página do curso pela estante: apresentação do POSCOMP e "Como é a prova." com o formato e as áreas do dossiê.
  await page.locator("header").getByRole("button", { name: /^Prova aberta: POSCOMP Computação\./ }).click();
  await dialog.getByRole("link", { name: "Ver prova POSCOMP" }).click();
  await expect(page).toHaveURL(/\/poscomp$/);
  await expect(page.getByRole("heading", { name: "POSCOMP", level: 1 })).toBeVisible();
  await expect(page.locator(".in-kicker")).toHaveText(/^Exame Nacional para Ingresso na Pós-Graduação em Computação/);
  await expect(page.getByText("A prova oficial de 2024,")).toBeVisible();
  const exam = page.getByRole("region", { name: "Como é a prova." });
  await expect(exam.getByRole("img", { name: /^Mapa da prova: 20 questões de Matemática, 30 questões de Fundamentos da Computação e 20 questões de Tecnologia de Computação\.$/ })).toBeVisible();
  await expect(exam).toContainText("2022–2025");
  await expect(exam).toContainText("70 questões · 4 h · 5 alternativas");
  await expect(exam.getByRole("button", { name: "Algoritmos 16 oficiais · 2 autorais" })).toBeVisible();
  const footer = page.locator(".site-footer");
  await expect(footer).toContainText("sem vínculo com o Inep, o MEC, a SBC ou a Fundatec");
  await expect(footer).toContainText(/IA .*revisão humana/);
  await expect(footer.getByRole("link", { name: "direitos@cadernocc.com.br" })).toHaveAttribute(
    "href", "mailto:direitos@cadernocc.com.br",
  );

  // Verify zero horizontal overflow and healthy header brand across all 5 breakpoints
  for (const width of [320, 390, 768, 1280, 1440]) {
    await page.setViewportSize({ width, height: 840 });
    const overflow = await page.evaluate(() => ({
      doc: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      brand: (() => {
        const el = document.querySelector("header .brand");
        return el ? el.scrollWidth > el.clientWidth + 1 : false;
      })(),
    }));
    expect(overflow.doc, `horizontal overflow at ${width}px`).toBe(false);
    expect(overflow.brand, `brand overflow at ${width}px`).toBe(false);
  }

  // "Prova com tempo" na página da edição abre direto a confirmação daquela prova.
  await page.route("**/api/practice*", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        total: 68,
        unseen: 68,
        areas: [{ name: "Matemática", count: 18, unseen: 18 }],
        sizes: [10, 20, 30],
        areaSizes: [5, 10, 20, 30],
        minutesPerQuestion: 4,
        errors: { total: 0, ready: 0 },
        active: null,
        recent: [],
      }),
    }),
  );
  await page.route("**/api/editions*", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        minutes: 240,
        editions: [
          {
            id: "11111111-1111-4111-8111-111111111111",
            year: 2024,
            modality: "POS_GRADUACAO",
            title: "POSCOMP 2024 · Prova",
            examFamily: "POSCOMP",
            objectives: 68,
            general: 0,
            specific: 68,
            discursive: 0,
            missing: ["Q2", "Q17"],
            minutes: 240,
            lastResult: null,
          },
        ],
      }),
    }),
  );
  await page.route("**/api/tracks/poscomp/editions/2024", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(POSCOMP_2024_EDITION) }),
  );
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/poscomp/2024");
  await page.getByRole("button", { name: "Prova com tempo" }).click();
  await expect(page).toHaveURL(/\/provas$/);
  const confirmDialog = page.getByRole("dialog", { name: "Começar a prova de 2024?" });
  await expect(confirmDialog).toBeVisible();
  await expect(confirmDialog).toContainText("Prova com tempo · POSCOMP · Pós-graduação");
  await expect(confirmDialog).toContainText("4 h");
  await confirmDialog.getByRole("button", { name: "Cancelar" }).click();
  await expect(confirmDialog).toBeHidden();
});

test("Prova com tempo with an active attempt shows a targeted notice and never reopens after cancel", async ({ page }) => {
  let activeAttempt: { id: string; kind: string; size: number; answered: number; area: null } | null = {
    id: "active-attempt-99",
    kind: "EDITION",
    size: 68,
    answered: 3,
    area: null,
  };
  await page.route("**/api/tracks", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ tracks: MOCK_TRACKS }) }),
  );
  await page.route("**/api/tracks/poscomp", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(POSCOMP_DOSSIER) }),
  );
  await page.route("**/api/practice/active-attempt-99/cancel", (route) => {
    activeAttempt = null;
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
  });
  await page.route("**/api/practice*", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        total: 68,
        unseen: 68,
        areas: [{ name: "Matemática", count: 18, unseen: 18 }],
        sizes: [10, 20, 30],
        areaSizes: [5, 10, 20, 30],
        minutesPerQuestion: 4,
        errors: { total: 0, ready: 0 },
        active: activeAttempt,
        recent: [],
      }),
    }),
  );
  await page.route("**/api/editions*", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        minutes: 240,
        editions: [
          {
            id: "11111111-1111-4111-8111-111111111111",
            year: 2024,
            modality: "POS_GRADUACAO",
            title: "POSCOMP 2024 · Prova",
            examFamily: "POSCOMP",
            objectives: 68,
            general: 0,
            specific: 68,
            discursive: 0,
            missing: ["Q2", "Q17"],
            minutes: 240,
            lastResult: null,
          },
        ],
      }),
    }),
  );

  await page.route("**/api/tracks/poscomp/editions/2024", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(POSCOMP_2024_EDITION) }),
  );
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/poscomp/2024");
  await page.getByRole("button", { name: "Prova com tempo" }).click();

  await expect(page).toHaveURL(/\/provas$/);
  await expect(page.getByRole("dialog", { name: "Começar a prova de 2024?" })).toBeHidden();
  await expect(
    page.getByText("Você pediu a prova de 2024. Retome ou cancele a tentativa em andamento para começar outra."),
  ).toBeVisible();

  await page.getByRole("button", { name: "Cancelar prova" }).click();
  const choiceDialog = page.getByRole("dialog", { name: "Cancelar a prova?" });
  await expect(choiceDialog).toBeVisible();
  await choiceDialog.getByRole("button", { name: "Cancelar a prova" }).click();
  await expect(page.getByText("Continue sua prova")).toBeHidden();
  await expect(page.getByRole("dialog", { name: "Começar a prova de 2024?" })).toBeHidden();
});

test("POSCOMP attempt displays blueprint blocks and dignified withdrawal notice", async ({ page }) => {
  await page.route("**/api/tracks", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ tracks: MOCK_TRACKS }) }),
  );
  await page.route(`**/api/practice/${POSCOMP_ATTEMPT_ID}`, (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(POSCOMP_COMPLETED_ATTEMPT) }),
  );

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/provas?attempt=${POSCOMP_ATTEMPT_ID}`);

  await expect(page.getByRole("heading", { name: "Resultado da prova" })).toBeVisible();
  await expect(page.getByText("Prova com tempo · POSCOMP 2024 · Pós-graduação")).toBeVisible();
  await expect(page.getByText("Fundamentos da Computação")).toBeVisible();
  await expect(page.getByText("Tecnologia de Computação")).toBeVisible();

  await page.getByRole("button", { name: "Rever respostas" }).click();
  await expect(page.getByText("CONTEÚDO RETIRADO DESTA INSTÂNCIA")).toBeVisible();
  await expect(page.getByText("Questão retirada do acervo. A tentativa e as respostas continuam registradas.")).toBeVisible();
  await expect(page.getByText("Conteúdo e explicação retirados desta instância", { exact: false })).toBeVisible();
  await expect(page.locator("fieldset.practice-options input[type='radio']").first()).toBeDisabled();
});

test("estante pesquisa o catálogo inteiro e expande uma família por vez", async ({ page }) => {
  // O acervo sintético deste teste não faz parte da publicação.
  const courses = Array.from({ length: 200 }, (_, i) => {
    const name = i === 199 ? "Engenharia de Controle e Automação Industrial" : `Curso de teste ${i + 1}`;
    const slug = `curso-${i + 1}`;
    return { ...MOCK_TRACKS[0], id: `enade-${slug}`, path: `/enade/${slug}`, course: { slug, name }, name: `ENADE · ${name}` };
  });
  await page.route("**/api/tracks", route => route.fulfill({ json: { tracks: [...MOCK_TRACKS, ...courses] } }));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/questoes");
  await page.getByRole("button", { name: "Recolher menu" }).click();
  const menu = page.getByRole("navigation", { name: "Estudo" });
  await expect(menu.getByRole("button", { name: "Trocar de prova", exact: true }).locator("svg")).toBeVisible();
  await page.setViewportSize({ width: 320, height: 568 });
  await page.getByRole("button", { name: /^Prova aberta:/ }).click();
  const shelf = page.getByRole("dialog", { name: "Escolha a prova" });
  const choices = shelf.getByRole("button", { name: /^Estudar .*ENADE / });
  const search = shelf.getByRole("searchbox", { name: "Buscar prova" });
  await expect(choices).toHaveCount(6);
  await expect(shelf.getByRole("button", { name: /^Estudar .*POSCOMP / })).toBeVisible();
  await shelf.getByRole("button", { name: "Mais cursos de ENADE 6 de 201" }).press("Enter");
  await expect(choices).toHaveCount(12);
  await expect(choices.nth(6)).toBeFocused();
  await search.fill("inep automacao");
  await expect(choices).toHaveCount(1);
  await expect(choices).toContainText("Engenharia de Controle e Automação Industrial");
  await expect(choices).toBeInViewport();
  const body = shelf.locator(".shelf-body");
  expect(await body.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await search.fill("sem-resultado");
  await expect(shelf.getByRole("status")).toContainText("Nenhuma prova encontrada");
  await search.clear();
  await expect(choices).toHaveCount(6);
});

test("a tinta fica neste navegador por família e pode voltar ao padrão", async ({ page }) => {
  await page.route("**/api/tracks", route => route.fulfill({ json: { tracks: MOCK_TRACKS } }));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/questoes");
  const open = page.getByRole("button", { name: /^Prova aberta:/ });
  const ink = page.getByRole("combobox", { name: /Cor · ENADE/ });
  await open.click();
  await ink.selectOption("Violeta");
  await expect(page.locator("app-root")).toHaveAttribute("data-ink", "Violeta");
  await expect(page.locator(".shelf-family[data-exam=poscomp]")).toHaveAttribute("data-ink", "");
  await page.reload();
  await open.click();
  await expect(ink).toHaveValue("Violeta");
  await ink.selectOption({ index: 0 });
  await expect(page.locator("app-root")).toHaveAttribute("data-ink", "");
});
