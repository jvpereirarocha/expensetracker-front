import { describe, it, expect } from 'vitest'
import {
  invoiceYears,
  pickInvoiceInYear,
  initialSelection,
  neighbors,
} from '@/features/cards/utils/invoiceSelection'

const inv = (invoiceId, referenceYear, referenceMonth, status) => ({
  invoiceId,
  referenceYear,
  referenceMonth,
  status,
})
// Ordem do back: mais recente primeiro
const all = [
  inv(5, 2027, 2, 'open'),
  inv(4, 2027, 1, 'open'),
  inv(3, 2026, 12, 'closed'),
  inv(2, 2026, 11, 'paid'),
  inv(1, 2025, 12, 'paid'),
]

describe('invoiceSelection', () => {
  it('invoiceYears lists distinct years, most recent first', () => {
    expect(invoiceYears(all)).toEqual([2027, 2026, 2025])
    expect(invoiceYears([])).toEqual([])
  })

  it('pickInvoiceInYear chooses the oldest open invoice among several', () => {
    const list = [inv(9, 2027, 1, 'open'), inv(8, 2026, 12, 'open'), inv(7, 2026, 11, 'closed')]
    expect(pickInvoiceInYear(list).invoiceId).toBe(8)
  })

  it('pickInvoiceInYear without open chooses the most recent', () => {
    expect(
      pickInvoiceInYear([inv(3, 2026, 12, 'closed'), inv(2, 2026, 11, 'paid')]).invoiceId,
    ).toBe(3)
    expect(pickInvoiceInYear([])).toBeNull()
  })

  it('initial invoice is the oldest open one and its year (December → January next year)', () => {
    // hoje dezembro/2026: open mais antiga é janeiro/2027 → ano 2027
    expect(initialSelection(all, {})).toEqual({ year: 2027, invoiceId: 4 })
  })

  it('an existing ?invoice wins and sets its year', () => {
    expect(initialSelection(all, { invoiceId: 2 })).toEqual({ year: 2026, invoiceId: 2 })
  })

  it('an unknown ?invoice falls back to the rule', () => {
    expect(initialSelection(all, { invoiceId: 99 })).toEqual({ year: 2027, invoiceId: 4 })
  })

  it('?year in the list is respected and the rule picks inside that year', () => {
    expect(initialSelection(all, { year: 2026 })).toEqual({ year: 2026, invoiceId: 3 })
  })

  it('?year with an ?invoice of that year keeps the invoice', () => {
    expect(initialSelection(all, { year: 2026, invoiceId: 2 })).toEqual({
      year: 2026,
      invoiceId: 2,
    })
  })

  it('?year with an ?invoice of another year uses the rule of the year', () => {
    expect(initialSelection(all, { year: 2026, invoiceId: 5 })).toEqual({
      year: 2026,
      invoiceId: 3,
    })
  })

  it('?year outside the list is ignored', () => {
    expect(initialSelection(all, { year: 2030 })).toEqual({ year: 2027, invoiceId: 4 })
  })

  it('without invoices returns nulls', () => {
    expect(initialSelection([], { year: 2026, invoiceId: 1 })).toEqual({
      year: null,
      invoiceId: null,
    })
  })

  it('neighbors: older is the next item, newer the previous; null at the ends', () => {
    const year2027 = all.slice(0, 2)
    expect(neighbors(year2027, 5)).toEqual({ older: 4, newer: null })
    expect(neighbors(year2027, 4)).toEqual({ older: null, newer: 5 })
    expect(neighbors(all, 3)).toEqual({ older: 2, newer: 4 })
    expect(neighbors(all, 99)).toEqual({ older: null, newer: null })
  })
})
