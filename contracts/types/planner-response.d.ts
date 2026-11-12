// Generado desde contracts/schemas. No editar a mano.

export interface PlannerResponse {
  proposals: {
    occurrenceId: string;
    accountId: string;
    start: string;
    end: string;
    reason: string;
    revision: number;
  }[];
  unassigned: {
    occurrenceId: string;
    reason: string;
  }[];
}
