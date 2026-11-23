import type { Meal, Recipe, ShoppingItem } from './model';
import { cookedRecipeIds } from './mealParts';
import { recipeAt } from './recipeRevisions';

export interface PlannedNeed {
  key: string;
  name: string;
  qty: number;
  unit: string;
  review: string | null;
}

/** Normaliza una unidad a base + factor. `null` si no es medible. */
export function normalizeUnit(unit: string): { unit: string; factor: number } | null {
  const u = unit.trim().toLowerCase();
  switch (u) {
    case 'g':
      return { unit: 'g', factor: 1 };
    case 'kg':
      return { unit: 'g', factor: 1000 };
    case 'ml':
      return { unit: 'ml', factor: 1 };
    case 'l':
    case 'litro':
    case 'litros':
      return { unit: 'ml', factor: 1000 };
    case 'unidad':
    case 'unidades':
      return { unit: 'unidad', factor: 1 };
    case 'diente':
    case 'dientes':
      return { unit: 'diente', factor: 1 };
    case 'cucharada':
    case 'cucharadas':
      return { unit: 'cucharada', factor: 1 };
    default:
      return null;
  }
}

/** Redondea qty a la unidad base: múltiplo de 10 superior para g/ml, entero superior para el resto. */
function roundQty(qty: number, baseUnit: string): number {
  if (baseUnit === 'g' || baseUnit === 'ml') {
    return Math.ceil(qty / 10) * 10;
  }
  return Math.ceil(qty);
}

export function planShopping(meals: Meal[], recipes: Recipe[]): PlannedNeed[] {
  const recipeMap = new Map<string, Recipe>();
  for (const r of recipes) recipeMap.set(r.id, r);

  // Accumulator: key → { name (first seen), unit (base), qty, review, baseUnits: Set }
  type Accum = {
    name: string;
    unit: string;
    qty: number;
    review: string | null;
    hasNonMeasurable: boolean;
    hasZeroQty: boolean;
  };

  const map = new Map<string, Accum>();

  function addRecipe(recipe: Recipe, scale: number): void {
    for (const ing of recipe.ingredients) {
      const norm = normalizeUnit(ing.unit);
      const baseUnit = norm ? norm.unit : ing.unit.trim().toLowerCase();
      const rawQty = ing.qty * scale;
      const qty = norm ? rawQty * norm.factor : rawQty;

      const normalizedName = ing.name.trim().toLowerCase();
      const key = `${normalizedName}|${baseUnit}`;

      const existing = map.get(key);
      if (existing) {
        existing.qty += qty;
        if (!norm) existing.hasNonMeasurable = true;
        if (ing.qty <= 0) existing.hasZeroQty = true;
      } else {
        map.set(key, {
          name: ing.name.trim(),
          unit: baseUnit,
          qty,
          review: null,
          hasNonMeasurable: !norm,
          hasZeroQty: ing.qty <= 0,
        });
      }
    }
  }

  for (const meal of meals) {
    const recipeIds = cookedRecipeIds(meal);
    for (const recipeId of recipeIds) {
      const current = recipeMap.get(recipeId);
      if (!current) continue;
      const recipe = recipeAt(current, meal.date);
      const scale = meal.servings / recipe.servings;
      addRecipe(recipe, scale);
    }
  }

  // Unificar cucharada → ml para el mismo ingrediente (1 cucharada = 15 ml)
  const cucharadaKeys: string[] = [];
  for (const [key, acc] of map) {
    const normalizedName = acc.name.trim().toLowerCase();
    if (acc.unit === 'cucharada') {
      const mlKey = `${normalizedName}|ml`;
      const mlAcc = map.get(mlKey);
      if (mlAcc) {
        mlAcc.qty += acc.qty * 15;
        if (acc.hasNonMeasurable) mlAcc.hasNonMeasurable = true;
        if (acc.hasZeroQty) mlAcc.hasZeroQty = true;
        cucharadaKeys.push(key);
      }
    }
  }
  for (const k of cucharadaKeys) map.delete(k);

  // Detectar nombres que aparecen con múltiples unidades base
  const nameBaseUnits = new Map<string, Set<string>>();
  for (const acc of map.values()) {
    const normalizedName = acc.name.trim().toLowerCase();
    let set = nameBaseUnits.get(normalizedName);
    if (!set) {
      set = new Set();
      nameBaseUnits.set(normalizedName, set);
    }
    set.add(acc.unit);
  }

  const result: PlannedNeed[] = [];

  for (const [key, acc] of map) {
    const rounded = roundQty(acc.qty, acc.unit);

    let review: string | null = null;
    const normalizedName = acc.name.trim().toLowerCase();
    const multiUnit = nameBaseUnits.get(normalizedName);

    if (acc.hasNonMeasurable && (!multiUnit || multiUnit.size === 1)) {
      review = 'Cantidad orientativa';
    }
    if (multiUnit && multiUnit.size > 1) {
      review = 'Unidades distintas: revisa la cantidad';
    }
    if (acc.hasZeroQty) {
      review = 'Falta la cantidad';
    }

    result.push({
      key,
      name: acc.name,
      qty: rounded,
      unit: acc.unit,
      review,
    });
  }

  result.sort((a, b) => a.name.localeCompare(b.name));
  return result;
}

