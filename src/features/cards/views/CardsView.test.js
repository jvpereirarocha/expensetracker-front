import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, flushPromises, RouterLinkStub } from '@vue/test-utils'
import { createPinia } from 'pinia'
import api from '@/app/api'
import CardsView from '@/features/cards/views/CardsView.vue'

vi.mock('@/app/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

const push = vi.fn()
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))

const account = (accountId, nickname) => ({
  accountId,
  bank: { name: 'NU' },
  accountType: 'checking',
  nickname,
  cards: [],
})
const card = {
  cardId: 1,
  accountId: 22,
  name: 'Nubank',
  lastFourDigits: '1234',
  closingDay: 5,
  dueDay: 10,
  creditLimit: null,
}
const paged = (key, list, overrides = {}) => ({
  data: {
    [key]: list,
    page: 1,
    totalItems: list.length,
    totalOfPages: 1,
    itemsPerPage: 10,
    prev: null,
    next: null,
    ...overrides,
  },
})
const httpError = (status, detail) =>
  Object.assign(new Error('http'), { response: { status, data: { detail } } })

// Contas em 2 páginas; a do cartão (22) está na 2ª
const mockGets = ({ cards = [card], accountPages = null } = {}) => {
  const pages = accountPages ?? [
    paged('accounts', [account(21, 'Outra')], { next: 2 }),
    paged('accounts', [account(22, 'Conta principal')], { page: 2, prev: 1 }),
  ]
  api.get.mockImplementation((url, config) => {
    if (url === '/api/v1/cards/') return Promise.resolve(paged('cards', cards))
    if (url === '/api/v1/accounts/') return Promise.resolve(pages[config.params.page - 1])
    return Promise.reject(new Error(`unexpected ${url}`))
  })
}

const mountView = async () => {
  const wrapper = mount(CardsView, {
    global: { plugins: [createPinia()], stubs: { RouterLink: RouterLinkStub } },
    attachTo: document.body,
  })
  await flushPromises()
  return wrapper
}
const modal = (wrapper) => wrapper.find('[data-test="delete-modal"]')

describe('CardsView', () => {
  beforeEach(() => {
    Object.values(api).forEach((fn) => fn.mockReset())
    push.mockReset()
    window.history.replaceState({}, '')
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('shows the account name from the map built over two account pages', async () => {
    mockGets()
    const wrapper = await mountView()

    expect(api.get).toHaveBeenCalledWith('/api/v1/cards/', {
      params: { page: 1, itemsPerPage: 10 },
    })
    expect(wrapper.text()).toContain('Conta principal · Fecha dia 5 · vence dia 10')
  })

  it('a 400 on delete shows the detail in the modal and keeps it open', async () => {
    mockGets()
    api.delete.mockRejectedValue(httpError(400, 'O cartão possui faturas e não pode ser excluído'))
    const wrapper = await mountView()

    await wrapper.find('button[aria-label="Excluir cartão"]').trigger('click')
    expect(modal(wrapper).text()).toContain(
      'Tem certeza que deseja excluir o cartão Nubank •••• 1234?',
    )
    await modal(wrapper)
      .findAll('button')
      .find((b) => b.text() === 'Excluir')
      .trigger('click')
    await flushPromises()

    expect(modal(wrapper).exists()).toBe(true)
    expect(modal(wrapper).text()).toContain('O cartão possui faturas e não pode ser excluído')
  })

  it('empty with accounts shows "Nenhum cartão cadastrado"', async () => {
    mockGets({ cards: [] })
    const wrapper = await mountView()

    expect(wrapper.text()).toContain('Nenhum cartão cadastrado')
  })

  it('empty without accounts asks to create an account first', async () => {
    mockGets({ cards: [], accountPages: [paged('accounts', [])] })
    const wrapper = await mountView()

    expect(wrapper.text()).toContain('Cadastre uma conta antes de cadastrar um cartão')
    expect(wrapper.findComponent(RouterLinkStub).props('to')).toEqual({ name: 'AccountCreate' })
  })

  it('shows the history notice "Cartão não encontrado"', async () => {
    window.history.replaceState({ notice: 'Cartão não encontrado' }, '')
    mockGets()
    const wrapper = await mountView()

    expect(wrapper.text()).toContain('Cartão não encontrado')
  })

  it('row click opens CardDetail, edit opens CardEdit, new opens CardCreate', async () => {
    mockGets()
    const wrapper = await mountView()

    await wrapper.find('[data-test="card-row"]').trigger('click')
    expect(push).toHaveBeenLastCalledWith({ name: 'CardDetail', params: { id: 1 } })
    await wrapper.find('button[aria-label="Editar cartão"]').trigger('click')
    expect(push).toHaveBeenLastCalledWith({ name: 'CardEdit', params: { id: 1 } })
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Novo cartão')
      .trigger('click')
    expect(push).toHaveBeenLastCalledWith({ name: 'CardCreate' })
  })
})
