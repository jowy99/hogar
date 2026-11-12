// Generado desde contracts/schemas. No editar a mano.

export interface MemberProfile {
  accountId: string;
  /**
   * @maxItems 30
   */
  restrictions: {
    kind: "allergy" | "intolerance" | "diet";
    label: string;
    strict: boolean;
  }[];
  /**
   * @maxItems 100
   */
  tastes: {
    label: string;
    sentiment: "likes" | "dislikes";
    confirmed: boolean;
  }[];
  consentAt: string | null;
}
