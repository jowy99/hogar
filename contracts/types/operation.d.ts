// Generado desde contracts/schemas. No editar a mano.

export interface Operation {
  operationId: string;
  scopeId: string;
  entityId: string;
  entityType:
    "task" | "calendarEvent" | "recipe" | "meal" | "shoppingItem" | "attachment" | "memberProfile" | "mealSuggestion";
  action: "create" | "update" | "delete" | "markPurchased";
  baseVersion: number | null;
  dependsOn: string[];
  payload: {};
  createdAt: string;
}
