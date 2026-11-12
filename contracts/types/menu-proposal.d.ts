// Generado desde contracts/schemas. No editar a mano.

export interface MenuProposal {
  draftChanges: Meal[];
  declaredIngredients: string[];
  warnings: string[];
  reason: string;
  basedOnVersion: number;
}
export interface Meal {
  mealId: string;
  date: string;
  slot: string;
  plannedServings: number;
  attendees: string[];
  recipeRevisionId?: string;
  note?: string;
}
