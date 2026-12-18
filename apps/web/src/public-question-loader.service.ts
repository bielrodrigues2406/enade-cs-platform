import { Injectable, signal } from "@angular/core";
import { requestJson } from "./api-request";
import type { Question } from "./main";
import { questionEndpoint, type PublicAddress, type PublicEdition, type PublicQuestion } from "./public-pages";

type QuestionAddress = Extract<PublicAddress, { kind: "question" }>;
type Crop = { image: HTMLImageElement; decoded: Promise<void> };
type Sheet = { context: PublicQuestion; crop?: Crop };
type Preview = {
  url: string;
  controller: AbortController;
  sheet: Promise<Sheet | null>;
  session?: Promise<Question | null>;
};

// No mapa ainda não sabemos se a pessoa vai começar pela primeira questão.
const START_IMAGE_LIMIT = 128 * 1024;
const LOADING_DELAY_MS = 200;
const SESSION_WINDOW_MS = 20_000;

/** Uma única questão à frente, em memória. Apenas o clique abre a questão e registra a retomada. */
@Injectable({ providedIn: "root" })
export class PublicQuestionLoader {
  private next?: Preview;
  private active?: AbortController;
  private expiry?: ReturnType<typeof setTimeout>;
  readonly waiting = signal(false);

  canPrefetch(): boolean {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    return !connection?.saveData;
  }

  prepareFirst(edition: PublicEdition): () => void {
    const first = edition.questions[0];
    if (!first || !this.canPrefetch()) return () => {};
    const url = questionEndpoint(edition.track.id, edition.segment, first.number);
    const prepare = () => {
      if (!document.hidden && this.canPrefetch()) this.next = this.preview(url, "start");
    };
    const idle = typeof requestIdleCallback === "function";
    const handle = idle ? requestIdleCallback(prepare) : window.setTimeout(prepare, 250);
    return () => {
      if (idle) cancelIdleCallback(handle);
      else clearTimeout(handle);
      if (this.next?.url === url) this.discardNext();
    };
  }

  prepareNext(page: PublicQuestion, answered: boolean): void {
    if (!page.next || !this.canPrefetch() || document.hidden) return;
    const url = questionEndpoint(page.track.id, page.edition.segment, page.next.number);
    if (this.next?.url !== url) {
      this.discardNext();
      this.next = this.preview(url, "next");
    }
    // Só ao corrigir aparece o botão Próxima. Uma revisão antiga de outra aba
    // não deve substituir a resposta atual. Ao perder o foco, descarte a prévia.
    const next = this.next;
    if (!answered || next.session) return;
    next.session = next.sheet.then(sheet => {
      if (!sheet || !next.session || !this.canPrefetch() || document.hidden) return null;
      return this.fetchSession(sheet.context, next.controller.signal);
    }).catch(() => null);
    this.expiry = setTimeout(() => { next.session = undefined; }, SESSION_WINDOW_MS);
  }

  private preview(url: string, phase: "start" | "next"): Preview {
    const controller = new AbortController();
    // Uma falha especulativa nunca interrompe a leitura. No clique, tente de novo.
    const sheet = this.fetchSheet(url, controller.signal, phase).catch(() => null);
    return { url, controller, sheet };
  }

  discardNext(): void {
    clearTimeout(this.expiry);
    this.next?.controller.abort();
    this.next = undefined;
  }

  reset(): void {
    this.discardNext();
    this.active?.abort();
    this.active = undefined;
    this.waiting.set(false);
  }

  async open(address: QuestionAddress): Promise<{ context: PublicQuestion; question: Question }> {
    const url = questionEndpoint(address.track.id, address.segment, address.number);
    const preview = this.next?.url === url ? this.next : undefined;
    // Transfira a prévia para a navegação sem cancelar o download em andamento.
    if (preview) this.next = undefined;
    this.reset();
    const controller = preview?.controller ?? new AbortController();
    this.active = controller;
    const { signal } = controller;
    const timer = setTimeout(() => {
      if (!signal.aborted) this.waiting.set(true);
    }, LOADING_DELAY_MS);
    try {
      const sheet = await preview?.sheet ?? await this.fetchSheet(url, signal, "open");
      const { context } = sheet;
      // Se o mapa poupou um recorte grande, inicie-o junto com a sessão.
      const first = context.presentation === "IMAGE" ? context.images?.[0] : undefined;
      const crop = sheet.crop ?? (first && this.decode(first.url, signal));
      const question = await preview?.session ?? await this.fetchSession(context, signal);
      await this.waitForCrop(question, crop, signal);
      signal.throwIfAborted();
      return { context, question };
    } finally {
      clearTimeout(timer);
      if (this.active === controller) this.waiting.set(false);
    }
  }

  private fetchSession(page: PublicQuestion, signal: AbortSignal): Promise<Question> {
    return requestJson<Question>("/api/questions/" + encodeURIComponent(page.versionId), { signal, cache: "no-store" });
  }

  private async waitForCrop(question: Question, prepared: Crop | undefined, signal: AbortSignal): Promise<void> {
    const url = question.images?.[0]?.url;
    if (question.presentation !== "IMAGE" || !url) return;
    const crop = prepared?.image.getAttribute("src") === url ? prepared : this.decode(url, signal);
    if (!crop) return;
    crop.image.fetchPriority = "high";
    await crop.decoded;
  }

  private async fetchSheet(url: string, signal: AbortSignal, phase: "open" | "start" | "next"): Promise<Sheet> {
    const prefetch = phase !== "open";
    const context = await requestJson<PublicQuestion>(url, { signal, priority: prefetch ? "low" : "high" });
    signal.throwIfAborted();
    const first = context.presentation === "IMAGE" ? context.images?.[0] : undefined;
    if (!first || (prefetch && !this.canPrefetch())) return { context };
    if (phase === "start" && (!first.byteSize || first.byteSize > START_IMAGE_LIMIT)) return { context };
    return { context, crop: this.decode(first.url, signal, prefetch) };
  }

  /** O primeiro recorte segue a mesma URL do <img>. As demais páginas continuam sob demanda. */
  private decode(url: string, signal: AbortSignal, prefetch = false): Crop | undefined {
    if (!/^\/api\/question-images\/[a-f0-9]{64}\.webp$/.test(url)) return;
    const image = new Image();
    image.fetchPriority = prefetch ? "low" : "high";
    image.src = url;
    const cancel = () => image.removeAttribute("src");
    signal.addEventListener("abort", cancel, { once: true });
    // Em erro, o componente exibe o aviso, o PDF e a transcrição de apoio.
    const decoded = image.decode().catch(() => undefined)
      .finally(() => signal.removeEventListener("abort", cancel));
    return { image, decoded };
  }
}
