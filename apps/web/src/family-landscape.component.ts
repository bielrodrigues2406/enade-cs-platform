import { Component, input } from "@angular/core";

@Component({
  selector: "app-family-landscape",
  templateUrl: "./family-landscape.component.html",
  styleUrl: "./family-landscape.component.css",
  host: { "aria-hidden": "true" },
})
export class FamilyLandscapeComponent {
  readonly family = input.required<string>();
}
