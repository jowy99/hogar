export type DishKind =
  | 'sopa'
  | 'ensalada'
  | 'arroz'
  | 'pasta'
  | 'legumbres'
  | 'huevo'
  | 'carne'
  | 'pescado'
  | 'verdura'
  | 'postre'
  | 'otro';

export const DISH_LABEL: Record<DishKind, string> = {
  sopa: 'Sopa',
  ensalada: 'Ensalada',
  arroz: 'Arroz',
  pasta: 'Pasta',
  legumbres: 'Legumbres',
  huevo: 'Huevo',
  carne: 'Carne',
  pescado: 'Pescado',
  verdura: 'Verdura',
  postre: 'Postre',
  otro: 'Plato',
};

const ORDEN: DishKind[] = [
  'postre',
  'sopa',
  'ensalada',
  'arroz',
  'pasta',
  'legumbres',
  'huevo',
  'pescado',
  'carne',
  'verdura',
];

const KEYWORDS: Record<DishKind, string[]> = {
  postre: [
    'tarta', 'flan', 'natillas', 'bizcocho', 'helado', 'mousse',
    'arroz con leche', 'galleta', 'brownie', 'compota',
  ],
  sopa: ['sopa', 'crema', 'caldo', 'gazpacho', 'salmorejo', 'pure'],
  ensalada: ['ensalada'],
  arroz: ['arroz', 'paella', 'risotto'],
  pasta: ['pasta', 'espagueti', 'macarron', 'lasana', 'fideo', 'fideua', 'tallarin'],
  legumbres: ['lenteja', 'garbanzo', 'alubia', 'judion', 'fabada', 'cocido'],
  huevo: ['tortilla', 'huevo', 'revuelto'],
  pescado: ['merluza', 'bacalao', 'salmon', 'atun', 'sardina', 'dorada', 'lubina', 'gamba', 'calamar'],
  carne: ['pollo', 'ternera', 'cerdo', 'cordero', 'lomo', 'filete', 'albondiga', 'hamburguesa', 'solomillo'],
  verdura: ['verdura', 'pisto', 'menestra', 'berenjena', 'calabacin', 'alcachofa', 'coliflor', 'brocoli', 'espinaca'],
  otro: [],
};

function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function coincideNombre(nombre: string, keywords: string[]): boolean {
  const texto = normalizar(nombre);
  for (const kw of keywords) {
    const normKw = normalizar(kw);
    if (normKw.includes(' ')) {
      if (texto.includes(normKw)) return true;
    } else {
      const regex = new RegExp(`\\b${normKw}`);
      if (regex.test(texto)) return true;
    }
  }
  return false;
}

export function dishKind(recipe: { name: string; ingredients: { name: string }[] }): DishKind {
  const nombreNorm = normalizar(recipe.name);

  // 1. Solo el nombre, en orden completo
  for (const kind of ORDEN) {
    if (coincideNombre(nombreNorm, KEYWORDS[kind])) return kind;
  }

  // 2. Ingredientes, mismo orden sin postre
  const sinPostre = ORDEN.filter((k) => k !== 'postre');
  const conteo = new Map<DishKind, number>();
  for (const k of sinPostre) conteo.set(k, 0);

  for (const ing of recipe.ingredients) {
    const ingNorm = normalizar(ing.name);
    for (const kind of sinPostre) {
      if (coincideNombre(ingNorm, KEYWORDS[kind])) {
        conteo.set(kind, conteo.get(kind)! + 1);
      }
    }
  }

  let mejor: DishKind | null = null;
  let mejorCount = 0;
  for (const kind of sinPostre) {
    const c = conteo.get(kind)!;
    if (c > mejorCount) {
      mejorCount = c;
      mejor = kind;
    }
  }

  return mejor ?? 'otro';
}
