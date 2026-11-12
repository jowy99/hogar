// Generado desde contracts/schemas. No editar a mano.

export interface Routine {
  title: string;
  durationMin: number;
  startDate: string;
  recurrence: {
    every: "day" | "week";
    interval: number;
    /**
     * @maxItems 7
     */
    weekdays:
      | []
      | [number]
      | [number, number]
      | [number, number, number]
      | [number, number, number, number]
      | [number, number, number, number, number]
      | [number, number, number, number, number, number]
      | [number, number, number, number, number, number, number];
  };
  assignment: {
    mode: "fixed" | "voluntary" | "rotating";
    /**
     * @minItems 1
     * @maxItems 12
     */
    people:
      | [string]
      | [string, string]
      | [string, string, string]
      | [string, string, string, string]
      | [string, string, string, string, string]
      | [string, string, string, string, string, string]
      | [string, string, string, string, string, string, string]
      | [string, string, string, string, string, string, string, string]
      | [string, string, string, string, string, string, string, string, string]
      | [string, string, string, string, string, string, string, string, string, string]
      | [string, string, string, string, string, string, string, string, string, string, string]
      | [string, string, string, string, string, string, string, string, string, string, string, string];
  };
  window: null | {
    from: string;
    to: string;
  };
  active: boolean;
}
