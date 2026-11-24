import { describe, expect, it } from 'vitest'
import { calendarLinks, reachable } from './calendarLinks'

describe('calendarLinks', () => {
  it('genera las tres direcciones correctas', () => {
    const links = calendarLinks('https://casa.ejemplo.es', '/calendar/abc.ics')
    expect(links.https).toBe('https://casa.ejemplo.es/calendar/abc.ics')
    expect(links.apple).toBe('webcal://casa.ejemplo.es/calendar/abc.ics')
    expect(links.google).toBe('https://calendar.google.com/calendar/r?cid=webcal%3A%2F%2Fcasa.ejemplo.es%2Fcalendar%2Fabc.ics')
  })

  it('una base con sufijo no concatena la ruta', () => {
    const links = calendarLinks('https://casa.ejemplo.es/api/', '/calendar/abc.ics')
    expect(links.https).toBe('https://casa.ejemplo.es/calendar/abc.ics')
  })
})

describe('reachable', () => {
  it('true para HTTPS público', () => {
    expect(reachable('https://casa.ejemplo.es/calendar/abc.ics')).toBe(true)
  })

  it('false para HTTP', () => {
    expect(reachable('http://casa.ejemplo.es/x')).toBe(false)
  })

  it('false para localhost', () => {
    expect(reachable('https://localhost/x')).toBe(false)
  })

  it('false para 127.0.0.1', () => {
    expect(reachable('http://127.0.0.1:8787/x')).toBe(false)
  })
})
