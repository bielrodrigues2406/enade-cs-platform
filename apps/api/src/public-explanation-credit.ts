// No histórico editorial ficam os identificadores dos agentes. Para o aluno,
// só os dois formatos gerados pelo importador assistido são abreviados.
export function publicExplanationCredit(credit: string | null) {
  if (!credit) return credit;
  if (/^Explicação gerada por IA \([^)]+\) e conferida por agente \([^)]+\); sem revisão humana\.?$/.test(credit))
    return "Explicação gerada e conferida por IA, sem revisão humana.";
  if (/^Explicação gerada por IA \([^)]+\), sem revisão humana\.?$/.test(credit))
    return "Explicação gerada por IA, sem revisão humana.";
  return credit;
}
