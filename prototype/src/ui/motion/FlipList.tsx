import { useRef, type ReactNode } from 'react'
import { useFlip } from './useFlip'

/** Contenedor cuyos hijos se recolocan con movimiento (ver useFlip). */
export function FlipList({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useFlip(ref)
  return <div ref={ref} className={className}>{children}</div>
}
