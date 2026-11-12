// Generado desde contracts/schemas. No editar a mano.

export type OpResult = Applied | Conflict | Rejected | WaitingDependency;

export interface PushResponse {
  results: {
    [k: string]: OpResult;
  };
}
export interface Applied {
  status: "applied";
  version: number;
}
export interface Conflict {
  status: "conflict";
  current: {};
}
export interface Rejected {
  status: "rejected";
  code:
    | "INVALID_OPERATION_REUSE"
    | "VERSION_MISMATCH"
    | "ENTITY_NOT_FOUND"
    | "NOT_FOUND"
    | "FORBIDDEN"
    | "VALIDATION_FAILED";
}
export interface WaitingDependency {
  status: "waiting_dependency";
}
