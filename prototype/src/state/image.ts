const MAX_SIDE = 1600
const TARGET_BYTES = 500 * 1024

/** Reduce la foto a 1600 px de lado como máximo y la guarda en JPEG por debajo de ~500 KB. */
export async function compressImage(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  let quality = 0.8
  let blob = await toJpeg(canvas, quality)
  while (blob.size > TARGET_BYTES && quality > 0.45) {
    quality -= 0.1
    blob = await toJpeg(canvas, quality)
  }
  return blob
}

function toJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo procesar la foto.'))), 'image/jpeg', quality),
  )
}
