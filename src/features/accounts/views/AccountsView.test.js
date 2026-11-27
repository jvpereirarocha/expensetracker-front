import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, flushPromises, RouterLinkStub } from '@vue/test-utils'
import { createPinia } from 'pinia'
import api from '@/app/api'
import AccountsView from '@/features/accounts/views/AccountsView.vue'

vi.mock('@/app/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

const push = vi.fn()
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))

const account = {
  accountId: 1,
  bank: { bankId: 12, code: 260, name: 'NU PAGAMENTOS' },
  accountType: 'checking',
  nickname: 'Conta principal',
  currentBalance: 'R$ 2.350,00',
  cards: [{ cardId: 1, name: 'Nubank', lastFourDigits: '1234' }],
}
const page = (accounts) => ({
  data: {
    accounts,
    page: 1,
    totalItems: accounts.length,
    totalOfPages: 1,
    itemsPerPage: 10,
    prev: null,
    next: null,
  },
})
const httpError = (status, detail) =>
  Object.assign(new Error('http'), { response: { status, data: { detail } } })

const mountView = async () => {
  const wrapper = mount(AccountsView, {
    global: { plugins: [createPinia()], stubs: { RouterLink: RouterLinkStub } },
    attachTo: document.body,
  })
  await flushPromises()
  return wrapper
}

const modal = (wrapper) => wrapper.find('[data-test="delete-modal"]')
const openDeleteModal = async (wrapper) => {
  await wrapper.find('button[aria-label="Excluir conta"]').trigger('click')
}
const confirmDelete = async (wrapper) => {
  const button = modal(wrapper)
    .findAll('button')
    .find((b) => b.text() === 'Excluir')
  await button.trigger('click')
  await flushPromises()
}

describe('AccountsView', () => {
  beforeEach(() => {
    Object.values(api).forEach((fn) => fn.mockReset())
    push.mockReset()
    window.history.replaceState({}, '')
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('without accounts shows "Nenhuma conta cadastrada"', async () => {
    api.get.mockResolvedValue(page([]))
    const wrapper = await mountView()

    expect(api.get).toHaveBeenCalledWith('/api/v1/accounts/', {
      params: { page: 1, itemsPerPage: 10 },
    })
    expect(wrapper.text()).toContain('Nenhuma conta cadastrada')
  })

  it('a 400 on delete shows the detail in the modal and keeps it open', async () => {
    api.get.mockResolvedValue(page([account]))
    api.delete.mockRejectedValue(
      httpError(400, 'A conta possui cartões vinculados e não pode ser excluída'),
    )
    const wrapper = await mountView()

    await openDeleteModal(wrapper)
    expect(modal(wrapper).text()).toContain(
      'Tem certeza que deseja excluir a conta Conta principal?',
    )
    await confirmDelete(wrapper)

    expect(modal(wrapper).exists()).toBe(true)
    expect(modal(wrapper).text()).toContain(
      'A conta possui cartões vinculados e não pode ser excluída',
    )
  })

  it('a successful delete closes the modal and reloads the list', async () => {
    api.get.mockResolvedValueOnce(page([account])).mockResolvedValueOnce(page([]))
    api.delete.mockResolvedValue({})
    const wrapper = await mountView()

    await openDeleteModal(wrapper)
    await confirmDelete(wrapper)

    expect(api.delete).toHaveBeenCalledWith('/api/v1/accounts/1')
    expect(modal(wrapper).exists()).toBe(false)
    expect(api.get).toHaveBeenCalledTimes(2)
    expect(wrapper.text()).toContain('Nenhuma conta cadastrada')
  })

  it('reopening the modal clears a previous delete error', async () => {
    api.get.mockResolvedValue(page([account]))
    api.delete.mockRejectedValue(httpError(400, 'Erro X'))
    const wrapper = await mountView()

    await openDeleteModal(wrapper)
    await confirmDelete(wrapper)
    const cancel = modal(wrapper)
      .findAll('button')
      .find((b) => b.text() === 'Cancelar')
    await cancel.trigger('click')
    await openDeleteModal(wrapper)

    expect(modal(wrapper).text()).not.toContain('Erro X')
  })

  it('history.state.notice "Conta não encontrada" shows at the top after the fetch', async () => {
    window.history.replaceState({ notice: 'Conta não encontrada' }, '')
    api.get.mockResolvedValue(page([account]))
    const wrapper = await mountView()

    expect(wrapper.text()).toContain('Conta não encontrada')
  })

  it('edit navigates to AccountEdit and new goes to AccountCreate', async () => {
    api.get.mockResolvedValue(page([account]))
    const wrapper = await mountView()

    await wrapper.find('button[aria-label="Editar conta"]').trigger('click')
    expect(push).toHaveBeenCalledWith({ name: 'AccountEdit', params: { id: 1 } })

    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Nova conta')
      .trigger('click')
    expect(push).toHaveBeenCalledWith({ name: 'AccountCreate' })
  })

  it('shows the linked cards and the "+ cadastrar cartão" link with accountId', async () => {
    api.get.mockResolvedValue(page([account]))
    const wrapper = await mountView()

    const links = wrapper.findAllComponents(RouterLinkStub)
    expect(links.map((l) => [l.text(), l.props('to')])).toEqual([
      ['Nubank •••• 1234', { name: 'CardDetail', params: { id: 1 } }],
      ['+ cadastrar cartão', { name: 'CardCreate', query: { accountId: 1 } }],
    ])
  })

  it('an account without cards does not break and still shows the add-card link', async () => {
    const { cards: _cards, ...withoutCards } = account
    api.get.mockResolvedValue(page([{ ...withoutCards, accountId: 5 }]))
    const wrapper = await mountView()

    const links = wrapper.findAllComponents(RouterLinkStub)
    expect(links.map((l) => [l.text(), l.props('to')])).toEqual([
      ['+ cadastrar cartão', { name: 'CardCreate', query: { accountId: 5 } }],
    ])
  })
})
