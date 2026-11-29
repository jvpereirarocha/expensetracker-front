import { describe, it, expect } from 'vitest'
import { invoiceCycleFor, formatBrDate, formatDayMonth } from '@/features/cards/utils/invoiceCycle'

const d = (br) => {
  const [day, month, year] = br.split('/').map(Number)
  return new Date(year, month - 1, day)
}

// Casos obrigatórios da spec (mesmos do back, invoice_cycle_for)
const cases = [
  ['05/12/2026', 5, 10, '05/12/2026', '10/12/2026', 12, 2026],
  ['06/12/2026', 5, 10, '05/01/2027', '10/01/2027', 1, 2027],
  ['10/11/2026', 25, 5, '25/11/2026', '05/12/2026', 12, 2026],
  ['26/12/2026', 25, 5, '25/01/2027', '05/02/2027', 2, 2027],
  ['15/02/2026', 31, 10, '28/02/2026', '10/03/2026', 3, 2026],
  ['15/02/2028', 31, 10, '29/02/2028', '10/03/2028', 3, 2028],
  ['15/02/2026', 30, 31, '28/02/2026', '28/02/2026', 2, 2026],
  ['15/03/2026', 30, 31, '30/03/2026', '31/03/2026', 3, 2026],
]

describe('invoiceCycleFor', () => {
  it.each(cases)(
    'compra %s fecha %i vence %i → fecha %s, vence %s, ref %i/%i',
    (purchase, closingDay, dueDay, closing, due, refMonth, refYear) => {
      const cycle = invoiceCycleFor(d(purchase), closingDay, dueDay)
      expect(formatBrDate(cycle.closingDate)).toBe(closing)
      expect(formatBrDate(cycle.dueDate)).toBe(due)
      expect(cycle.referenceMonth).toBe(refMonth)
      expect(cycle.referenceYear).toBe(refYear)
    },
  )

  it('never maps two different closings to the same reference month (31×31, 2026–2028)', () => {
    const conflicts = []
    for (let closingDay = 1; closingDay <= 31; closingDay++) {
      for (let dueDay = 1; dueDay <= 31; dueDay++) {
        const closingByRef = new Map()
        for (let day = new Date(2026, 0, 1); day.getFullYear() <= 2028; ) {
          const cycle = invoiceCycleFor(day, closingDay, dueDay)
          const ref = cycle.referenceYear * 100 + cycle.referenceMonth
          const closing = cycle.closingDate.getTime()
          const seen = closingByRef.get(ref)
          if (seen !== undefined && seen !== closing) {
            conflicts.push(`closing ${closingDay} due ${dueDay}: ref ${ref} has two closings`)
          }
          closingByRef.set(ref, closing)
          day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1)
        }
      }
    }
    expect(conflicts).toEqual([])
  }, 30000)
})

describe('date formatting', () => {
  it('formats local dates', () => {
    expect(formatBrDate(new Date(2026, 0, 5))).toBe('05/01/2026')
    expect(formatDayMonth(new Date(2026, 11, 6))).toBe('06/12')
  })
})
