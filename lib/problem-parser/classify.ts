import { scoreCandidate } from "./score";
import type { ClassifiedFields, NumericCandidate } from "./types";
type Variable = "A" | "i" | "g" | "n";
const VARIABLES: readonly Variable[] = ["A", "i", "g", "n"];
const EMPTY = (): ClassifiedFields => ({ A: { value: null, confidence: 0, source: null, candidateIndex: null }, i: { value: null, confidence: 0, source: null, candidateIndex: null }, g: { value: null, confidence: 0, source: null, candidateIndex: null }, n: { value: null, confidence: 0, source: null, candidateIndex: null } });
export function classify(candidates: NumericCandidate[]): ClassifiedFields {
  let bestScore = -1;
  let best: Array<number | null> = [null, null, null, null];
  const assignment: Array<number | null> = [null, null, null, null];
  const used = new Set<number>();
  const visit = (variableIndex: number, total: number): void => {
    if (variableIndex === VARIABLES.length) {
      if (total > bestScore) { bestScore = total; best = [...assignment]; }
      return;
    }
    assignment[variableIndex] = null;
    visit(variableIndex + 1, total);
    for (let candidateIndex = 0; candidateIndex < candidates.length; candidateIndex += 1) {
      if (used.has(candidateIndex)) continue;
      const score = scoreCandidate(candidates[candidateIndex], VARIABLES[variableIndex]);
      if (score <= 0) continue;
      used.add(candidateIndex); assignment[variableIndex] = candidateIndex;
      visit(variableIndex + 1, total + score);
      used.delete(candidateIndex);
    }
  };
  visit(0, 0);
  const fields = EMPTY();
  VARIABLES.forEach((variable: Variable, index) => {
    const candidateIndex = best[index];
    if (candidateIndex === null) return;
    const candidate = candidates[candidateIndex];
    const score = scoreCandidate(candidate, variable);
    fields[variable] = { value: variable === "i" || variable === "g" ? candidate.value / (candidate.isPercentage ? 100 : 1) : candidate.value, confidence: score, source: candidate.context.trim(), candidateIndex };
  });
  return fields;
}
