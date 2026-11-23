// Generado desde contracts/schemas. No editar a mano.

export interface ShoppingItem {
  name: string;
  qty: number;
  unit: string;
  purchased: boolean;
  source: "manual" | "menu";
  review?: string;
  /**
   * Orden en la lista; sin ella, al final por orden de llegada.
   */
  position?: number;
  /**
   * Pasillo elegido a mano; sin él, se deduce del nombre.
   */
  aisle?: "fruta" | "frescos" | "despensa" | "congelados" | "bebidas" | "limpieza" | "otros";
}
