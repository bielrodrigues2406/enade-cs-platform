// Regras de texto da busca "Isso já caiu?" (GET /api/search, docs/API.md): como
// o texto digitado vira termos e cada termo vira um padrão sobre o texto da
// questão. Sem banco e sem HTTP, para que as regras se leiam e se testem sozinhas.

/** Palavras de ligação: não dizem o assunto e acenderiam o acervo inteiro. */
const STOPWORDS = new Set([
  "ao", "as", "os", "da", "de", "do", "das", "dos", "em", "na", "no", "nas", "nos",
  "um", "uma", "que", "se", "por", "para", "com",
]);
const COMBINING_MARKS = /\p{M}/gu;
/** Pontuação nas pontas da palavra ("árvore," "(pilha)"); `+` e `#` ficam (C++, C#). */
const EDGE_PUNCTUATION = /^[^\p{L}\p{N}+#]+|[^\p{L}\p{N}+#]+$/gu;
const REGEX_SPECIALS = /[.*+?^${}()|[\]\\]/g;

/** Sem acento e em minúsculas: "Recursão" e "RECURSAO" viram "recursao". */
export function fold(text: string): string {
  return text.normalize("NFD").replace(COMBINING_MARKS, "").toLowerCase();
}

/** Palavras do texto digitado, já normalizadas, na ordem em que aparecem. */
function words(query: string): string[] {
  return fold(query).split(/\s+/).map((word) => word.replace(EDGE_PUNCTUATION, "")).filter(Boolean);
}

/** Termos que entram na busca: sem letras soltas nem palavras de ligação. */
export function searchTerms(query: string): string[] {
  return words(query).filter((word) => word.length > 1 && !STOPWORDS.has(word));
}

/**
 * Última palavra com até duas letras: uma sigla (IP, SO) ou uma palavra ainda
 * sendo digitada. A página mantém o resultado anterior em vez de mostrar "nada".
 */
export function isPartialQuery(query: string): boolean {
  const typed = words(query);
  return typed.length > 0 && typed[typed.length - 1].length <= 2;
}

/**
 * Radical simples do termo. Até duas letras, só a palavra exata (IP não acha
 * "ipsum"). "recursão" acha "recursivo" e "recursões", mas não "recursos". Um
 * plural com cinco letras ou mais acha o singular. O resto vale como começo de
 * palavra: "grafo" acha "grafos".
 */
function stem(term: string): string {
  const escaped = (text: string) => text.replace(REGEX_SPECIALS, "\\$&");
  if (term.length <= 2) return `${escaped(term)}(?![a-z0-9])`;
  if (term.length >= 6 && /(ao|oes)$/.test(term)) return `${escaped(term.replace(/(ao|oes)$/, ""))}(?:ao|oes|iv)`;
  if (term.length >= 5 && term.endsWith("s")) return escaped(term.slice(0, -1));
  return escaped(term);
}

/** Padrão do termo no começo de uma palavra do texto normalizado por `fold`. */
export function termPattern(term: string): RegExp {
  return new RegExp(`(?:^|[^a-z0-9])${stem(term)}`);
}
