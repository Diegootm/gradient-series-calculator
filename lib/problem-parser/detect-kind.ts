import { DECREASE_KEYWORDS, foldAccents, GROWTH_KEYWORDS } from "./patterns";
import type { GradientKind } from "./types";
export function detectKind(text: string): { value: GradientKind; confidence: number; source: string | null } {
  const folded = foldAccents(text);
  const findKeyword = (word: string): number => {
    const needle = foldAccents(word);
    const expression = new RegExp(`(?:^|[^a-z])(${needle})(?=$|[^a-z])`, "i");
    return expression.exec(folded)?.index ?? -1;
  };
  const decrease = DECREASE_KEYWORDS.map(findKeyword).filter(index => index >= 0);
  const growth = GROWTH_KEYWORDS.map(findKeyword).filter(index => index >= 0);
  const increaseIndex = /\baument(?:a|e|en|ar|o|amos)?\b/i.exec(folded)?.index;
  if (increaseIndex !== undefined) growth.push(increaseIndex);
  if (decrease.length > 0 && (growth.length === 0 || decrease[0] < growth[0])) return { value: "decreciente", confidence: 0.95, source: text.slice(decrease[0], decrease[0] + 40).trim() };
  if (growth.length > 0) return { value: "creciente", confidence: 0.9, source: text.slice(growth[0], growth[0] + 50).trim() };
  return { value: "creciente", confidence: 0.25, source: null };
}
