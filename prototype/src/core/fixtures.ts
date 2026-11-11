import type {
  Member,
  Task,
  CalendarEvent,
  Recipe,
  Meal,
  ShoppingItem,
  Entity,
} from './model';

/** Miembros del hogar ficticio. */
export const members: Member[] = [
  { id: 'member-ana', name: 'Ana', initial: 'A', role: 'admin' },
  { id: 'member-leo', name: 'Leo', initial: 'L', role: 'adulto' },
  { id: 'member-nora', name: 'Nora', initial: 'N', role: 'menor' },
];

/** Tareas de la semana 9-15 nov 2026. */
export const tasks: Task[] = [
  // Lunes 9
  {
    id: 'task-lunes-1',
    title: 'Comprar pan',
    date: '2026-11-09',
    time: '09:00',
    durationMin: 30,
    assigneeId: 'member-leo',
    done: false,
    version: 1,
  },
  {
    id: 'task-lunes-2',
    title: 'Sacar la basura',
    date: '2026-11-09',
    durationMin: 10,
    assigneeId: 'member-nora',
    done: false,
    version: 1,
  },
  // Martes 10
  {
    id: 'task-martes-1',
    title: 'Barrer la cocina',
    date: '2026-11-10',
    time: '18:00',
    durationMin: 20,
    assigneeId: 'member-ana',
    done: false,
    version: 1,
  },
  {
    id: 'task-martes-2',
    title: 'Regar las plantas',
    date: '2026-11-10',
    durationMin: 15,
    assigneeId: 'member-leo',
    done: false,
    version: 1,
  },
  // Miércoles 11 (hoy)
  {
    id: 'task-miercoles-1',
    title: 'Limpiar el baño',
    date: '2026-11-11',
    time: '10:00',
    durationMin: 45,
    assigneeId: 'member-ana',
    done: false,
    version: 1,
  },
  {
    id: 'task-miercoles-2',
    title: 'Ordenar el escritorio',
    date: '2026-11-11',
    durationMin: 25,
    assigneeId: 'member-nora',
    done: false,
    version: 1,
  },
  // Jueves 12
  {
    id: 'task-jueves-1',
    title: 'Planchar la ropa',
    date: '2026-11-12',
    time: '17:00',
    durationMin: 60,
    assigneeId: 'member-ana',
    done: false,
    version: 1,
  },
  {
    id: 'task-jueves-2',
    title: 'Pasar la aspiradora',
    date: '2026-11-12',
    durationMin: 40,
    assigneeId: 'member-leo',
    done: false,
    version: 1,
  },
  // Viernes 13
  {
    id: 'task-viernes-1',
    title: 'Coser un botón',
    date: '2026-11-13',
    durationMin: 20,
    assigneeId: 'member-ana',
    done: false,
    version: 1,
  },
  {
    id: 'task-viernes-2',
    title: 'Limpiar las ventanas',
    date: '2026-11-13',
    time: '09:00',
    durationMin: 50,
    assigneeId: 'member-leo',
    done: false,
    version: 1,
  },
  // Sábado 14
  {
    id: 'task-sabado-1',
    title: 'Hacer la compra semanal',
    date: '2026-11-14',
    time: '10:00',
    durationMin: 90,
    assigneeId: 'member-ana',
    done: false,
    version: 1,
  },
  {
    id: 'task-sabado-2',
    title: 'Barrer el patio',
    date: '2026-11-14',
    durationMin: 30,
    assigneeId: 'member-leo',
    done: false,
    version: 1,
  },
  // Domingo 15
  {
    id: 'task-domingo-1',
    title: 'Preparar la comida del lunes',
    date: '2026-11-15',
    time: '12:00',
    durationMin: 60,
    assigneeId: 'member-ana',
    done: false,
    version: 1,
  },
  {
    id: 'task-domingo-2',
    title: 'Doblar la ropa limpia',
    date: '2026-11-15',
    durationMin: 25,
    assigneeId: 'member-nora',
    done: false,
    version: 1,
  },
];

