import { NgTemplateOutlet } from "@angular/common";
import { Component, input } from "@angular/core";
import type { Booklet, ExamMark } from "./booklet";
import { BookletPageComponent } from "./booklet-page.component";

/** A folha virando: tiras presas uma na outra, para o papel curvar em vez de girar como uma porta. */
@Component({
  selector: "app-booklet-leaf",
  imports: [NgTemplateOutlet, BookletPageComponent],
  templateUrl: "./booklet-leaf.component.html",
  styleUrl: "./booklet-leaf.component.css",
  host: { "aria-hidden": "true", "[style.--strips]": "strips" },
})
export class BookletLeafComponent {
  readonly booklet = input.required<Booklet>();
  readonly marks = input.required<ReadonlyMap<number, ExamMark>>();
  readonly front = input.required<number | null>();
  readonly back = input.required<number | null>();
  readonly strips = 8;
}
