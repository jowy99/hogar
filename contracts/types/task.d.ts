// Generado desde contracts/schemas. No editar a mano.

export interface Task {
  title: string;
  date: string;
  assigneeId: string;
  done: boolean;
  time?: string;
  durationMin?: number;
  /**
   * Turno de una rutina que esta tarea da por hecho.
   */
  routineRef?: {
    routineId: string;
    date: string;
  };
}
