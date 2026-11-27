import { describe, it, expect } from 'vitest'
import { cardDisplayName, cardSchedule, monthName } from '@/features/cards/utils/cardDisplay'

describe('cardDisplay', () => {
  it('cardDisplayName shows the last four digits when present', () => {
    expect(cardDisplayName({ name: 'Nubank', lastFourDigits: '1234' })).toBe('Nubank •••• 1234')
    expect(cardDisplayName({ name: 'Nubank', lastFourDigits: null })).toBe('Nubank')
  })

  it('cardSchedule shows closing and due days', () => {
    expect(cardSchedule({ closingDay: 5, dueDay: 10 })).toBe('Fecha dia 5 · vence dia 10')
  })

  it('monthName returns the Portuguese month', () => {
    expect(monthName(1)).toBe('janeiro')
    expect(monthName(3)).toBe('março')
    expect(monthName(12)).toBe('dezembro')
  })
})
