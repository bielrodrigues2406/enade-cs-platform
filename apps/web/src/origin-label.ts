/** Campos de uma questão que decidem o rótulo de origem. */
export type OriginFields = { origin: string; demonstration?: boolean; authorCredit?: string | null };

/**
 * Rótulo da origem de uma questão, igual em todas as telas. A oficial leva o
 * crédito da banca que a publicou (Inep no ENADE, SBC no POSCOMP); sem crédito
 * conhecido, fica só "Oficial" em vez de supor uma banca.
 */
export function originLabel({ origin, demonstration = false, authorCredit }: OriginFields): string {
  if (origin === "OFFICIAL") return authorCredit ? `Oficial · ${authorCredit}` : "Oficial";
  if (origin === "AI_GENERATED") return "Gerada por IA";
  return demonstration ? "Autoral demonstrativa" : "Autoral";
}
