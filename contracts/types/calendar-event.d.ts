// Generado desde contracts/schemas. No editar a mano.

export interface CalendarEvent {
  title: string;
  date: string;
  start: string;
  end: string;
  ownerId: string;
  audience: Audience;
}
/**
 * «Solo yo» (onlyMe) significa que solo la persona propietaria del objeto lo ve: el resto de campos debe ir vacío. La propietaria no se repite en accounts.
 */
export interface Audience {
  household: boolean;
  /**
   * Roles del hogar que ven el elemento (no son cuentas).
   */
  roles: ("admin" | "adult" | "minor")[];
  accounts: string[];
  excluded: string[];
  onlyMe: boolean;
}
