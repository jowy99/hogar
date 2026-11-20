import { describe, it, expect } from 'vitest';
import type { Recipe } from './model';
import { withRevision, recipeAt, isOldVersion } from './recipeRevisions';

const base: Recipe = {
  id: 'r1',
  name: 'Lentejas',
  servings: 4,
  minutes: 40,
  ingredients: [{ name: 'lentejas', qty: 300, unit: 'g' }],
  steps: ['Cocer'],
  photoIds: [],
  version: 3,
};

describe('withRevision', () => {
  it('sin cambios de contenido no añade revisión', () => {
    const next = { ...base, version: 4 };
    const result = withRevision(base, next, '2026-11-11');
    expect(result.revisions).toBeUndefined();
  });

  it('cambiar servings a 6 añade una revisión', () => {
    const next = { ...base, version: 4, servings: 6 };
    const result = withRevision(base, next, '2026-11-11');
    expect(result.revisions).toHaveLength(1);
    expect(result.revisions![0]).toEqual({
      version: 3,
      until: '2026-11-11',
      name: 'Lentejas',
      servings: 4,
      minutes: 40,
      ingredients: [{ name: 'lentejas', qty: 300, unit: 'g' }],
      steps: ['Cocer'],
    });
  });

  it('dos ediciones el mismo día: una revisión con contenido antes de la primera edición', () => {
    const first = withRevision(base, { ...base, version: 4, servings: 6 }, '2026-11-11');
    const result = withRevision(first, { ...first, version: 5, servings: 8 }, '2026-11-11');
    expect(result.revisions).toHaveLength(1);
    expect(result.revisions![0].servings).toBe(4);
  });

  it('edición otro día después: dos revisiones en orden', () => {
    const step1 = { ...base, version: 4, servings: 6 };
    const r1 = withRevision(base, step1, '2026-11-05');
    const step2 = { ...step1, version: 5, servings: 8 };
    const r2 = withRevision(r1, step2, '2026-11-10');
    expect(r2.revisions).toHaveLength(2);
    expect(r2.revisions![0].until).toBe('2026-11-05');
    expect(r2.revisions![1].until).toBe('2026-11-10');
  });

  it('con 20 revisiones: deja 20 y la primera es la que antes era segunda', () => {
    let current: Recipe = base;
    for (let i = 0; i < 20; i++) {
      const next = { ...current, version: current.version + 1, servings: i + 10 };
      current = withRevision(current, next, `2026-01-${String(i + 1).padStart(2, '0')}`);
    }
    expect(current.revisions).toHaveLength(20);
    const before = current.revisions![1];
    const next = { ...current, version: current.version + 1, servings: 99 };
    current = withRevision(current, next, '2026-02-01');
    expect(current.revisions).toHaveLength(20);
    expect(current.revisions![0]).toEqual(before);
  });

  it('no modifica prev', () => {
    const prevCopy = structuredClone(base);
    const next = { ...base, version: 4, servings: 6 };
    withRevision(base, next, '2026-11-11');
    expect(base).toEqual(prevCopy);
  });
});

describe('recipeAt', () => {
  it('devuelve la versión correcta según la fecha', () => {
    const r1: Recipe = {
      ...base,
      version: 1,
      servings: 2,
      revisions: [
        { version: 1, until: '2026-11-05', name: 'Lentejas', servings: 2, minutes: 40, ingredients: [{ name: 'lentejas', qty: 300, unit: 'g' }], steps: ['Cocer'] },
        { version: 2, until: '2026-11-11', name: 'Lentejas', servings: 4, minutes: 40, ingredients: [{ name: 'lentejas', qty: 300, unit: 'g' }], steps: ['Cocer'] },
      ],
    };
    const actual: Recipe = { ...r1, version: 3, servings: 6 };

    expect(recipeAt(actual, '2026-11-01').servings).toBe(2);
    expect(recipeAt(actual, '2026-11-05').servings).toBe(4);
    expect(recipeAt(actual, '2026-11-10').servings).toBe(4);
    expect(recipeAt(actual, '2026-11-11').servings).toBe(6);
    expect(recipeAt(actual, '2026-12-01').servings).toBe(6);
    expect(recipeAt(actual, '2026-11-01').id).toBe('r1');
  });
});

describe('isOldVersion', () => {
  it('true para fecha con revisión anterior, false para actual', () => {
    const r1: Recipe = {
      ...base,
      version: 1,
      servings: 2,
      revisions: [
        { version: 1, until: '2026-11-11', name: 'Lentejas', servings: 2, minutes: 40, ingredients: [{ name: 'lentejas', qty: 300, unit: 'g' }], steps: ['Cocer'] },
      ],
    };
    const actual: Recipe = { ...r1, version: 3, servings: 6 };

    expect(isOldVersion(actual, '2026-11-10')).toBe(true);
    expect(isOldVersion(actual, '2026-11-11')).toBe(false);
    expect(isOldVersion(base, '2026-11-11')).toBe(false);
  });
});
