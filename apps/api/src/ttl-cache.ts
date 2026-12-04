/**
 * Guarda o resultado de `load` por `ttlMs` e o reparte entre as chamadas
 * simultâneas. Uma falha não fica em cache: a chamada seguinte tenta de novo.
 * Serve a leituras públicas que toleram um minuto de atraso (SEO, ADR-018/019).
 */
export function ttlCache<T>(load: () => Promise<T>, ttlMs: number): () => Promise<T> {
  let cached: { at: number; value: Promise<T> } | null = null;
  return () => {
    if (!cached || Date.now() - cached.at > ttlMs) {
      const entry = { at: Date.now(), value: load() };
      cached = entry;
      entry.value.catch(() => { if (cached === entry) cached = null; });
    }
    return cached.value;
  };
}
