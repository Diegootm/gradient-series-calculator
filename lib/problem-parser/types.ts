import type { GradientKind, GeometricGradientInput, Unknown } from "../finance/geometric-gradient/types";
export type { GradientKind, GeometricGradientInput, Unknown };
export interface ExtractedField<T> { value: T | null; confidence: number; source: string | null }
export interface ProblemExtraction {
  A: ExtractedField<number>; i: ExtractedField<number>; g: ExtractedField<number>; n: ExtractedField<number>;
  kind: ExtractedField<GradientKind>; unknown: ExtractedField<Unknown>;
  rawText: string; normalizedText: string; warnings: string[]; engine: string; ms: number;
}
export interface ClassifiedField { value: number | null; confidence: number; source: string | null; candidateIndex: number | null }
export interface ClassifiedFields { A: ClassifiedField; i: ClassifiedField; g: ClassifiedField; n: ClassifiedField }
export interface NumericCandidate { value: number; raw: string; index: number; isPercentage: boolean; isCurrency: boolean; context: string }
