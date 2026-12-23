import { MascotComponent } from "./mascot.component";
import { PasswordMeterComponent } from "./password-meter.component";
import { PASSWORD_MAX, PASSWORD_MIN } from "./password-rules";
import { FamilyLandscapeComponent } from "./family-landscape.component";
import { TrackService } from "./track.service";
import { Component, EventEmitter, Input, Output, inject } from "@angular/core";
import { FormsModule, NgForm } from "@angular/forms";

export type AccountMode = "login" | "register";
export type SessionStatus =
  | { mode: "guest" }
  | { mode: "account"; email: string; name: string | null };
export type Credentials = {
  email: string;
  password: string;
  name?: string;
  enrollment?: string;
};

@Component({
  selector: "app-account",
  imports: [FamilyLandscapeComponent, MascotComponent, FormsModule, PasswordMeterComponent],
  templateUrl: "./account.component.html",
  styleUrl: "./account.component.css",
})
export class AccountComponent {
  readonly family = inject(TrackService).examSlug;
  @Input({ required: true }) mode: AccountMode = "login";
  @Input() busy = false;
  @Input() error = "";
  @Output() modeChange = new EventEmitter<AccountMode>();
  @Output() submitCredentials = new EventEmitter<Credentials>();
  @Output() cancel = new EventEmitter<void>();
  email = "";
  password = "";
  name = "";
  enrollment = "";
  showPassword = false;
  submitted = false;

  ngOnChanges() {
    // Credentials are never kept when the form changes purpose or completes.
    this.password = "";
    this.showPassword = false;
    this.submitted = false;
  }
  passwordError() {
    const length = [...this.password].length;
    return length < PASSWORD_MIN || length > PASSWORD_MAX
      ? `A senha deve ter de ${PASSWORD_MIN} a ${PASSWORD_MAX} caracteres.`
      : "";
  }
  nameError() {
    const length = this.name.trim().length;
    return length < 2 ? "Informe seu nome." : length > 120 ? "Use até 120 caracteres." : "";
  }
  // Mesmo formato que a API aceita: duas letras e 6 a 8 dígitos, X opcional.
  enrollmentError() {
    const value = this.enrollment.trim().toUpperCase();
    return value && !/^[A-Z]{2}[0-9]{6,8}X?$/.test(value)
      ? "Use duas letras e os números da matrícula, por exemplo PE3012345."
      : "";
  }
  submit(form: NgForm) {
    this.submitted = true;
    if (this.busy || form.invalid || this.passwordError()) return;
    if (this.mode === "register" && (this.nameError() || this.enrollmentError())) return;
    this.submitCredentials.emit({
      email: this.email.trim(),
      password: this.password,
      ...(this.mode === "register" ? this.profile() : {}),
    });
  }
  private profile() {
    const name = this.name.trim();
    const enrollment = this.enrollment.trim().toUpperCase();
    return { name, ...(enrollment ? { enrollment } : {}) };
  }
  switchMode() {
    this.password = "";
    this.submitted = false;
    this.modeChange.emit(this.mode === "register" ? "login" : "register");
  }
}
