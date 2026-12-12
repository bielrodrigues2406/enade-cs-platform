import { Component, Input, OnChanges, signal, type SimpleChanges } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { modalityLabel } from "./exam-tracks";
import { originLabel } from "./origin-label";

export type QuestionContent = {
  id: string;
  title: string;
  topic: string;
  subject?: string | null;
  origin: string;
  authorCredit: string;
  demonstration: boolean;
  versionNumber: number;
  prompt: string;
  options: { id: string; text: string }[];
  presentation?: "TEXT" | "IMAGE";
  images?: { url: string; width: number; height: number; page: number }[];
  /** Figura de questão gerada: SVG feito dos dados do enunciado ou ilustração do catálogo. */
  figure?: { src: string; alt: string } | null;
  reviewOrigin?: "HUMAN" | "ASSISTED";
  /** Família desligada em EXAM_FAMILIES: conteúdo retirado da instância (PR #75). */
  withdrawn?: boolean;
  provenance: {
    exam: { year: number; area: string; modality: string; officialUrl: string; title: string; examFamily?: string };
    page: number;
    questionNumber: number;
  } | null;
};

export type PromptBlock = { code: boolean; figure?: boolean; text: string };

/** Texto, código entre ``` e a figura: na linha "[figura]" ou, sem marcador, depois do primeiro parágrafo. */
export function promptBlocks(prompt: string, hasFigure = false): PromptBlock[] {
  const blocks: PromptBlock[] = prompt.split(/^```[a-z]*\n?/m)
    .flatMap((text, i) => i % 2 === 1
      ? [{ code: true, text }]
      : text.split(/^\[figura\]$/m).flatMap((part, j) => [
          ...(j > 0 ? [{ code: false, figure: true, text: "" }] : []),
          { code: false, text: part },
        ]))
    .map((block) => ({ ...block, text: block.text.replace(/\n+$/, "").replace(/^\n+/, "") }))
    .filter((block) => block.text || block.figure);
  if (hasFigure && !blocks.some((block) => block.figure)) blocks.splice(1, 0, { code: false, figure: true, text: "" });
  return blocks;
}

/**
 * Onde a questão aparece:
 * - "page": banco, caderno de erros e página pública; assunto, título e a linha de fonte;
 * - "exam": prova em andamento; só o enunciado e a fonte, porque o assunto é pista;
 * - "review": correção de uma tentativa; volta o assunto, sem repetir o título da barra.
 */
export type QuestionVariant = "page" | "exam" | "review";

/** "Oficial · SBC", ou a origem seguida da autoria quando ela não é a banca. */
export function creditLine(question: Pick<QuestionContent, "origin" | "demonstration" | "authorCredit">): string {
  const origin = originLabel(question);
  if (question.origin === "OFFICIAL" || !question.authorCredit) return origin;
  return `${origin} · ${question.authorCredit}`;
}

/** "Edição 2024 · Computação · Pós-graduação": de que prova a questão saiu. */
export function editionLine(provenance: NonNullable<QuestionContent["provenance"]>): string {
  const { exam } = provenance;
  return [`Edição ${exam.year}`, exam.area, modalityLabel(exam.modality)].filter(Boolean).join(" · ");
}

/** "ENADE 2021 · Computação": de onde a questão é, na barra da questão aberta. */
export function questionContextLine(provenance: NonNullable<QuestionContent["provenance"]>): string {
  const { exam } = provenance;
  return [[exam.examFamily, exam.year].filter(Boolean).join(" "), exam.area].filter(Boolean).join(" · ");
}

/** "POSCOMP 2024 · questão 12": a fonte curta usada durante a prova. */
export function examSourceLine(provenance: NonNullable<QuestionContent["provenance"]>): string {
  const exam = [provenance.exam.examFamily, provenance.exam.year].filter(Boolean).join(" ");
  return `${exam} · questão ${provenance.questionNumber}`;
}

// Shared public content only: no selected answer, key or explanation belongs here.
@Component({
  selector: "app-question-content",
  imports: [NgTemplateOutlet],
  templateUrl: "./question-content.component.html",
  styleUrl: "./question-content.component.css",
})
export class QuestionContentComponent implements OnChanges {
  @Input({ required: true }) question!: QuestionContent;
  @Input() variant: QuestionVariant = "page";
  /** A barra da questão (banco, caderno de erros) já mostra a prova e a área. */
  @Input() inContext = false;
  /** Transcrição aberta ao lado do recorte ("Ler em texto"). */
  readonly reading = signal(false);
  readonly creditLine = creditLine;
  readonly editionLine = editionLine;
  readonly examSourceLine = examSourceLine;

  /** "Bacharelado", "Licenciatura"…; vazio quando a prova não distingue. */
  modality(provenance: NonNullable<QuestionContent["provenance"]>): string {
    return modalityLabel(provenance.exam.modality) ?? "";
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes["question"]) this.reading.set(false);
  }

  /** Enunciado em texto: trechos entre ``` são código e mantêm a fonte e a indentação. */
  promptBlocks() {
    return promptBlocks(this.question.prompt, !!this.question.figure);
  }

  /** Ilustrações do catálogo levam o selo; diagramas feitos dos dados são parte do enunciado. */
  isIllustration() {
    return !!this.question.figure?.src.startsWith("/illustrations/");
  }

  isImage() {
    return this.question.presentation === "IMAGE" && !!this.question.images?.length;
  }

  /** Assunto e tópico: visíveis fora da prova, escondidos enquanto ela corre. */
  showsSubject() {
    return this.variant !== "exam";
  }

  subjectDetail() {
    const { subject, topic } = this.question;
    return subject && subject !== topic ? subject : null;
  }

  toggleReading() {
    this.reading.update((open) => !open);
  }

  imageAlt(index: number) {
    const q = this.question;
    const parts = q.images!.length;
    const family = q.provenance?.exam.examFamily;
    const examRef = [family, q.provenance?.exam.year].filter(Boolean).join(" ");
    return `Questão ${q.provenance?.questionNumber ?? ""}${examRef ? ` da prova ${examRef}` : ""}` +
      (parts > 1 ? `, parte ${index + 1} de ${parts}` : "") +
      ". O texto está em “Ler em texto”.";
  }
}
