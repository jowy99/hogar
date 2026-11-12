// Generado desde contracts/schemas. No editar a mano.

/**
 * «Solo yo» (onlyMe) significa que solo la persona propietaria del objeto lo ve: el resto de campos debe ir vacío. La propietaria no se repite en accounts.
 */
export interface Audience {
  household: boolean;
  roles: string[];
  accounts: string[];
  excluded: string[];
  onlyMe: boolean;
}
