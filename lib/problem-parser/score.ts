import { AMOUNT_KEYWORDS, foldAccents, GROWTH_KEYWORDS, INTEREST_KEYWORDS, PERIOD_KEYWORDS } from "./patterns";
import type { NumericCandidate } from "./types";
type Variable = "A" | "i" | "g" | "n";
function nearestKeyword(context: string, index: number, words: readonly string[]): number {
  const folded = foldAccents(context);
  let distance = Infinity;
  for (const word of words) {
    const needle = foldAccents(word);
    let at = folded.indexOf(needle);
    while (at >= 0) { distance = Math.min(distance, Math.abs(at + needle.length / 2 - index)); at = folded.indexOf(needle, at + needle.length); }
  }
  return Number.isFinite(distance) ? Math.max(0.15, 0.8 - distance / 100) : 0;
}
export function scoreCandidate(c: NumericCandidate, variable: Variable): number {
  if (c.isCurrency && variable !== "A") return 0;
  if (c.isPercentage && (variable === "A" || variable === "n")) return 0;
  if (variable === "n" && (!Number.isInteger(c.value) || c.value <= 0)) return 0;
  if ((variable === "i" || variable === "g") && (Math.abs(c.value) > 100 || c.value < 0)) return 0;
  let score = 0.05;
  if (c.isPercentage && (variable === "i" || variable === "g")) score += 0.55;
  if (c.isCurrency && variable === "A") score += 0.7;
  if (variable === "n" && c.value >= 1 && c.value <= 100 && !c.isPercentage && !c.isCurrency) score += 0.3;
  const offset = c.index - Math.max(0, c.index - 60);
  if (variable === "A") score += nearestKeyword(c.context, offset, AMOUNT_KEYWORDS);
  if (variable === "i") score += nearestKeyword(c.context, offset, INTEREST_KEYWORDS);
  if (variable === "g") score += nearestKeyword(c.context, offset, GROWTH_KEYWORDS);
  if (variable === "n") score += nearestKeyword(c.context, offset, PERIOD_KEYWORDS);
  return Math.max(0, Math.min(1, score));
}
