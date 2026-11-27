import { describe, it, expect, vi, afterEach } from 'vitest'
import {
  toApiCurrency,
  fromApiCurrency,
  isNegativeCurrency,
  toApiDate,
  fromApiDate,
  todayIso,
} from '@/utils/formatters'

describe('toApiCurrency', () => {
  it('keeps the output transactions send today', () => {
    expect(toApiCurrency(0)).toBe('R$ 0,00')
    expect(toApiCurrency(null)).toBe('R$ 0,00')
    expect(toApiCurrency('abc')).toBe('R$ 0,00')
    expect(toApiCurrency(1234.5)).toBe('R$ 1.234,50')
    expect(toApiCurrency('221,50')).toBe('R$ 221,50')
    expect(toApiCurrency(1000000)).toBe('R$ 1.000.000,00')
  })

  it('puts the sign before R$ for negative values', () => {
    expect(toApiCurrency(-150)).toBe('-R$ 150,00')
    expect(toApiCurrency(-999999999999.99)).toBe('-R$ 999.999.999.999,99')
  })

  it('formats the maximum value', () => {
    expect(toApiCurrency(999999999999.99)).toBe('R$ 999.999.999.999,99')
  })
})

describe('fromApiCurrency', () => {
  it('parses positive values', () => {
    expect(fromApiCurrency('R$ 1.234,56')).toBe(1234.56)
    expect(fromApiCurrency('R$ 0,00')).toBe(0)
    expect(fromApiCurrency('R$ 999.999.999.999,99')).toBe(999999999999.99)
  })

  it('parses negatives with the sign on either side of R$', () => {
    expect(fromApiCurrency('R$ -150,00')).toBe(-150)
    expect(fromApiCurrency('-R$ 150,00')).toBe(-150)
  })

  it('keeps empty input as empty string (current transactions behavior)', () => {
    expect(fromApiCurrency('')).toBe('')
    expect(fromApiCurrency(null)).toBe('')
  })

  it('returns 0 for garbage', () => {
    expect(fromApiCurrency('R$ abc')).toBe(0)
  })
})

describe('isNegativeCurrency', () => {
  it('detects negative values', () => {
    expect(isNegativeCurrency('R$ -150,00')).toBe(true)
    expect(isNegativeCurrency('-R$ 150,00')).toBe(true)
  })

  it('is false for positive, zero and empty', () => {
    expect(isNegativeCurrency('R$ 2.350,00')).toBe(false)
    expect(isNegativeCurrency('R$ -0,00')).toBe(false)
    expect(isNegativeCurrency(null)).toBe(false)
  })
})

describe('dates', () => {
  afterEach(() => vi.useRealTimers())

  it('toApiDate converts ISO to BR', () => {
    expect(toApiDate('2025-11-13')).toBe('13/11/2025')
    expect(toApiDate('13/11/2025')).toBe('13/11/2025')
    expect(toApiDate('')).toBe('')
  })

  it('fromApiDate converts BR to ISO', () => {
    expect(fromApiDate('13/11/2025')).toBe('2025-11-13')
    expect(fromApiDate('')).toBe('')
    expect(fromApiDate('2025-11-13')).toBe('2025-11-13')
  })

  it('round-trips', () => {
    expect(fromApiDate(toApiDate('2026-01-05'))).toBe('2026-01-05')
  })

  it('todayIso uses the local date, not UTC', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 10, 27, 23, 30))
    expect(todayIso()).toBe('2026-11-27')
  })
})
