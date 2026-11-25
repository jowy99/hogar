import { test, expect, Page } from '@playwright/test'

test.describe.configure({ mode: 'parallel' })

const VIEWPORT_WIDTHS = [320, 375, 390, 768, 1024, 1440] as const
const HEIGHT = 800

async function waitForHeading(page: Page) {
  await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 15_000 })
}

interface OverflowReport {
  sw: number
  iw: number
  culprits: string[]
}

interface View {
  name: string
  open: (page: Page) => Promise<void>
}

const VIEWS: View[] = [
  ...['#hoy', '#tareas', '#chat', '#menu', '#compra', '#recetas', '#ajustes', '#ajustes/apariencia', '#ajustes/datos'].map(
    (hash) => ({ name: hash, open: async (page: Page) => { await page.goto('/' + hash) } })
  ),
  {
    name: 'detalle-receta',
    open: async (page: Page) => {
      await page.goto('/#recetas')
      await waitForHeading(page)
      await page.locator('.rcard-main').first().click()
    },
  },
  {
    name: 'rutinas',
    open: async (page: Page) => {
      await page.goto('/#tareas')
      await waitForHeading(page)
      await page.getByRole('button', { name: 'Rutinas' }).click()
    },
  },
]

test.describe('responsive', () => {
  for (const width of VIEWPORT_WIDTHS) {
    for (const view of VIEWS) {
      test(`${view.name} @ ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: HEIGHT })
        await view.open(page)
        await waitForHeading(page)

        // 1. Sin desbordamiento horizontal
        const overflow: OverflowReport = await page.evaluate(() => {
          const root = document.documentElement
          const sw = root.scrollWidth
          const iw = window.innerWidth
          const culprits: string[] = []
          const all = Array.from(document.querySelectorAll('*'))
          for (const el of all) {
            const rect = el.getBoundingClientRect()
            if (rect.right > iw + 1) {
              let insideScroll = false
              let p: Element | null = el.parentElement
              while (p) {
                const cs = window.getComputedStyle(p)
                if (cs.overflowX === 'auto' || cs.overflowX === 'scroll' || cs.overflowX === 'hidden') {
                  insideScroll = true
                  break
                }
                p = p.parentElement
              }
              if (!insideScroll) {
                culprits.push(
                  `${el.tagName}.${(el.getAttribute('class') ?? '').split(' ').join('.')}` +
                  ` (${Math.round(rect.right)}px)`
                )
              }
            }
          }
          return { sw, iw, culprits: culprits.slice(0, 5) }
        })
        expect(overflow.sw).toBeLessThanOrEqual(overflow.iw + 1)
        if (overflow.culprits.length > 0) {
          expect(overflow.culprits).toEqual([])
        }

        // 2. Objetivos táctiles (solo anchos <= 768)
        if (width <= 768) {
          const tinyViolations: string[] = await page.evaluate(() => {
            const candidates = Array.from(
              document.querySelectorAll('button, a[href], [role="button"], input[type="checkbox"], select')
            )
            const violations: string[] = []
            for (const el of candidates) {
              if (!(el instanceof HTMLElement)) continue
              if (el.offsetParent === null) continue
              if (el.closest('[inert], [aria-hidden="true"]')) continue
              const rect = el.getBoundingClientRect()
              if (rect.width <= 0 || rect.height <= 0) continue
              const w = Math.round(rect.width)
              const h = Math.round(rect.height)
              if (w >= 44 && h >= 44) continue

              // Checkbox/radio dentro de label: la etiqueta entera es el objetivo
              if ((el instanceof HTMLInputElement) &&
                  (el.type === 'checkbox' || el.type === 'radio')) {
                const label = el.closest('label')
                if (label) {
                  const labelRect = label.getBoundingClientRect()
                  if (labelRect.height >= 44) continue
                }
              }

              // Permitir 36px si el padre tiene clase `token` o el elemento tiene `tiny`
              const hasTinyClass = el.classList.contains('tiny')
              const parentHasToken = el.parentElement?.classList.contains('token')
              if (w >= 36 && h >= 36 && (hasTinyClass || parentHasToken)) continue

              const rawText = el.textContent?.trim() ?? ''
              const text = rawText.length > 20 ? rawText.slice(0, 20) + '…' : rawText
              const label = el.getAttribute('aria-label') ?? ''
              violations.push(`${el.tagName}.${(el.getAttribute('class') ?? '').split(' ').join('.')}` +
                ` text="${text}" aria-label="${label}" ${w}x${h}px`)
            }
            return violations.slice(0, 5)
          })
          expect(tinyViolations,
            `Objetivos táctiles pequeños (${tinyViolations.length} encontrados): ${tinyViolations.join('; ')}`
          ).toEqual([])
        }

        // 3. Texto cortado
        const cutText: string[] = await page.evaluate(() => {
          const elements = Array.from(
            document.querySelectorAll('h1, h2, h3, .mt, .t')
          )
          const result: string[] = []
          for (const el of elements) {
            // Texto solo para lectores de pantalla: mide 1 px a propósito.
            if (el.classList.contains('vh')) continue
            if (el.scrollWidth > el.clientWidth + 1) {
              const cs = window.getComputedStyle(el)
              if (cs.textOverflow !== 'ellipsis') {
                const rawText = el.textContent ?? ''
                const text = rawText.length > 40 ? rawText.slice(0, 40) + '…' : rawText
                result.push(`${el.tagName}.${(el.getAttribute('class') ?? '').split(' ').join('.')}` +
                  ` scroll=${el.scrollWidth} client=${el.clientWidth} text="${text}"`)
              }
            }
          }
          return result.slice(0, 5)
        })
        expect(cutText, `Texto cortado sin ellipsis (${cutText.length} encontrados): ${cutText.join('; ')}`)
          .toEqual([])

        // 4. Desborde dentro de contenedores
        const containerOverflow: OverflowReport = await page.evaluate(() => {
          const containers = Array.from(document.querySelectorAll('.stat, .rcard, .group, .meal4, .banner, .bactions'))
          const culprits: string[] = []
          for (const box of containers) {
            const boxRect = box.getBoundingClientRect()
            const boxStyle = window.getComputedStyle(box)
            // Ignorar contenedores con scroll
            if (boxStyle.overflowX === 'auto' || boxStyle.overflowX === 'scroll') continue

            const allDescendants = Array.from(box.querySelectorAll('*'))
            for (const child of allDescendants) {
              const childRect = child.getBoundingClientRect()
              // Solo hijos visibles
              if (childRect.width <= 0 || childRect.height <= 0) continue
              if (childRect.right <= 0 && childRect.left <= 0) continue

              const sw = childRect.right - boxRect.right
              const nw = boxRect.left - childRect.left
              if (sw > 1 || nw > 1) {
                // Verificar que no hay un ancestro con overflow auto/scroll dentro del contenedor
                let insideScroll = false
                let p: Element | null = child.parentElement
                while (p && p !== box) {
                  const cs = window.getComputedStyle(p)
                  if (cs.overflowX === 'auto' || cs.overflowX === 'scroll') {
                    insideScroll = true
                    break
                  }
                  p = p.parentElement
                }
                if (!insideScroll) {
                  const overflowPx = sw > 1 ? Math.round(sw) : Math.round(nw)
                  culprits.push(
                    `container: ${box.tagName}.${(box.getAttribute('class') ?? '').split(' ').join('.')}` +
                    ` child: ${child.tagName}.${(child.getAttribute('class') ?? '').split(' ').join('.')}` +
                    ` overflow: ${overflowPx}px`
                  )
                }
              }
            }
          }
          return { sw: 0, iw: 0, culprits: culprits.slice(0, 5) }
        })
        if (containerOverflow.culprits.length > 0) {
          expect(containerOverflow.culprits,
            `Desborde dentro de contenedores (${containerOverflow.culprits.length} encontrados): ${containerOverflow.culprits.join('; ')}`
          ).toEqual([])
        }
      })
    }
  }
})