export function mergeShoppingList(
  current: ShoppingItem[],
  needs: PlannedNeed[],
): {
  create: Omit<ShoppingItem, 'id' | 'version'>[];
  update: { item: ShoppingItem; patch: Partial<ShoppingItem> }[];
  remove: ShoppingItem[];
} {
  // Build lookup for needs by key
  const needsMap = new Map<string, PlannedNeed>();
  for (const n of needs) needsMap.set(n.key, n);

  // Classify current items
  const menuItems: { key: string; item: ShoppingItem }[] = [];

  for (const item of current) {
    if (item.source === 'manual') continue;
    const norm = normalizeUnit(item.unit);
    const baseUnit = norm ? norm.unit : item.unit.trim().toLowerCase();
    const normalizedName = item.name.trim().toLowerCase();
    const key = `${normalizedName}|${baseUnit}`;
    menuItems.push({ key, item });
  }

  const itemByKey = new Map<string, ShoppingItem>();
  const duplicates: ShoppingItem[] = [];
  for (const { key, item } of menuItems) {
    const kept = itemByKey.get(key);
    if (!kept) { itemByKey.set(key, item); continue; }
    // Se queda uno sin comprar si lo hay; el otro sobra si no está comprado.
    const [keep, extra] = kept.purchased && !item.purchased ? [item, kept] : [kept, item];
    itemByKey.set(key, keep);
    if (!extra.purchased) duplicates.push(extra);
  }

  const create: Omit<ShoppingItem, 'id' | 'version'>[] = [];
  const update: { item: ShoppingItem; patch: Partial<ShoppingItem> }[] = [];
  const remove: ShoppingItem[] = [];

  // Process needs
  for (const need of needs) {
    const existing = itemByKey.get(need.key);
    if (!existing) {
      // Create
      const entry: Omit<ShoppingItem, 'id' | 'version'> = {
        name: need.name,
        qty: need.qty,
        unit: need.unit,
        purchased: false,
        source: 'menu',
      };
      if (need.review !== null) {
        entry.review = need.review;
      }
      create.push(entry);
    } else {
      // Existing menu item with a matching need
      const needsReview = need.review ?? undefined;
      const needsQty = need.qty;

      const qtyChanged = existing.qty !== needsQty || existing.unit !== need.unit;
      const reviewChanged = existing.review !== needsReview;

      if (qtyChanged || reviewChanged) {
        if (!existing.purchased) {
          // La unidad va con la cantidad: un artículo en kg pasa a la unidad base (g) del cálculo.
          const patch: Partial<ShoppingItem> = { qty: needsQty, unit: need.unit };
          if (need.review === null) {
            patch.review = undefined;
          } else {
            patch.review = need.review;
          }
          update.push({ item: existing, patch });
        }
        // If already purchased, don't touch
      }
    }
  }

  // Process existing menu items without a need
  for (const [key, item] of itemByKey) {
    if (!needsMap.has(key)) {
      if (!item.purchased) {
        remove.push(item);
      }
      // If purchased, keep it
    }
  }

  remove.push(...duplicates);

  return { create, update, remove };
}
