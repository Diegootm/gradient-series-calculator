export interface OcrResult { text: string; confidence: number; engine: string; ms: number }
export type OcrInput = { kind: "image"; data: Blob } | { kind: "text"; data: string };
export interface OcrEngine { readonly name: string; recognize(input: OcrInput): Promise<OcrResult> }
