/**
 * Um recorte oficial dividido em parágrafos e figuras, em pixels dele. Vem do
 * mapa tirado do PDF (page-map.ts, ADR-024) ou, enquanto a prova não tem mapa,
 * da medida dos pixels (crop-layout.ts, ADR-022).
 */
export type Box = { left: number; top: number; right: number; bottom: number };

export type Piece = Box & {
  /** Distância da linha de base até o pé da caixa. */
  descent: number;
  /** Espaço até a palavra seguinte. */
  gap: number;
};

export type Paragraph = {
  kind: "paragraph";
  /** Espaço impresso acima do bloco. */
  before: number;
  indent: number;
  /** Recuo das linhas seguintes ao marcador ("I.", "A)"). Zero quando não há marcador. */
  hanging: number;
  /** Linha de código ou de esquema: o recuo impresso tem significado e não pode ser encurtado. */
  nested: boolean;
  words: Piece[];
};
export type Figure = Box & {
  kind: "figure"; before: number;
  /** Só para a linha inteira no meio de código, que acompanha o recuo das vizinhas. */
  indent: number;
  /** Onde está a letra impressa, quando a alternativa inteira é uma figura. */
  letter?: Box;
};
export type Block = (Paragraph | Figure) & {
  /** Letra da alternativa a que o bloco pertence. Só o mapa da página sabe (ADR-024). */
  option?: string;
};
export type PageLayout = { width: number; height: number; xHeight: number; blocks: Block[] };
