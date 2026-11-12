import { describe, it, expect } from 'vitest';
import type { Meal, MealSuggestion } from './model';
import { canModerate, canWithdraw, newSuggestion, acceptOutcome, respond, pendingFor } from './suggestions';

const meal1: Meal = {
  id: 'm1',
  date: '2026-11-11',
  slot: 'comida',
  recipeId: 'r1',
  title: 'Lentejas',
  servings: 4,
  version: 1,
};

describe('canModerate', () => {
  it('admin devuelve true', () => {
    expect(canModerate('admin')).toBe(true);
  });
  it('adult devuelve true', () => {
    expect(canModerate('adult')).toBe(true);
  });
  it('minor devuelve false', () => {
    expect(canModerate('minor')).toBe(false);
  });
});

describe('canWithdraw', () => {
  const sug: MealSuggestion = {
    id: 's1',
    mealId: 'm1',
    proposedBy: 'nora',
    title: 'Ensalada',
    recipeId: null,
    basedOnVersion: 1,
    status: 'pending',
    reply: null,
    version: 1,
  };

  it('el autor puede retirar si está pendiente', () => {
    expect(canWithdraw(sug, 'nora')).toBe(true);
  });
  it('otro usuario no puede retirar', () => {
    expect(canWithdraw(sug, 'leo')).toBe(false);
  });
  it('no puede retirar si ya fue aceptada', () => {
    expect(canWithdraw({ ...sug, status: 'accepted' as const }, 'nora')).toBe(false);
  });
});

describe('newSuggestion', () => {
  it('crea sugerencia pendiente con version 1', () => {
    const s = newSuggestion(meal1, 'nora', 'Ensalada César', 'r2', 's1');
    expect(s).toEqual({
      id: 's1',
      mealId: 'm1',
      proposedBy: 'nora',
      title: 'Ensalada César',
      recipeId: 'r2',
      basedOnVersion: 1,
      status: 'pending',
      reply: null,
      version: 1,
    });
  });
  it('trimdea espacios del título', () => {
    const s = newSuggestion(meal1, 'nora', '  Guiso  ', null, 's2');
    expect(s.title).toBe('Guiso');
  });
  it('lanza si el título queda vacío', () => {
    expect(() => newSuggestion(meal1, 'nora', '   ', null, 's3')).toThrow('Escribe qué plato propones.');
  });
});

describe('acceptOutcome', () => {
  it('aplica cuando la versión no cambió', () => {
    const sug = newSuggestion(meal1, 'nora', 'Paella', 'r3', 's4');
    const result = acceptOutcome(meal1, sug);
    expect(result).toEqual({
      kind: 'apply',
      mealPatch: { title: 'Paella', recipeId: 'r3' },
      suggestionPatch: { status: 'accepted' },
    });
  });
  it('aplica con recipeId undefined si es null', () => {
    const sug = newSuggestion(meal1, 'nora', 'Sopa', null, 's5');
    const result = acceptOutcome(meal1, sug);
    expect(result).toEqual({
      kind: 'apply',
      mealPatch: { title: 'Sopa', recipeId: undefined },
      suggestionPatch: { status: 'accepted' },
    });
  });
  it('needs_review si la comida cambió de versión', () => {
    const sug = newSuggestion(meal1, 'nora', 'Paella', 'r3', 's6');
    const mealV2: Meal = { ...meal1, version: 2 };
    const result = acceptOutcome(mealV2, sug);
    expect(result).toEqual({
      kind: 'needs_review',
      reason: 'La comida cambió desde que se sugirió. Revísala antes de aceptar.',
    });
  });
});

