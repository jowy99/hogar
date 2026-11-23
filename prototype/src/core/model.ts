/** Tipos de dominio del organizador del hogar. */

import type { Aisle } from './aisles';
import type { Audience } from './audience';
import type { RecipeColor } from '../themes/temas';
import type { Routine as RoutineRule, Swap as SwapRule } from './routines';

export type MemberRole = 'admin' | 'adulto' | 'menor';

export interface Member {
  id: string;
  name: string;
  initial: string;
  role: MemberRole;
}

export interface Task {
  id: string;
  title: string;
  date: string;
  time?: string;
  durationMin?: number;
  assigneeId: string;
  done: boolean;
  /** Turno de una rutina que esta tarea da por hecho. */
  routineRef?: { routineId: string; date: string };
  version: number;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  start: string;
  end: string;
  /** Quien crea el evento: siempre lo ve y puede editarlo. */
  ownerId: string;
  /** Quién más lo ve (contracts/schemas/audience.json). */
  audience: Audience;
  version: number;
}

export interface RecipeIngredient {
  name: string;
  qty: number;
  unit: string;
}

export interface Recipe {
  id: string;
  name: string;
  servings: number;
  minutes: number;
  ingredients: RecipeIngredient[];
  steps: string[];
  photoIds: string[];
  version: number;
  /** Versiones anteriores, la más antigua primero (AC-07). Ver core/recipeRevisions.ts. */
  revisions?: RecipeRevision[];
  color?: RecipeColor;
}

/** Contenido de una receta tal como era. Vale para las comidas con fecha anterior a `until`. */
export interface RecipeRevision {
  version: number;
  /** Fecha (AAAA-MM-DD) del cambio que la sustituyó. */
  until: string;
  name: string;
  servings: number;
  minutes: number;
  ingredients: RecipeIngredient[];
  steps: string[];
}

export interface Meal {
  id: string;
  date: string;
  slot: 'comida' | 'cena';
  recipeId?: string;
  title: string;
  servings: number;
  version: number;
  /** Qué se hace: cocinar (por defecto), sobras o comer fuera. */
  kind?: 'cocinar' | 'sobras' | 'fuera';
  /** Receta de postre, con las mismas raciones que la comida. */
  dessertRecipeId?: string;
  /** Quién come (ids de miembro). Si falta, comen todos los miembros del hogar. */
  attendees?: string[];
}

export interface ShoppingItem {
  id: string;
  name: string;
  qty: number;
  unit: string;
  purchased: boolean;
  source: 'manual' | 'menu';
  /** Motivo para revisar una cantidad calculada desde el menú (unidad no medible, unidades incompatibles…). */
  review?: string;
  /** Orden elegido arrastrando; sin él, al final. */
  position?: number;
  /** Pasillo elegido a mano; sin él, se deduce del nombre. */
  aisle?: Aisle;
  version: number;
}

export interface Attachment {
  id: string;
  recipeId: string;
  mime: string;
  size: number;
  status: 'local' | 'subiendo' | 'disponible';
}

/** Restricción alimentaria (Q-09). `strict`: no puede aparecer ni como traza. */
export interface DietaryRestriction {
  kind: 'allergy' | 'intolerance' | 'diet';
  label: string;
  strict: boolean;
}

/** Gusto recordado. `confirmed: false` = sugerencia de la app pendiente de aceptar. */
export interface Taste {
  label: string;
  sentiment: 'likes' | 'dislikes';
  confirmed: boolean;
}

/** Perfil de comensal (contracts/schemas/member-profile.json) con id y versión locales. */
export interface MemberProfile {
  id: string;
  accountId: string;
  restrictions: DietaryRestriction[];
  tastes: Taste[];
  consentAt: string | null;
  version: number;
}

/** Sugerencia de un miembro para una comida (contracts/schemas/meal-suggestion.json), con id y versión locales. */
export interface MealSuggestion {
  id: string;
  mealId: string;
  proposedBy: string;
  title: string;
  recipeId: string | null;
  /** Versión de la comida cuando se sugirió: si cambió, aceptar requiere revisión (AC-09). */
  basedOnVersion: number;
  status: 'pending' | 'accepted' | 'dismissed' | 'more_requested';
  reply: string | null;
  version: number;
}

/** Rutina (contracts/schemas/routine.json) con id y versión locales. */
export type Routine = RoutineRule & { id: string; version: number };
/** Relevo o intercambio de turnos (contracts/schemas/swap.json) con id y versión locales. */
export type Swap = SwapRule & { id: string; version: number };

export type Entity =
  | { type: 'member'; data: Member }
  | { type: 'task'; data: Task }
  | { type: 'calendarEvent'; data: CalendarEvent }
  | { type: 'recipe'; data: Recipe }
  | { type: 'meal'; data: Meal }
  | { type: 'shoppingItem'; data: ShoppingItem }
  | { type: 'attachment'; data: Attachment }
  | { type: 'memberProfile'; data: MemberProfile }
  | { type: 'mealSuggestion'; data: MealSuggestion }
  | { type: 'routine'; data: Routine }
  | { type: 'swap'; data: Swap };

export type EntityType = Entity['type'];

export interface Operation {
  operationId: string;
  scopeId: string;
  entityId: string;
  entityType: EntityType;
  action: 'create' | 'update' | 'delete' | 'markPurchased';
  baseVersion: number | null;
  dependsOn: string[];
  payload: unknown;
  createdAt: string;
}

export interface OpApplied {
  status: 'applied';
  version: number;
}

/** Estado del servidor en un conflicto (CON-02): versión y datos actuales. */
export interface ConflictCurrent {
  version: number;
  data: object;
}

export interface OpConflict {
  status: 'conflict';
  current: ConflictCurrent;
}

export type RejectionCode =
  | 'INVALID_OPERATION_REUSE'
  | 'ENTITY_NOT_FOUND'
  | 'NOT_FOUND'
  | 'VERSION_MISMATCH'
  | 'FORBIDDEN'
  | 'VALIDATION_FAILED';

export interface OpRejected {
  status: 'rejected';
  code: RejectionCode;
}

export interface OpWaitingDependency {
  status: 'waiting_dependency';
}

export type OpResult = OpApplied | OpConflict | OpRejected | OpWaitingDependency;
