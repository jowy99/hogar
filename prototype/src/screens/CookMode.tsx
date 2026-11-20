import { useEffect, useRef, useState } from 'react'
import { IconButton, BottomActions } from '../ui'
import { stepTimers, formatClock, scaleQty } from '../core/cookTimers'
import { formatAmount } from '../core/amount'
import type { Recipe } from '../core/model'
import './CookMode.css'

export function CookMode({ recipe, servings, onClose }: { recipe: Recipe; servings: number; onClose: () => void }) {
  const [i, setI] = useState(0)
  const [timers, setTimers] = useState<{ id: string; label: string; endsAt: number }[]>([])
  const [, setTick] = useState(0)
  const lastFocused = useRef<HTMLElement | null>(null)

  // Foco al h2 al montar, liberar al desmontar
  useEffect(() => {
    lastFocused.current = document.activeElement as HTMLElement
    const h2 = document.getElementById('cook-t')
    if (h2) h2.focus()
    return () => {
      if (lastFocused.current) lastFocused.current.focus()
    }
  }, [])

  // Wake Lock
  useEffect(() => {
    if ('wakeLock' in navigator) {
      let cancelled = false
      let lock: WakeLockSentinel | null = null
      const request = async () => {
        if (cancelled) return
        try { lock = await navigator.wakeLock.request('screen'); if (cancelled) void lock.release() } catch {}
      }
      const onVisibility = () => {
        if (document.visibilityState === 'visible') request()
      }
      document.addEventListener('visibilitychange', onVisibility)
      request()
      return () => {
        cancelled = true
        document.removeEventListener('visibilitychange', onVisibility)
        lock?.release()
      }
    }
  }, [])

  // Interval para temporizadores: solo cuando hay timers activos
  useEffect(() => {
    if (timers.length === 0) return
    const id = setInterval(() => {
      setTick((n) => n + 1)
      setTimers((prev) => {
        const now = Date.now()
        let changed = false
        const next = prev.map((t) => {
          if (t.endsAt <= now && t.endsAt !== 0) {
            changed = true
            navigator.vibrate?.(400)
            return { ...t, endsAt: 0 }
          }
          return t
        })
        return changed ? next : prev
      })
    }, 1000)
    return () => clearInterval(id)
  }, [timers.length])

  const removeTimer = (id: string) => setTimers((prev) => prev.filter((t) => t.id !== id))

  const currentStep = recipe.steps[i]
  const stepIngredients = recipe.ingredients.filter((ing) =>
    currentStep.toLowerCase().includes(ing.name.toLowerCase())
  )

  // Teclado: flechas y Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        if (i < recipe.steps.length - 1) setI(i + 1)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        if (i > 0) setI(i - 1)
      } else if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [i, recipe.steps.length, onClose])

  return (
    <div className="cook" role="dialog" aria-modal="true" aria-labelledby="cook-t">
      {/* Cabecera */}
      <div className="cook-header">
        <IconButton icon="close" label="Salir del modo cocina" onClick={onClose} />
        <div>
          <h2 id="cook-t" tabIndex={-1}>{recipe.name}</h2>
          <p className="cook-paso">Paso {i + 1} de {recipe.steps.length}</p>
        </div>
      </div>

      {/* Temporizadores */}
      {timers.length > 0 && (
        <div className="cook-timers">
          {timers.map((t) => (
            <div key={t.id} className={`cook-timer ${t.endsAt === 0 ? 'done' : ''}`}>
              <span className="timer-label">{t.label}</span><span className="timer-clock">{t.endsAt === 0 ? '¡Listo!' : formatClock((t.endsAt - Date.now()) / 1000)}</span>
              <button type="button" aria-label={`Quitar temporizador ${t.label}`} onClick={() => removeTimer(t.id)}>Quitar</button>
            </div>
          ))}
        </div>
      )}

      {/* Tarjeta del paso actual */}
      <div className="cook-card">
        <p className="cook-step" aria-live="polite">{currentStep}</p>

        {/* Botones de temporizador del paso */}
        {stepTimers(currentStep).map((st, idx) => (
          <button key={`${i}-${idx}`} className="cook-timer-btn" type="button" onClick={() => {
            setTimers((prev) => [...prev, { id: crypto.randomUUID(), label: st.label, endsAt: Date.now() + st.minutes * 60000 }])
          }}>
            Iniciar temporizador ({st.label})
          </button>
        ))}

        {/* Ingredientes del paso */}
        {stepIngredients.length > 0 && (
          <div className="cook-ingredients">
            <h4>Ingredientes del paso</h4>
            <ul className="cook-ingredient-list">
              {stepIngredients.map((ing: { name: string; qty: number; unit: string }, idx: number) => (
                <li key={`${ing.name}-${idx}`} className="cook-ingredient">{formatAmount({ qty: scaleQty(ing.qty, recipe.servings, servings), unit: ing.unit })} {ing.name}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Navegación */}
      <BottomActions
        secondary={i > 0 ? { label: 'Anterior', onClick: () => setI(i - 1) } : undefined}
        primary={i < recipe.steps.length - 1 ? { label: 'Siguiente', onClick: () => setI(i + 1) } : { label: 'Terminar', onClick: onClose }}
      />
    </div>
  )
}
