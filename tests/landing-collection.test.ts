import { test } from "node:test";
import assert from "node:assert/strict";
import { destinationCount, entryChoices, destinations, missingFamily, programDestinations, sharedCourse } from "../apps/web/src/discovery.js";
import type { ExamTrack } from "../apps/web/src/exam-tracks.js";
import {
  buildShelves,
  collectionFacts,
  countLine,
  degreeOf,
  examChoices,
  examMap,
  fanPaths,
  hitsByEdition,
  editionMapUrl,
  searchUrl,
  shelfLines,
  shelfNote,
  splitText,
  type Collection,
  type ShelfIndex,
  type CollectionEdition,
  type SearchResult,
} from "../apps/web/src/landing-collection.js";

// Regras da página inicial (PORT-1d): estantes, leque, textos e a linha de
// contagem de "Isso já caiu?". Os dados imitam GET /api/tracks,
// GET /api/collection e GET /api/search.

function track(id: string, family: string, overrides: Partial<ExamTrack> = {}): ExamTrack {
  return {
    id,
    path: `/${id}`,
    name: `${family} Computação`,
    description: "",
    family: { id: family, slug: family.toLowerCase(), name: family, fullName: family, authorCredit: family === "POSCOMP" ? "SBC" : "Inep" },
    course: { slug: "computacao", name: "Computação" },
    counts: { official: 1, authored: 0, generated: 0, discursive: 0, editions: 1, fullExams: 1 },
    years: { first: 2005, last: 2021 },
    available: true,
    ...overrides,
  };
}

const enade = track("enade-computacao", "ENADE");
const poscomp = { ...track("poscomp", "POSCOMP"), name: "POSCOMP" };
const pnd = track("pnd-computacao", "PND", { available: false });

function edition(path: string, shortLabel: string, year: number, questions: number, titlePage = true): CollectionEdition {
  return {
    path,
    shortLabel,
    year,
    questionCount: questions,
    cover: {
      titlePage,
      images: [
        { url: `${path}/capa-600.webp`, width: 600, height: 848 },
        { url: `${path}/capa-300.webp`, width: 300, height: 424 },
      ],
    },
    questions: Array.from({ length: questions }, (_, index) => ({
      versionId: `${path}-v${index}`, hasResolution: index === 0, number: index + 1, topic: "", subject: null, path: `${path}/q${index + 1}`,
    })),
  };
}

const full: Collection = {
  tracks: [
    {
      id: "enade-computacao",
      editions: [
        edition("/enade/computacao/2021-bacharelado", "2021 · Bacharelado", 2021, 3),
        edition("/enade/computacao/2017-bacharelado", "2017 · Bacharelado", 2017, 2),
        edition("/enade/computacao/2014-bacharelado", "2014 · Bacharelado", 2014, 2),
        edition("/enade/computacao/2005", "2005", 2005, 1),
      ],
    },
    {
      id: "poscomp",
      editions: [
        // Sem página de rosto: a capa é a página da questão 1 e não entra no leque.
        edition("/poscomp/2026", "2026", 2026, 4, false),
        edition("/poscomp/2025", "2025", 2025, 5),
        { ...edition("/poscomp/2024", "2024", 2024, 0), cover: null },
      ],
    },
    { id: "pnd-computacao", editions: [edition("/pnd/computacao/2024", "2024", 2024, 3)] },
  ],
};

const shelfIndex = (source: Collection): ShelfIndex => ({
  tracks: source.tracks.map(({ id, editions }) => ({
    id,
    editions: editions.map(({ questions, ...book }) => ({
      ...book, numbers: questions.map(q => q.number), firstPath: questions[0]?.path ?? null,
    })),
  })),
});
const collection = shelfIndex(full);

