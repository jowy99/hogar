import { useState, useRef, useCallback, useEffect } from 'react'
import type { CalendarEvent, Task } from '../core/model'
import { EmptyState, GroupedSection, LargeTitleHeader, ListRow, Plate, Product, SegmentedControl, Avatar, HeaderButton, areaStyle, WeekNav, useDragZone } from '../ui'
import { addDays, dayLabel, dueLabel, longDate, TODAY, WEEK } from '../state/dates'
import { useWeek } from '../state/week'
import { audienceMembers, deleteEvent, deleteTask, ME, photosOf, toggleTask, routineTurns, updateEvent, updateTask, useStore, visibleEvents, type AppState, type RoutineTurn } from '../state/store'
import { openRecipe } from '../state/recipeOrigin'
import { describeAudience } from '../core/audience'
import { NewTaskSheet } from './NewTaskSheet'
import { NoticesBanner } from './NoticesBanner'
import { TurnRow } from './TurnRow'
import { TurnSheet } from './TurnSheet'
import { EventSheet } from './EventSheet'
import { Icon } from '../ui'
import { cx } from '../ui/cx'
import { dishKind } from '../core/dishKind'
import { useLook } from '../state/look'
import { readSession } from '../state/auth'
import './HoyScreen.css'

type View = 'hoy' | 'semana'

/** Saludo según la hora, con el nombre de pila si hay sesión. */
function greeting(name?: string): string {
  const t = new Date().getHours()
  const hi = t < 6 || t >= 21 ? 'Buenas noches' : t < 14 ? 'Buenos días' : 'Buenas tardes'
  const first = name?.trim().split(/\s+/)[0]
  return first ? `${hi}, ${first}` : hi
}

/** Pantalla de referencia: el resto de pantallas siguen este mismo patrón. */
export function HoyScreen() {
  const s = useStore()
  const [view, setView] = useState<View>('hoy')
  const [sheet, setSheet] = useState(false)
  const [editing, setEditing] = useState<Task | undefined>()
  const [turn, setTurn] = useState<RoutineTurn | null>(null)
  const [day, setDay] = useState(TODAY)
  const look = useLook()
  const canEdit = s.members.find((m) => m.id === ME)?.role !== 'menor'
  const add = (d: string) => { setDay(d); setSheet(true) }

  const display = view === 'semana' ? undefined
    : look.skin === 'postal' ? greeting(readSession()?.name)
    : dayLabel(TODAY).split(' ')[0]

  return (
    <div className={cx('hoy', view === 'hoy' && 'is-today')}>
      <div className="hoy-head">
        <LargeTitleHeader
          eyebrow={view === 'hoy' ? longDate(TODAY) : undefined}
          title={view === 'hoy' ? 'Hoy' : 'Semana'}
          display={display}
          actions={canEdit && <HeaderButton label="Añadir" hidden={{ after: 'tarea' }} onClick={() => add(TODAY)} strong />}
        />
        <SegmentedControl label="Vista" value={view} onChange={setView} options={[{ value: 'hoy', label: 'Hoy' }, { value: 'semana', label: 'Semana' }]} />
      </div>
      <NoticesBanner />
      {view === 'hoy' ? <Today s={s} onEdit={canEdit ? setEditing : undefined} onTurn={canEdit ? setTurn : undefined} onAdd={canEdit ? () => add(TODAY) : undefined} /> : <Week s={s} onEdit={canEdit ? setEditing : undefined} onTurn={canEdit ? setTurn : undefined} onAdd={canEdit ? add : undefined} />}
      <TurnSheet turn={turn} onClose={() => setTurn(null)} />
      <NewTaskSheet open={sheet || !!editing} task={editing} onClose={() => { setSheet(false); setEditing(undefined) }} defaultDate={day} />
    </div>
  )
}

/** Sin `onEdit` (menores) la tarea solo se puede marcar como hecha.
 * `hideWho`: la lista ya está agrupada por persona y repetir su inicial en cada fila solo añade ruido. */
