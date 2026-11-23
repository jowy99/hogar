/** Categorías del súper y agrupación por pasillo. */

export type Aisle =
  | 'fruta'
  | 'frescos'
  | 'despensa'
  | 'congelados'
  | 'bebidas'
  | 'limpieza'
  | 'otros'

export const AISLE_LABEL: Record<Aisle, string> = {
  fruta: 'Frutas y verduras',
  frescos: 'Frescos',
  despensa: 'Despensa',
  congelados: 'Congelados',
  bebidas: 'Bebidas',
  limpieza: 'Limpieza y hogar',
  otros: 'Otros',
}

/** Orden típico de recorrido por un supermercado. */
export const AISLE_ORDER: Aisle[] = [
  'fruta',
  'frescos',
  'despensa',
  'congelados',
  'bebidas',
  'limpieza',
  'otros',
]

/* ------------------------------------------------------------------ */
/* Palabras clave por categoría, en el orden de comprobación indicado  */
/* en la tarea. Primero se comprueban las categorías en ese orden,     */
/* y dentro de cada categoría las frases largas antes que las cortas. */
/* ------------------------------------------------------------------ */

interface CategoryRule {
  aisle: Aisle
  keywords: string[]
}

const rules: CategoryRule[] = [
  {
    aisle: 'limpieza',
    keywords: [
      'bolsa de basura',
      'papel higienico',
      'detergente',
      'lavavajillas',
      'lejia',
      'suavizante',
      'fregasuelos',
      'estropajo',
      'bayeta',
      'servilleta',
      'jabon',
      'pasta de dientes',
      'champu',
      'gel de ducha',
      'desodorante',
      'cepillo de dientes',
    ],
  },
  {
    aisle: 'congelados',
    keywords: [
      'guisantes congelados',
      'congelad-',
      'helado',
    ],
  },
  {
    aisle: 'bebidas',
    keywords: [
      'leche de avena',
      'agua',
      'zumo',
      'refresco',
      'cerveza',
      'vino',
      'cafe',
      'te',
    ],
  },
  {
    aisle: 'fruta',
    keywords: [
      'tomate',
      'lechuga',
      'cebolla',
      'ajo',
      'patata',
      'zanahoria',
      'pimiento',
      'pepino',
      'calabacin',
      'berenjena',
      'calabaza',
      'manzana',
      'platano',
      'naranja',
      'limon',
      'fresa',
      'uva',
      'pera',
      'espinaca',
      'brocoli',
      'puerro',
      'perejil',
      'melocoton',
      'kiwi',
    ],
  },
  {
    aisle: 'frescos',
    keywords: [
      'leche',
      'yogur',
      'queso',
      'mantequilla',
      'nata',
      'huevo',
      'pollo',
      'ternera',
      'cerdo',
      'carne',
      'pescado',
      'merluza',
      'salmon',
      'jamon',
      'pan',
    ],
  },
  {
    aisle: 'despensa',
    keywords: [
      'tomate frito',
      'arroz',
      'pasta',
      'harina',
      'aceite',
      'vinagre',
      'sal',
      'azucar',
      'lenteja',
      'garbanzo',
      'alubia',
      'atun',
      'especias',
      'caldo',
      'galleta',
      'cereal',
    ],
  },
]

/** Normaliza un texto: minúsculas y sin tildes. */
function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
}

/**
 * Devuelve la categoría de pasillo para un nombre de producto.
 *
 * Normaliza el texto, busca por inicio de palabra (como `\b`),
 * comprueba primero las frases de varias palabras de cada categoría
 * y luego las de una sola palabra. El orden de categorías es el
 * definido en `rules`.
 */
export function aisleOf(name: string): Aisle {
  const normalized = normalize(name)

  // 1.ª pasada: frases largas (varias palabras) en orden de categorías
  for (const rule of rules) {
    for (const kw of rule.keywords) {
      if (!kw.includes(' ')) continue
      if (wordBoundaryMatch(normalized, kw)) return rule.aisle
    }
  }

  // 2.ª pasada: palabras sueltas en orden de categorías
  for (const rule of rules) {
    for (const kw of rule.keywords) {
      if (kw.includes(' ')) continue
      if (wordBoundaryMatch(normalized, kw)) return rule.aisle
    }
  }

  return 'otros'
}

/** Escapa caracteres especiales para usar la cadena en una regex. */
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Comprueba si `keyword` aparece como palabra completa dentro de `text`.
 *
 * Si `keyword` termina en `-`, actúa como prefijo: busca `\b` + raíz
 * sin límite final (ej. «congelad-» casa con «congelados»).
 *
 En caso contrario, prueba una coincidencia exacta con límites de palabra
 * y, como fallback, el mismo keyword con una 's' o 'es' final para cubrir
 * plurales en español (ej. «tomate» → «Tomates», «limon» → «Limones»).
 * «Panceta» no casa con «pan» porque «panceta» ≠ «pan» + «s».
 */
function wordBoundaryMatch(text: string, keyword: string): boolean {
  const escaped = escapeRegex(keyword)

  // Modo prefijo: keyword termina en '-'
  if (keyword.endsWith('-')) {
    const root = escaped.slice(0, -1)
    return new RegExp(`\\b${root}`).test(text)
  }

  // Coincidencia exacta con límites de palabra
  if (new RegExp(`\\b${escaped}\\b`).test(text)) return true

  // Fallback plural español: keyword + 's'
  if (new RegExp(`\\b${escaped}s\\b`).test(text)) return true

  // Fallback plural español: keyword + 'es'
  if (new RegExp(`\\b${escaped}es\\b`).test(text)) return true

  return false
}

/**
 * Agrupa los productos por pasillo en el orden de `AISLE_ORDER`.
 *
 * Dentro de cada grupo: primero los no comprados, luego los comprados,
 * conservando el orden de entrada dentro de cada subgrupo (orden estable).
 * No muta la entrada. Omite grupos vacíos.
 */
export function groupByAisle<
  T extends { name: string; purchased: boolean; aisle?: Aisle },
>(items: T[]): { aisle: Aisle; label: string; items: T[] }[] {
  const result: { aisle: Aisle; label: string; items: T[] }[] = []

  for (const aisle of AISLE_ORDER) {
    const aisleItems = items.filter(
      item => (item.aisle ?? aisleOf(item.name)) === aisle,
    )

    if (aisleItems.length === 0) continue

    // Separar no comprados y comprados (estable)
    const notPurchased = aisleItems.filter(i => !i.purchased)
    const purchased = aisleItems.filter(i => i.purchased)

    result.push({
      aisle,
      label: AISLE_LABEL[aisle],
      items: [...notPurchased, ...purchased],
    })
  }

  return result
}
