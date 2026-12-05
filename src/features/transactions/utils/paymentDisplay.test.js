import { describe, it, expect } from 'vitest'
import { paymentLabel } from '@/features/transactions/utils/paymentDisplay'

const cards = { 1: 'Nubank' }

describe('paymentLabel', () => {
  it('shows a dash without payment method', () => {
    expect(paymentLabel({ paymentMethod: null }, cards)).toBe('—')
    expect(paymentLabel({}, cards)).toBe('—')
  })

  it('shows the method label for cash and pix', () => {
    expect(paymentLabel({ paymentMethod: 'pix', accountId: 3 }, cards)).toBe('Pix')
    expect(paymentLabel({ paymentMethod: 'cash', accountId: 3 }, cards)).toBe('Dinheiro')
  })

  it('shows the card name and the installment', () => {
    const tx = { paymentMethod: 'credit_card', cardId: 1, installment: '2/10' }
    expect(paymentLabel(tx, cards)).toBe('Nubank 2/10')
  })

  it('shows only the card name without installment', () => {
    expect(
      paymentLabel({ paymentMethod: 'credit_card', cardId: 1, installment: null }, cards),
    ).toBe('Nubank')
  })

  it('falls back to "Cartão de crédito" when the card is unknown', () => {
    expect(paymentLabel({ paymentMethod: 'credit_card', cardId: 9 }, cards)).toBe(
      'Cartão de crédito',
    )
  })
})
