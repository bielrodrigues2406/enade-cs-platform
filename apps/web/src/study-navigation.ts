export type Destination = "inicio" | "questoes" | "lista" | "gabarito" | "caderno" | "treino" | "provas" | "discursivas" | "flashcards" | "biblioteca" | "conquistas" | "perfil" | "curadoria" | "administracao";
export const SECTION_PATHS: Record<Destination, string> = {
  inicio: "/", questoes: "/questoes", lista: "/lista", gabarito: "/gabarito-2026", caderno: "/caderno", treino: "/treino", provas: "/provas",
  discursivas: "/discursivas", flashcards: "/flashcards", biblioteca: "/biblioteca", conquistas: "/conquistas",
  perfil: "/perfil", curadoria: "/curadoria", administracao: "/administracao",
};
export function destinationFromPath(path: string): Destination {
  const section = sectionPathOf(path);
  return (Object.keys(SECTION_PATHS) as Destination[]).find((key) => SECTION_PATHS[key] === section) ?? "questoes";
}

/**
 * Endereços dentro da Biblioteca (revisão do Codex, R9): a área do núcleo, a
 * lição aberta e a ficha ficam no caminho, para recarregar e usar Voltar/Avançar.
 *   /biblioteca                      mapa e fichas
 *   /biblioteca/<área>               núcleo de uma área
 *   /biblioteca/<área>/<conceito>    lição de um conceito
 *   /biblioteca/fichas/<ficha>       ficha de uma página
 */
export type LibraryAddress = { area: string | null; lesson: string | null; sheet: string | null };
const SLUG = "[a-z0-9]+(?:-[a-z0-9]+)*";
const LIBRARY_PATH = new RegExp(`^/biblioteca(?:/(${SLUG})(?:/(${SLUG}))?)?/?$`);
export function parseLibraryPath(path: string): LibraryAddress | null {
  const match = path.length <= 200 ? LIBRARY_PATH.exec(path) : null;
  if (!match) return null;
  const [, first = null, second = null] = match;
  if (first === "fichas") return second ? { area: null, lesson: null, sheet: second } : null;
  return { area: first, lesson: second, sheet: null };
}
export function libraryPath(address: LibraryAddress): string {
  if (address.sheet) return `/biblioteca/fichas/${address.sheet}`;
  if (!address.area) return "/biblioteca";
  return `/biblioteca/${address.area}` + (address.lesson ? `/${address.lesson}` : "");
}
/** Caminho da seção a que o endereço pertence; subcaminhos da Biblioteca contam como ela. */
export function sectionPathOf(path: string): string {
  return path !== "/biblioteca" && parseLibraryPath(path) ? "/biblioteca" : path;
}
/**
 * O que a prova aberta oferece. O menu, o rodapé e a troca de prova usam isto
 * para não mostrar destinos que a trilha não tem (docs/DESIGN-CADERNO.md §4).
 */
export type StudyCapabilities = { discursive: boolean; answerKey2026: boolean; library: boolean };

export type StudyItem = { id: Destination; label: string };
export type StudyGroup = { name: string; items: StudyItem[] };

const REQUIRED_CAPABILITY: Partial<Record<Destination, keyof StudyCapabilities>> = {
  discursivas: "discursive",
  gabarito: "answerKey2026",
  biblioteca: "library",
  flashcards: "library",
};

/** Destino que a prova aberta oferece; os que não dependem de capacidade valem sempre. */
export function destinationAvailable(destination: Destination, capabilities: StudyCapabilities): boolean {
  const capability = REQUIRED_CAPABILITY[destination];
  return !capability || capabilities[capability];
}

// A Biblioteca (núcleo, lições e fichas) abre o menu quando existe: é por onde
// o estudo começa (revisão do Codex, R9). Cada grupo tem ao menos dois itens em
// qualquer combinação de capacidades, então nenhum vira grupo de um item só.
const STUDY_GROUPS: StudyGroup[] = [
  { name: "Estudar", items: [{ id: "biblioteca", label: "Biblioteca" }, { id: "flashcards", label: "Flashcards" }] },
  {
    name: "Praticar",
    items: [
      { id: "questoes", label: "Banco de questões" },
      { id: "treino", label: "Treino parcial" },
      { id: "provas", label: "Provas completas" },
      { id: "discursivas", label: "Discursivas" },
      { id: "gabarito", label: "Gabarito ENADE 2026" },
    ],
  },
  { name: "Revisar", items: [{ id: "caderno", label: "Caderno de erros" }, { id: "conquistas", label: "Conquistas" }] },
];

/** Grupos do menu de estudo com apenas os destinos que a prova aberta oferece. */
export function studyGroups(capabilities: StudyCapabilities): StudyGroup[] {
  return STUDY_GROUPS
    .map((group) => ({ name: group.name, items: group.items.filter((item) => destinationAvailable(item.id, capabilities)) }))
    .filter((group) => group.items.length > 0);
}