/** Comidas de la semana. */
export const meals: Meal[] = [
  // Lunes 9
  {
    id: 'meal-lunes-comida',
    date: '2026-11-09',
    slot: 'comida',
    recipeId: 'recipe-gazpacho',
    title: 'Gazpacho andaluz',
    servings: 4,
    version: 1,
  },
  {
    id: 'meal-lunes-cena',
    date: '2026-11-09',
    slot: 'cena',
    recipeId: 'recipe-tortilla',
    title: 'Tortilla de patatas',
    servings: 3,
    version: 1,
  },
  // Martes 10
  {
    id: 'meal-martes-comida',
    date: '2026-11-10',
    slot: 'comida',
    recipeId: 'recipe-paella',
    title: 'Paella valenciana',
    servings: 6,
    version: 1,
  },
  {
    id: 'meal-martes-cena',
    date: '2026-11-10',
    slot: 'cena',
    recipeId: 'recipe-tortilla',
    title: 'Tortilla de patatas',
    servings: 3,
    version: 1,
  },
  // Miércoles 11
  {
    id: 'meal-miercoles-comida',
    date: '2026-11-11',
    slot: 'comida',
    recipeId: 'recipe-gazpacho',
    title: 'Gazpacho andaluz',
    servings: 4,
    version: 1,
  },
  {
    id: 'meal-miercoles-cena',
    date: '2026-11-11',
    slot: 'cena',
    recipeId: 'recipe-ensalada',
    title: 'Ensalada templada de legumbres',
    servings: 3,
    version: 1,
  },
  // Jueves 12
  {
    id: 'meal-jueves-comida',
    date: '2026-11-12',
    slot: 'comida',
    recipeId: 'recipe-paella',
    title: 'Paella valenciana',
    servings: 6,
    version: 1,
  },
  {
    id: 'meal-jueves-cena',
    date: '2026-11-12',
    slot: 'cena',
    recipeId: 'recipe-ensalada',
    title: 'Ensalada templada de legumbres',
    servings: 3,
    version: 1,
  },
];

/** Recetas ficticias. */
export const recipes: Recipe[] = [
  {
    id: 'recipe-gazpacho',
    name: 'Gazpacho andaluz',
    servings: 4,
    minutes: 30,
    ingredients: [
      { name: 'tomate', qty: 1, unit: 'kg' },
      { name: 'pepino', qty: 1, unit: 'unidad' },
      { name: 'pimiento verde', qty: 1, unit: 'unidad' },
      { name: 'ajo', qty: 2, unit: 'dientes' },
      { name: 'aceite de oliva', qty: 5, unit: 'cucharadas' },
      { name: 'vinagre', qty: 2, unit: 'cucharadas' },
      { name: 'sal', qty: 1, unit: 'pizca' },
      { name: 'pan duro', qty: 50, unit: 'g' },
    ],
    steps: [
      'Lavar y trocear todas las verduras.',
      'Remojar el pan en agua durante 5 minutos.',
      'Triturar todas las verduras con el pan escurrido.',
      'Añadir el aceite, vinagre y sal. Mezclar bien.',
      'Refrigerar al menos 2 horas antes de servir.',
    ],
    photoIds: [],
    version: 1,
  },
  {
    id: 'recipe-tortilla',
    name: 'Tortilla de patatas',
    servings: 3,
    minutes: 45,
    ingredients: [
      { name: 'patata', qty: 3, unit: 'unidad' },
      { name: 'huevo', qty: 4, unit: 'unidad' },
      { name: 'aceite de oliva', qty: 100, unit: 'ml' },
      { name: 'sal', qty: 1, unit: 'pizca' },
      { name: 'cebolla', qty: 1, unit: 'unidad' },
    ],
    steps: [
      'Pelar y cortar las patatas en rodajas finas.',
      'Freír las patatas en aceite caliente a fuego medio.',
      'Cortar la cebolla en rodajas finas y añadir a las patatas.',
      'Batir los huevos con sal en un bol grande.',
      'Escurrir las patatas y mezclar con el huevo.',
      'Cocinar en sartén con un poco de aceite, dar vuelta a mitad de cocción.',
    ],
    photoIds: [],
    version: 1,
  },
  {
    id: 'recipe-paella',
    name: 'Paella valenciana',
    servings: 6,
    minutes: 60,
    ingredients: [
      { name: 'arroz bomba', qty: 400, unit: 'g' },
      { name: 'pollo', qty: 1, unit: 'unidad' },
      { name: 'judía verde', qty: 200, unit: 'g' },
      { name: 'garrofón', qty: 100, unit: 'g' },
      { name: 'tomate rallado', qty: 2, unit: 'unidad' },
      { name: 'azafrán', qty: 1, unit: 'aforro' },
      { name: 'aceite de oliva', qty: 50, unit: 'ml' },
      { name: 'sal', qty: 1, unit: 'pizca' },
      { name: 'caldo de pollo', qty: 1, unit: 'litro' },
    ],
    steps: [
      'Calentar el aceite en la paellera y dorar el pollo troceado.',
      'Añadir las judías verdes y el garrofón, sofreír 5 minutos.',
      'Incorporar el tomate y cocinar hasta que oscurezca.',
      'Añadir el arroz y remover para que impregne bien.',
      'Verter el caldo caliente con el azafrán.',
      'Cocinar a fuego fuerte 7 minutos y luego suave 13 minutos.',
      'Dejar reposar 5 minutos antes de servir.',
    ],
    photoIds: [],
    version: 1,
  },
];

