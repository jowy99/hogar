// Generado desde contracts/schemas. No editar a mano.

export interface Routine {
  title: string;
  durationMin: number;
  startDate: string;
  endDate?: string;
  recurrence: {
    every: "day" | "week" | "month";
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
    monthDay?: number;
  };
  assignment: {
    mode: "fixed" | "voluntary" | "rotating" | "weekday";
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
    byWeekday?: {
      [k: string]: string;
    };
  };
  window: null | {
    from: string;
    to: string;
  };
  time?: null | string;
  times?: {
    [k: string]: null | string;
  };
  /**
   * @maxItems 200
   */
  exceptions?: {
    date: string;
    skip?: boolean;
    time?: null | string;
    title?: string;
    durationMin?: number;
    assigneeId?: string;
  }[];
  active: boolean;
}
