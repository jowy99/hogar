// Generado desde contracts/schemas. No editar a mano.

export interface PullResponse {
  changes: {
    entityType:
      "task" | "calendarEvent" | "recipe" | "meal" | "shoppingItem" | "attachment" | "memberProfile" | "mealSuggestion";
    entityId: string;
    version: number;
    data: {};
  }[];
  removed: {
    entityType:
      "task" | "calendarEvent" | "recipe" | "meal" | "shoppingItem" | "attachment" | "memberProfile" | "mealSuggestion";
    entityId: string;
    reason: "revoked" | "deleted";
  }[];
  cursor: string;
  cursorExpired: boolean;
}
