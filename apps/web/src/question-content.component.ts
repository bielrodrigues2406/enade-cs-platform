import { optionLetter } from "./question-options";
import { afterRenderEffect, ElementRef, viewChild, ChangeDetectorRef, Component, inject, Input, OnChanges, signal, type SimpleChanges } from "@angular/core";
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
  /** Transcrição aberta ao lado do recorte ("Ler em texto"). */
  @Input() assistReading = false;
  readonly reading = signal(false);
  readonly failed = signal<string[]>([]);
  private readonly images = viewChild<ElementRef<HTMLElement>>("images");
  private manual = false;

  constructor() {
    afterRenderEffect(cleanup => {
      const images = this.images()?.nativeElement;
      if (!images || !this.assistReading) return;
      const observer = new ResizeObserver(() => this.adjustReading(images));
      observer.observe(images);
      cleanup(() => observer.disconnect());
    });
  }

  /** Quando o recorte cair abaixo de 35% da largura original, mostre o texto de apoio. */
  private adjustReading(images: HTMLElement) {
    if (this.manual || !this.question.prompt || this.failed().length) return;
    this.reading.set(!!this.question.images?.some(image => images.clientWidth < .35 * image.width));
  }

  unavailable(url: string) {
    this.failed.update(urls => [...urls, url]);
    this.reading.set(true);
  }
  readonly optionLetter = optionLetter;
  readonly creditLine = creditLine;
  readonly editionLine = editionLine;
  readonly examSourceLine = examSourceLine;

  ngOnChanges(changes: SimpleChanges) {
    if (changes["question"]) {
      this.manual = false;
      this.failed.set([]);
      this.reading.set(false);
      const images = this.images()?.nativeElement;
      if (images && this.assistReading) this.adjustReading(images);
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
    this.manual = true;
    this.reading.update((open) => !open);
  }

  readonly scale = signal(100);
  private readonly view = inject(ChangeDetectorRef);
  private gesture: { distance: number; scale: number } | null = null;

  openOriginal(dialog: HTMLDialogElement, viewport: HTMLElement) {
    dialog.showModal();
    this.scale.set(viewport.clientWidth < 700 ? 200 : 125);
    viewport.scrollTo(0, 0);
  }

  startPinch({ touches }: TouchEvent) {
    this.gesture = touches.length === 2
      ? { distance: distance(touches), scale: this.scale() }
      : null;
  }

  pinch(event: TouchEvent, viewport: HTMLElement) {
    const touches = event.touches;
    if (!this.gesture?.distance || touches.length !== 2) return;
    if (event.cancelable) event.preventDefault();
    const rect = viewport.getBoundingClientRect();
    this.adjust(viewport, this.gesture.scale * distance(touches) / this.gesture.distance,
      (touches[0].clientX + touches[1].clientX) / 2 - rect.left,
      (touches[0].clientY + touches[1].clientY) / 2 - rect.top);
  }

  // Conservar o ponto sob os dedos, ou o centro da janela ao usar os botões.
  adjust(viewport: HTMLElement, value: number, x = viewport.clientWidth / 2, y = viewport.clientHeight / 2) {
    const next = Math.max(100, Math.min(500, Math.round(value)));
    const factor = next / this.scale();
    const left = (viewport.scrollLeft + x) * factor - x;
    const top = (viewport.scrollTop + y) * factor - y;
    this.scale.set(next);
    this.view.detectChanges();
    viewport.scrollTo(left, top);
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

function distance(touches: TouchList) {
  return Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
}
