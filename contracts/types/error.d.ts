// Generado desde contracts/schemas. No editar a mano.

export interface Error {
  code:
    "NOT_FOUND" | "FORBIDDEN" | "NEEDS_REVIEW" | "AI_QUOTA_EXHAUSTED" | "INVALID_OPERATION_REUSE" | "VALIDATION_FAILED";
  message?: string;
}
