import { foldAccents, UNKNOWN_PATTERNS } from "./patterns";
import type { Unknown } from "./types";
export function detectUnknown(text: string): { value: Unknown | null; confidence: number; source: string | null } {
  const match = text.match(/\b([PFA]|n)\s*=\s*\?/i);
  const symbol = match?.[1]?.toUpperCase();
  if (symbol === "P" || symbol === "F" || symbol === "A" || symbol === "N") return { value: symbol === "N" ? "n" : symbol, confidence: 0.98, source: match?.[0] ?? null };
  if (UNKNOWN_PATTERNS.slice(0, 4).some(pattern => pattern.test(text))) {
    const folded = foldAccents(text);
    if (/acumular|alcanzar|jubil|ahorrar/.test(folded)) return { value: "A", confidence: 0.75, source: text.slice(0, 100).trim() };
    if (/valor presente|bono|cuanto vale/.test(folded)) return { value: "P", confidence: 0.75, source: text.slice(0, 100).trim() };
  }
  const folded = foldAccents(text);
  if (/\bbono\b|valor presente|cuanto vale/.test(folded)) return { value: "P", confidence: 0.72, source: text.slice(0, 100).trim() };
  if (/acumular|acumule|alcanzar .* (millon|meta)|objetivo es acumular/.test(folded)) return { value: "A", confidence: 0.78, source: text.slice(0, 100).trim() };
  return { value: null, confidence: 0, source: null };
}
