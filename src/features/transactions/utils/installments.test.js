import { describe, it, expect } from 'vitest'
import {
  splitInstallments,
  installmentPreview,
  parseInstallment,
  isValidInstallmentCount,
  toCents,
} from '@/features/transactions/utils/installments'

describe('splitInstallments', () => {
  it('puts the leftover cents on the first installment', () => {
    expect(splitInstallments(10000, 3)).toEqual([3334, 3333, 3333])
    expect(splitInstallments(20000, 3)).toEqual([6668, 6666, 6666])
  })

  it('splits evenly when there is no leftover', () => {
    expect(splitInstallments(45000, 10)).toEqual(Array(10).fill(4500))
  })

  it('returns null when the total is smaller than the count', () => {
    expect(splitInstallments(5, 10)).toBeNull()
  })

  it('handles a single cent in one installment', () => {
    expect(splitInstallments(1, 1)).toEqual([1])
  })

  it('always sums to the total with the first installment the largest', () => {
    const broken = []
    for (let total = 1; total <= 3000; total++) {
      for (let count = 1; count <= 12; count++) {
        const parts = splitInstallments(total, count)
        if (parts === null) continue
        const sum = parts.reduce((a, b) => a + b, 0)
        if (sum !== total || parts.length !== count || parts.some((p) => p > parts[0])) {
          broken.push(`${total}/${count}`)
        }
      }
    }
    expect(broken).toEqual([])
  })
})

describe('installmentPreview', () => {
  it('shows equal installments', () => {
    expect(installmentPreview(450000, 10)).toBe('10x de R$ 450,00')
  })

  it('shows the larger first installment', () => {
    expect(installmentPreview(10000, 3)).toBe('3x de R$ 33,33 (1ª de R$ 33,34)')
  })

  it('warns when the value is too small', () => {
    expect(installmentPreview(5, 10)).toBe('Valor pequeno demais para 10 parcelas')
  })

  it('is empty without a value', () => {
    expect(installmentPreview(0, 3)).toBe('')
  })
})

describe('parseInstallment', () => {
  it('parses "k/N"', () => {
    expect(parseInstallment('2/10')).toEqual({ current: 2, total: 10 })
  })

  it('returns null for missing or malformed values', () => {
    expect(parseInstallment(null)).toBeNull()
    expect(parseInstallment(undefined)).toBeNull()
    expect(parseInstallment('x')).toBeNull()
  })
})

describe('isValidInstallmentCount', () => {
  it('accepts integers from 2 to 96', () => {
    expect(isValidInstallmentCount('10')).toBe(true)
    expect(isValidInstallmentCount(2)).toBe(true)
    expect(isValidInstallmentCount(96)).toBe(true)
  })

  it('rejects empty, out of range and fractional counts', () => {
    expect(isValidInstallmentCount('')).toBe(false)
    expect(isValidInstallmentCount(1)).toBe(false)
    expect(isValidInstallmentCount(97)).toBe(false)
    expect(isValidInstallmentCount('2.5')).toBe(false)
  })
})

describe('toCents', () => {
  it('converts reais to integer cents', () => {
    expect(toCents(4500)).toBe(450000)
    expect(toCents(0.05)).toBe(5)
    expect(toCents(33.34)).toBe(3334)
  })

  it('treats empty or invalid as 0', () => {
    expect(toCents('')).toBe(0)
    expect(toCents('abc')).toBe(0)
  })
})
