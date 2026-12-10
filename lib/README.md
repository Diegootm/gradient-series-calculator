# Business logic

`finance/geometric-gradient` accepts decimal rates per period and validates the first payment, interest, variation, period count, and direction. Use `calculateGradient(input, "P" | "F")` to select the present or future value. Use `solveForAResult({ P | F }, params)` to recover the first payment with full precision, formula steps, and its cash-flow schedule. `solve` returns both equivalents; `formatAmount` is for display only and formats to two decimals.

`cashFlowSchedule` contains one `{ period, payment }` row per period, beginning at period 1. Validation failures throw `GradientValidationError` with a field and Spanish message. The frontend should clear or mark its displayed result pending when an input changes, and only replace it after a valid calculation succeeds.

`problem-parser` accepts pasted text or a browser `Blob`. Its pipeline runs OCR, normalizes and tokenizes the text, assigns candidate values, and detects the gradient kind and requested unknown. OCR is injected through `OcrEngine` so `PastedTextEngine` can be used in tests or another browser-compatible engine can be substituted.

For client-side Tesseract, call `preloadTesseractWorker()` from the mounting effect of the existing client entry point. The worker and `spa` model are cached by Tesseract.js using its default CDN and browser cache. `preprocessImage` uses canvas and `ImageData`; it accepts images up to 5 MB and 8 megapixels.