test("shelves follow the track order and skip unavailable tracks and empty editions", () => {
  const shelves = buildShelves([enade, poscomp, pnd], collection);
  assert.deepEqual(shelves.map((shelf) => shelf.track.id), ["enade-computacao", "poscomp"]);
  const [enadeShelf, poscompShelf] = shelves;
  assert.equal(enadeShelf.questions, 8);
  assert.deepEqual([enadeShelf.first, enadeShelf.last], [2005, 2021]);
  assert.deepEqual(poscompShelf.books.map((book) => book.path), ["/poscomp/2026", "/poscomp/2025"]);
  // A estante usa a imagem menor; o leque, a maior.
  assert.deepEqual(enadeShelf.books[0].cover, {
    small: "/enade/computacao/2021-bacharelado/capa-300.webp",
    large: "/enade/computacao/2021-bacharelado/capa-600.webp",
    titlePage: true,
  });
  assert.equal(enadeShelf.books[0].firstPath, "/enade/computacao/2021-bacharelado/q1");
  assert.deepEqual(collectionFacts(shelves), { editions: 6, questions: 17, first: 2005, last: 2026 });
  assert.equal(collectionFacts([]), null);
});

test("the fan keeps the hand-picked covers first, only title pages and an odd count", () => {
  const shelves = buildShelves([enade, poscomp], collection);
  assert.deepEqual(fanPaths(shelves), [
    "/enade/computacao/2021-bacharelado",
    "/enade/computacao/2017-bacharelado",
    "/poscomp/2025",
    "/enade/computacao/2014-bacharelado",
    "/enade/computacao/2005",
  ]);
  // Só o POSCOMP: uma capa de rosto, o 2026 fica de fora.
  assert.deepEqual(fanPaths(buildShelves([poscomp], collection)), ["/poscomp/2025"]);
  // Quatro capas viram três, para haver uma no centro.
  const four = buildShelves([enade], collection);
  assert.equal(fanPaths(four, []).length, 3);
});

test("a entrada separa os cursos de cada exame e só oferece quem tem capa", () => {
  const programs = [{ id: "bacharelado", name: "Ciência da Computação", degree: "Bacharelado", paths: ["/enade/computacao/2021-bacharelado"] }];
  const groups = examChoices(buildShelves([{ ...enade, programs }, poscomp], collection));
  assert.deepEqual(groups.map((group) => [group.exam, group.choices.map((choice) => choice.label)]), [
    ["ENADE Computação", ["Ciência da Computação · Bacharelado", "Cadernos comuns"]],
    ["POSCOMP", ["POSCOMP"]],
  ]);
  // O POSCOMP 2026 não tem página de rosto: não abre o leque.
  assert.deepEqual(groups[1].choices[0].paths, ["/poscomp/2025"]);
  assert.deepEqual(fanPaths(buildShelves([enade, poscomp], collection), ["/poscomp/2025", "/poscomp/2025"])[0], "/poscomp/2025");
});

test("a entrada só oferece famílias disponíveis e não escolhe um curso por quem ainda vai decidir", () => {
  const many = Array.from({ length: 200 }, (_, n) => ({ ...enade, id: String(n), name: `Curso ${n}` }));
  const choices = entryChoices([...many, pnd, poscomp]);
  assert.deepEqual(choices.map(c => c.family.name), ["ENADE", "POSCOMP"]);
  assert.equal(choices[0].only, null);
  assert.equal(choices[0].detail, "200 cursos");
  assert.equal(choices[1].only, poscomp);
  assert.equal(sharedCourse(choices), null);
});

test("o curso só sai dos atalhos quando pode ser dito uma vez na abertura", () => {
  assert.equal(sharedCourse([]), null);
  assert.equal(sharedCourse(entryChoices([enade, poscomp, pnd])), "Computação");
  const outro = track("outro", "Outro", { course: { slug: "fisica", name: "Física" } });
  assert.equal(sharedCourse(entryChoices([enade, outro])), null);
});

test("a busca separa cursos e edições, respeita o escopo e não promete provas futuras", () => {
  const shelves = buildShelves([enade, poscomp, pnd], collection);
  assert.deepEqual(destinations(shelves, "Computacao", null).map(d => d.path), [enade.path, poscomp.path]);
  assert.deepEqual(destinations(shelves, "ENADE 2021", null), [
    { kind: "edition", label: "ENADE Computação · 2021 · Bacharelado", path: "/enade/computacao/2021-bacharelado", cover: "/enade/computacao/2021-bacharelado/capa-300.webp" },
  ]);
  assert.deepEqual(destinations(shelves, "2021", poscomp.id), []);
  assert.deepEqual(destinations(shelves, "dijkstra", null), []);
  assert.equal(missingFamily(shelves, "enem 2022"), "ENEM");
  assert.equal(missingFamily(shelves, "OAB"), "OAB");
  assert.equal(missingFamily(shelves, "enemigo"), null);
});

