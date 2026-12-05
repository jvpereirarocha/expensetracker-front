import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import api from '@/app/api'
import CardDetailView from '@/features/cards/views/CardDetailView.vue'

vi.mock('@/app/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

const push = vi.fn()
const replace = vi.fn()
const route = { params: { id: '1' }, query: {} }
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ push, replace }) }))

const card = {
  cardId: 1,
  accountId: 2,
  name: 'Nubank',
  lastFourDigits: '1234',
  closingDay: 5,
  dueDay: 10,
  creditLimit: 'R$ 5.000,00',
}
const summary = (invoiceId, referenceYear, referenceMonth, status, paidAt = null) => ({
  invoiceId,
  cardId: 1,
  referenceYear,
  referenceMonth,
  closingDate: `05/${String(referenceMonth).padStart(2, '0')}/${referenceYear}`,
  dueDate: `10/${String(referenceMonth).padStart(2, '0')}/${referenceYear}`,
  paidAt,
  status,
  total: 'R$ 345,90',
})
// Ordem do back: mais recente primeiro
const invoices = [
  summary(5, 2027, 2, 'open'),
  summary(4, 2027, 1, 'open'),
  summary(3, 2026, 12, 'closed'),
  summary(2, 2026, 11, 'paid', '08/11/2026'),
  summary(1, 2025, 12, 'paid', '08/12/2025'),
]
const purchases = [
  {
    transactionId: 10,
    description: 'Mercado',
    amount: 'R$ 300,00',
    registrationDate: '02/11/2026',
    categoryId: 1,
  },
  {
    transactionId: 11,
    description: 'iFood',
    amount: 'R$ 45,90',
    registrationDate: '04/11/2026',
    categoryId: null,
  },
]
const httpError = (status, detail) =>
  Object.assign(new Error('http'), { response: { status, data: { detail } } })

let options
const mockApi = (overrides = {}) => {
  options = {
    card: { data: card },
    invoices,
    accounts: [
      { accountId: 2, bank: { name: 'NU' }, accountType: 'checking', nickname: 'Conta principal' },
    ],
    detail: (id) => ({
      data: { ...invoices.find((i) => i.invoiceId === id), purchases: id === 2 ? purchases : [] },
    }),
    ...overrides,
  }
  api.get.mockImplementation((url, config = {}) => {
    const reply = (value) =>
      value instanceof Error ? Promise.reject(value) : Promise.resolve(value)
    if (url === '/api/v1/cards/1') return reply(options.card)
    if (url === '/api/v1/cards/1/invoices') {
      const year = config.params?.year
      if (options.invoicesError && !year) return reply(options.invoicesError)
      if (options.yearError && year) return reply(options.yearError)
      return reply({
        data: year ? options.invoices.filter((i) => i.referenceYear === year) : options.invoices,
      })
    }
    const detail = url.match(/^\/api\/v1\/cards\/1\/invoices\/(\d+)$/)
    if (detail) return reply(options.detail(Number(detail[1])))
    if (url === '/api/v1/accounts/')
      return reply({ data: { accounts: options.accounts, next: null } })
    if (url === '/api/v1/categories')
      return reply({ data: { results: [{ categoryId: 1, name: 'Alimentação' }], next: null } })
    return Promise.reject(new Error(`unexpected ${url}`))
  })
}

const mountView = async () => {
  const wrapper = mount(CardDetailView, { global: { plugins: [createPinia()] } })
  await flushPromises()
  return wrapper
}

const title = (wrapper) => wrapper.find('[data-test="invoice-title"]').text()
const olderButton = (wrapper) => wrapper.find('button[aria-label="Fatura anterior"]')
const newerButton = (wrapper) => wrapper.find('button[aria-label="Próxima fatura"]')
const yearSelect = (wrapper) => wrapper.find('select#invoiceYear')
const detailCalls = () =>
  api.get.mock.calls.map((c) => c[0]).filter((url) => /invoices\/\d+$/.test(url))