export function TaskRow({ task, s, hideWho, showDate, onEdit }: { task: Task; s: AppState; hideWho?: boolean; showDate?: boolean; onEdit?: (t: Task) => void }) {
  const who = s.members.find((m) => m.id === task.assigneeId)
  const meta = [showDate && dueLabel(task.date, task.done), task.time, task.durationMin && `${task.durationMin} min`].filter(Boolean).join(' · ')
  return (
    <ListRow
      title={task.title}
      subtitle={meta || undefined}
      checked={task.done}
      onCheck={() => void toggleTask(task)}
      trailing={who && !hideWho && <Avatar initial={who.initial} name={who.name} />}
      onClick={onEdit ? () => onEdit(task) : undefined}
      drag={onEdit ? `task:${task.id}` : undefined}
      swipeActions={[
        { label: task.done ? 'Reabrir' : 'Hecho', tone: 'ok', onSelect: () => void toggleTask(task) },
        ...(onEdit ? [{ label: 'Borrar', tone: 'del' as const, onSelect: () => void deleteTask(task) }] : []),
      ]}
      menuItems={onEdit ? [
        { label: 'Editar', icon: 'pencil', onSelect: () => onEdit(task) },
        { label: 'Mover a mañana', icon: 'arrow', onSelect: () => void updateTask(task, { date: addDays(task.date, 1) }) },
        ...s.members.filter((m) => m.id !== task.assigneeId).map((m) => ({ label: `Pasar a ${m.name}`, icon: 'person' as const, onSelect: () => void updateTask(task, { assigneeId: m.id }) })),
        { label: 'Borrar', icon: 'trash', danger: true, onSelect: () => void deleteTask(task) },
      ] : undefined}
    />
  )
}

const byTime = (a: Task, b: Task) => (a.time ?? '99').localeCompare(b.time ?? '99')

/** Una comida del día, o un acceso al menú si ese hueco está libre. */
function TodayMeal({ s, slot }: { s: AppState; slot: 'comida' | 'cena' }) {
  const label = slot === 'comida' ? 'Comida' : 'Cena'
  const meal = s.meals.find((m) => m.date === TODAY && m.slot === slot)
  const recipe = meal?.recipeId ? s.recipes.find((r) => r.id === meal.recipeId) : undefined
  const photo = recipe ? photosOf(s, recipe.id).at(-1) : undefined
  const photoUrl = photo && s.photoUrls[photo.id]
  const meta = meal && [`${meal.servings} raciones`, recipe && `${recipe.minutes} min`].filter(Boolean).join(' · ')
  return (
    <section className={cx('td-meal', 'td-tile', `td-${slot}`)} style={areaStyle(slot === 'cena' ? 'recetas' : 'menu')} aria-labelledby={`h-${slot}`}>
      <h3 className="td-h" id={`h-${slot}`}>{label}</h3>
      {meal ? (
        <button tabIndex={0} type="button" className="td-meal-b" disabled={!recipe} onClick={() => { if (recipe) openRecipe(recipe.id, 'hoy') }}>
          <span className="td-name">{meal.title}</span>
          <small>{meta}{photo?.status === 'local' && <span role="img" aria-label=", foto pendiente de enviar"><Icon name="cloud" className="tiny" /></span>}</small>
          <span className={cx('td-dish', photoUrl && 'photo-dish')}>{photoUrl ? <img src={photoUrl} alt="" /> : <Plate kind={dishKind(recipe ?? { name: meal.title, ingredients: [] })} />}</span>
        </button>
      ) : (
        <button tabIndex={0} type="button" className="td-meal-b td-free" onClick={() => { location.hash = 'menu' }}>
          <span className="td-name">Sin {label.toLowerCase()}</span><small>Elegir en el menú</small>
        </button>
      )}
    </section>
  )
}