test("a busca entende o curso pela sigla ou pelo começo do nome", () => {
  const program = (id: string, name: string, degree: string | null, ...years: number[]) =>
    ({ id, name, degree, paths: years.map(year => `/enade/computacao/${year}-${id}`) });
  const programs = [
    program("bacharelado", "Ciência da Computação", "Bacharelado", 2021, 2017, 2014),
    program("licenciatura", "Ciência da Computação", "Licenciatura"),
    program("analise-e-desenvolvimento-de-sistemas", "Análise e Desenvolvimento de Sistemas", null),
    program("redes-de-computadores", "Redes de Computadores", null),
    program("sistemas-de-informacao", "Sistemas de Informação", null),
  ];
  const shelves = buildShelves([{ ...enade, programs }, poscomp], collection);
  const paths = (query: string) => destinations(shelves, query, null).map(item => item.path);
  const course = (id: string) => `${enade.path}?curso=${id}`;

  assert.deepEqual(paths("ADS"), [course("analise-e-desenvolvimento-de-sistemas")]);
  assert.deepEqual(paths("si"), [course("sistemas-de-informacao")]);
  assert.deepEqual(paths("enade redes"), [course("redes-de-computadores")]);
  assert.deepEqual(paths("CC licenciatura"), [course("licenciatura")]);
  assert.deepEqual(paths("ciência da computação"), [course("bacharelado"), course("licenciatura")]);
  // Com o ano, o caderno. Um ano sem prova do curso não vira outro ano.
  assert.deepEqual(paths("bacharelado 2017"), ["/enade/computacao/2017-bacharelado"]);
  assert.deepEqual(paths("bacharelado 1999"), []);
  // O nome da prova continua levando à prova; um assunto não vira curso.
  assert.deepEqual(paths("Computacao"), [enade.path, poscomp.path]);
  for (const topic of ["redes neurais", "engenharia de software", "se", "de", "2021 2017 tcp"]) assert.deepEqual(paths(topic), [], topic);
  assert.deepEqual(programDestinations(shelves, "ADS", poscomp.id), []);

  assert.equal(destinationCount(destinations(shelves, "ADS", null)), "Um curso encontrado");
  assert.equal(destinationCount(destinations(shelves, "ciência", null)), "2 cursos encontrados");
  assert.equal(destinationCount(destinations(shelves, "bacharelado 2017", null)), "Uma prova encontrada");
});

test("texts name the exams with the right article and keep numbers in pt-BR", () => {
  const [enadeShelf, poscompShelf] = buildShelves([enade, poscomp], collection);
  assert.equal(shelfNote(enadeShelf), "4 provas, 2005–2021, gabarito do Inep");
  assert.equal(shelfNote(poscompShelf), "2 provas, 2025–2026, gabarito da SBC");
  assert.equal(degreeOf("2021 · Licenciatura"), "Licenciatura");
  assert.equal(degreeOf("2026"), null);
  assert.equal(splitText([{ label: "do ENADE", total: 1234 }, { label: "do POSCOMP", total: 2 }]), "1.234 do ENADE, 2 do POSCOMP");
});

function result(overrides: Partial<SearchResult>): SearchResult {
  return { query: "", track: null, partial: false, total: 0, editions: [], tracks: [], suggestions: [], ...overrides };
}

test("the count line reads idle, found per exam or where else the subject fell", () => {
  const shelves = buildShelves([enade, poscomp], collection);
  assert.deepEqual(countLine(shelves, null, "", null), { kind: "idle", questions: 17, editions: 6 });
  assert.deepEqual(countLine(shelves, "poscomp", "", null), { kind: "idle", questions: 9, editions: 2 });

  const found = result({
    query: "árvore",
    total: 3,
    editions: [{ path: "/enade/computacao/2021-bacharelado", numbers: [1, 3] }, { path: "/poscomp/2025", numbers: [2] }],
    tracks: [{ id: "enade-computacao", total: 2 }, { id: "poscomp", total: 1 }],
  });
  assert.deepEqual(countLine(shelves, null, "árvore", found), {
    kind: "found",
    query: "árvore",
    total: 3,
    editions: 2,
    ofEditions: 6,
    split: [{ label: "do ENADE", total: 2 }, { label: "do POSCOMP", total: 1 }],
  });
  // Com um escopo escolhido, não há divisão por exame.
  assert.deepEqual((countLine(shelves, "poscomp", "árvore", found) as { split: unknown[] }).split, []);

  const elsewhere = result({ query: "pilha", tracks: [{ id: "enade-computacao", total: 4 }, { id: "poscomp", total: 0 }] });
  assert.deepEqual(countLine(shelves, "poscomp", "pilha", elsewhere), {
    kind: "none",
    query: "pilha",
    where: "no POSCOMP",
    elsewhere: [{ trackId: "enade-computacao", label: "4 questões do ENADE Computação", total: 4 }],
    more: 0,
  });
  assert.deepEqual(countLine(shelves, null, "xyz", result({ query: "xyz" })), { kind: "none", query: "xyz", where: "no acervo", elsewhere: [], more: 0 });
});

