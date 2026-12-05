import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises, RouterLinkStub } from '@vue/test-utils'
import { createPinia } from 'pinia'
import api from '@/app/api'
import TransactionUpsertView from '@/features/transactions/views/TransactionUpsertView.vue'

vi.mock('@/app/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

const push = vi.fn()
const route = { params: {}, query: {} }
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ push }) }))

const categories = [{ categoryId: 4, name: 'Eletrônicos' }]
const accounts = [
  { accountId: 3, bank: { name: 'NU PAGAMENTOS' }, accountType: 'checking', nickname: 'Principal' },
]
const cards = [{ cardId: 1, accountId: 3, name: 'Nubank', lastFourDigits: '1234' }]
const installment = {
  id: 52,
  description: 'Notebook',
  amount: 'R$ 450,00',
  typeOfTransaction: 'expense',
  status: 'not_paid',
  registrationDate: '06/12/2026',
  dueDate: '10/12/2026',
  categoryId: 4,
  paymentMethod: 'credit_card',
  accountId: null,
  cardId: 1,
  invoiceId: 8,
  installment: '2/10',
  purchaseAmount: 'R$ 4.500,00',
  purchaseDate: '06/11/2026',
}
const legacy = {
  id: 7,
  description: 'Aluguel',
  amount: 'R$ 1.500,00',
  typeOfTransaction: 'expense',
  status: 'already_paid',
  registrationDate: '06/11/2026',
  dueDate: '10/11/2026',
  categoryId: 4,
}
const httpError = (status, detail) =>
  Object.assign(new Error('http'), { response: { status, data: { detail } } })

let transaction = null
let cardsFail = false
let accountsFail = false
const mockGets = () => {
  api.get.mockImplementation((url) => {
    if (url === '/api/v1/categories') return Promise.resolve({ data: { results: categories } })
    if (url === '/api/v1/accounts/') {
      return accountsFail
        ? Promise.reject(new Error('boom'))
        : Promise.resolve({ data: { accounts, next: null } })
    }
    if (url === '/api/v1/cards/') {
      return cardsFail
        ? Promise.reject(new Error('boom'))
        : Promise.resolve({ data: { cards, next: null } })
    }
    if (url.startsWith('/api/v1/transactions/')) return Promise.resolve({ data: transaction })
    return Promise.reject(new Error(`unexpected ${url}`))
  })
}

const mountView = async () => {
  const wrapper = mount(TransactionUpsertView, {
    global: { plugins: [createPinia()], stubs: { RouterLink: RouterLinkStub } },
  })
  await flushPromises()
  return wrapper
}
const submit = async (wrapper) => {
  await wrapper.find('form').trigger('submit')
  await flushPromises()
}

describe('TransactionUpsertView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    route.params = {}
    transaction = null
    cardsFail = false
    accountsFail = false
    mockGets()
  })

  describe('editing an installment', () => {
    beforeEach(() => {
      route.params = { id: '52' }
      transaction = installment
    })

    it('opens with the purchase total, date, "Parcelar compra" checked and 10', async () => {
      const wrapper = await mountView()

      expect(wrapper.find('#amount').element.value).toBe('4.500,00')
      expect(wrapper.find('#reg_date').element.value).toBe('2026-11-06')
      expect(wrapper.find('#card').element.value).toBe('1')
      expect(wrapper.find('#isInstallment').element.checked).toBe(true)
      expect(wrapper.find('#installments').element.value).toBe('10')
    })

    it('shows the installment group notice', async () => {
      const wrapper = await mountView()

      expect(wrapper.text()).toContain(
        'Esta é a parcela 2 de 10. Alterar esta compra altera todas as 10 parcelas.',
      )
    })

    it('saving without changes sends the whole purchase', async () => {
      api.put.mockResolvedValueOnce({ data: [installment] })
      const wrapper = await mountView()

      await submit(wrapper)

      expect(api.put).toHaveBeenCalledWith(
        '/api/v1/transactions/52',
        expect.objectContaining({
          amount: 'R$ 4.500,00',
          registrationDate: '06/11/2026',
          paymentMethod: 'credit_card',
          cardId: 1,
          accountId: null,
          installments: 10,
          status: 'not_paid',
          dueDate: '',
        }),
      )
    })
  })

  it('editing a legacy transaction sends the current body plus the new fields as null/1', async () => {
    route.params = { id: '7' }
    transaction = legacy
    api.put.mockResolvedValueOnce({ data: legacy })
    const wrapper = await mountView()

    expect(wrapper.find('#paymentMethod').element.selectedOptions[0].text).toBe('Nenhum')
    expect(wrapper.text()).not.toContain('Esta é a parcela')
    await submit(wrapper)

    expect(api.put).toHaveBeenCalledWith('/api/v1/transactions/7', {
      description: 'Aluguel',
      amount: 'R$ 1.500,00',
      typeOfTransaction: 'expense',
      category: 'Eletrônicos',
      registrationDate: '06/11/2026',
      dueDate: '10/11/2026',
      status: 'already_paid',
      paymentMethod: null,
      accountId: null,
      cardId: null,
      installments: 1,
    })
    expect(push).toHaveBeenCalledWith({ name: 'Transactions' })
  })

  it('a POST answered with 10 installments goes to the list with a notice', async () => {
    route.params = {}
    transaction = null
    api.post.mockResolvedValueOnce({ data: Array.from({ length: 10 }, (_, i) => ({ id: i })) })
    const wrapper = await mountView()
    await wrapper.find('#desc').setValue('Notebook')
    await wrapper.find('#category').setValue('Eletrônicos')

    await submit(wrapper)

    expect(push).toHaveBeenCalledWith({
      name: 'Transactions',
      state: { notice: 'Compra registrada em 10 parcelas' },
    })
  })

  it('a POST answered with one object goes to the list without notice', async () => {
    api.post.mockResolvedValueOnce({ data: { id: 1 } })
    const wrapper = await mountView()
    await wrapper.find('#desc').setValue('Padaria')
    await wrapper.find('#category').setValue('Eletrônicos')

    await submit(wrapper)

    expect(push).toHaveBeenCalledWith({ name: 'Transactions' })
  })

  it('a 400 from the backend is shown and the page stays', async () => {
    api.post.mockRejectedValueOnce(httpError(400, 'A compra cairia em uma fatura já paga'))
    const wrapper = await mountView()
    await wrapper.find('#desc').setValue('Notebook')
    await wrapper.find('#category').setValue('Eletrônicos')

    await submit(wrapper)

    expect(wrapper.text()).toContain('A compra cairia em uma fatura já paga')
    expect(push).not.toHaveBeenCalled()
    expect(wrapper.find('#desc').element.value).toBe('Notebook')
  })

  it('a failure loading cards still opens the form and says the cards could not be loaded', async () => {
    cardsFail = true
    const wrapper = await mountView()

    expect(wrapper.find('form').exists()).toBe(true)
    await wrapper.find('#paymentMethod').setValue('credit_card')
    expect(wrapper.text()).toContain('Não foi possível carregar os cartões')
    expect(wrapper.text()).not.toContain('Nenhum cartão cadastrado')
  })

  it('a failure loading accounts says the accounts could not be loaded', async () => {
    accountsFail = true
    const wrapper = await mountView()

    await wrapper.find('#paymentMethod').setValue('pix')
    expect(wrapper.text()).toContain('Não foi possível carregar as contas')
    expect(wrapper.text()).not.toContain('Nenhuma conta cadastrada')
  })
})
