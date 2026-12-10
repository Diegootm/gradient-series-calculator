import type { OcrEngine, OcrInput, OcrResult } from "./engine";
import { preprocessImage } from "./preprocess";

type TesseractWorker = import("tesseract.js").Worker;
let workerPromise: Promise<TesseractWorker> | null = null;

function getWorker(): Promise<TesseractWorker> {
  if (workerPromise === null) {
    workerPromise = import("tesseract.js").then(async module => {
      const worker = await module.createWorker("spa");
      await worker.setParameters({ tessedit_pageseg_mode: module.PSM.SINGLE_BLOCK });
      return worker;
    }).catch(error => {
      workerPromise = null;
      throw error;
    });
  }
  return workerPromise;
}

export async function preloadTesseractWorker(): Promise<void> {
  if (typeof window === "undefined") {
    throw new Error("El worker OCR solo se puede precargar en el navegador");
  }
  await getWorker();
}

export class TesseractEngine implements OcrEngine {
  readonly name = "tesseract.js (spa)";

  preload(): Promise<void> {
    return preloadTesseractWorker();
  }

  async recognize(input: OcrInput): Promise<OcrResult> {
    if (input.kind !== "image") throw new TypeError("TesseractEngine requiere una imagen");
    if (workerPromise === null) {
      throw new Error("Precargue el worker OCR al montar la aplicación antes de procesar imágenes");
    }
    const started = Date.now();
    const image = await preprocessImage(input.data);
    const worker = await workerPromise;
    const result = await worker.recognize(image);
    return {
      text: result.data.text,
      confidence: Math.max(0, Math.min(1, result.data.confidence / 100)),
      engine: this.name,
      ms: Date.now() - started,
    };
  }
}
