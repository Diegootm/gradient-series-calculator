import { normalizeNumber } from "./normalize";
import type { NumericCandidate } from "./types";
const NUMERIC_PATTERN = /(?:\$\s*)?(?:\d{1,3}(?:[ .]\d{3})+|\d+)(?:[,.]\d+)?\s*%?/g;
export function tokenize(text: string): NumericCandidate[] {
  const candidates: NumericCandidate[] = [];
  for (const match of text.matchAll(NUMERIC_PATTERN)) {
    const raw = match[0];
    const index = match.index;
    const value = normalizeNumber(raw);
    if (value === null) continue;
    const left = text.slice(Math.max(0, index - 2), index);
    const right = text.slice(index + raw.length, index + raw.length + 2);
    candidates.push({ value, raw: raw.trim(), index, isPercentage: /%\s*$/.test(raw), isCurrency: raw.includes("$") || /\$\s*$/.test(left), context: text.slice(Math.max(0, index - 60), Math.min(text.length, index + raw.length + 60)) });
    void right;
  }
  return candidates;
}
