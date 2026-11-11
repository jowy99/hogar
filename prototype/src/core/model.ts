/** Tipos de dominio del organizador del hogar. */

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
  version: number;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  start: string;
  end: string;
  audience: string[];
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
}

export interface Meal {
  id: string;
  date: string;
  slot: 'comida' | 'cena';
  recipeId?: string;
  title: string;
  servings: number;
  version: number;
}

export interface ShoppingItem {
  id: string;
  name: string;
  qty: number;
  unit: string;
  purchased: boolean;
  source: 'manual' | 'menu';
  version: number;
}

export interface Attachment {
  id: string;
  recipeId: string;
  mime: string;
  size: number;
  status: 'local' | 'subiendo' | 'disponible';
}

export type Entity =
  | { type: 'member'; data: Member }
  | { type: 'task'; data: Task }
  | { type: 'calendarEvent'; data: CalendarEvent }
  | { type: 'recipe'; data: Recipe }
  | { type: 'meal'; data: Meal }
  | { type: 'shoppingItem'; data: ShoppingItem }
  | { type: 'attachment'; data: Attachment };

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
  kind: 'applied';
  version: number;
}

export interface OpConflict {
  kind: 'conflict';
  current: Entity;
}

export type RejectionCode =
  | 'INVALID_OPERATION_REUSE'
  | 'MISSING_DEPENDENCY'
  | 'ENTITY_NOT_FOUND'
  | 'VERSION_MISMATCH'
  | 'FORBIDDEN';

export interface OpRejected {
  kind: 'rejected';
  code: RejectionCode;
}

export interface OpWaitingDependency {
  kind: 'waiting_dependency';
}

export type OpResult = OpApplied | OpConflict | OpRejected | OpWaitingDependency;
