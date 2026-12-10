import type { GeometricGradientInput } from "../finance/geometric-gradient/types";
import { classify } from "./classify";
import { detectKind } from "./detect-kind";
import { detectUnknown } from "./detect-unknown";
import { normalizeText } from "./normalize";
import { DECREASE_KEYWORDS, foldAccents, FUTURE_TARGET_KEYWORDS, GROWTH_KEYWORDS, INTEREST_KEYWORDS, PERIOD_KEYWORDS, PRESENT_TARGET_KEYWORDS } from "./patterns";
import { tokenize } from "./tokenize";
import type { ClassifiedFields, ExtractedField, NumericCandidate, ProblemExtraction, TargetField, Unknown } from "./types";
import type { OcrEngine, OcrInput } from "./ocr/engine";

/**
 * Determina el monto objetivo (meta) del problema cuando la incógnita es A o n.
 * Elige el mayor importe que no haya sido asignado a las tasas ni, en el caso
 * de n, al primer pago A, y deduce si se trata de un valor presente o futuro.
 */
function detectTarget(folded: string, unknown: Unknown | null, classified: ClassifiedFields, candidates: NumericCandidate[]): TargetField {
  const empty: TargetField = { type: null, value: null, confidence: 0, source: null };
  if (unknown !== "A" && unknown !== "n") return empty;
  const used = new Set<number>();
  for (const index of [classified.i.candidateIndex, classified.g.candidateIndex, classified.n.candidateIndex]) if (index !== null) used.add(index);
  if (unknown === "n" && classified.A.candidateIndex !== null) used.add(classified.A.candidateIndex);
  const amounts = candidates
    .map((candidate, index) => ({ candidate, index }))
    .filter(({ candidate, index }) => !used.has(index) && !candidate.isPercentage && (candidate.isCurrency || candidate.value >= 1000))
    .sort((a, b) => b.candidate.value - a.candidate.value);
  const chosen = amounts[0]?.candidate ?? (unknown === "A" && classified.A.value !== null ? { value: classified.A.value, context: classified.A.source ?? "" } as NumericCandidate : null);
  if (chosen === null) return empty;
  const hasPresent = PRESENT_TARGET_KEYWORDS.some(word => folded.includes(foldAccents(word)));
  const hasFuture = FUTURE_TARGET_KEYWORDS.some(word => folded.includes(foldAccents(word)));
  const type: "P" | "F" = hasPresent && !hasFuture ? "P" : "F";
  return { type, value: chosen.value, confidence: hasPresent || hasFuture ? 0.8 : 0.5, source: chosen.context.trim() };
}

export async function extractProblem(input: OcrInput, engine: OcrEngine): Promise<ProblemExtraction> {
  const ocr = await engine.recognize(input);
  const normalizedText = normalizeText(ocr.text);
  const candidates = tokenize(normalizedText);
  const classified = classify(candidates);
  const kind = detectKind(normalizedText);
  const unknown = detectUnknown(normalizedText);
  const field = (variable: "A" | "i" | "g" | "n"): ExtractedField<number> => ({ value: classified[variable].value, confidence: classified[variable].confidence, source: classified[variable].source });
  const warnings: string[] = [];
  if ([classified.A, classified.i, classified.g, classified.n].some(value => value.value === null)) warnings.push("Faltan uno o más campos obligatorios para resolver el gradiente geométrico.");
  if (candidates.filter(candidate => candidate.isPercentage).length > 2) warnings.push("Se detectaron más de dos porcentajes; revise la asignación de tasas.");
  if (ocr.confidence < 0.6) warnings.push("La confianza del OCR es baja; revise el texto reconocido.");
  const folded = foldAccents(normalizedText);
  const keywords = [...INTEREST_KEYWORDS, ...GROWTH_KEYWORDS, ...DECREASE_KEYWORDS, ...PERIOD_KEYWORDS];
  if (!keywords.some(keyword => folded.includes(foldAccents(keyword)))) warnings.push("El texto no parece un problema de gradiente geométrico.");
  const kindField: ExtractedField<typeof kind.value> = kind;
  const target = detectTarget(folded, unknown.value, classified, candidates);
  return { A: field("A"), i: field("i"), g: field("g"), n: field("n"), kind: kindField, unknown, target, rawText: ocr.text, normalizedText, warnings, engine: ocr.engine, ms: ocr.ms };
}

export function toGradientInput(e: ProblemExtraction): { ok: true; input: GeometricGradientInput } | { ok: false; missing: string[] } {
  const requiredFields: ReadonlyArray<"A" | "i" | "g" | "n" | "kind"> = ["A", "i", "g", "n", "kind"];
  const missing = requiredFields.filter(key => e[key].value === null);
  if (missing.length > 0) return { ok: false, missing };
  if (e.A.value === null || e.i.value === null || e.g.value === null || e.n.value === null || e.kind.value === null) return { ok: false, missing: ["A", "i", "g", "n", "kind"] };
  return { ok: true, input: { A: e.A.value, i: e.i.value, g: e.g.value, n: e.n.value, kind: e.kind.value } };
}
