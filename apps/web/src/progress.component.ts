import { Component, EventEmitter, Output, computed, inject, signal } from "@angular/core";
import { BadgeComponent } from "./badge.component";
import { EngagementService } from "./engagement.service";

const GOALS = [3, 5, 10, 15, 20];
const WEEKDAYS = ["S", "T", "Q", "Q", "S", "S", "D"];

@Component({
  selector: "app-progress",
  imports: [BadgeComponent],
  templateUrl: "./progress.component.html",
  styleUrl: "./progress.component.css",
})
export class ProgressComponent {
  @Output() study = new EventEmitter<void>();
  readonly engagement = inject(EngagementService);
  readonly goals = GOALS;
  readonly weekdays = WEEKDAYS;
  savingGoal = signal(false);
  readonly showAllMedals = signal(false);
  error = signal("");

  readonly unlocked = computed(() => (this.engagement.state()?.achievements ?? []).filter((a) => a.unlockedAt));
  readonly locked = computed(() => (this.engagement.state()?.achievements ?? []).filter((a) => !a.unlockedAt));
  readonly visibleLocked = computed(() => this.showAllMedals() ? this.locked() : []);
  readonly hasActivity = computed(() => this.engagement.state()?.days.some((day) => day.count > 0));
  readonly weeks = computed(() => {
    const days = this.engagement.state()?.days ?? [];
    const active = (start: number, end?: number) => days.slice(start, end).filter(day => day.count > 0).length;
    return { recent: active(-7), previous: active(-14, -7) };
  });
  readonly calendar = computed(() => {
    const days = this.engagement.state()?.days ?? [];
    if (!days.length) return [];
    const first = new Date(`${days[0].day}T12:00:00Z`).getUTCDay();
    const pad = (first + 6) % 7;
    return [...Array.from({ length: pad }, () => null), ...days];
  });

  ngOnInit() {
    void this.engagement.refresh();
  }

  async chooseGoal(goal: number) {
    if (this.savingGoal()) return;
    this.savingGoal.set(true);
    this.error.set("");
    try {
      await this.engagement.setGoal(goal);
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : "Não foi possível salvar a meta.");
    } finally {
      this.savingGoal.set(false);
    }
  }

  dayLabel(day: string) {
    return new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));
  }
  dateLabel(iso: string) {
    return new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" }).format(new Date(iso)).replace(".", "");
  }
}
