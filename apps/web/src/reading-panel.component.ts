import { Component, ElementRef, afterNextRender, inject, output, viewChild } from "@angular/core";
import { ReadingPreferences } from "./reading-preferences";

@Component({
  selector: "app-reading-panel",
  templateUrl: "./reading-panel.component.html",
  styleUrl: "./reading-panel.component.css",
})
export class ReadingPanelComponent {
  readonly reading = inject(ReadingPreferences);
  readonly sizes = [100, 112, 125] as const;
  readonly close = output<void>();
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>("dialog");

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }
}
