import { describe, expect, test } from 'vitest';
import { formatClock, scaleQty, stepTimers } from './cookTimers';

describe('stepTimers', () => {
  test('extracta "N min"', () => {
    expect(stepTimers('Hornea 20 min a 180 grados')).toEqual([
      { minutes: 20, label: '20 min' },
    ]);
  });

  test('extrae rango "N-M minutos" (usa M)', () => {
    expect(stepTimers('Cuece 10-12 minutos')).toEqual([
      { minutes: 12, label: '10-12 minutos' },
    ]);
  });

  test('extrae "media hora"', () => {
    expect(stepTimers('Deja reposar media hora')).toEqual([
      { minutes: 30, label: 'media hora' },
    ]);
  });

  test('extrae "N hora y M minutos" como un solo temporizador', () => {
    expect(stepTimers('Guisa 1 hora y 15 minutos')).toEqual([
      { minutes: 75, label: '1 hora y 15 minutos' },
    ]);
  });

  test('extrae decimales con coma: "1,5 horas"', () => {
    expect(stepTimers('1,5 horas en el horno')).toEqual([
      { minutes: 90, label: '1,5 horas' },
    ]);
  });

  test('ignora números sin unidad', () => {
    expect(stepTimers('Bate 2 huevos')).toEqual([]);
  });

  test('extrae múltiples temporizadores en mayúsculas mixtas', () => {
    expect(stepTimers('Sofríe 5 min y luego cuece 25 MINUTOS')).toEqual([
      { minutes: 5, label: '5 min' },
      { minutes: 25, label: '25 MINUTOS' },
    ]);
  });

  test('extrae "N horas"', () => {
    expect(stepTimers('Cocina 2 horas a fuego lento')).toEqual([
      { minutes: 120, label: '2 horas' },
    ]);
  });

  test('extrae "N h"', () => {
    expect(stepTimers('Hornea 3 h a 180°C')).toEqual([
      { minutes: 180, label: '3 h' },
    ]);
  });

  test('extrae "N h M min"', () => {
    expect(stepTimers('Hornea 2 h 30 min')).toEqual([
      { minutes: 150, label: '2 h 30 min' },
    ]);
  });

  test('extrae "un cuarto de hora"', () => {
    expect(stepTimers('Deja reposar un cuarto de hora')).toEqual([
      { minutes: 15, label: 'un cuarto de hora' },
    ]);
  });

  test('extrae "1 hora" sin minutos', () => {
    expect(stepTimers('Hornea 1 hora a 180 grados')).toEqual([{ minutes: 60, label: '1 hora' }])
  })

  test('extrae "una hora"', () => {
    expect(stepTimers('Dejar una hora antes de servir')).toEqual([
      { minutes: 60, label: 'una hora' },
    ]);
  });

  test('extrae "N minutos" (plural)', () => {
    expect(stepTimers('Cocinar 15 minutos a fuego medio')).toEqual([
      { minutes: 15, label: '15 minutos' },
    ]);
  });

  test('extrae "N minuto" (singular)', () => {
    expect(stepTimers('Dejar reposar 1 minuto')).toEqual([
      { minutes: 1, label: '1 minuto' },
    ]);
  });

  test('extrae "N mins"', () => {
    expect(stepTimers('Hornear 20 mins')).toEqual([
      { minutes: 20, label: '20 mins' },
    ]);
  });

  test('extrae rango "N a M minutos"', () => {
    expect(stepTimers('Cocinar de 5 a 10 minutos')).toEqual([
      { minutes: 10, label: '5 a 10 minutos' },
    ]);
  });

  test('ignora 0 minutos', () => {
    expect(stepTimers('Calentar 0 min')).toEqual([]);
  });

  test('ignora "180 grados"', () => {
    expect(stepTimers('Hornea 20 min a 180 grados')).toEqual([
      { minutes: 20, label: '20 min' },
    ]);
  });

  test('distingue "una hora" de "N horas"', () => {
    const a = stepTimers('Dejar una hora');
    const b = stepTimers('Dejar 2 horas');
    expect(a).toEqual([{ minutes: 60, label: 'una hora' }]);
    expect(b).toEqual([{ minutes: 120, label: '2 horas' }]);
  });

  test('extrae "2 horas y 30 minutos"', () => {
    expect(stepTimers('Cocinar 2 horas y 30 minutos')).toEqual([
      { minutes: 150, label: '2 horas y 30 minutos' },
    ]);
  });

  test('insensible a tildes', () => {
    expect(stepTimers('Hornea 20 minutos a 180 grados')).toEqual([
      { minutes: 20, label: '20 minutos' },
    ]);
  });
});

describe('formatClock', () => {
  test('75 segundos → "1:15"', () => {
    expect(formatClock(75)).toBe('1:15');
  });

  test('3600 segundos → "1:00:00"', () => {
    expect(formatClock(3600)).toBe('1:00:00');
  });

  test('negativos → "0:00"', () => {
    expect(formatClock(-3)).toBe('0:00');
  });

  test('cero → "0:00"', () => {
    expect(formatClock(0)).toBe('0:00');
  });

  test('60 segundos → "1:00"', () => {
    expect(formatClock(60)).toBe('1:00');
  });

  test('3599 segundos → "59:59"', () => {
    expect(formatClock(3599)).toBe('59:59');
  });

  test('7261 segundos → "2:01:01"', () => {
    expect(formatClock(7261)).toBe('2:01:01');
  });

  test('90 segundos → "1:30"', () => {
    expect(formatClock(90)).toBe('1:30');
  });
});

describe('scaleQty', () => {
  test('escala proporcionalmente: 250 de 4 a 6 → 375', () => {
    expect(scaleQty(250, 4, 6)).toBe(375);
  });

  test('reduce: 1 de 3 a 2 → 0.7', () => {
    expect(scaleQty(1, 3, 2)).toBe(0.7);
  });

  test('from <= 0 devuelve qty sin cambios', () => {
    expect(scaleQty(5, 0, 2)).toBe(5);
    expect(scaleQty(5, -1, 2)).toBe(5);
  });

  test('mismo from y to → sin cambio', () => {
    expect(scaleQty(100, 4, 4)).toBe(100);
  });

  test('redondeo a 1 decimal', () => {
    expect(scaleQty(10, 3, 7)).toBe(23.3);
  });
});
