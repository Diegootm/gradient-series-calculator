import { foldAccents, UNKNOWN_PATTERNS } from "./patterns";
import type { Unknown } from "./types";

const ACCUMULATE = /acumular|acumule|reunir|re[uú]na|ahorrar|ahorre|jubil|alcanzar|meta|objetivo es|disponer de|cuando deje de trabajar/;
const PRESENT = /valor presente|valor actual|bono|cu[aá]nto vale|cu[aá]nto pagar|precio justo|equivalente hoy|vale hoy/;
const FUTURE = /valor futuro|monto acumulado|al final de|cantidad final|cu[aá]nto tendr|cu[aá]nto habr/;
const PERIODS = /cu[aá]ntos (a[nñ]os|periodos|per[ií]odos|meses)|en cu[aá]nto tiempo|n[uú]mero de (a[nñ]os|periodos)/;

export function detectUnknown(text: string): { value: Unknown | null; confidence: number; source: string | null } {
  const match = text.match(/\b([PFA]|n)\s*=\s*\?/i);
  const symbol = match?.[1]?.toUpperCase();
  if (symbol === "P" || symbol === "F" || symbol === "A" || symbol === "N") return { value: symbol === "N" ? "n" : symbol, confidence: 0.98, source: match?.[0] ?? null };
  const folded = foldAccents(text);
  const head = text.slice(0, 100).trim();
  if (PERIODS.test(folded)) return { value: "n", confidence: 0.82, source: head };
  if (UNKNOWN_PATTERNS.slice(0, -1).some(pattern => pattern.test(text))) {
    if (ACCUMULATE.test(folded)) return { value: "A", confidence: 0.8, source: head };
    if (PRESENT.test(folded)) return { value: "P", confidence: 0.78, source: head };
    if (FUTURE.test(folded)) return { value: "F", confidence: 0.76, source: head };
  }
  if (PRESENT.test(folded)) return { value: "P", confidence: 0.72, source: head };
  if (FUTURE.test(folded)) return { value: "F", confidence: 0.72, source: head };
  if (ACCUMULATE.test(folded)) return { value: "A", confidence: 0.78, source: head };
  return { value: null, confidence: 0, source: null };
}
