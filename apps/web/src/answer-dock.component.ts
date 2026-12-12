import { Component, ElementRef, Injector, afterNextRender, computed, effect, inject, input, output, viewChild } from "@angular/core";

/** Para onde a ação principal leva depois da correção. */
export type DockNext = {
  /** Texto do botão: "Próxima questão", "Voltar ao banco"… */
  label: string;
  /** Nome acessível quando o texto sozinho não diz o destino (ex.: o título da próxima). */
  ariaLabel: string | null;
};

/**
 * Barra de ação da resolução (docs/DESIGN-CADERNO.md §5.4). Fica presa ao pé da
 * tela enquanto a questão rola e ocupa espaço no fluxo, então nunca cobre a
 * última alternativa. Antes da correção confirma; depois leva adiante.
 *
 * O botão principal é o mesmo elemento nos dois estados: quem confirmou pelo
 * teclado continua com o foco nele quando o texto vira "Próxima questão".
 * Ele nunca fica `disabled`: o navegador tiraria o foco enquanto salva, e o
 * Enter numa alternativa recém-marcada seria ignorado se chegasse antes da
 * renderização. Usa `aria-disabled`; quem confere a seleção é o save().
 */
@Component({
  selector: "app-answer-dock",
  templateUrl: "./answer-dock.component.html",
  styleUrl: "./answer-dock.component.css",
})
export class AnswerDockComponent {
  /** Resposta confirmada e correção na tela. */
  readonly answered = input(false);
  /** Há alternativa selecionada para confirmar. */
  readonly canConfirm = input(false);
  readonly saving = input(false);
  /** Carregando a próxima tela. */
  readonly busy = input(false);
  readonly next = input.required<DockNext>();
  /** Formulário das alternativas, fora da barra. */
  readonly formId = input.required<string>();

  readonly advance = output<void>();
  readonly edit = output<void>();

  readonly pending = computed(() => this.saving() || (this.answered() && this.busy()));
  /** Sem efeito agora: salvando, carregando ou sem alternativa marcada. */
  readonly blocked = computed(() => this.pending() || (!this.answered() && !this.canConfirm()));

  private readonly primary = viewChild.required<ElementRef<HTMLButtonElement>>("primary");
  private readonly injector = inject(Injector);

  constructor() {
    // Quem confirmou com Enter numa alternativa perde o foco quando elas saem da
    // tela: ele vem para "Próxima questão". Foco já em outro lugar fica onde está.
    effect(() => {
      if (!this.answered()) return;
      afterNextRender(
        () => {
          const active = document.activeElement;
          if (!active || active === document.body) this.primary().nativeElement.focus();
        },
        { injector: this.injector },
      );
    });
  }

  onPrimary(event: Event) {
    if (this.pending()) {
      event.preventDefault();
      return;
    }
    if (this.answered()) this.advance.emit();
  }
}
