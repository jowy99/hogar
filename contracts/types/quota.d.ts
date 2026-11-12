// Generado desde contracts/schemas. No editar a mano.

export interface Quota {
  householdId: string;
  remaining: number;
  resetAt: string;
  state: "available" | "reserved" | "exhausted";
}
