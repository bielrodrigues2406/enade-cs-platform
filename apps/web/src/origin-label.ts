// Rótulo da origem de uma questão, igual em todas as telas.
export function originLabel(origin: string, demonstration = false, credit?: string | null) {
  if (origin === "OFFICIAL") return `Oficial · ${credit || "Inep"}`;
  if (origin === "AI_GENERATED") return "Gerada por IA";
  return demonstration ? "Autoral demonstrativa" : "Autoral";
}
