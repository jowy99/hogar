import { describe, expect, it } from 'vitest';

import { DISH_LABEL, dishKind } from './dishKind';
import type { DishKind } from './dishKind';

describe('dishKind: nombre → categoría', () => {
  it('Gazpacho andaluz → sopa', () => {
    expect(dishKind({ name: 'Gazpacho andaluz', ingredients: [] })).toBe('sopa');
  });

  it('Tortilla de patatas → huevo', () => {
    expect(dishKind({ name: 'Tortilla de patatas', ingredients: [] })).toBe('huevo');
  });

  it('Paella valenciana → arroz', () => {
    expect(dishKind({ name: 'Paella valenciana', ingredients: [] })).toBe('arroz');
  });

  it('Arroz con leche → postre (va antes que arroz)', () => {
    expect(dishKind({ name: 'Arroz con leche', ingredients: [] })).toBe('postre');
  });

  it('Ensalada templada de legumbres → ensalada', () => {
    expect(dishKind({ name: 'Ensalada templada de legumbres', ingredients: [] })).toBe('ensalada');
  });

  it('Lasaña → pasta', () => {
    expect(dishKind({ name: 'Lasaña', ingredients: [] })).toBe('pasta');
  });
});

describe('dishKind: ingredientes → categoría', () => {
  it('Cena rápida con Pechuga de pollo, Ternera picada, Arroz → carne (2 frente a 1)', () => {
    expect(
      dishKind({
        name: 'Cena rápida',
        ingredients: [{ name: 'Pechuga de pollo' }, { name: 'Ternera picada' }, { name: 'Arroz' }],
      }),
    ).toBe('carne');
  });

  it('Plato sorpresa sin ingredientes que casen → otro', () => {
    expect(
      dishKind({
        name: 'Plato sorpresa',
        ingredients: [{ name: 'Ingrediente misterioso' }],
      }),
    ).toBe('otro');
  });
});

describe('dishKind: normalización', () => {
  it('PURÉ DE PATATA → sopa (sin tildes, sin mayúsculas)', () => {
    expect(dishKind({ name: 'PURÉ DE PATATA', ingredients: [] })).toBe('sopa');
  });
});

describe('DISH_LABEL', () => {
  it('DISH_LABEL.otro === "Plato"', () => {
    expect(DISH_LABEL.otro).toBe('Plato');
  });

  it('DISH_LABEL tiene todas las claves', () => {
    const clavesEsperadas: DishKind[] = [
      'sopa', 'ensalada', 'arroz', 'pasta', 'legumbres',
      'huevo', 'carne', 'pescado', 'verdura', 'postre', 'otro',
    ];
    for (const k of clavesEsperadas) {
      expect(typeof DISH_LABEL[k]).toBe('string');
      expect(DISH_LABEL[k].length).toBeGreaterThan(0);
    }
  });
});
