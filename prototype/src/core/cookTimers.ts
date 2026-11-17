/** Temporizadores extraídos de texto de instrucciones de cocina. */

export interface StepTimer {
  minutes: number;
  label: string;
}

/**
 * Busca expresiones de tiempo en un paso de receta y devuelve un temporizador
 * por cada una encontrada, en orden de aparición.
 *
 * Formas reconocidas (insensibles a mayúsculas y tildes):
 *   N min / mins / minuto / minutos
 *   N h / hora / horas
 *   N h M min / N hora(s) y M minuto(s)
 *   N-M min / N a M minutos  (usa M, el mayor)
 *   media hora · un cuarto de hora · una hora
 *   Decimales con coma: 1,5 horas
 */
export function stepTimers(step: string): StepTimer[] {
  const results: StepTimer[] = [];

  /* Normaliza: minúsculas + sin tildes (NFD + elimina marcadores). */
  function normalize(t: string): string {
    return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }

  const norm = normalize(step);

  /* Mapea posición en texto normalizado → posición en texto original. */
  function mapPos(nPos: number): number {
    let orig = 0;
    let normIdx = 0;
    for (let i = 0; i < step.length && normIdx < nPos; i++) {
      const code = step.charCodeAt(i);
      // Caracter combinado (acento)?
      if (code >= 0x0300 && code <= 0x036f) continue;
      orig++;
      normIdx++;
    }
    return orig;
  }

  /* Extrae el label del texto original a partir de posición y longitud en texto normalizado. */
  function extractLabel(nStart: number, nLen: number): string {
    const oStart = mapPos(nStart);
    // Calcular longitud en original (puede ser mayor por tildes)
    let oLen = 0;
    let nCount = 0;
    for (let i = oStart; i < step.length && nCount < nLen; i++) {
      const code = step.charCodeAt(i);
      if (code >= 0x0300 && code <= 0x036f) continue;
      oLen++;
      nCount++;
    }
    return step.substring(oStart, oStart + oLen).trim();
  }

  let pos = 0;

  while (pos < norm.length) {
    let bestMatch: { origIdx: number; end: number; timer: StepTimer } | null = null;

    // ── Patrones combinados (N h + M min) ──
    const combinedPatterns = [
      /(?:^|(?<![a-z0-9]))(\d+)\s*h\s*(?:y\s*)?(\d+)\s*(?:min|minuto)s?\b/g,
      /(?:^|(?<![a-z0-9]))(\d+)\s*hora(?:s)?\s*y\s*(\d+)\s*(?:min|minuto)s?\b/g,
    ];

    for (const pat of combinedPatterns) {
      pat.lastIndex = pos;
      const m = pat.exec(norm);
      if (m) {
        const h = parseInt(m[1], 10);
        const min = parseInt(m[2], 10);
        const total = h * 60 + min;
        if (total > 0) {
          const timer: StepTimer = { minutes: Math.round(total), label: extractLabel(m.index, m[0].length) };
          if (!bestMatch || m.index < bestMatch.origIdx) {
            bestMatch = { origIdx: m.index, end: m.index + m[0].length, timer };
          }
        }
      }
    }

    // ── Rangos N-M min / N a M minutos ──
    const rangePatterns = [
      /(?:^|(?<![a-z0-9]))(\d+)\s*[-–—]\s*(\d+)\s*(?:min|minuto)s?\b/g,
      /(?:^|(?<![a-z0-9]))(\d+)\s+a\s+(\d+)\s*(?:min|minuto)s?\b/g,
    ];

    for (const pat of rangePatterns) {
      pat.lastIndex = pos;
      const m = pat.exec(norm);
      if (m) {
        const to = parseInt(m[2], 10);
        if (to > 0) {
          const timer: StepTimer = { minutes: Math.round(to), label: extractLabel(m.index, m[0].length) };
          if (!bestMatch || m.index < bestMatch.origIdx) {
            bestMatch = { origIdx: m.index, end: m.index + m[0].length, timer };
          }
        }
      }
    }

    // ── Expresiones especiales ──
    const specialPatterns: { re: RegExp; minutes: number }[] = [
      { re: /(?:^|(?<![a-z0-9]))media\s*hora\b/g, minutes: 30 },
      { re: /(?:^|(?<![a-z0-9]))un\s*cuarto\s*de\s*hora\b/g, minutes: 15 },
      { re: /(?:^|(?<![a-z0-9]))una\s*hora\b/g, minutes: 60 },
    ];

    for (const { re, minutes } of specialPatterns) {
      re.lastIndex = pos;
      const m = re.exec(norm);
      if (m) {
        const timer: StepTimer = { minutes, label: extractLabel(m.index, m[0].length) };
        if (!bestMatch || m.index < bestMatch.origIdx) {
          bestMatch = { origIdx: m.index, end: m.index + m[0].length, timer };
        }
      }
    }

    // ── Decimales con coma: N,HH horas ──
    const decimalHours = /(?:^|(?<![a-z0-9]))(\d+),(\d+)\s*hora(?:s)?\b/g;
    decimalHours.lastIndex = pos;
    const mDec = decimalHours.exec(norm);
    if (mDec) {
      const dec = parseInt(mDec[2], 10);
      const scale = Math.pow(10, mDec[2].length);
      const total = (parseInt(mDec[1], 10) + dec / scale) * 60;
      if (total > 0) {
        const timer: StepTimer = { minutes: Math.round(total), label: extractLabel(mDec.index, mDec[0].length) };
        if (!bestMatch || mDec.index < bestMatch.origIdx) {
          bestMatch = { origIdx: mDec.index, end: mDec.index + mDec[0].length, timer };
        }
      }
    }

    // ── N horas (excluye "una hora" ya cubierto) ──
    const hoursPattern = /(?:^|(?<![a-z0-9]))(\d+)\s*hora(?:s)?\b/g;
    hoursPattern.lastIndex = pos;
    const mHours = hoursPattern.exec(norm);
    if (mHours && (!bestMatch || mHours.index < bestMatch.origIdx)) {
      // Excluir "una hora" (ya cubierto por especial)
      if (mHours[1] !== '1' || norm.substring(mHours.index + mHours[0].length).trimStart()[0] === 'y') {
        const total = parseInt(mHours[1], 10) * 60;
        if (total > 0) {
          const timer: StepTimer = { minutes: Math.round(total), label: extractLabel(mHours.index, mHours[0].length) };
          bestMatch = { origIdx: mHours.index, end: mHours.index + mHours[0].length, timer };
        }
      }
    }

    // ── N h (excluye combinado "N h M min") ──
    const hPattern = /(?:^|(?<![a-z0-9]))(\d+)\s*h\b/g;
    hPattern.lastIndex = pos;
    const mH = hPattern.exec(norm);
    if (mH && (!bestMatch || mH.index < bestMatch.origIdx)) {
      const after = norm.substring(mH.index + mH[0].length).trimStart();
      if (!/\d+\s*(?:min|minuto)/i.test(after)) {
        const total = parseInt(mH[1], 10) * 60;
        if (total > 0) {
          const timer: StepTimer = { minutes: Math.round(total), label: extractLabel(mH.index, mH[0].length) };
          bestMatch = { origIdx: mH.index, end: mH.index + mH[0].length, timer };
        }
      }
    }

    // ── N min / mins / minuto / minutos ──
    const minPattern = /(?:^|(?<![a-z0-9]))(\d+(?:[.,]\d+)?)\s*(?:min|minuto)s?\b/g;
    minPattern.lastIndex = pos;
    const mMin = minPattern.exec(norm);
    if (mMin && (!bestMatch || mMin.index < bestMatch.origIdx)) {
      const before = norm.substring(Math.max(0, mMin.index - 3), mMin.index);
      const isRange = /[-–—]\s*$/.test(before);
      const isTo = /\b[a-z]\s+$/.test(before);
      if (!isRange && !isTo) {
        let minutes = parseFloat(mMin[1].replace(',', '.'));
        minutes = Math.round(minutes);
        if (minutes > 0) {
          const timer: StepTimer = { minutes, label: extractLabel(mMin.index, mMin[0].length) };
          bestMatch = { origIdx: mMin.index, end: mMin.index + mMin[0].length, timer };
        }
      }
    }

    if (bestMatch) {
      results.push(bestMatch.timer);
      pos = bestMatch.end;
    } else {
      break;
    }
  }

  return results;
}

/**
 * Formatea segundos totales como cadena de reloj.
 *   75 → "1:15"
 *   3600 → "1:00:00"
 *   0 o negativos → "0:00"
 */
export function formatClock(totalSeconds: number): string {
  if (totalSeconds <= 0) return '0:00';

  const total = Math.round(totalSeconds);

  // Menos de una hora: "M:SS"
  if (total < 3600) {
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  // Una hora o más: "H:MM:SS"
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

/**
 * Escala una cantidad proporcionalmente de `from` a `to`.
 * Redondea a 1 decimal. Si `from <= 0`, devuelve `qty` sin cambios.
 */
export function scaleQty(qty: number, from: number, to: number): number {
  if (from <= 0) return qty;
  return Math.round((qty * to) / from * 10) / 10;
}
