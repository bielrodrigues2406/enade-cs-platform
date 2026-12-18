import { Component, input, output } from "@angular/core";
import type { PracticeItem } from "./exam.types";

@Component({
  selector: "app-catalog-review",
  templateUrl: "./catalog-review.component.html",
  styleUrl: "./catalog-review.component.css",
})
export class CatalogReviewComponent {
  readonly items = input.required<PracticeItem[]>();
  readonly review = output<number>();
}
