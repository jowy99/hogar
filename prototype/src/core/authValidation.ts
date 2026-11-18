/** Normaliza un correo: quita espacios laterales y pasa a minúsculas. */
export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

/**
 * Devuelve un mensaje de error si el correo no es válido, o `null` si lo es.
 * Recibe el correo ya normalizado por `normalizeEmail`.
 */
export function emailError(raw: string): string | null {
  if (raw === '') return 'Escribe tu correo.';
  if (raw.length > 254) return 'Revisa el correo: falta algo (por ejemplo, ana@ejemplo.es).';
  if (/\s/.test(raw)) return 'Revisa el correo: falta algo (por ejemplo, ana@ejemplo.es).';

  const parts = raw.split('@');
  if (parts.length !== 2) return 'Revisa el correo: falta algo (por ejemplo, ana@ejemplo.es).';
  const [local, domain] = parts;
  if (local === '' || domain === '') return 'Revisa el correo: falta algo (por ejemplo, ana@ejemplo.es).';

  // El dominio debe tener al menos un punto que no sea el primero ni el último carácter
  if (domain.length < 3 || domain[0] === '.' || domain[domain.length - 1] === '.') {
    return 'Revisa el correo: falta algo (por ejemplo, ana@ejemplo.es).';
  }
  if (!/\..+/.test(domain)) return 'Revisa el correo: falta algo (por ejemplo, ana@ejemplo.es).';

  return null;
}

/** Lista de contraseñas demasiado comunes (minúsculas). */
const CONTRASENAS_COMUNES = [
  '123456789012',
  'contraseña',
  'contrasena1',
  'password123',
  'qwertyuiop',
  '1234567890',
  'iloveyou123',
  'holahola123',
];

/**
 * Devuelve una lista con los problemas de la contraseña (vacía si no hay).
 * El orden de los mensajes es fijo.
 */
export function passwordIssues(
  pw: string,
  ctx?: { email?: string; name?: string },
): string[] {
  const issues: string[] = [];

  if (pw.length < 10) {
    issues.push('Usa al menos 10 caracteres.');
  }
  if (pw.length > 128) {
    issues.push('Usa como mucho 128 caracteres.');
  }
  if (CONTRASENAS_COMUNES.includes(pw.toLowerCase())) {
    issues.push('Esa contraseña es demasiado común.');
  }

  // Comprobar si contiene la parte local del correo o el nombre
  if (ctx) {
    if (ctx.email) {
      const atIdx = ctx.email.indexOf('@');
      if (atIdx >= 0) {
        const local = ctx.email.slice(0, atIdx);
        if (local.length >= 4 && pw.toLowerCase().includes(local.toLowerCase())) {
          issues.push('No uses tu nombre ni tu correo en la contraseña.');
        }
      }
    }
    if (ctx.name && ctx.name.length >= 4) {
      const words = ctx.name.trim().split(/\s+/);
      for (const word of words) {
        if (pw.toLowerCase().includes(word.toLowerCase())) {
          issues.push('No uses tu nombre ni tu correo en la contraseña.');
          break;
        }
      }
    }
  }

  return issues;
}

/** Normaliza un código: quita espacios, guiones y puntos. */
export function normalizeCode(raw: string): string {
  return raw.replace(/[\s\.\-]/g, '');
}

/**
 * Devuelve un mensaje de error si el código no es válido, o `null` si lo es.
 * Recibe el código ya normalizado por `normalizeCode`.
 */
export function codeError(raw: string): string | null {
  if (raw === '') return 'Escribe el código de 6 cifras.';
  if (!/^\d{6}$/.test(raw)) return 'El código tiene 6 cifras.';
  return null;
}