/** Artículos de la lista de compra. */
export const shoppingItems: ShoppingItem[] = [
  {
    id: 'shop-pan',
    name: 'Pan',
    qty: 1,
    unit: 'barra',
    purchased: false,
    source: 'menu',
    version: 1,
  },
  {
    id: 'shop-leche',
    name: 'Leche',
    qty: 2,
    unit: 'litros',
    purchased: false,
    source: 'menu',
    version: 1,
  },
  {
    id: 'shop-aceite',
    name: 'Aceite de oliva virgen extra',
    qty: 1,
    unit: 'botella',
    purchased: true,
    source: 'manual',
    version: 1,
  },
  {
    id: 'shop-huevos',
    name: 'Huevos',
    qty: 12,
    unit: 'unidad',
    purchased: false,
    source: 'menu',
    version: 1,
  },
  {
    id: 'shop-patatas',
    name: 'Patatas',
    qty: 2,
    unit: 'kg',
    purchased: false,
    source: 'menu',
    version: 1,
  },
  {
    id: 'shop-detergente',
    name: 'Detergente lavavajillas',
    qty: 1,
    unit: 'caja',
    purchased: false,
    source: 'manual',
    version: 1,
  },
];

/** Eventos de calendario de la semana. */
export const calendarEvents: CalendarEvent[] = [
  {
    id: 'event-cita-dentista',
    title: 'Cita dentista — Nora',
    date: '2026-11-11',
    start: '17:30',
    end: '18:15',
    audience: ['member-ana', 'member-leo'],
    version: 1,
  },
  {
    id: 'event-reunion-ana',
    title: 'Reunión equipo Ana',
    date: '2026-11-13',
    start: '16:00',
    end: '17:00',
    audience: ['member-ana'],
    version: 1,
  },
];

/** Todas las entidades del hogar. */
export function getAllEntities(): Entity[] {
  return [
    ...members.map((m) => ({ type: 'member' as const, data: m })),
    ...tasks.map((t) => ({ type: 'task' as const, data: t })),
    ...recipes.map((r) => ({ type: 'recipe' as const, data: r })),
    ...meals.map((m) => ({ type: 'meal' as const, data: m })),
    ...shoppingItems.map((s) => ({
      type: 'shoppingItem' as const,
      data: s,
    })),
    ...calendarEvents.map((e) => ({
      type: 'calendarEvent' as const,
      data: e,
    })),
  ];
}
