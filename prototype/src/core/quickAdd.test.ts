import { expect, it } from 'vitest'
import { parseItem } from './quickAdd'

it.each([
  ['pan', { name: 'Pan', qty: 1, unit: 'ud' }],
  ['2 kg de patatas', { name: 'Patatas', qty: 2, unit: 'kg' }],
  ['1,5 l leche', { name: 'Leche', qty: 1.5, unit: 'l' }],
  ['3 tomates', { name: 'Tomates', qty: 3, unit: 'ud' }],
  ['2 latas de atún', { name: 'Latas de atún', qty: 2, unit: 'ud' }],
  ['leche x3', { name: 'Leche', qty: 3, unit: 'ud' }],
  ['  aceite   de oliva ', { name: 'Aceite de oliva', qty: 1, unit: 'ud' }],
  ['0 huevos', { name: '0 huevos', qty: 1, unit: 'ud' }],
])('%s', (text, out) => expect(parseItem(text)).toEqual(out))
it('vacío no añade nada', () => expect(parseItem('   ')).toBeNull())
