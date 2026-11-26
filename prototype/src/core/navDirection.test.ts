import { describe, expect, it } from 'vitest'
import { navDirection } from './navDirection'

describe('navDirection', () => {
  it('entra en un detalle de la misma sección', () => expect(navDirection('#recetas', '#recetas/r1')).toBe('push'))
  it('vuelve del detalle', () => expect(navDirection('#recetas/r1@2026-11-09', '#recetas')).toBe('pop'))
  it('de un detalle a otro de la misma sección', () => expect(navDirection('#recetas/r1', '#recetas/r2')).toBe('tab'))
  it('cambia de sección aunque venga de un detalle', () => expect(navDirection('#recetas/r1', '#menu')).toBe('tab'))
  it('sin almohadilla equivale a Hoy', () => expect(navDirection('', '#hoy')).toBe('none'))
  it('misma dirección', () => expect(navDirection('#compra', '#compra')).toBe('none'))
})
