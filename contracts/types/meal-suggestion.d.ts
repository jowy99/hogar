// Generado desde contracts/schemas. No editar a mano.

export interface MealSuggestion {
  mealId: string;
  proposedBy: string;
  title: string;
  recipeId: string | null;
  basedOnVersion: number;
  status: "pending" | "accepted" | "dismissed" | "more_requested";
  reply: string | null;
}
