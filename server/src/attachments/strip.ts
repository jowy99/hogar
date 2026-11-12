/**
 * Quita los segmentos APP1 (FF E1: Exif, XMP, incluida la ubicación GPS) de un JPEG.
 * Recorre los segmentos por su longitud hasta el inicio de imagen (FF DA) y copia
 * el resto sin tocarlo. Devuelve null si el archivo no es un JPEG bien formado.
 */
export function stripJpegMetadata(buf: Buffer): Buffer | null {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null
  const parts: Buffer[] = [buf.subarray(0, 2)]
  let offset = 2
  while (offset + 1 < buf.length) {
    if (buf[offset] !== 0xff) return null
    const marker = buf[offset + 1]
    // Relleno entre segmentos (FF FF ...)
    if (marker === 0xff) { offset++; continue }
    // Inicio de la imagen: el resto son datos comprimidos.
    if (marker === 0xda) {
      parts.push(buf.subarray(offset))
      return Buffer.concat(parts)
    }
    // Marcadores sin longitud (RSTn, TEM)
    if ((marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      parts.push(buf.subarray(offset, offset + 2))
      offset += 2
      continue
    }
    if (offset + 4 > buf.length) return null
    const length = buf.readUInt16BE(offset + 2)
    const end = offset + 2 + length
    if (length < 2 || end > buf.length) return null
    if (marker !== 0xe1) parts.push(buf.subarray(offset, end))
    offset = end
  }
  return null
}
