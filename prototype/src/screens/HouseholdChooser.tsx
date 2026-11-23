import { useMemo } from 'react'
import { AuthLayout } from './AuthScreen'
import { type EntryHousehold } from '../core/entry'
import './AuthScreen.css'

export function HouseholdChooser({ households, onPick, onAnother, onSignOut }: { households: EntryHousehold[]; onPick: (h: EntryHousehold) => void; onAnother: () => void; onSignOut: () => void }) {
  const roleLabel = useMemo(() => (h: EntryHousehold): string => {
    if (h.role === 'admin') return 'Administras este hogar'
    if (h.role === 'adult') return 'Persona adulta'
    return 'Menor'
  }, [])

  return (
    <AuthLayout tagline="Elige el hogar en el que quieres entrar.">
      <header className="ahead"><h1>¿En qué hogar entras?</h1></header>
      <ul className="hpick">
        {households.map((h) => (
          <li key={h.id}>
            <button tabIndex={0} type="button" className="hpick-b" onClick={() => onPick(h)}>
              <span className="home-av" aria-hidden="true">{h.name.charAt(0).toUpperCase()}</span>
              <span><b>{h.name}</b><small>{roleLabel(h)}</small></span>
            </button>
          </li>
        ))}
      </ul>
      <button tabIndex={0} type="button" className="abtn ghost" onClick={onAnother}>Crear o unirme a otro hogar</button>
      <p className="afoot"><button tabIndex={0} type="button" className="alink" onClick={onSignOut}>Cerrar sesión</button></p>
    </AuthLayout>
  )
}
