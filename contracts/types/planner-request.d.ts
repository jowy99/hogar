// Generado desde contracts/schemas. No editar a mano.

export type PlannerRequest = {
  week: string;
  timeZone: string;
  availability: {
    accountId: string;
    start: string;
    end: string;
  }[];
  tasks: {
    occurrenceId: string;
    durationMin: number;
    deadline: string;
    window?: {
      start: string;
      end: string;
    };
    fixedAccountId?: string;
    candidates?: string[];
    version: number;
  }[];
} & {
  [k: string]: unknown;
};
