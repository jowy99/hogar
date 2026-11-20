import { useState } from 'react'
import type { CalendarEvent, Task } from '../core/model'
import { EmptyState, GroupedSection, LargeTitleHeader, ListRow, MealCard, SegmentedControl, Avatar, HeaderButton, areaStyle, WeekNav } from '../ui'
import { addDays, dayLabel, longDate, TODAY } from '../state/dates'
import { useWeek } from '../state/week'
import { audienceMembers, deleteEvent, deleteTask, ME, photosOf, toggleTask, updateTask, useStore, visibleEvents, type AppState } from '../state/store'
import { describeAudience } from '../core/audience'
import { NewTaskSheet } from './NewTaskSheet'
import { EventSheet } from './EventSheet'
import { Icon } from '../ui'
import './HoyScreen.css'

type View = 'hoy' | 'semana'

/** Pantalla de referencia: el resto de pantallas siguen este mismo patrón. */
export function HoyScreen() {
  const s = useStore()
  const [view, setView] = useState<View>('hoy')
  const [sheet, setSheet] = useState(false)


  return (
    <>
      <LargeTitleHeader
        eyebrow={view === 'hoy' ? longDate(TODAY) : undefined}
        title={view === 'hoy' ? 'Hoy' : 'Semana'}
        actions={<>
          <HeaderButton label="Añadir" hidden={{ after: 'tarea' }} onClick={() => setSheet(true)} strong />
        </>}
      />
      <SegmentedControl label="Vista" value={view} onChange={setView} options={[{ value: 'hoy', label: 'Hoy' }, { value: 'semana', label: 'Semana' }]} />
      {view === 'hoy' ? <Today s={s} /> : <Week s={s} />}
      <NewTaskSheet open={sheet} onClose={() => setSheet(false)} defaultDate={TODAY} />
    </>
  )
}

/** `hideWho`: la lista ya está agrupada por persona y repetir su inicial en cada fila solo añade ruido. */
export function TaskRow({ task, s, hideWho }: { task: Task; s: AppState; hideWho?: boolean }) {
  const who = s.members.find((m) => m.id === task.assigneeId)
  const meta = [task.time, task.durationMin && `${task.durationMin} min`].filter(Boolean).join(' · ')
  const reassign = () => {
    const i = s.members.findIndex((m) => m.id === task.assigneeId)
    void updateTask(task, { assigneeId: s.members[(i + 1) % s.members.length].id })
  }
  return (
    <ListRow
      title={task.title}
      subtitle={meta || undefined}
      checked={task.done}
      onCheck={() => void toggleTask(task)}
      trailing={who && !hideWho && <Avatar initial={who.initial} name={who.name} />}
      swipeActions={[
        { label: task.done ? 'Reabrir' : 'Hecho', tone: 'ok', onSelect: () => void toggleTask(task) },
        { label: 'Borrar', tone: 'del', onSelect: () => void deleteTask(task) },
      ]}
      menuItems={[
        { label: 'Mover a mañana', icon: 'arrow', onSelect: () => void updateTask(task, { date: addDays(task.date, 1) }) },
        { label: 'Cambiar responsable', icon: 'person', onSelect: reassign },
        { label: 'Borrar', icon: 'trash', danger: true, onSelect: () => void deleteTask(task) },
      ]}
    />
  )
}

const byTime = (a: Task, b: Task) => (a.time ?? '99').localeCompare(b.time ?? '99')

