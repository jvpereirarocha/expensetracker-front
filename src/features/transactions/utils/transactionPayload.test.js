import { describe, it, expect } from 'vitest'
import {
  buildTransactionPayload,
  toTransactionForm,
  installmentNotice,
} from '@/features/transactions/utils/transactionPayload'

const form = (overrides = {}) => ({
  description: 'Aluguel',
  amount: 1500,
  typeOfTransaction: 'expense',
  category: 'Moradia',
  registrationDate: '2026-11-06',
  dueDate: '2026-11-10',
  status: 'already_paid',
  paymentMethod: null,
  accountId: null,
  cardId: null,
  isInstallment: false,
  installments: 2,
  ...overrides,
})

describe('buildTransactionPayload', () => {
  it('without payment method keeps the current body plus the new fields as null/1', () => {
    expect(buildTransactionPayload(form())).toEqual({
      description: 'Aluguel',
      amount: 'R$ 1.500,00',
      typeOfTransaction: 'expense',
      category: 'Moradia',
      registrationDate: '06/11/2026',
      dueDate: '10/11/2026',
      status: 'already_paid',
      paymentMethod: null,
      accountId: null,
      cardId: null,
      installments: 1,
    })
  })

  it('keeps the legacy defaults for status and empty due date', () => {
    const body = buildTransactionPayload(form({ status: '', dueDate: '' }))
    expect(body.status).toBe('NOT_PAID')
    expect(body.dueDate).toBe('')
  })

  it('pix sends the account and no card', () => {
    const body = buildTransactionPayload(form({ paymentMethod: 'pix', accountId: 3 }))
    expect(body).toMatchObject({ paymentMethod: 'pix', accountId: 3, cardId: null })
  })

  it('cash ignores a leftover card', () => {
    const body = buildTransactionPayload(form({ paymentMethod: 'cash', accountId: 3, cardId: 1 }))
    expect(body).toMatchObject({ paymentMethod: 'cash', accountId: 3, cardId: null })
  })

  it('credit card in 10x sends the card, installments and the invoice defaults', () => {
    const body = buildTransactionPayload(
      form({
        paymentMethod: 'credit_card',
        cardId: 1,
        accountId: 3,
        isInstallment: true,
        installments: '10',
      }),
    )
    expect(body).toMatchObject({
      paymentMethod: 'credit_card',
      accountId: null,
      cardId: 1,
      installments: 10,
      status: 'not_paid',
      dueDate: '',
    })
  })

  it('credit card without installments sends 1', () => {
    const body = buildTransactionPayload(
      form({ paymentMethod: 'credit_card', cardId: 1, isInstallment: false, installments: 10 }),
    )
    expect(body.installments).toBe(1)
  })

  it('switching from card in 10x to pix drops the card and the installments', () => {
    const body = buildTransactionPayload(
      form({
        paymentMethod: 'pix',
        accountId: 3,
        cardId: 1,
        isInstallment: true,
        installments: 10,
      }),
    )
    expect(body).toMatchObject({ accountId: 3, cardId: null, installments: 1 })
  })
})

describe('toTransactionForm', () => {
  const categoryName = (id) => (id === 4 ? 'Eletrônicos' : 'Desconhecida')

  it('opens an installment with the purchase total, date and count', () => {
    const data = {
      description: 'Notebook',
      amount: 'R$ 450,00',
      typeOfTransaction: 'expense',
      categoryId: 4,
      registrationDate: '06/01/2027',
      dueDate: '10/01/2027',
      status: 'not_paid',
      paymentMethod: 'credit_card',
      accountId: null,
      cardId: 1,
      installment: '2/10',
      purchaseAmount: 'R$ 4.500,00',
      purchaseDate: '06/11/2026',
    }
    expect(toTransactionForm(data, categoryName)).toMatchObject({
      description: 'Notebook',
      amount: 4500,
      category: 'Eletrônicos',
      registrationDate: '2026-11-06',
      paymentMethod: 'credit_card',
      cardId: 1,
      isInstallment: true,
      installments: 10,
    })
  })

  it('opens a legacy transaction without payment method', () => {
    const data = {
      description: 'Aluguel',
      amount: 'R$ 1.500,00',
      typeOfTransaction: 'expense',
      categoryId: 4,
      registrationDate: '06/11/2026',
      dueDate: '10/11/2026',
      status: 'already_paid',
    }
    expect(toTransactionForm(data, categoryName)).toEqual({
      description: 'Aluguel',
      amount: 1500,
      typeOfTransaction: 'expense',
      category: 'Eletrônicos',
      registrationDate: '2026-11-06',
      dueDate: '2026-11-10',
      status: 'already_paid',
      paymentMethod: null,
      accountId: null,
      cardId: null,
      isInstallment: false,
      installments: 2,
    })
  })
})

describe('installmentNotice', () => {
  it('describes the installment group', () => {
    expect(installmentNotice({ installment: '2/10' })).toBe(
      'Esta é a parcela 2 de 10. Alterar esta compra altera todas as 10 parcelas.',
    )
  })

  it('is empty for a regular transaction', () => {
    expect(installmentNotice({ installment: null })).toBe('')
  })
})
