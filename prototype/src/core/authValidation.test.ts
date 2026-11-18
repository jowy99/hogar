import { describe, expect, it } from 'vitest';
import {
  codeError,
  emailError,
  normalizeCode,
  normalizeEmail,
  passwordIssues,
} from './authValidation';

describe('normalizeEmail', () => {
  it('recorta espacios y pasa a minúsculas', () => {
    expect(normalizeEmail('  Ana@Ejemplo.ES ')).toBe('ana@ejemplo.es');
  });

  it('no modifica si ya está bien', () => {
    expect(normalizeEmail('ana@ejemplo.es')).toBe('ana@ejemplo.es');
  });
});

describe('emailError', () => {
  it('error en vacío', () => {
    expect(emailError('')).toBe('Escribe tu correo.');
  });

  it('error sin @', () => {
    expect(emailError('ana')).toBe('Revisa el correo: falta algo (por ejemplo, ana@ejemplo.es).');
  });

  it('error sin texto después de @', () => {
    expect(emailError('ana@')).toBe('Revisa el correo: falta algo (por ejemplo, ana@ejemplo.es).');
  });

  it('error sin texto antes de @', () => {
    expect(emailError('@ejemplo.es')).toBe('Revisa el correo: falta algo (por ejemplo, ana@ejemplo.es).');
  });

  it('error sin punto en el dominio', () => {
    expect(emailError('ana@ejemplo')).toBe('Revisa el correo: falta algo (por ejemplo, ana@ejemplo.es).');
  });

  it('error con punto al inicio del dominio', () => {
    expect(emailError('ana@.es')).toBe('Revisa el correo: falta algo (por ejemplo, ana@ejemplo.es).');
  });

  it('error con espacios dentro', () => {
    expect(emailError('ana @ejemplo.es')).toBe('Revisa el correo: falta algo (por ejemplo, ana@ejemplo.es).');
  });

  it('válido: ana@ejemplo.es', () => {
    expect(emailError('ana@ejemplo.es')).toBeNull();
  });
});

describe('passwordIssues', () => {
  it('error: menos de 10 caracteres', () => {
    expect(passwordIssues('corta')).toContain('Usa al menos 10 caracteres.');
  });

  it('error: contraseña en la lista común', () => {
    expect(passwordIssues('Password123')).toContain('Esa contraseña es demasiado común.');
  });

  it('error: contiene la parte local del correo', () => {
    const issues = passwordIssues('anaperez-2026!', { email: 'anaperez@ejemplo.es' });
    expect(issues).toContain('No uses tu nombre ni tu correo en la contraseña.');
  });

  it('válido: frase larga sin requisitos extra', () => {
    expect(passwordIssues('una frase larga sin números')).toEqual([]);
  });

  it('error: contiene el nombre', () => {
    const issues = passwordIssues('Ana-2026-segura', { name: 'Ana García' });
    expect(issues).toContain('No uses tu nombre ni tu correo en la contraseña.');
  });

  it('no error si el nombre tiene menos de 4 caracteres', () => {
    const issues = passwordIssues('Ana-2026-segura', { name: 'Ana' });
    expect(issues).not.toContain('No uses tu nombre ni tu correo en la contraseña.');
  });
});

describe('normalizeCode', () => {
  it('quita espacios', () => {
    expect(normalizeCode('123 456')).toBe('123456');
  });

  it('quita guiones', () => {
    expect(normalizeCode('123-456')).toBe('123456');
  });

  it('quita puntos', () => {
    expect(normalizeCode('123.456')).toBe('123456');
  });
});

describe('codeError', () => {
  it('error: 5 dígitos', () => {
    expect(codeError('12345')).toBe('El código tiene 6 cifras.');
  });

  it('error: contiene una letra', () => {
    expect(codeError('12a456')).toBe('El código tiene 6 cifras.');
  });

  it('válido: 6 dígitos', () => {
    expect(codeError('123456')).toBeNull();
  });

  it('error: vacío', () => {
    expect(codeError('')).toBe('Escribe el código de 6 cifras.');
  });

  it('error: más de 6 dígitos', () => {
    expect(codeError('1234567')).toBe('El código tiene 6 cifras.');
  });
});
