// Generado desde contracts/schemas. No editar a mano.

export interface MealEntity {
  date: string;
  slot: "comida" | "cena";
  title: string;
  servings: number;
  recipeId?: string;
  kind?: "cocinar" | "sobras" | "fuera";
  dessertRecipeId?: string;
  /**
   * @maxItems 50
   */
  attendees?: string[];
}