/** Comidas y cenas de la semana, con su plato; los huecos llevan al menú. */
function WeekMeals({ s }: { s: AppState }) {
  const cell = (d: string, slot: 'comida' | 'cena') => {
    const meal = s.meals.find((m) => m.date === d && m.slot === slot)
    const recipe = meal?.recipeId ? s.recipes.find((r) => r.id === meal.recipeId) : undefined
    return (
      <button
        key={slot}
        tabIndex={0}
        type="button"
        className="wm-b"
        aria-label={`${dayLabel(d)}, ${slot}: ${meal?.title ?? 'sin elegir, abrir el menú'}`}
        onClick={() => { if (recipe) openRecipe(recipe.id, 'hoy', d); else location.hash = 'menu' }}
      >
        {meal
          ? <Plate kind={dishKind(recipe ?? { name: meal.title, ingredients: [] })} className="wm-img" />
          : <span className="wm-img wm-plus" aria-hidden="true"><Icon name="plus" /></span>}
        <span className="wm-txt" aria-hidden="true">
          <span className="wm-slot">{slot === 'comida' ? 'Comida' : 'Cena'}</span>
          <span className={cx('wm-n', !meal && 'wm-none')}>{meal?.title ?? 'Elegir'}</span>
        </span>
      </button>
    )
  }
  return (
    <section className="gsec td-week" data-area="menu" style={areaStyle('menu')} aria-labelledby="h-semana">
      <h3 className="ghead" id="h-semana">Menú de esta semana</h3>
      <div className="group">
        <ul className="wm">
          {WEEK.map((d) => (
            <li key={d} className={cx('wm-day', d === TODAY && 'on')}>
              <span className="wm-date">
                <span className="vh">{dayLabel(d)}</span>
                <span className="wm-l" aria-hidden="true">{dayLabel(d).replace(/^Hoy, /, '').slice(0, 1).toUpperCase()}</span>
                <span className="wm-d" aria-hidden="true">{Number(d.slice(8))}</span>
              </span>
              {cell(d, 'comida')}
              {cell(d, 'cena')}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/** Avance de mañana: solo aparece si hay algo. */
function Tomorrow({ s, onEdit, onTurn }: { s: AppState; onEdit?: (t: Task) => void; onTurn?: (t: RoutineTurn) => void }) {
  const d = addDays(TODAY, 1)
  const meals = s.meals.filter((m) => m.date === d).sort((a, b) => (a.slot === b.slot ? 0 : a.slot === 'comida' ? -1 : 1))
  const events = visibleEvents(s).filter((e) => e.date === d).sort((a, b) => a.start.localeCompare(b.start))
  const tasks = s.tasks.filter((t) => t.date === d && !t.done).sort(byTime)
  const turns = routineTurns(s, d, d)
  if (meals.length + events.length + tasks.length + turns.length === 0) return null
  return (
    <div className="td-next">
      <GroupedSection header={`Mañana, ${dayLabel(d).toLowerCase()}`} area="hoy">
        {events.map((e) => <ListRow key={e.id} title={e.title} subtitle={`${e.start} – ${e.end}`} leading={<span className="evbar" aria-hidden="true" />} />)}
        {meals.map((m) => <ListRow key={m.id} title={m.title} subtitle={m.slot === 'cena' ? 'Cena' : 'Comida'} leading={<span className="kic"><Icon name="fork" /></span>} link={!!m.recipeId} onClick={m.recipeId ? () => openRecipe(m.recipeId!, 'hoy', m.date) : undefined} />)}
        {tasks.slice(0, 4).map((t) => <TaskRow key={t.id} task={t} s={s} onEdit={onEdit} />)}
        {turns.map((t) => <TurnRow key={t.occurrence.occurrenceId} turn={t} s={s} onEdit={onTurn} />)}
        {tasks.length > 4 && <ListRow title={<span className="accent-text">Ver {tasks.length - 4} tareas más</span>} link onClick={() => { location.hash = 'tareas' }} />}
      </GroupedSection>
    </div>
  )
}

function Today({ s, onEdit, onTurn, onAdd }: { s: AppState; onEdit?: (t: Task) => void; onTurn?: (t: RoutineTurn) => void; onAdd?: () => void }) {
  const turns = routineTurns(s, TODAY, TODAY)
  const events = visibleEvents(s).filter((e) => e.date === TODAY)
  const tasks = s.tasks.filter((t) => t.date === TODAY && !t.routineRef).sort(byTime)

  const toBuy = s.shopping.filter((i) => !i.purchased)
  const [eventSheet, setEventSheet] = useState<{ event?: CalendarEvent } | null>(null)

  return (
    <div className="td-grid">
      <div className="td-meals"><TodayMeal s={s} slot="comida" /><TodayMeal s={s} slot="cena" /></div>

      <div className="td-rest">
      <div className="td-tasks">
        {tasks.length + turns.length > 0 ? (
          <GroupedSection header="Tareas de hoy" area="tareas">
            {onAdd && <button type="button" tabIndex={0} className="ask-add" onClick={onAdd}><i aria-hidden="true"><Icon name="plus" /></i>Añadir tarea</button>}
            {tasks.map((t) => <TaskRow key={t.id} task={t} s={s} onEdit={onEdit} />)}
            {turns.map((t) => <TurnRow key={t.occurrence.occurrenceId} turn={t} s={s} onEdit={onTurn} />)}
          </GroupedSection>
        ) : <section className="gsec" data-area="tareas" style={areaStyle('tareas')}><h3 className="ghead">Tareas de hoy</h3>{onAdd && <div className="group"><button type="button" tabIndex={0} className="ask-add" onClick={onAdd}><i aria-hidden="true"><Icon name="plus" /></i>Añadir tarea</button></div>}<EmptyState text="Nada pendiente para hoy." /></section>}
        <GroupedSection header="Agenda" area="agenda">
          {events.map((e) => {
            const canEdit = e.ownerId === ME
            return (
              <ListRow
                key={e.id}
                title={e.title}
                subtitle={`${e.start} – ${e.end} · ${describeAudience(e.audience, e.ownerId, audienceMembers(s), ME)}`}
                leading={<span className="evbar" aria-hidden="true" />}
                onClick={canEdit ? () => setEventSheet({ event: e }) : undefined}
                menuItems={canEdit ? [
                  { label: 'Editar evento', icon: 'pencil', onSelect: () => setEventSheet({ event: e }) },
                  { label: 'Borrar evento', icon: 'trash', danger: true, onSelect: () => void deleteEvent(e) },
                ] : undefined}
              />
            )
          })}
          {events.length === 0 && !onEdit && <ListRow title="Sin eventos hoy" />}
          {onEdit && <ListRow title={<span className="accent-text">Añadir evento</span>} onClick={() => setEventSheet({})} />}
        </GroupedSection>
      </div>

      <section className="gsec td-buy" data-area="compra" style={areaStyle('compra')} aria-labelledby="h-compra">
        <h3 className="ghead" id="h-compra">Falta comprar</h3>
        <div className="group">
          {toBuy.length > 0 ? (
            <ul className="t-pills" aria-label={`${toBuy.length} artículos por comprar`}>
              {toBuy.slice(0, 8).map((i) => <li key={i.id}><Product name={i.name} />{i.name}</li>)}
              {toBuy.length > 8 && <li className="more">y {toBuy.length - 8} más</li>}
            </ul>
          ) : <p className="t-none">Nada pendiente.</p>}
          <ListRow title={<span className="accent-text">Ver la lista de la compra</span>} link onClick={() => { location.hash = 'compra' }} />
        </div>
      </section>

      <WeekMeals s={s} />
      <Tomorrow s={s} onEdit={onEdit} onTurn={onTurn} />
      </div>
      <EventSheet open={!!eventSheet} event={eventSheet?.event} defaultDate={TODAY} onClose={() => setEventSheet(null)} />
    </div>
  )
}

function Week({ s, onEdit, onTurn, onAdd }: { s: AppState; onEdit?: (t: Task) => void; onTurn?: (t: RoutineTurn) => void; onAdd?: (d: string) => void }) {
  const week = useWeek()
  const start = week.dates.includes(TODAY) ? TODAY : week.dates[0]
  const [picked, setPicked] = useState(start)
  const [showPast, setShowPast] = useState(false)
  useEffect(() => { setPicked(start); setShowPast(false) }, [start])
  const zone = useDragZone<HTMLDivElement>(({ type, id, target }) => {
    if (type === 'task') {
      const t = s.tasks.find((x) => x.id === id)
      if (t && t.date !== target) void updateTask(t, { date: target })
    } else if (type === 'event') {
      const ev = visibleEvents(s).find((e) => e.id === id)
      if (ev && ev.ownerId === ME && ev.date !== target) void updateEvent(ev, { date: target })
    }
  })
  const dayRefs = useRef<Map<string, HTMLDivElement | null>>(new Map())

  const scrollToDay = useCallback((d: string) => {
    const el = dayRefs.current.get(d)
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])

  return (
    <div ref={zone}>
      <WeekNav />
      <div className="wk-bar">
        {week.dates.map((d) => {
          const meals = s.meals.filter((m) => m.date === d)
          const events = visibleEvents(s).filter((e) => e.date === d)
          const tasks = s.tasks.filter((t) => t.date === d && !t.routineRef)
          const turns = routineTurns(s, d, d)
          const hasContent = meals.length + events.length + tasks.length + turns.length > 0
          return (
            <button
              key={d}
              type="button"
              className={cx('wk-pick', d === TODAY && 'today', d === picked && 'on')}
              onClick={() => { setPicked(d); requestAnimationFrame(() => scrollToDay(d)) }}
              aria-pressed={d === picked}
              aria-label={`${dayLabel(d)}${hasContent ? ', tiene contenido' : ', día libre'}`}
            >
              <span className="wk-pick-letter">{dayLabel(d).charAt(0)}</span>
              <span className="wk-pick-number">{Number(d.slice(8))}</span>
              {hasContent && <span className="wk-pick-dot" />}
            </button>
          )
        })}
      </div>
      {picked > week.dates[0] && !showPast && (
        <button type="button" tabIndex={0} className="wk-more" onClick={() => setShowPast(true)}>Ver los días anteriores</button>
      )}
      <div className="wk-cols">
        {week.dates.map((d) => {
          const events = visibleEvents(s).filter((e) => e.date === d).sort((a, b) => a.start.localeCompare(b.start))
          const meals = s.meals.filter((m) => m.date === d).sort((a, b) => (a.slot === b.slot ? 0 : a.slot === 'comida' ? -1 : 1))
          const tasks = s.tasks.filter((t) => t.date === d && !t.routineRef).sort(byTime)
          const turns = routineTurns(s, d, d)
          const isToday = d === TODAY
          const mealCount = meals.length
          const taskCount = tasks.length + turns.length
          const summary = [mealCount && `${mealCount} ${mealCount === 1 ? 'comida' : 'comidas'}`, taskCount && `${taskCount} ${taskCount === 1 ? 'tarea' : 'tareas'}`].filter(Boolean).join(', ')

          return (
            <div
              key={d}
              ref={(el) => { dayRefs.current.set(d, el) }}
              className={cx('wk-col', isToday && 'today', d < picked && !showPast && 'past')}
              data-drop={d}
              data-accept="task event"
            >
              <header className="wk-col-head">
                <span className="wk-col-day">{dayLabel(d)}</span>
                {summary && <span className="wk-col-summary">{summary}</span>}
                {onAdd && <button type="button" tabIndex={0} className="wk-add" aria-label={`Añadir tarea, ${dayLabel(d)}`} onClick={() => onAdd(d)}><Icon name="plus" /></button>}
              </header>

              {meals.length > 0 && (
                <div className="wk-meals">
                  {(['comida', 'cena'] as const).map((slot) => {
                    const meal = meals.find((m) => m.slot === slot)
                    const recipe = meal?.recipeId ? s.recipes.find((r) => r.id === meal.recipeId) : undefined
                    return (
                      <button
                        key={slot}
                        type="button"
                        className="wk-plate"
                        disabled={!recipe}
                        onClick={() => { if (recipe) openRecipe(recipe.id!, 'hoy', d) }}
                        aria-label={`${dayLabel(d)}, ${slot}: ${meal?.title ?? 'sin elegir'}`}
                      >
                        {recipe ? (
                          <>
                            <Plate kind={dishKind(recipe)} />
                            <span className="wk-plate-name">{meal!.title}</span>
                          </>
                        ) : (
                          <>
                            <Plate kind="ensalada" />
                            <span className="wk-plate-name">Sin {slot}</span>
                          </>
                        )}
                      </button>
                    )
                  })}
                </div>
              )}

              {meals.length === 0 && events.length + tasks.length + turns.length > 0 && (
                <p className="wk-nomeals">Sin comidas</p>
              )}

              {(events.length + tasks.length + turns.length > 0) && (
                <div className="wk-items">
                  {events.length > 0 && (
                    <div className="wk-events">
                      {events.map((e) => (
                        <ListRow key={e.id} title={e.title} subtitle={`${e.start} – ${e.end} · ${describeAudience(e.audience, e.ownerId, audienceMembers(s), ME)}`} leading={<span className="evbar" aria-hidden="true" />} drag={e.ownerId === ME ? `event:${e.id}` : undefined} />
                      ))}
                    </div>
                  )}

                  {tasks.length > 0 && (
                    <div className="wk-tasks">
                      {tasks.map((t) => <TaskRow key={t.id} task={t} s={s} onEdit={onEdit} />)}
                    </div>
                  )}

                  {turns.length > 0 && (
                    <div className="wk-turns">
                      {turns.map((t) => <TurnRow key={t.occurrence.occurrenceId} turn={t} s={s} onEdit={onTurn} />)}
                    </div>
                  )}
                </div>
              )}

              {events.length + meals.length + tasks.length + turns.length === 0 && (
                <div className="wk-empty">Día libre</div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