test("hits are indexed by edition path and the search address carries the scope", () => {
  const hits = hitsByEdition(result({ editions: [{ path: "/poscomp/2025", numbers: [7, 9] }] }));
  assert.deepEqual(hits.get("/poscomp/2025"), [7, 9]);
  assert.equal(hitsByEdition(null).size, 0);
  assert.equal(searchUrl("árvore b", null), "/api/search?q=%C3%A1rvore+b&page=1");
  assert.equal(searchUrl("", "poscomp"), "/api/search?q=&track=poscomp&page=1");
});

test("a 90-slot map keeps gaps, including unpublished questions at the end", () => {
  const source = edition("/prova", "2021", 2021, 3);
  const data = { ...source, questionCount: 90, questions: [source.questions[0], source.questions[2]] };
  const slots = examMap(data);
  assert.equal(slots.length, 90);
  assert.equal(slots[0].question?.path, "/prova/q1");
  assert.equal(slots[1].question, undefined);
  assert.equal(slots[2].question?.path, "/prova/q3");
  assert.equal(slots.at(-1)?.question, undefined);
  assert.equal(examMap({ ...data, questionCount: null }).length, 3);
  assert.equal(examMap({ ...data, questionCount: 2 }).length, 3);
});

test("busca paginada preserva o filtro e codifica o cursor opaco", () => {
  assert.equal(searchUrl("árvore", "poscomp", true, "q+2&v=3"),
    "/api/search?q=%C3%A1rvore&track=poscomp&resolved=1&page=1&after=q%2B2%26v%3D3");
});

test("o mapa recebe só o caminho da edição e recusa endereços externos ou dados de navegação", () => {
  const path = "/enade/computacao/2021-bacharelado";
  assert.equal(editionMapUrl(path + "/q34"), editionMapUrl(path));
  assert.equal(editionMapUrl("/poscomp/2024/q1"), "/api/collection/edition?path=%2Fposcomp%2F2024");
  for (const invalid of ["//exemplo.com/2024", "https://exemplo.com/2024", "/../2024", path + "?q=teste", path + "#q1"])
    assert.throws(() => editionMapUrl(invalid));
});

test("a estante tem uma linha por curso e junta no fim os cadernos comuns", () => {
  const program = { id: "bacharelado", name: "Ciência da Computação", degree: "Bacharelado", paths: ["/enade/computacao/2021-bacharelado"], years: [2021], active: true };
  const track = { ...enade, programs: [program] } as ExamTrack;
  const collection = shelfIndex({
    tracks: [{ id: track.id, editions: [
      edition("/enade/computacao/2021-bacharelado", "2021 · Bacharelado", 2021, 3),
      edition("/enade/computacao/2008", "2008", 2008, 2),
    ] }],
  });
  const [shelf] = buildShelves([track], collection);
  assert.deepEqual(shelfLines(shelf).map((line) => [line.name, line.path, line.books.map((book) => book.year)]), [
    ["Ciência da Computação", "/enade-computacao?curso=bacharelado", [2021]],
    ["Cadernos comuns", null, [2008]],
  ]);
  const [plain] = buildShelves([poscomp], shelfIndex({ tracks: [{ id: "poscomp", editions: [edition("/poscomp/2026", "2026", 2026, 2)] }] }));
  assert.deepEqual(shelfLines(plain).map((line) => [line.name, line.books.length]), [["", 1]], "sem cursos, a trilha é uma linha só");
});
