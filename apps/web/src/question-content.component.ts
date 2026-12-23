import { ReadingBlocksComponent } from "./reading-blocks.component";
import { ReadingLayout, conferredReading, type QuestionReading } from "./question-reading";
import { OriginalZoomComponent } from "./original-zoom.component";
import { QuestionCropComponent, type CropTap } from "./question-crop.component";
import { optionLetter } from "./question-options";
import { afterNextRender, Component, ElementRef, inject, Injector, input, Input, OnChanges, signal, type SimpleChanges, type TemplateRef, viewChild } from "@angular/core";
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
  reading?: QuestionReading;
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

/** O número no treino pode ser diferente do original. Só omita a edição se a barra já a identifica. */
export function examSourceLine(provenance: NonNullable<QuestionContent["provenance"]>, heading: string): string {
  const exam = [provenance.exam.examFamily, provenance.exam.year].filter(Boolean).join(" ");
  return `${exam === heading ? "" : exam + " · "}Q${provenance.questionNumber}`;
}

// Shared public content only: no selected answer, key or explanation belongs here.
@Component({
  selector: "app-question-content",
  imports: [NgTemplateOutlet, OriginalZoomComponent, QuestionCropComponent, ReadingBlocksComponent],
  templateUrl: "./question-content.component.html",
  styleUrl: "./question-content.component.css",
})
export class QuestionContentComponent implements OnChanges {
  @Input({ required: true }) question!: QuestionContent;
  @Input() examHeading = "";
  @Input() variant: QuestionVariant = "page";
  /** O leitor já exibe as alternativas depois do original. */
  @Input() assistReading = false;
  /** A folha projetada pelo leitor toma o lugar do recorte (ADR-024). */
  readonly onPaper = input(false);
  readonly zoomAction = input<TemplateRef<unknown> | null>(null);
  readonly zoomLabel = input("Alternativas");
  private readonly original = viewChild(OriginalZoomComponent);
  private readonly trigger = viewChild<ElementRef<HTMLButtonElement>>("originalTrigger");

  private readonly textTrigger = viewChild<ElementRef<HTMLButtonElement>>("textTrigger");
  private readonly injector = inject(Injector);

  openOriginal({ event, point, index }: CropTap & { index: number }) {
    this.original()?.open(event, index, point);
  }

  restoreFocus() {
    afterNextRender(() => {
      if (document.activeElement === document.body) {
        (this.trigger() ?? this.textTrigger())?.nativeElement.focus();
      }
    }, { injector: this.injector });
  }

  readonly compact = inject(ReadingLayout).compact;
  checkedText: QuestionReading | null = null;
  readonly reading = signal(false);
  readonly failed = signal<string[]>([]);
  readonly loadedOriginal = signal("");

  unavailable(url: string) {
    if (this.trigger()?.nativeElement === document.activeElement) this.restoreFocus();
    this.failed.update(urls => [...urls, url]);
  }
  readonly optionLetter = optionLetter;
  readonly creditLine = creditLine;
  readonly editionLine = editionLine;
  readonly examSourceLine = examSourceLine;

  ngOnChanges(changes: SimpleChanges) {
    if (changes["question"]) {
      this.checkedText = conferredReading(this.question);
      this.failed.set([]);
      this.reading.set(false);
    }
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
