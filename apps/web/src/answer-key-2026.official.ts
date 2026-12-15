import type { Letter } from "./answer-key-2026.types";

// Gabarito preliminar do Inep para Ciência da Computação (ENADE 2026).
// Letras transcritas dos PDFs oficiais em 15/12/2026; SHA-256 e conferência
// em docs/ENADE-2026-GABARITO.md. Prova N do Inep = caderno 310N.

export type OfficialKeyStatus = "PRELIMINAR" | "DEFINITIVO";

export type OfficialBookletKey = {
  /** 45 letras na ordem do caderno impresso. */
  letters: string;
  /** PDF oficial; nos cadernos 3102 a 3104 vale a versão v2, de 07/12/2026. */
  url: string;
};

export const OFFICIAL_KEY = {
  status: "PRELIMINAR" as OfficialKeyStatus,
  checkedOn: "15/12/2026",
  /** Prazo do Edital Inep nº 49/2026 para os gabaritos finais. */
  finalExpectedBy: "30/04/2027",
  pageUrl: "https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enade/provas-e-gabaritos",
} as const;

const BASE_URL = "https://download.inep.gov.br/enade/provas_e_gabaritos/2026_ciencia_da_computacao_";

export const OFFICIAL_BOOKLET_KEYS: Readonly<Record<string, OfficialBookletKey>> = {
  "3101": { letters: "CAABADDCABBABBCDDDDBADAACAADBCACADBBCDACBABDC", url: `${BASE_URL}GB_1.pdf` },
  "3102": { letters: "DDCABBABBCDCBCCAADBCACADBBCDACBABDCDAABDCCCDC", url: `${BASE_URL}GB_2_v2.pdf` },
  "3103": { letters: "BABBCDCBCCDABDDBCDACBABDCDAABDCCCDCCBCDBDAAAD", url: `${BASE_URL}GB_3_v2.pdf` },
  "3104": { letters: "DCBCCDABDDCAABADAABDCCCDCCBCDBDAAADDDDDBADAAC", url: `${BASE_URL}GB_4_v2.pdf` },
  "3105": { letters: "DABDDCAABADDCABCBCDBDAAADDDDDBADAACAADBCACADB", url: `${BASE_URL}GB_5.pdf` },
};

/** Letra oficial da questão `number` (1 a 45) do caderno, se o Inep já publicou. */
export function officialLetter(code: string, number: number): Letter | undefined {
  const letter = OFFICIAL_BOOKLET_KEYS[code]?.letters[number - 1];
  return letter as Letter | undefined;
}
