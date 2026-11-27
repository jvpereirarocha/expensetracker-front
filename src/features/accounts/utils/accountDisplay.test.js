import { describe, it, expect } from 'vitest'
import { accountDisplayName, accountSubtitle } from '@/features/accounts/utils/accountDisplay'

const itau = { bankId: 3, code: 341, name: 'ITAÚ UNIBANCO' }
const nubank = { bankId: 12, code: 260, name: 'NU PAGAMENTOS' }

describe('accountDisplay', () => {
  it('accountDisplayName uses the nickname when present', () => {
    expect(
      accountDisplayName({ bank: nubank, accountType: 'checking', nickname: 'Conta principal' }),
    ).toBe('Conta principal')
  })

  it('accountDisplayName falls back to bank · type when nickname is null or empty', () => {
    expect(accountDisplayName({ bank: itau, accountType: 'savings', nickname: null })).toBe(
      'ITAÚ UNIBANCO · Poupança',
    )
    expect(accountDisplayName({ bank: itau, accountType: 'savings', nickname: '' })).toBe(
      'ITAÚ UNIBANCO · Poupança',
    )
  })

  it('accountSubtitle shows bank name and type label', () => {
    expect(accountSubtitle({ bank: nubank, accountType: 'checking' })).toBe(
      'NU PAGAMENTOS · Conta corrente',
    )
    expect(accountSubtitle({ bank: nubank, accountType: 'salary' })).toBe(
      'NU PAGAMENTOS · Conta salário',
    )
  })
})
