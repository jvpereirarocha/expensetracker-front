import { describe, it, expect } from 'vitest'
import { cyclePhrase } from '@/features/cards/utils/cyclePhrase'

const today = new Date(2026, 10, 27)
const shortMonthNote = 'Em meses mais curtos, o dia vira o último dia do mês.'

describe('cyclePhrase', () => {
  it('closing 5 due 10 matches the spec example exactly', () => {
    expect(cyclePhrase(today, 5, 10)).toEqual([
      'Compra hoje (27/11) entra na fatura de dezembro/2026: fecha 05/12, vence 10/12.',
      'Compra em 06/12 já entra na fatura de janeiro/2027, que vence 10/01.',
    ])
  })

  it('adds the short-month note when a day is above 28', () => {
    expect(cyclePhrase(today, 31, 10)).toContain(shortMonthNote)
    expect(cyclePhrase(today, 5, 29)).toContain(shortMonthNote)
    expect(cyclePhrase(today, 28, 10)).not.toContain(shortMonthNote)
  })
})
