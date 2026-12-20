import { Directive, ElementRef, inject, input, output, signal } from "@angular/core";
import { lessMotion, ReadingPreferences } from "./reading-preferences";

export type LetterKey = { index: number; strike: boolean };
type Start = { id: number; x: number; y: number; at: number };

@Directive({
  selector: "[questionGestures]",
  host: {
    "(document:keydown)": "key($event)",
    "(pointerdown)": "down($event)",
    "(pointermove)": "move($event)",
    "(pointerup)": "up($event)",
    "(pointercancel)": "cancel()",
    "(lostpointercapture)": "$event.target === $event.currentTarget && cancel()",
    "[style.translate]": "offset() ? offset() + 'px 0' : null",
    "[class.dragging]": "offset() !== 0",
  },
})
export class QuestionGesturesDirective {
  readonly confirmOnEnter = input(false);
  readonly previous = input(false);
  readonly next = input(false);
  readonly blocked = input(false);
  readonly letterKey = output<LetterKey>();
  readonly enterKey = output<void>();
  readonly step = output<number>();
  readonly offset = signal(0);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly preferences = inject(ReadingPreferences);
  private start?: Start;

  key(e: KeyboardEvent) {
    if (this.blocked() || e.defaultPrevented || e.repeat || e.isComposing || e.ctrlKey || e.metaKey || e.altKey ||
        document.querySelector("dialog[open]") || !(e.target instanceof HTMLElement) ||
        e.target.isContentEditable || e.target.closest("input, textarea, select, [role=region][tabindex], [role=textbox], [role=tablist]")) return;
    if (!this.preferences.prefs().shortcuts) return;
    if (e.target !== document.body && !this.host.closest("app-exam, app-study-reader")?.contains(e.target)) return;
    if (/^[a-e]$/i.test(e.key)) {
      e.preventDefault();
      this.letterKey.emit({ index: e.key.toLowerCase().charCodeAt(0) - 97, strike: e.shiftKey });
    } else if (this.confirmOnEnter() && !e.shiftKey && e.key === "Enter" && !e.target.closest("button, a, summary, [role=button]")) {
      e.preventDefault();
      this.enterKey.emit();
    } else if (!e.shiftKey && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
      const dir = e.key === "ArrowLeft" ? -1 : 1;
      if (this.available(dir)) {
        e.preventDefault();
        this.step.emit(dir);
      }
    }
  }

  down(e: PointerEvent) {
    this.cancel();
    if (this.blocked() || !e.isPrimary || e.pointerType !== "touch" || !(e.target instanceof Element) ||
        e.target.closest("button, a, label, input, summary, textarea, select, [contenteditable], .question-images, dialog, pre, code, table, img, [role=region][tabindex]") ||
        document.querySelector("dialog[open]")) return;
    this.start = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp };
  }

  move(e: PointerEvent) {
    if (!this.start || this.start.id !== e.pointerId) return;
    const dx = e.clientX - this.start.x;
    const dy = Math.abs(e.clientY - this.start.y);
    if (dy > 12 && dy > Math.abs(dx)) return this.cancel();
    if (Math.abs(dx) < 10 || dy >= Math.abs(dx)) return;
    if (this.host.hasPointerCapture(e.pointerId) === false && e.isTrusted) this.host.setPointerCapture(e.pointerId);
    if (!lessMotion()) this.offset.set(this.available(-dx) ? dx * .56 : Math.sign(dx) * Math.min(25, Math.sqrt(Math.abs(dx)) * 1.6));
  }

  up(e: PointerEvent) {
    if (!this.start || this.start.id !== e.pointerId) return;
    const dx = e.clientX - this.start.x;
    const dy = Math.abs(e.clientY - this.start.y);
    const speed = Math.abs(dx) / Math.max(1, e.timeStamp - this.start.at);
    this.cancel();
    if (this.blocked() || dy >= Math.abs(dx) || Math.abs(dx) < 40 ||
        (Math.abs(dx) < this.host.clientWidth * .3 && speed < .6)) return;
    // A troca pode destruir este artigo antes de o navegador sintetizar o clique.
    const stopTap = (click: MouseEvent) => {
      if (!click.detail || Math.hypot(click.clientX - e.clientX, click.clientY - e.clientY) > 24) return;
      click.preventDefault();
      click.stopImmediatePropagation();
    };
    document.addEventListener("click", stopTap, { capture: true, once: true });
    setTimeout(() => document.removeEventListener("click", stopTap, true), 300);
    if (this.available(-dx)) this.step.emit(dx < 0 ? 1 : -1);
  }

  cancel() { this.start = undefined; this.offset.set(0); }
  private available(dir: number) { return dir < 0 ? this.previous() : this.next(); }
}
