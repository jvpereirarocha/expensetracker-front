import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises, RouterLinkStub } from '@vue/test-utils'
import { createPinia } from 'pinia'
import api from '@/app/api'
import CardUpsertView from '@/features/cards/views/CardUpsertView.vue'
import CardForm from '@/features/cards/components/CardForm.vue'

vi.mock('@/app/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

const push = vi.fn()
const replace = vi.fn()
const route = { params: {}, query: {} }
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ push, replace }) }))

const accounts = [
  { accountId: 2, bank: { name: 'NU' }, accountType: 'checking', nickname: 'Principal', cards: [] },
  { accountId: 3, bank: { name: 'ITAÚ' }, accountType: 'savings', nickname: null, cards: [] },
]
const card = {
  cardId: 9,
  accountId: 3,
  name: 'Nubank',
  lastFourDigits: '1234',
  closingDay: 5,
  dueDay: 10,
  creditLimit: 'R$ 5.000,00',
}
const accountsPage = (list) => ({
  data: {
    accounts: list,
    page: 1,
    totalItems: list.length,
    totalOfPages: 1,
    itemsPerPage: 20,
    prev: null,
    next: null,
  },
})
const httpError = (status, detail) =>
  Object.assign(new Error('http'), { response: { status, data: { detail } } })

// GET por URL: contas e cartão
const mockGets = ({ accountList = accounts, cardResponse = { data: card } } = {}) => {
  api.get.mockImplementation((url) => {
    if (url === '/api/v1/accounts/') return Promise.resolve(accountsPage(accountList))
    if (url.startsWith('/api/v1/cards/'))
      return cardResponse instanceof Error
        ? Promise.reject(cardResponse)
        : Promise.resolve(cardResponse)
    return Promise.reject(new Error(`unexpected ${url}`))
  })
}

const mountView = async () => {
  const wrapper = mount(CardUpsertView, {
    global: { plugins: [createPinia()], stubs: { RouterLink: RouterLinkStub } },
  })
  await flushPromises()
  return wrapper
}

const values = {
  accountId: 2,
  name: 'Nubank',
  lastFourDigits: '',
  closingDay: 5,
  dueDay: 10,
  creditLimit: 0,
}

describe('CardUpsertView', () => {
  beforeEach(() => {
    Object.values(api).forEach((fn) => fn.mockReset())
    push.mockReset()
    replace.mockReset()
    route.params = {}
    route.query = {}
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('?accountId=3 preselects the account and saving goes back to Accounts', async () => {
    route.query = { accountId: '3' }
    mockGets()
    api.post.mockResolvedValue({ data: card })
    const wrapper = await mountView()

    const form = wrapper.findComponent(CardForm)
    expect(form.props('initialData').accountId).toBe(3)

    form.vm.$emit('submit', { ...values, accountId: 3 })
    await flushPromises()

    expect(api.post).toHaveBeenCalledWith('/api/v1/cards/', {
      accountId: 3,
      name: 'Nubank',
      closingDay: 5,
      dueDay: 10,
    })
    expect(push).toHaveBeenCalledWith({ name: 'Accounts' })
  })

  it('an unknown ?accountId is ignored and saving goes back to Cards', async () => {
    route.query = { accountId: '99' }
    mockGets()
    api.post.mockResolvedValue({ data: card })
    const wrapper = await mountView()

    const form = wrapper.findComponent(CardForm)
    expect(form.props('initialData').accountId ?? null).toBeNull()
    form.vm.$emit('submit', values)
    await flushPromises()

    expect(push).toHaveBeenCalledWith({ name: 'Cards' })
  })

  it('edition with a cleared limit sends creditLimit null and goes to CardDetail', async () => {
    route.params = { id: '9' }
    mockGets()
    api.patch.mockResolvedValue({ data: card })
    const wrapper = await mountView()

    const form = wrapper.findComponent(CardForm)
    expect(form.props('isEditing')).toBe(true)
    expect(form.props('initialData')).toEqual({
      accountId: 3,
      name: 'Nubank',
      lastFourDigits: '1234',
      closingDay: 5,
      dueDay: 10,
      creditLimit: 5000,
    })
    form.vm.$emit('submit', { ...form.props('initialData'), creditLimit: 0 })
    await flushPromises()

    expect(api.patch).toHaveBeenCalledWith('/api/v1/cards/9', {
      accountId: 3,
      name: 'Nubank',
      lastFourDigits: '1234',
      closingDay: 5,
      dueDay: 10,
      creditLimit: null,
    })
    expect(push).toHaveBeenCalledWith({ name: 'CardDetail', params: { id: '9' } })
  })

  it('a save error shows the backend message and stays on the form', async () => {
    mockGets()
    api.post.mockRejectedValue(httpError(404, 'Account with id 2 not found'))
    const wrapper = await mountView()

    wrapper.findComponent(CardForm).vm.$emit('submit', values)
    await flushPromises()

    expect(wrapper.text()).toContain('Account with id 2 not found')
    expect(push).not.toHaveBeenCalled()
  })

  it('a 404 on the card replaces to Cards with "Cartão não encontrado"', async () => {
    route.params = { id: '99' }
    mockGets({ cardResponse: httpError(404, 'Card with id 99 not found') })
    await mountView()

    expect(replace).toHaveBeenCalledWith({
      name: 'Cards',
      state: { notice: 'Cartão não encontrado' },
    })
  })

  it('without accounts shows the message and a link to create an account', async () => {
    mockGets({ accountList: [] })
    const wrapper = await mountView()

    expect(wrapper.text()).toContain('Cadastre uma conta antes de cadastrar um cartão')
    expect(wrapper.findComponent(CardForm).exists()).toBe(false)
    expect(wrapper.findComponent(RouterLinkStub).props('to')).toEqual({ name: 'AccountCreate' })
  })

  it('Cancelar goes to the same place as Salvar', async () => {
    route.query = { accountId: '2' }
    mockGets()
    const wrapper = await mountView()

    wrapper.findComponent(CardForm).vm.$emit('cancel')

    expect(push).toHaveBeenCalledWith({ name: 'Accounts' })
  })
})
