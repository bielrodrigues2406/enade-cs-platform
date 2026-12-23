import { Component, input, output } from "@angular/core";
import { ReadingBlocksComponent } from "./reading-blocks.component";
import type { QuestionReading } from "./question-reading";

@Component({
  selector: "app-reading-choice",
  imports: [ReadingBlocksComponent],
  templateUrl: "./reading-choice.component.html",
  styleUrl: "./reading-choice.component.css",
})
export class ReadingChoiceComponent {
  readonly reading = input.required<QuestionReading>();
  readonly index = input.required<number>();
  readonly value = input.required<string>();
  readonly group = input.required<string>();
  readonly checked = input.required<boolean>();
  readonly crossed = input(false);
  readonly strike = input(false);
  readonly disabled = input(false);
  readonly pick = output<void>();
}