describe('respond', () => {
  const sug: MealSuggestion = {
    id: 's1',
    mealId: 'm1',
    proposedBy: 'nora',
    title: 'Ensalada',
    recipeId: null,
    basedOnVersion: 1,
    status: 'pending',
    reply: null,
    version: 1,
  };

  it('dismiss pone status dismissed', () => {
    expect(respond(sug, 'dismiss')).toEqual({ status: 'dismissed', reply: null });
  });
  it('more pone status more_requested', () => {
    expect(respond(sug, 'more')).toEqual({ status: 'more_requested', reply: null });
  });
  it('reply mantiene pending', () => {
    expect(respond(sug, 'reply', 'Pon menos queso')).toEqual({
      status: 'pending',
      reply: 'Pon menos queso',
    });
  });
  it('reply trimea espacios', () => {
    expect(respond(sug, 'reply', '  Hola  ')).toEqual({ status: 'pending', reply: 'Hola' });
  });
  it('reply con texto vacío lanza', () => {
    expect(() => respond(sug, 'reply', '')).toThrow('Escribe la respuesta.');
  });
  it('reply sin texto lanza', () => {
    expect(() => respond(sug, 'reply')).toThrow('Escribe la respuesta.');
  });
  it('reply con más de 280 caracteres lanza', () => {
    expect(() => respond(sug, 'reply', 'a'.repeat(281))).toThrow('La respuesta no puede pasar de 280 caracteres.');
  });
  it('reply con exactamente 280 caracteres pasa', () => {
    const result = respond(sug, 'reply', 'a'.repeat(280));
    expect(result.status).toBe('pending');
    expect(result.reply?.length).toBe(280);
  });
  it('dismiss sin texto deja reply en null', () => {
    expect(respond(sug, 'dismiss')).toEqual({ status: 'dismissed', reply: null });
  });
});

describe('pendingFor', () => {
  const all: MealSuggestion[] = [
    { id: 's1', mealId: 'm1', proposedBy: 'nora', title: 'A', recipeId: null, basedOnVersion: 1, status: 'pending', reply: null, version: 1 },
    { id: 's2', mealId: 'm1', proposedBy: 'leo', title: 'B', recipeId: null, basedOnVersion: 1, status: 'accepted', reply: null, version: 1 },
    { id: 's3', mealId: 'm1', proposedBy: 'nora', title: 'C', recipeId: null, basedOnVersion: 1, status: 'more_requested', reply: null, version: 1 },
    { id: 's4', mealId: 'm2', proposedBy: 'nora', title: 'D', recipeId: null, basedOnVersion: 1, status: 'pending', reply: null, version: 1 },
  ];

  it('devuelve pending y more_requested de esa comida', () => {
    const result = pendingFor('m1', all);
    expect(result).toHaveLength(2);
    expect(result[0].id).toBe('s1');
    expect(result[1].id).toBe('s3');
  });
  it('excluye otras comidas', () => {
    const result = pendingFor('m2', all);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('s4');
  });
  it('excluye aceptadas', () => {
    const result = pendingFor('m1', all);
    expect(result.find((s) => s.id === 's2')).toBeUndefined();
  });
});

describe('AC-09: Nora sugiere dos platos, Leo acepta uno, comida pasa a v2', () => {
  const baseMeal: Meal = {
    id: 'm1',
    date: '2026-11-11',
    slot: 'comida',
    recipeId: 'r1',
    title: 'Lentejas',
    servings: 4,
    version: 1,
  };

  it('Leo acepta la primera sugerencia: apply con mealPatch correcto', () => {
    const sug1 = newSuggestion(baseMeal, 'nora', 'Ensalada', 'r2', 's1');
    const result1 = acceptOutcome(baseMeal, sug1);
    expect(result1).toEqual({
      kind: 'apply',
      mealPatch: { title: 'Ensalada', recipeId: 'r2' },
      suggestionPatch: { status: 'accepted' },
    });
  });

  it('Después de actualizar a v2, aceptar la segunda da needs_review', () => {
    const sug2 = newSuggestion(baseMeal, 'nora', 'Sopa', 'r3', 's2');
    const mealV2: Meal = { ...baseMeal, version: 2, title: 'Ensalada', recipeId: 'r2' };
    const result2 = acceptOutcome(mealV2, sug2);
    expect(result2).toEqual({
      kind: 'needs_review',
      reason: 'La comida cambió desde que se sugirió. Revísala antes de aceptar.',
    });
  });
});

describe('respond: revisión', () => {
  const base = { id: 's', mealId: 'm', proposedBy: 'n', title: 'Pizza', recipeId: null, basedOnVersion: 1, status: 'pending' as const, reply: null, version: 1 };
  it('descartar conserva el motivo', () => {
    expect(respond(base, 'dismiss', '  Ya hay pasta el martes ')).toEqual({ status: 'dismissed', reply: 'Ya hay pasta el martes' });
  });
  it('responder solo con espacios es un error', () => {
    expect(() => respond(base, 'reply', '   ')).toThrow('Escribe la respuesta.');
  });
});
