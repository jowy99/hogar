// Generado desde contracts/schemas. No editar a mano.

export interface Membership {
  householdId: string;
  accountId: string;
  roleId: string;
  permissions: {
    agenda: "none" | "read" | "write" | "approve";
    tareas: "none" | "read" | "write" | "approve";
    menu: "none" | "read" | "write" | "approve";
    recetas: "none" | "read" | "write" | "approve";
    compra: "none" | "read" | "write" | "approve";
  };
  accountPolicy: {
    minor: boolean;
    restrictedActions: string[];
  };
}
