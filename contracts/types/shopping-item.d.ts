// Generado desde contracts/schemas. No editar a mano.

export interface ShoppingItem {
  name: string;
  qty: number;
  unit: string;
  purchased: boolean;
  source: "manual" | "menu";
  review?: string;
}
