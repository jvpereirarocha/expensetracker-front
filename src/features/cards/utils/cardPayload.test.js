import { describe, it, expect } from 'vitest'
import {
  buildCardPayload,
  toCardForm,
  validateCardForm,
  isValidDay,
} from '@/features/cards/utils/cardPayload'

const form = (overrides = {}) => ({
  accountId: 2,
  name: 'Nubank',
  lastFourDigits: '1234',
  closingDay: 5,
  dueDay: 10,
  creditLimit: 5000,
  ...overrides,
})

describe('buildCardPayload', () => {
  it('creation sends every filled field with the limit in BRL', () => {
    expect(buildCardPayload(form(), { isEditing: false })).toEqual({
      accountId: 2,
      name: 'Nubank',
      lastFourDigits: '1234',
      closingDay: 5,
      dueDay: 10,
      creditLimit: 'R$ 5.000,00',
    })
  })

  it('creation omits empty digits and empty/zero limit', () => {
    for (const creditLimit of [0, null, '']) {
      const payload = buildCardPayload(form({ lastFourDigits: '  ', creditLimit }), {
        isEditing: false,
      })
      expect(payload).not.toHaveProperty('lastFourDigits')
      expect(payload).not.toHaveProperty('creditLimit')
    }
  })

  it('edition sends null for cleared digits and limit', () => {
    const payload = buildCardPayload(form({ lastFourDigits: '', creditLimit: 0 }), {
      isEditing: true,
    })
    expect(payload.lastFourDigits).toBeNull()
    expect(payload.creditLimit).toBeNull()
  })

  it('trims name and digits and converts days to numbers', () => {
    const payload = buildCardPayload(
      form({ name: '  Nubank  ', lastFourDigits: ' 1234 ', closingDay: '5', dueDay: '31' }),
      { isEditing: false },
    )
    expect(payload.name).toBe('Nubank')
    expect(payload.lastFourDigits).toBe('1234')
    expect(payload.closingDay).toBe(5)
    expect(payload.dueDay).toBe(31)
  })

  it('edition with an untouched limit sends the same BRL value', () => {
    const card = {
      cardId: 1,
      accountId: 2,
      name: 'Nubank',
      lastFourDigits: null,
      closingDay: 5,
      dueDay: 10,
      creditLimit: 'R$ 5.000,00',
    }
    const payload = buildCardPayload(toCardForm(card), { isEditing: true })
    expect(payload.creditLimit).toBe('R$ 5.000,00')
    expect(payload.lastFourDigits).toBeNull()
  })
})

describe('toCardForm', () => {
  it('converts the API card into form values', () => {
    expect(
      toCardForm({
        cardId: 1,
        accountId: 2,
        name: 'Nubank',
        lastFourDigits: null,
        closingDay: 5,
        dueDay: 10,
        creditLimit: null,
      }),
    ).toEqual({
      accountId: 2,
      name: 'Nubank',
      lastFourDigits: '',
      closingDay: 5,
      dueDay: 10,
      creditLimit: 0,
    })
  })
})

describe('validateCardForm', () => {
  it('accepts a valid form', () => {
    expect(validateCardForm(form())).toEqual({})
    expect(validateCardForm(form({ lastFourDigits: '', closingDay: '5', dueDay: 31 }))).toEqual({})
    expect(validateCardForm(form({ lastFourDigits: ' 1234 ' }))).toEqual({})
  })

  it('requires an account and a non-blank name up to 60 chars', () => {
    expect(validateCardForm(form({ accountId: null })).accountId).toBe('Escolha a conta')
    expect(validateCardForm(form({ name: '   ' })).name).toBe('Informe o nome')
    expect(validateCardForm(form({ name: 'x'.repeat(61) })).name).toBe('Máximo de 60 caracteres')
  })

  it('rejects digits that are not exactly 4 numbers', () => {
    for (const lastFourDigits of ['123', '12a4', '12345']) {
      expect(validateCardForm(form({ lastFourDigits })).lastFourDigits).toBe(
        'Informe só os 4 últimos dígitos',
      )
    }
  })

  it('rejects days outside 1–31 or not integers', () => {
    for (const day of ['', 0, 32, 5.5, '5.5', 'abc', null]) {
      expect(isValidDay(day)).toBe(false)
      expect(validateCardForm(form({ closingDay: day })).closingDay).toBe(
        'Informe um dia entre 1 e 31',
      )
      expect(validateCardForm(form({ dueDay: day })).dueDay).toBe('Informe um dia entre 1 e 31')
    }
    expect(isValidDay('5')).toBe(true)
    expect(isValidDay(31)).toBe(true)
  })
})