function Today({ s }: { s: AppState }) {
  const dinner = s.meals.find((m) => m.date === TODAY && m.slot === 'cena')
  const recipe = dinner?.recipeId ? s.recipes.find((r) => r.id === dinner.recipeId) : undefined
  const photos = recipe ? photosOf(s, recipe.id) : []
  const photo = photos[photos.length - 1]
  const events = visibleEvents(s).filter((e) => e.date === TODAY)
  const tasks = s.tasks.filter((t) => t.date === TODAY).sort(byTime)

  const toBuy = s.shopping.filter((i) => !i.purchased)
  const [eventSheet, setEventSheet] = useState<{ event?: CalendarEvent } | null>(null)

  return (
    <div className="today-grid">
      <section className="gsec t-cena" style={areaStyle('menu')} aria-labelledby="h-cena">
        <h3 className="ghead" id="h-cena">Cena</h3>
        {dinner ? (
          <MealCard
            title={dinner.title}
            meta={[`${dinner.servings} raciones`, recipe && `${recipe.minutes} min`].filter(Boolean).join(' · ')}
            photoUrl={photo && s.photoUrls[photo.id]}
            art={recipe}
            pending={photo?.status === 'local'}
            onClick={() => { if (recipe) location.hash = `recetas/${recipe.id}` }}
          />
        ) : <EmptyState text="No hay cena planificada para hoy." />}
      </section>

      <section className="gsec t-compra" style={areaStyle('compra')} aria-labelledby="h-compra">
        <h3 className="ghead" id="h-compra">Falta comprar</h3>
        <div className="group">
          {toBuy.length > 0 ? (
            <ul className="t-pills" aria-label={`${toBuy.length} artículos por comprar`}>
              {toBuy.slice(0, 8).map((i) => <li key={i.id}>{i.name}</li>)}
              {toBuy.length > 8 && <li className="more">y {toBuy.length - 8} más</li>}
            </ul>
          ) : <p className="t-none">Nada pendiente.</p>}
          <ListRow title={<span className="accent-text">Ver la lista de la compra</span>} link onClick={() => { location.hash = 'compra' }} />
        </div>
      </section>

      <div className="t-main">
        {tasks.length > 0 ? (
          <GroupedSection header="Tareas de hoy" area="tareas">{tasks.map((t) => <TaskRow key={t.id} task={t} s={s} />)}</GroupedSection>
        ) : <section className="gsec" style={areaStyle('tareas')}><h3 className="ghead">Tareas de hoy</h3><EmptyState text="Nada pendiente para hoy." /></section>}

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
          <ListRow title={<span className="accent-text">Añadir evento</span>} onClick={() => setEventSheet({})} />
        </GroupedSection>
      </div>

      <EventSheet open={!!eventSheet} event={eventSheet?.event} defaultDate={TODAY} onClose={() => setEventSheet(null)} />
    </div>
  )
}

function Week({ s }: { s: AppState }) {
  const week = useWeek()
  return (
    <>
      <WeekNav />
      {week.dates.map((d) => {
        const events = visibleEvents(s).filter((e) => e.date === d).sort((a, b) => a.start.localeCompare(b.start))
        const meals = s.meals.filter((m) => m.date === d).sort((a, b) => (a.slot === b.slot ? 0 : a.slot === 'comida' ? -1 : 1))
        const tasks = s.tasks.filter((t) => t.date === d).sort(byTime)
        const isToday = d === TODAY
        return (
          <GroupedSection key={d} header={`${isToday ? 'Hoy, ' : ''}${dayLabel(d)}`} today={isToday}>
            {events.map((e) => (
              <ListRow key={e.id} title={e.title} subtitle={`${e.start} – ${e.end} · ${describeAudience(e.audience, e.ownerId, audienceMembers(s), ME)}`} leading={<span className="evbar" aria-hidden="true" />} />
            ))}
            {meals.map((m) => (
              <ListRow key={m.id} title={`${m.slot === 'cena' ? 'Cena' : 'Comida'} · ${m.title}`} leading={<span className="kic"><Icon name="fork" /></span>} link={!!m.recipeId} onClick={m.recipeId ? () => { location.hash = `recetas/${m.recipeId}@${m.date}` } : undefined} />
            ))}
            {tasks.map((t) => <TaskRow key={t.id} task={t} s={s} />)}
            {events.length + meals.length + tasks.length === 0 && <ListRow title="Día libre" subtitle="Sin eventos, tareas ni comidas" />}
          </GroupedSection>
        )
      })}
    </>
  )
}
