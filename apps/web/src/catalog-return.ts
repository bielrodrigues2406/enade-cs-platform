/** Âncora efêmera da lista. Não guarda a busca nem uma referência ao DOM anterior. */
export type CatalogAnchor = { id: string; top: number };

export function restoreCatalogAnchor(anchor: CatalogAnchor, currentId: string) {
  const button = document.getElementById("solve-" + currentId);
  if (!button) {
    document.getElementById("catalog-results")?.focus();
    return;
  }
  const bounds = button.getBoundingClientRect();
  const header = document.querySelector("header")?.getBoundingClientRect().height ?? 0;
  const top = anchor.id === currentId && anchor.top >= header && anchor.top + bounds.height <= innerHeight
    ? anchor.top : Math.round((innerHeight - bounds.height) / 2);
  window.scrollBy({ top: bounds.top - top, behavior: "instant" });
  button.focus({ preventScroll: true });
}
