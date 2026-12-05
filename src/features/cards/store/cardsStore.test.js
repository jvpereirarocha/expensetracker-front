import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import api from '@/app/api'
import { useCardsStore } from '@/features/cards/store/cardsStore'

vi.mock('@/app/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

const card = (overrides = {}) => ({
  cardId: 1,
  accountId: 2,
  name: 'Nubank',
  lastFourDigits: '1234',
  closingDay: 5,
  dueDay: 10,
  creditLimit: 'R$ 5.000,00',
  ...overrides,
})
const page = (cards, overrides = {}) => ({
  cards,
  page: 1,
  totalItems: cards.length,
  totalOfPages: 1,
  itemsPerPage: 10,
  prev: null,
  next: null,
  ...overrides,
})
const invoice = (overrides = {}) => ({
  invoiceId: 7,
  cardId: 1,
  referenceMonth: 12,
  referenceYear: 2026,
  closingDate: '05/12/2026',
  dueDate: '10/12/2026',
  paidAt: null,
  status: 'open',
  total: 'R$ 0,00',
  ...overrides,
})
const httpError = (status, detail) =>
  Object.assign(new Error('http'), { response: { status, data: { detail } } })
const deferred = () => {
  let resolve
  const promise = new Promise((r) => (resolve = r))
  return { promise, resolve }
}

describe('cardsStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    Object.values(api).forEach((fn) => fn.mockReset())
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('fetchCards without accountId does not send the param', async () => {
    api.get.mockResolvedValue({ data: page([card()]) })
    const store = useCardsStore()

    await store.fetchCards()

    expect(api.get).toHaveBeenCalledWith('/api/v1/cards/', {
      params: { page: 1, itemsPerPage: 10 },
    })
    expect(store.cards).toEqual([card()])
  })

  it('fetchCards with accountId sends it with page and itemsPerPage 10 and stores pagination', async () => {
    api.get.mockResolvedValue({
      data: page([card()], { page: 2, totalItems: 11, totalOfPages: 2, prev: 1 }),
    })
    const store = useCardsStore()

    await store.fetchCards(2, 3)

    expect(api.get).toHaveBeenCalledWith('/api/v1/cards/', {
      params: { page: 2, itemsPerPage: 10, accountId: 3 },
    })
    expect(store.pagination).toEqual({
      page: 2,
      totalItems: 11,
      totalOfPages: 2,
      itemsPerPage: 10,
      prev: 1,
      next: null,
    })
  })

  it('fetchCards stores an error message without throwing', async () => {
    api.get.mockRejectedValue(new Error('boom'))
    const store = useCardsStore()

    await store.fetchCards()

    expect(store.error).toBe('Erro ao carregar cartões.')
  })

  it('fetchCard stores currentCard and rethrows the original error', async () => {
    api.get.mockResolvedValueOnce({ data: card() })
    const store = useCardsStore()
    await expect(store.fetchCard(1)).resolves.toEqual(card())
    expect(api.get).toHaveBeenCalledWith('/api/v1/cards/1')
    expect(store.currentCard).toEqual(card())

    const notFound = httpError(404, 'Card with id 9 not found')
    api.get.mockRejectedValueOnce(notFound)
    await expect(store.fetchCard(9)).rejects.toBe(notFound)
  })

  it('createCard posts the body and, on 400, stores detail and rethrows', async () => {
    const body = { accountId: 2, name: 'Nubank', closingDay: 5, dueDay: 10 }
    api.post.mockResolvedValueOnce({ data: card() })
    const store = useCardsStore()

    await expect(store.createCard(body)).resolves.toEqual(card())
    expect(api.post).toHaveBeenCalledWith('/api/v1/cards/', body)

    api.post.mockRejectedValueOnce(httpError(400, 'O limite deve ser maior que zero'))
    await expect(store.createCard(body)).rejects.toThrow('http')
    expect(store.error).toBe('O limite deve ser maior que zero')
  })

  it('updateCard uses PATCH and, on 422, joins the msg entries', async () => {
    api.patch.mockRejectedValue(httpError(422, [{ msg: 'a' }, { msg: 'b' }]))
    const store = useCardsStore()

    await expect(store.updateCard(5, { creditLimit: null })).rejects.toThrow('http')

    expect(api.patch).toHaveBeenCalledWith('/api/v1/cards/5', { creditLimit: null })
    expect(store.error).toBe('a; b')
  })

  it('deleteCard on 400 rethrows the detail and leaves error untouched', async () => {
    const err = httpError(400, 'O cartão possui faturas e não pode ser excluído')
    api.delete.mockRejectedValue(err)
    const store = useCardsStore()

    await expect(store.deleteCard(1)).rejects.toBe(err)

    expect(api.delete).toHaveBeenCalledWith('/api/v1/cards/1')
    expect(store.error).toBeNull()
    expect(api.get).not.toHaveBeenCalled()
  })

  it('deleteCard of the only item on page 2 reloads page 2 and then page 1', async () => {
    const store = useCardsStore()
    store.pagination.page = 2
    api.delete.mockResolvedValue({})
    api.get
      .mockResolvedValueOnce({ data: page([], { page: 2, prev: 1 }) })
      .mockResolvedValueOnce({ data: page([card()]) })

    await store.deleteCard(1)

    expect(api.get.mock.calls.map((call) => call[1].params.page)).toEqual([2, 1])
    expect(store.cards).toHaveLength(1)
  })

  it('fetchInvoices sends year only when given', async () => {
    api.get.mockResolvedValue({ data: [invoice()] })
    const store = useCardsStore()

    await expect(store.fetchInvoices(1)).resolves.toEqual([invoice()])
    expect(api.get).toHaveBeenLastCalledWith('/api/v1/cards/1/invoices', { params: {} })

    await store.fetchInvoices(1, 2027)
    expect(api.get).toHaveBeenLastCalledWith('/api/v1/cards/1/invoices', {
      params: { year: 2027 },
    })
    expect(store.invoices).toEqual([invoice()])
  })

  it('fetchInvoices discards an older response that arrives after a newer one', async () => {
    const older = deferred()
    const newer = deferred()
    api.get.mockReturnValueOnce(older.promise).mockReturnValueOnce(newer.promise)
    const store = useCardsStore()

    const first = store.fetchInvoices(1, 2026)
    const second = store.fetchInvoices(1, 2027)
    newer.resolve({ data: [invoice({ invoiceId: 9, referenceYear: 2027 })] })
    await second
    older.resolve({ data: [invoice()] })
    await first

    expect(store.invoices).toEqual([invoice({ invoiceId: 9, referenceYear: 2027 })])
  })

  it('fetchInvoice stores the detail and discards a late older response', async () => {
    const older = deferred()
    const newer = deferred()
    api.get.mockReturnValueOnce(older.promise).mockReturnValueOnce(newer.promise)
    const store = useCardsStore()

    const first = store.fetchInvoice(1, 7)
    const second = store.fetchInvoice(1, 8)
    newer.resolve({ data: { ...invoice({ invoiceId: 8 }), purchases: [] } })
    await expect(second).resolves.toEqual({ ...invoice({ invoiceId: 8 }), purchases: [] })
    older.resolve({ data: { ...invoice(), purchases: [] } })
    await expect(first).resolves.toBeNull()

    expect(api.get).toHaveBeenNthCalledWith(1, '/api/v1/cards/1/invoices/7')
    expect(store.currentInvoice.invoiceId).toBe(8)
  })

  it('fetchInvoice rethrows when the latest request fails', async () => {
    const err = httpError(404, 'Invoice with id 7 not found')
    api.get.mockRejectedValue(err)
    const store = useCardsStore()

    await expect(store.fetchInvoice(1, 7)).rejects.toBe(err)
  })

  it('fetchAllCategories follows next with itemsPerPage 20', async () => {
    api.get
      .mockResolvedValueOnce({ data: { results: [{ categoryId: 1, name: 'A' }], next: 2 } })
      .mockResolvedValueOnce({ data: { results: [{ categoryId: 2, name: 'B' }], next: null } })
    const store = useCardsStore()

    await store.fetchAllCategories()

    expect(api.get.mock.calls).toEqual([
      ['/api/v1/categories', { params: { page: 1, itemsPerPage: 20 } }],
      ['/api/v1/categories', { params: { page: 2, itemsPerPage: 20 } }],
    ])
    expect(store.categories.map((c) => c.name)).toEqual(['A', 'B'])
  })

  it('fetchAllCategories clears categories on error without throwing', async () => {
    api.get.mockRejectedValue(new Error('boom'))
    const store = useCardsStore()

    await store.fetchAllCategories()

    expect(store.categories).toEqual([])
  })

  it('fetchAllCards follows next with itemsPerPage 20 without touching the paged list', async () => {
    api.get
      .mockResolvedValueOnce({ data: page([card({ cardId: 1 })], { next: 2 }) })
      .mockResolvedValueOnce({ data: page([card({ cardId: 2 })], { page: 2, next: 3 }) })
      .mockResolvedValueOnce({ data: page([card({ cardId: 3 })], { page: 3, next: null }) })
    const store = useCardsStore()
    store.cards = [card({ cardId: 99 })]

    const all = await store.fetchAllCards()

    expect(api.get.mock.calls.map(([url, { params }]) => [url, params])).toEqual([
      ['/api/v1/cards/', { page: 1, itemsPerPage: 20 }],
      ['/api/v1/cards/', { page: 2, itemsPerPage: 20 }],
      ['/api/v1/cards/', { page: 3, itemsPerPage: 20 }],
    ])
    expect(all.map((c) => c.cardId)).toEqual([1, 2, 3])
    expect(store.allCards.map((c) => c.cardId)).toEqual([1, 2, 3])
    expect(store.cards.map((c) => c.cardId)).toEqual([99])
    expect(store.pagination.page).toBe(1)
  })

  it('payInvoice posts paidAt and returns the paid invoice', async () => {
    const paid = invoice({ status: 'paid', paidAt: '08/11/2026', purchases: [] })
    api.post.mockResolvedValueOnce({ data: paid })
    const store = useCardsStore()

    await expect(store.payInvoice(1, 7, '08/11/2026')).resolves.toEqual(paid)
    expect(api.post).toHaveBeenCalledWith('/api/v1/cards/1/invoices/7/pay', {
      paidAt: '08/11/2026',
    })
  })

  it('payInvoice rethrows the original error on 400', async () => {
    const failure = httpError(400, 'A fatura já está paga')
    api.post.mockRejectedValueOnce(failure)
    const store = useCardsStore()

    await expect(store.payInvoice(1, 7, '08/11/2026')).rejects.toBe(failure)
  })
})