describe('CardDetailView', () => {
  beforeEach(() => {
    Object.values(api).forEach((fn) => fn.mockReset())
    push.mockReset()
    replace.mockReset()
    route.params = { id: '1' }
    route.query = {}
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('shows the card header with account name, schedule and limit', async () => {
    mockApi()
    const wrapper = await mountView()

    const header = wrapper.find('[data-test="card-header"]').text()
    expect(header).toContain('Nubank •••• 1234 · Conta principal')
    expect(header).toContain('Fecha dia 5 · vence dia 10 · Limite R$ 5.000,00')

    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Editar')
      .trigger('click')
    expect(push).toHaveBeenCalledWith({ name: 'CardEdit', params: { id: '1' } })
  })

  it('an account missing from the map leaves the header without account name', async () => {
    mockApi({ accounts: [] })
    const wrapper = await mountView()

    expect(wrapper.find('[data-test="card-name"]').text()).toBe('Nubank •••• 1234')
  })

  it('opens on the oldest open invoice and titles it by the reference (due) month', async () => {
    mockApi()
    const wrapper = await mountView()

    expect(title(wrapper)).toBe('Fatura de janeiro/2027')
    expect(wrapper.find('[data-test="invoice-status"]').text()).toBe('Aberta')
    expect(wrapper.text()).toContain('Fecha 05/01/2027 · Vence 10/01/2027')
    expect(wrapper.text()).not.toContain('Paga em')
    expect(detailCalls()).toEqual(['/api/v1/cards/1/invoices/4'])
    expect(replace).toHaveBeenLastCalledWith({ query: { year: 2027, invoice: 4 } })
  })

  it('the year select lists only years with invoices, most recent first, starting at 2027', async () => {
    mockApi()
    const wrapper = await mountView()

    expect(
      yearSelect(wrapper)
        .findAll('option')
        .map((o) => o.text()),
    ).toEqual(['2027', '2026', '2025'])
    expect(yearSelect(wrapper).element.value).toBe('2027')
  })

  it('respects ?invoice= and shows "Paga em" only with paidAt, plus the purchases', async () => {
    route.query = { invoice: '2' }
    mockApi()
    const wrapper = await mountView()

    expect(title(wrapper)).toBe('Fatura de novembro/2026')
    expect(wrapper.find('[data-test="invoice-status"]').text()).toBe('Paga')
    expect(wrapper.text()).toContain('Paga em 08/11/2026')
    expect(wrapper.text()).toContain('R$ 345,90')
    expect(yearSelect(wrapper).element.value).toBe('2026')

    const rows = wrapper.findAll('[data-test="purchase-row"]')
    expect(rows).toHaveLength(2)
    expect(rows[0].text()).toContain('02/11/2026')
    expect(rows[0].text()).toContain('Mercado')
    expect(rows[0].text()).toContain('Alimentação')
    expect(rows[0].text()).toContain('R$ 300,00')
    expect(rows[1].text()).toContain('—')
  })

  it('shows "Nenhuma compra nesta fatura" when the invoice has no purchases', async () => {
    mockApi()
    const wrapper = await mountView()

    expect(wrapper.text()).toContain('Nenhuma compra nesta fatura')
  })

  it('arrows move inside the selected year and are disabled at its ends', async () => {
    mockApi()
    const wrapper = await mountView()

    // 2027 = [fev (5), jan (4)]; abriu em jan
    expect(olderButton(wrapper).element.disabled).toBe(true)
    expect(newerButton(wrapper).element.disabled).toBe(false)

    await newerButton(wrapper).trigger('click')
    await flushPromises()
    expect(title(wrapper)).toBe('Fatura de fevereiro/2027')
    expect(newerButton(wrapper).element.disabled).toBe(true)
    expect(olderButton(wrapper).element.disabled).toBe(false)

    await olderButton(wrapper).trigger('click')
    await flushPromises()
    expect(title(wrapper)).toBe('Fatura de janeiro/2027')
  })

  it('changing the year calls ?year= and picks by the rule', async () => {
    mockApi()
    const wrapper = await mountView()

    await yearSelect(wrapper).setValue('2026')
    await flushPromises()

    expect(api.get).toHaveBeenCalledWith('/api/v1/cards/1/invoices', { params: { year: 2026 } })
    // 2026 = [dez (3, closed), nov (2, paid)] → sem open → a mais recente
    expect(title(wrapper)).toBe('Fatura de dezembro/2026')
    expect(replace).toHaveBeenLastCalledWith({ query: { year: 2026, invoice: 3 } })
    expect(olderButton(wrapper).element.disabled).toBe(false)
    expect(newerButton(wrapper).element.disabled).toBe(true)
  })

  it('respects ?year= from the URL', async () => {
    route.query = { year: '2026' }
    mockApi()
    const wrapper = await mountView()

    expect(yearSelect(wrapper).element.value).toBe('2026')
    expect(title(wrapper)).toBe('Fatura de dezembro/2026')
  })

  it('without invoices shows the empty message and hides the year select', async () => {
    mockApi({ invoices: [] })
    const wrapper = await mountView()

    expect(wrapper.text()).toContain(
      'Nenhuma fatura ainda. As faturas aparecem quando você registrar compras no cartão.',
    )
    expect(yearSelect(wrapper).exists()).toBe(false)
  })

  it('a 404 on the card replaces to Cards with "Cartão não encontrado"', async () => {
    mockApi({ card: httpError(404, 'Card with id 1 not found') })
    await mountView()

    expect(replace).toHaveBeenCalledWith({
      name: 'Cards',
      state: { notice: 'Cartão não encontrado' },
    })
  })

  it('a 404 on the invoice shows the error in the panel and keeps the arrows', async () => {
    mockApi({ detail: () => httpError(404, 'Invoice with id 4 not found') })
    const wrapper = await mountView()

    expect(wrapper.find('[data-test="invoice-panel"]').text()).toContain(
      'Invoice with id 4 not found',
    )
    expect(newerButton(wrapper).exists()).toBe(true)
    expect(newerButton(wrapper).element.disabled).toBe(false)
  })

  it('a failed year change keeps the previous year selected and shows the error', async () => {
    mockApi({ yearError: httpError(500, 'Erro interno') })
    const wrapper = await mountView()

    await yearSelect(wrapper).setValue('2026')
    await flushPromises()

    expect(yearSelect(wrapper).element.value).toBe('2027')
    expect(title(wrapper)).toBe('Fatura de janeiro/2027')
    expect(wrapper.find('[data-test="invoice-panel"]').text()).toContain('Erro interno')
  })

  it('a failed invoice list keeps the card header and shows the error in the invoices area', async () => {
    mockApi({ invoicesError: httpError(500, 'Falha ao listar faturas') })
    const wrapper = await mountView()

    expect(wrapper.find('[data-test="card-name"]').text()).toBe('Nubank •••• 1234')
    expect(wrapper.text()).toContain('Falha ao listar faturas')
    expect(wrapper.text()).not.toContain('Nenhuma fatura ainda')
  })

  it('after leaving the page, a late card 404 does not redirect', async () => {
    let rejectCard
    mockApi({ card: new Promise((_, reject) => (rejectCard = reject)) })
    const wrapper = mount(CardDetailView, { global: { plugins: [createPinia()] } })
    await flushPromises()

    wrapper.unmount()
    rejectCard(httpError(404, 'Card with id 1 not found'))
    await flushPromises()

    expect(replace).not.toHaveBeenCalled()
  })

  it('after leaving the page, a late invoice list does not touch the URL', async () => {
    let resolveInvoices
    mockApi()
    const original = api.get.getMockImplementation()
    api.get.mockImplementation((url, config) =>
      url === '/api/v1/cards/1/invoices'
        ? new Promise((resolve) => (resolveInvoices = () => resolve({ data: invoices })))
        : original(url, config),
    )
    const wrapper = mount(CardDetailView, { global: { plugins: [createPinia()] } })
    await flushPromises()

    wrapper.unmount()
    resolveInvoices()
    await flushPromises()

    expect(replace).not.toHaveBeenCalled()
  })

  describe('paying an invoice', () => {
    const paidList = () =>
      invoices.map((i) => (i.invoiceId === 4 ? { ...i, status: 'paid', paidAt: '08/11/2026' } : i))

    const mockPay = () =>
      api.post.mockImplementation(() => {
        options.invoices = paidList()
        options.detail = (id) => ({
          data: { ...paidList().find((i) => i.invoiceId === id), purchases: [] },
        })
        return Promise.resolve({ data: { ...paidList()[1], purchases: [] } })
      })

    const openModal = async (wrapper) => {
      await wrapper
        .findAll('button')
        .find((b) => b.text() === 'Pagar fatura')
        .trigger('click')
    }
    const confirmButton = (wrapper) => wrapper.findAll('button').find((b) => b.text() === 'Pagar')

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date(2026, 10, 29, 23, 30))
    })
    afterEach(() => vi.useRealTimers())

    it('opens the modal with the month, the total and today as default date', async () => {
      mockApi()
      const wrapper = await mountView()

      await openModal(wrapper)

      expect(wrapper.text()).toContain('Pagar fatura de janeiro/2027')
      expect(wrapper.text()).toContain('Total: R$ 345,90')
      expect(wrapper.find('#paidAt').element.value).toBe('2026-11-29')
    })

    it('sends today in local time as DD/MM/YYYY', async () => {
      mockApi()
      mockPay()
      const wrapper = await mountView()
      await openModal(wrapper)

      await confirmButton(wrapper).trigger('click')
      await flushPromises()

      expect(api.post).toHaveBeenCalledWith('/api/v1/cards/1/invoices/4/pay', {
        paidAt: '29/11/2026',
      })
    })

    it('a chosen date is sent and, on success, the modal closes and the invoice shows Paga', async () => {
      mockApi()
      mockPay()
      const wrapper = await mountView()
      await openModal(wrapper)
      await wrapper.find('#paidAt').setValue('2026-11-08')

      await confirmButton(wrapper).trigger('click')
      await flushPromises()

      expect(api.post).toHaveBeenCalledWith('/api/v1/cards/1/invoices/4/pay', {
        paidAt: '08/11/2026',
      })
      expect(wrapper.find('#paidAt').exists()).toBe(false)
      expect(wrapper.find('[data-test="invoice-status"]').text()).toBe('Paga')
      expect(wrapper.text()).toContain('Paga em 08/11/2026')
      expect(wrapper.findAll('button').some((b) => b.text() === 'Pagar fatura')).toBe(false)
    })

    it('a 400 keeps the modal open with the backend message', async () => {
      mockApi()
      api.post.mockRejectedValueOnce(httpError(400, 'A fatura já está paga'))
      const wrapper = await mountView()
      await openModal(wrapper)

      await confirmButton(wrapper).trigger('click')
      await flushPromises()

      expect(wrapper.find('#paidAt').exists()).toBe(true)
      expect(wrapper.text()).toContain('A fatura já está paga')
    })

    it('the modal cannot be closed while paying, so a failure still shows in it', async () => {
      mockApi()
      let rejectPay
      api.post.mockImplementation(
        () =>
          new Promise((_, reject) => {
            rejectPay = reject
          }),
      )
      const wrapper = await mountView()
      await openModal(wrapper)

      await confirmButton(wrapper).trigger('click')
      await wrapper
        .findAll('button')
        .find((b) => b.text() === 'Cancelar')
        .trigger('click')
      await wrapper.find('button[aria-label="Fechar"]').trigger('click')
      expect(wrapper.find('#paidAt').exists()).toBe(true)

      rejectPay(httpError(400, 'A fatura já está paga'))
      await flushPromises()
      expect(wrapper.find('#paidAt').exists()).toBe(true)
      expect(wrapper.text()).toContain('A fatura já está paga')
    })

    it('a paid invoice shows as Paga even if reloading the list fails', async () => {
      mockApi()
      api.post.mockResolvedValueOnce({
        data: { ...invoices[1], status: 'paid', paidAt: '29/11/2026', purchases: [] },
      })
      const wrapper = await mountView()
      await openModal(wrapper)
      options.invoicesError = httpError(500, 'Erro interno')
      options.detail = () => httpError(500, 'Erro interno')

      await confirmButton(wrapper).trigger('click')
      await flushPromises()

      expect(wrapper.find('[data-test="invoice-status"]').text()).toBe('Paga')
      expect(wrapper.findAll('button').some((b) => b.text() === 'Pagar fatura')).toBe(false)
    })

    it('two clicks on Pagar send a single request', async () => {
      mockApi()
      let resolvePay
      api.post.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolvePay = resolve
          }),
      )
      const wrapper = await mountView()
      await openModal(wrapper)

      await confirmButton(wrapper).trigger('click')
      await confirmButton(wrapper).trigger('click')
      resolvePay({ data: { ...invoices[1], purchases: [] } })
      await flushPromises()

      expect(api.post).toHaveBeenCalledTimes(1)
    })
  })
})
