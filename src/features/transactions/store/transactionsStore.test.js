import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import api from '@/app/api'
import { useTransactionStore } from '@/features/transactions/store/transactionsStore'

vi.mock('@/app/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

const httpError = (status, detail) =>
  Object.assign(new Error('http'), { response: { status, data: { detail } } })

describe('transactionsStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('createTransaction returns the list of installments', async () => {
    const installments = [{ id: 1 }, { id: 2 }]
    api.post.mockResolvedValueOnce({ data: installments })
    const store = useTransactionStore()

    await expect(store.createTransaction({ installments: 2 })).resolves.toEqual(installments)
  })

  it('updateTransaction returns the single object', async () => {
    api.put.mockResolvedValueOnce({ data: { id: 5 } })
    const store = useTransactionStore()

    await expect(store.updateTransaction(5, {})).resolves.toEqual({ id: 5 })
    expect(api.put).toHaveBeenCalledWith('/api/v1/transactions/5', {})
  })

  it('fetchTransactions sends paymentMethod and cardId and omits an empty accountId', async () => {
    api.get.mockResolvedValueOnce({
      data: { transactions: [], page: 1, totalItems: 0, totalOfPages: 1, itemsPerPage: 10 },
    })
    const store = useTransactionStore()

    await store.fetchTransactions(1, { paymentMethod: 'credit_card', accountId: '', cardId: 1 })

    expect(api.get).toHaveBeenCalledWith('/api/v1/transactions', {
      params: { page: 1, paymentMethod: 'credit_card', cardId: 1 },
    })
  })

  it('deleteTransaction keeps the backend detail and rethrows on 400', async () => {
    const failure = httpError(400, 'A compra pertence a uma fatura paga e não pode ser alterada')
    api.delete.mockRejectedValueOnce(failure)
    const store = useTransactionStore()

    await expect(store.deleteTransaction(3)).rejects.toBe(failure)
    expect(store.error).toBe('A compra pertence a uma fatura paga e não pode ser alterada')
  })
})
