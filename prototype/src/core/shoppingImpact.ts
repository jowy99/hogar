import type { Meal, Recipe } from './model';
import { formatAmount } from './amount';
import { planShopping, type PlannedNeed } from './shopping';

export interface ImpactLine {
  key: string;
  name: string;
  unit: string;
  before: number;
  after: number;
}

/** Cómo cambia la compra de las comidas desde `today` (incluido) si `before` pasa a ser `after`. */
export function shoppingImpact(
  meals: Meal[],
  before: Recipe,
  after: Recipe,
  today: string,
): ImpactLine[] {
  const affected = meals.filter(
    (m) =>
      m.date >= today &&
      (m.recipeId === before.id || m.dessertRecipeId === before.id),
  );

  if (affected.length === 0) return [];

  const a = planShopping(affected, [before]);
  const b = planShopping(affected, [after]);

  const mapA = new Map<string, PlannedNeed>();
  for (const item of a) mapA.set(item.key, item);

  const mapB = new Map<string, PlannedNeed>();
  for (const item of b) mapB.set(item.key, item);

  const allKeys = new Set<string>([...mapA.keys(), ...mapB.keys()]);

  const lines: ImpactLine[] = [];
  for (const key of allKeys) {
    const na = mapA.get(key);
    const nb = mapB.get(key);
    const beforeQty = na?.qty ?? 0;
    const afterQty = nb?.qty ?? 0;
    if (beforeQty === afterQty) continue;

    lines.push({
      key,
      name: nb?.name ?? na!.name,
      unit: nb?.unit ?? na!.unit,
      before: beforeQty,
      after: afterQty,
    });
  }

  lines.sort((x, y) => x.name.localeCompare(y.name, 'es'));
  return lines;
}

const qtyText = (qty: number, unit: string) => formatAmount({ qty, unit });

/** Una línea legible: «Lentejas: 300 g → 400 g», «Zanahoria: ya no hace falta», «Cebolla: 1 unidad más». */
export function describeImpact(line: ImpactLine): string {
  if (line.after === 0) return `${line.name}: ya no hace falta`;
  if (line.before === 0) return `${line.name}: ${qtyText(line.after, line.unit)} más`;
  return `${line.name}: ${qtyText(line.before, line.unit)} → ${qtyText(line.after, line.unit)}`;
}
