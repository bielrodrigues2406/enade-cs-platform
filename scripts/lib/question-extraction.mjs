// Extração conservadora de questões a partir do texto de um PDF oficial do
// ENADE, da PND ou do POSCOMP. Nada aqui publica nem grava no banco: o
// resultado é um relatório para curadoria humana. Na dúvida, a questão vai
// para revisão manual. As regras próprias do POSCOMP ficam em
// poscomp-extraction.mjs; os quatro estágios da extração ficam divididos por
// responsabilidade (CQ2-SCR1) e reexportados integralmente aqui.

export {
  annotatePdfOptionFonts,
  contentWords,
  fixSmallCapsLabels,
  groupLines,
  isOptionMarker,
  lineHeader,
  lineText,
  mergeLigatures,
  pageBands,
  parseBboxHtml,
  parseOcrTsv,
  restorePdfOptionMarkers,
  splitColumns,
} from "./extraction-layout.mjs";

export {
  joinParagraphs,
  segmentQuestions,
  splitOptions,
} from "./extraction-segmentation.mjs";

export {
  cropBoxes,
  detectGraphics,
  detectRules,
  parsePgm,
} from "./extraction-graphics.mjs";

export {
  classify,
  completeness,
  looksTabular,
  parseAnswerKey,
  selectAnswerKey,
  textFlags,
} from "./extraction-classification.mjs";
