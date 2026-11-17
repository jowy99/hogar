/**
 * Quita los segmentos APP1 (Exif/XMP), APP3-APP13 e IPTC (APP13), COM, y
 * cualquier otro fragmento de metadatos de un JPEG. Conserva APP0 (JFIF),
 * APP2 (ICC), APP14 (Adobe) y todos los segmentos de estructura (tablas DQT,
 * DHT, SOFn, DRI…). Copia hasta el primer FF D9 (fin de imagen); si no lo
 * encuentra, devuelve null.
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
    // Inicio de la imagen: desde aquí buscamos FF D9 en los datos comprimidos.
    if (marker === 0xda) {
      let dataOffset = offset + 2
      while (dataOffset + 1 < buf.length) {
        if (buf[dataOffset] === 0xff && buf[dataOffset + 1] === 0xd9) {
          parts.push(buf.subarray(offset, dataOffset + 2))
          return Buffer.concat(parts)
        }
        // Un FF real en datos comprimidos va seguido de 00 o un RST (D0-D7).
        if (buf[dataOffset] === 0xff &&
            (buf[dataOffset + 1] === 0x00 ||
             (buf[dataOffset + 1] >= 0xd0 && buf[dataOffset + 1] <= 0xd7))) {
          dataOffset += 2
          continue
        }
        dataOffset++
      }
      return null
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
    // Se quitan: APP1 (0xe1), APP3-APP13 (0xe3-0xed, 0xef), COM (0xfe).
    // Se conservan: APP0 (0xe0), APP2 (0xe2), APP14 (0xee) y todo lo demás.
    const keep = marker !== 0xe1 && marker !== 0xfe &&
                 !(marker >= 0xe3 && marker <= 0xed) &&
                 marker !== 0xef
    if (keep) {
      parts.push(buf.subarray(offset, end))
    }
    offset = end
  }
  return null
}
