import { describe, it, expect } from 'vitest'
import { buildAccountPayload, toAccountForm } from '@/features/accounts/utils/accountPayload'

const form = (overrides = {}) => ({
  bankId: 12,
  accountType: 'checking',
  nickname: 'Conta principal',
  initialBalance: 2350,
  initialBalanceDate: '2026-11-27',
  ...overrides,
})

describe('buildAccountPayload', () => {
  it('creation with balance -150 sends initialBalance "-R$ 150,00"', () => {
    expect(buildAccountPayload(form({ initialBalance: -150 }), { isEditing: false })).toEqual({
      bankId: 12,
      accountType: 'checking',
      nickname: 'Conta principal',
      initialBalance: '-R$ 150,00',
      initialBalanceDate: '27/11/2026',
    })
  })

  it('creation with empty or blank nickname omits it', () => {
    for (const nickname of ['', '   ']) {
      const payload = buildAccountPayload(form({ nickname }), { isEditing: false })
      expect(payload).not.toHaveProperty('nickname')
    }
  })

  it('edition with cleared or blank nickname sends nickname null', () => {
    for (const nickname of ['', '   ']) {
      const payload = buildAccountPayload(form({ nickname }), { isEditing: true })
      expect(payload.nickname).toBeNull()
    }
  })

  it('trims the nickname', () => {
    expect(
      buildAccountPayload(form({ nickname: '  Reserva ' }), { isEditing: true }).nickname,
    ).toBe('Reserva')
  })

  it('empty date omits initialBalanceDate', () => {
    for (const isEditing of [false, true]) {
      const payload = buildAccountPayload(form({ initialBalanceDate: '' }), { isEditing })
      expect(payload).not.toHaveProperty('initialBalanceDate')
    }
  })

  it('edition never sends null in bankId, accountType or initialBalance', () => {
    const payload = buildAccountPayload(form({ nickname: '', initialBalance: 0 }), {
      isEditing: true,
    })
    expect(payload.bankId).toBe(12)
    expect(payload.accountType).toBe('checking')
    expect(payload.initialBalance).toBe('R$ 0,00')
  })
})

describe('toAccountForm', () => {
  it('converts the API account into form values', () => {
    const account = {
      accountId: 1,
      bank: { bankId: 3, code: 341, name: 'ITAÚ UNIBANCO' },
      accountType: 'savings',
      nickname: null,
      initialBalance: 'R$ -150,00',
      initialBalanceDate: '27/11/2026',
      currentBalance: 'R$ -150,00',
    }
    expect(toAccountForm(account)).toEqual({
      bankId: 3,
      accountType: 'savings',
      nickname: '',
      initialBalance: -150,
      initialBalanceDate: '2026-11-27',
    })
  })
})
