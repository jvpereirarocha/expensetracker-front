import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import api from '@/app/api'
import { useAccountsStore } from '@/features/accounts/store/accountsStore'

vi.mock('@/app/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

const bank = { bankId: 12, code: 260, ispb: '18236120', name: 'NU PAGAMENTOS', fullName: 'NU' }
const account = (overrides = {}) => ({
  accountId: 1,
  bank,
  accountType: 'checking',
  nickname: 'Conta principal',
  initialBalance: 'R$ 2.350,00',
  initialBalanceDate: '27/11/2026',
  currentBalance: 'R$ 2.350,00',
  cards: [],
  ...overrides,
})
const page = (accounts, overrides = {}) => ({
  accounts,
  page: 1,
  totalItems: accounts.length,
  totalOfPages: 1,
  itemsPerPage: 10,
  prev: null,
  next: null,
  ...overrides,
})
const httpError = (status, detail) =>
  Object.assign(new Error('http'), { response: { status, data: { detail } } })

// Promessa resolvida manualmente, para controlar a ordem das respostas
const deferred = () => {
  let resolve
  const promise = new Promise((r) => (resolve = r))
  return { promise, resolve }
}

describe('accountsStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    Object.values(api).forEach((fn) => fn.mockReset())
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('fetchAccounts calls /api/v1/accounts/ with page and itemsPerPage 10 and stores list and pagination', async () => {
    const data = page([account()], { page: 2, totalItems: 11, totalOfPages: 2, prev: 1 })
    api.get.mockResolvedValue({ data })
    const store = useAccountsStore()

    await store.fetchAccounts(2)

    expect(api.get).toHaveBeenCalledWith('/api/v1/accounts/', {
      params: { page: 2, itemsPerPage: 10 },
    })
    expect(store.accounts).toEqual([account()])
    expect(store.pagination).toEqual({
      page: 2,
      totalItems: 11,
      totalOfPages: 2,
      itemsPerPage: 10,
      prev: 1,
      next: null,
    })
    expect(store.isLoading).toBe(false)
    expect(store.error).toBeNull()
  })

  it('fetchAccounts treats missing cards as []', async () => {
    const { cards: _cards, ...withoutCards } = account()
    api.get.mockResolvedValue({ data: page([withoutCards]) })
    const store = useAccountsStore()

    await store.fetchAccounts()

    expect(store.accounts[0].cards).toEqual([])
  })

  it('fetchAccounts stores an error message without throwing', async () => {
    api.get.mockRejectedValue(new Error('boom'))
    const store = useAccountsStore()

    await store.fetchAccounts()

    expect(store.error).toBe('Erro ao carregar contas.')
  })

  it('createAccount posts the body and, on 400, stores the detail string and rethrows', async () => {
    const body = { bankId: 12, accountType: 'checking', initialBalance: '-R$ 150,00' }
    api.post.mockResolvedValueOnce({ data: account() })
    const store = useAccountsStore()

    await expect(store.createAccount(body)).resolves.toEqual(account())
    expect(api.post).toHaveBeenCalledWith('/api/v1/accounts/', body)

    api.post.mockRejectedValueOnce(httpError(400, 'Formato incorreto para o valor.'))
    await expect(store.createAccount(body)).rejects.toThrow('http')
    expect(store.error).toBe('Formato incorreto para o valor.')
  })

  it('updateAccount uses PATCH and, on 422, joins the msg entries', async () => {
    api.patch.mockRejectedValue(httpError(422, [{ msg: 'cannot be null: bankId' }, { msg: 'x' }]))
    const store = useAccountsStore()

    await expect(store.updateAccount(5, { nickname: null })).rejects.toThrow('http')

    expect(api.patch).toHaveBeenCalledWith('/api/v1/accounts/5', { nickname: null })
    expect(store.error).toBe('cannot be null: bankId; x')
  })

  it('fetchAccount returns the account and rethrows the original error', async () => {
    api.get.mockResolvedValueOnce({ data: account() })
    const store = useAccountsStore()
    await expect(store.fetchAccount(1)).resolves.toEqual(account())
    expect(api.get).toHaveBeenCalledWith('/api/v1/accounts/1')

    const notFound = httpError(404, 'Account not found')
    api.get.mockRejectedValueOnce(notFound)
    await expect(store.fetchAccount(9)).rejects.toBe(notFound)
  })

  it('deleteAccount on 400 rethrows with detail intact and leaves error untouched', async () => {
    const err = httpError(400, 'A conta possui cartões vinculados e não pode ser excluída')
    api.delete.mockRejectedValue(err)
    const store = useAccountsStore()

    await expect(store.deleteAccount(1)).rejects.toBe(err)

    expect(api.delete).toHaveBeenCalledWith('/api/v1/accounts/1')
    expect(store.error).toBeNull()
    expect(api.get).not.toHaveBeenCalled()
  })

  it('deleteAccount of the only item on page 2 reloads page 2 and then page 1', async () => {
    const store = useAccountsStore()
    store.pagination.page = 2
    api.delete.mockResolvedValue({})
    api.get
      .mockResolvedValueOnce({ data: page([], { page: 2, totalOfPages: 1, prev: 1 }) })
      .mockResolvedValueOnce({ data: page([account()]) })

    await store.deleteAccount(1)

    expect(api.get.mock.calls.map((call) => call[1].params.page)).toEqual([2, 1])
    expect(store.accounts).toHaveLength(1)
    expect(store.pagination.page).toBe(1)
  })

  it('searchBanks calls /api/v1/banks/ with search and stores banks', async () => {
    api.get.mockResolvedValue({ data: [bank] })
    const store = useAccountsStore()

    await store.searchBanks('nu')

    expect(api.get).toHaveBeenCalledWith('/api/v1/banks/', { params: { search: 'nu' } })
    expect(store.banks).toEqual([bank])
  })

  it('searchBanks discards an older response that arrives after a newer one', async () => {
    const older = deferred()
    const newer = deferred()
    api.get.mockReturnValueOnce(older.promise).mockReturnValueOnce(newer.promise)
    const store = useAccountsStore()

    const first = store.searchBanks('i')
    const second = store.searchBanks('ita')
    newer.resolve({ data: [{ ...bank, bankId: 2, name: 'ITAÚ' }] })
    await second
    older.resolve({ data: [bank] })
    await first

    expect(store.banks).toEqual([{ ...bank, bankId: 2, name: 'ITAÚ' }])
  })

  it('searchBanks clears banks on error without throwing', async () => {
    api.get.mockRejectedValue(new Error('boom'))
    const store = useAccountsStore()
    store.banks = [bank]

    await store.searchBanks('x')

    expect(store.banks).toEqual([])
  })

  it('fetchAllAccounts follows next until null with itemsPerPage 20', async () => {
    const { cards: _cards, ...withoutCards } = account({ accountId: 3 })
    api.get
      .mockResolvedValueOnce({ data: page([account({ accountId: 1 })], { next: 2 }) })
      .mockResolvedValueOnce({ data: page([account({ accountId: 2 })], { page: 2, next: 3 }) })
      .mockResolvedValueOnce({ data: page([withoutCards], { page: 3, next: null }) })
    const store = useAccountsStore()

    const all = await store.fetchAllAccounts()

    expect(api.get.mock.calls.map((call) => call[1].params)).toEqual([
      { page: 1, itemsPerPage: 20 },
      { page: 2, itemsPerPage: 20 },
      { page: 3, itemsPerPage: 20 },
    ])
    expect(all.map((a) => a.accountId)).toEqual([1, 2, 3])
    expect(all[2].cards).toEqual([])
    expect(store.allAccounts).toEqual(all)
  })

  it('fetchAllAccounts does not touch the paginated list', async () => {
    api.get.mockResolvedValue({ data: page([account()]) })
    const store = useAccountsStore()
    store.accounts = ['keep']
    store.pagination.page = 4

    await store.fetchAllAccounts()

    expect(store.accounts).toEqual(['keep'])
    expect(store.pagination.page).toBe(4)
    expect(store.error).toBeNull()
  })
})
