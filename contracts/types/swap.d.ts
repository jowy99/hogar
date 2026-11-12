// Generado desde contracts/schemas. No editar a mano.

export interface Swap {
  occurrence: {
    routineId: string;
    date: string;
  };
  from: string;
  to: string;
  acceptedByFrom: boolean;
  acceptedByTo: boolean;
  compensation: null | {
    routineId: string;
    date: string;
  };
  status: "proposed" | "confirmed" | "rejected" | "cancelled";
  basedOnVersion: number;
}
