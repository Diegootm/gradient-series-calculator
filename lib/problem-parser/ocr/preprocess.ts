export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_IMAGE_PIXELS = 8_000_000;

function binarizeAdaptive(gray: Uint8Array, width: number, height: number): Uint8Array {
  const stride = width + 1;
  const integral = new Uint32Array(stride * (height + 1));
  for (let y = 1; y <= height; y += 1) {
    let rowSum = 0;
    for (let x = 1; x <= width; x += 1) {
      rowSum += gray[(y - 1) * width + x - 1];
      integral[y * stride + x] = integral[(y - 1) * stride + x] + rowSum;
    }
  }
  const output = new Uint8Array(width * height);
  const radius = 12;
  for (let y = 0; y < height; y += 1) {
    const top = Math.max(0, y - radius);
    const bottom = Math.min(height, y + radius + 1);
    for (let x = 0; x < width; x += 1) {
      const left = Math.max(0, x - radius);
      const right = Math.min(width, x + radius + 1);
      const area = (bottom - top) * (right - left);
      const sum = integral[bottom * stride + right] - integral[top * stride + right] - integral[bottom * stride + left] + integral[top * stride + left];
      output[y * width + x] = gray[y * width + x] > sum / area - 5 ? 255 : 0;
    }
  }
  return output;
}

export async function preprocessImage(data: Blob): Promise<Blob> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    throw new Error("El procesamiento de imágenes solo está disponible en el navegador");
  }
  if (data.size > MAX_IMAGE_BYTES) {
    throw new Error("La imagen supera el límite de 5 MB");
  }
  const bitmap = await createImageBitmap(data);
  if (bitmap.width * bitmap.height > MAX_IMAGE_PIXELS) {
    bitmap.close();
    throw new Error("La imagen supera el límite de 8 megapíxeles");
  }
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new Error("No se pudo preparar el lienzo para procesar la imagen");
  }
  context.drawImage(bitmap, 0, 0);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  const gray = new Uint8Array(canvas.width * canvas.height);
  for (let pixel = 0; pixel < gray.length; pixel += 1) {
    const offset = pixel * 4;
    const luminance = 0.299 * pixels.data[offset] + 0.587 * pixels.data[offset + 1] + 0.114 * pixels.data[offset + 2];
    gray[pixel] = Math.max(0, Math.min(255, Math.round((luminance - 128) * 1.5 + 128)));
  }
  const binary = binarizeAdaptive(gray, canvas.width, canvas.height);
  for (let pixel = 0; pixel < binary.length; pixel += 1) {
    const offset = pixel * 4;
    pixels.data[offset] = binary[pixel];
    pixels.data[offset + 1] = binary[pixel];
    pixels.data[offset + 2] = binary[pixel];
  }
  context.putImageData(pixels, 0, 0);
  bitmap.close();
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(result => result
      ? resolve(result)
      : reject(new Error("No se pudo exportar la imagen procesada")), "image/png");
  });
}
