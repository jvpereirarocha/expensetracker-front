import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import api from '@/app/api'
import TransactionsView from '@/features/transactions/views/TransactionsView.vue'

vi.mock('@/app/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

const push = vi.fn()
vi.mock('vue-router', () => ({ useRoute: () => ({ query: {} }), useRouter: () => ({ push }) }))

const tx = (overrides) => ({
  id: 1,
  description: 'Padaria',
  amount: 'R$ 12,00',
  typeOfTransaction: 'expense',
  status: 'already_paid',
  registrationDate: '05/11/2026',
  dueDate: '05/11/2026',
  categoryId: 4,
  paymentMethod: null,
  accountId: null,
  cardId: null,
  invoiceId: null,
  installment: null,
  purchaseAmount: null,
  purchaseDate: null,
  ...overrides,
})
const transactions = [
  tx({ id: 1, description: 'Salário', typeOfTransaction: 'income', status: 'received' }),
  tx({ id: 2, description: 'Padaria', paymentMethod: 'pix', accountId: 3 }),
  tx({
    id: 3,
    description: 'Notebook',
    amount: 'R$ 450,00',
    status: 'not_paid',
    paymentMethod: 'credit_card',
    cardId: 1,
    installment: '2/10',
    purchaseAmount: 'R$ 4.500,00',
    purchaseDate: '06/11/2026',
  }),
  tx({ id: 4, description: 'Café', paymentMethod: 'credit_card', cardId: 9 }),
]
const cards = [{ cardId: 1, accountId: 3, name: 'Nubank', lastFourDigits: '1234' }]
const httpError = (status, detail) =>
  Object.assign(new Error('http'), { response: { status, data: { detail } } })

const mockGets = () => {
  api.get.mockImplementation((url) => {
    if (url === '/api/v1/transactions') {
      return Promise.resolve({
        data: { transactions, page: 1, totalItems: 4, totalOfPages: 1, itemsPerPage: 10 },
      })
    }
    if (url === '/api/v1/categories') return Promise.resolve({ data: { results: [] } })
    if (url === '/api/v1/cards/') return Promise.resolve({ data: { cards, next: null } })
    if (url === '/api/v1/accounts/') return Promise.resolve({ data: { accounts: [], next: null } })
    return Promise.reject(new Error(`unexpected ${url}`))
  })
}

const mountView = async () => {
  const wrapper = mount(TransactionsView, { global: { plugins: [createPinia()] } })
  await flushPromises()
  return wrapper
}
const row = (wrapper, description) =>
  wrapper.findAll('tbody tr').find((r) => r.text().includes(description))
const paymentCell = (wrapper, description) =>
  row(wrapper, description).find('[data-test="payment"]').text()

describe('TransactionsView', () => {
  let confirmSpy

  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true)
    window.history.replaceState({}, '')
    mockGets()
  })
  afterEach(() => confirmSpy.mockRestore())

  it('shows the Pagamento column with "—", "Pix" and "Nubank 2/10"', async () => {
    const wrapper = await mountView()

    expect(wrapper.find('thead').text()).toContain('Pagamento')
    expect(paymentCell(wrapper, 'Salário')).toBe('—')
    expect(paymentCell(wrapper, 'Padaria')).toBe('Pix')
    expect(paymentCell(wrapper, 'Notebook')).toBe('Nubank 2/10')
  })

  it('an unknown card shows "Cartão de crédito"', async () => {
    const wrapper = await mountView()
    expect(paymentCell(wrapper, 'Café')).toBe('Cartão de crédito')
  })

  it('an installment shows the purchase total; others do not', async () => {
    const wrapper = await mountView()

    expect(row(wrapper, 'Notebook').text()).toContain('de R$ 4.500,00')
    expect(row(wrapper, 'Padaria').text()).not.toContain('de R$')
  })

  it('deleting an installment warns about the whole group', async () => {
    api.delete.mockResolvedValueOnce({})
    const wrapper = await mountView()

    await row(wrapper, 'Notebook')
      .findAll('button')
      .find((b) => b.text() === 'Excluir')
      .trigger('click')

    expect(confirmSpy).toHaveBeenCalledWith('As 10 parcelas desta compra serão excluídas.')
    await flushPromises()
    expect(api.delete).toHaveBeenCalledWith('/api/v1/transactions/3')
  })

  it('deleting a regular transaction keeps the current question', async () => {
    api.delete.mockResolvedValueOnce({})
    const wrapper = await mountView()

    await row(wrapper, 'Padaria')
      .findAll('button')
      .find((b) => b.text() === 'Excluir')
      .trigger('click')

    expect(confirmSpy).toHaveBeenCalledWith('Tem certeza que deseja excluir esta transação?')
  })

  it('a 400 when deleting shows the backend message', async () => {
    api.delete.mockRejectedValueOnce(
      httpError(400, 'A compra pertence a uma fatura paga e não pode ser alterada'),
    )
    const wrapper = await mountView()

    await row(wrapper, 'Notebook')
      .findAll('button')
      .find((b) => b.text() === 'Excluir')
      .trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('A compra pertence a uma fatura paga e não pode ser alterada')
  })

  it('deleting the last rows of the last page goes back to the previous page', async () => {
    let deleted = false
    api.get.mockImplementation((url, config = {}) => {
      if (url === '/api/v1/transactions') {
        const page = config.params.page
        const items = page === 2 && !deleted ? [transactions[2]] : page === 1 ? transactions : []
        return Promise.resolve({
          data: {
            transactions: items,
            page,
            totalItems: 5,
            totalOfPages: deleted ? 1 : 2,
            itemsPerPage: 4,
            prev: page > 1 ? page - 1 : null,
            next: !deleted && page === 1 ? 2 : null,
          },
        })
      }
      if (url === '/api/v1/categories') return Promise.resolve({ data: { results: [] } })
      if (url === '/api/v1/cards/') return Promise.resolve({ data: { cards, next: null } })
      return Promise.resolve({ data: { accounts: [], next: null } })
    })
    api.delete.mockImplementation(() => {
      deleted = true
      return Promise.resolve({})
    })
    const wrapper = await mountView()
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Próxima')
      .trigger('click')
    await flushPromises()

    await row(wrapper, 'Notebook')
      .findAll('button')
      .find((b) => b.text() === 'Excluir')
      .trigger('click')
    await flushPromises()

    expect(wrapper.text()).not.toContain('Nenhuma transação registrada')
    expect(wrapper.text()).toContain('Padaria')
  })

  it('shows the notice passed after saving installments', async () => {
    window.history.replaceState({ notice: 'Compra registrada em 10 parcelas' }, '')
    const wrapper = await mountView()

    expect(wrapper.text()).toContain('Compra registrada em 10 parcelas')
    expect(window.history.state.notice).toBeUndefined()
  })

  describe('payment filters', () => {
    beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
    afterEach(() => vi.useRealTimers())

    const lastListParams = () =>
      api.get.mock.calls.filter(([url]) => url === '/api/v1/transactions').at(-1)[1].params

    it('filtering by card 1 sends cardId 1 and no empty accountId', async () => {
      const wrapper = await mountView()

      await wrapper.find('#filterCard').setValue('1')
      await vi.advanceTimersByTimeAsync(500)
      await flushPromises()

      expect(lastListParams()).toEqual({ page: 1, cardId: 1 })
    })

    it('"Limpar Filtros" resets payment method, account and card', async () => {
      const wrapper = await mountView()
      await wrapper.find('#filterPaymentMethod').setValue('credit_card')
      await wrapper.find('#filterCard').setValue('1')
      await vi.advanceTimersByTimeAsync(500)

      await wrapper
        .findAll('button')
        .find((b) => b.text() === 'Limpar Filtros')
        .trigger('click')
      await flushPromises()

      expect(lastListParams()).toEqual({ page: 1 })
      expect(wrapper.find('#filterPaymentMethod').element.value).toBe('')
      expect(wrapper.find('#filterCard').element.value).toBe('')
    })
  })
})
