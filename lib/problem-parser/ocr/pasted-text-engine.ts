import type { OcrEngine, OcrInput, OcrResult } from "./engine";
export class PastedTextEngine implements OcrEngine {
  readonly name = "texto pegado";
  async recognize(input: OcrInput): Promise<OcrResult> {
    if (input.kind !== "text") throw new TypeError("PastedTextEngine solo acepta texto");
    return { text: input.data, confidence: 1, engine: this.name, ms: 0 };
  }
}
