import type { GeometricGradientInput } from "../finance/geometric-gradient/types";
import { classify } from "./classify";
import { detectKind } from "./detect-kind";
import { detectUnknown } from "./detect-unknown";
import { normalizeText } from "./normalize";
import { DECREASE_KEYWORDS, foldAccents, GROWTH_KEYWORDS, INTEREST_KEYWORDS, PERIOD_KEYWORDS } from "./patterns";
import { tokenize } from "./tokenize";
import type { ExtractedField, ProblemExtraction } from "./types";
import type { OcrEngine, OcrInput } from "./ocr/engine";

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
  return { A: field("A"), i: field("i"), g: field("g"), n: field("n"), kind: kindField, unknown, rawText: ocr.text, normalizedText, warnings, engine: ocr.engine, ms: ocr.ms };
}

export function toGradientInput(e: ProblemExtraction): { ok: true; input: GeometricGradientInput } | { ok: false; missing: string[] } {
  const requiredFields: ReadonlyArray<"A" | "i" | "g" | "n" | "kind"> = ["A", "i", "g", "n", "kind"];
  const missing = requiredFields.filter(key => e[key].value === null);
  if (missing.length > 0) return { ok: false, missing };
  if (e.A.value === null || e.i.value === null || e.g.value === null || e.n.value === null || e.kind.value === null) return { ok: false, missing: ["A", "i", "g", "n", "kind"] };
  return { ok: true, input: { A: e.A.value, i: e.i.value, g: e.g.value, n: e.n.value, kind: e.kind.value } };
}
