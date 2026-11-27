import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import api from '@/app/api'
import AccountUpsertView from '@/features/accounts/views/AccountUpsertView.vue'
import AccountForm from '@/features/accounts/components/AccountForm.vue'

vi.mock('@/app/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

const push = vi.fn()
const replace = vi.fn()
const route = { params: {} }
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ push, replace }) }))

const bank = { bankId: 3, code: 341, name: 'ITAÚ UNIBANCO' }
const account = {
  accountId: 7,
  bank,
  accountType: 'savings',
  nickname: 'Reserva',
  initialBalance: 'R$ -150,00',
  initialBalanceDate: '27/11/2026',
  currentBalance: 'R$ -150,00',
  cards: [],
}
const httpError = (status, detail) =>
  Object.assign(new Error('http'), { response: { status, data: { detail } } })

const mountView = async () => {
  const wrapper = mount(AccountUpsertView, { global: { plugins: [createPinia()] } })
  await flushPromises()
  return wrapper
}

const formValues = {
  bankId: 3,
  accountType: 'checking',
  nickname: '',
  initialBalance: -150,
  initialBalanceDate: '2026-11-27',
}

describe('AccountUpsertView', () => {
  beforeEach(() => {
    Object.values(api).forEach((fn) => fn.mockReset())
    push.mockReset()
    replace.mockReset()
    route.params = {}
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('creation posts "-R$ 150,00" and goes back to the list', async () => {
    api.post.mockResolvedValue({ data: account })
    const wrapper = await mountView()

    wrapper.findComponent(AccountForm).vm.$emit('submit', formValues)
    await flushPromises()

    expect(api.post).toHaveBeenCalledWith('/api/v1/accounts/', {
      bankId: 3,
      accountType: 'checking',
      initialBalance: '-R$ 150,00',
      initialBalanceDate: '27/11/2026',
    })
    expect(push).toHaveBeenCalledWith({ name: 'Accounts' })
  })

  it('a save error shows the backend message and stays on the form', async () => {
    api.post.mockRejectedValue(httpError(404, 'Bank with id 3 not found'))
    const wrapper = await mountView()

    wrapper.findComponent(AccountForm).vm.$emit('submit', formValues)
    await flushPromises()

    expect(wrapper.text()).toContain('Bank with id 3 not found')
    expect(push).not.toHaveBeenCalled()
    expect(wrapper.findComponent(AccountForm).exists()).toBe(true)
  })

  it('edition loads the account and sends nickname null when cleared', async () => {
    route.params = { id: '7' }
    api.get.mockResolvedValue({ data: account })
    api.patch.mockResolvedValue({ data: account })
    const wrapper = await mountView()

    expect(api.get).toHaveBeenCalledWith('/api/v1/accounts/7')
    const form = wrapper.findComponent(AccountForm)
    expect(form.props('initialData')).toEqual({
      bankId: 3,
      accountType: 'savings',
      nickname: 'Reserva',
      initialBalance: -150,
      initialBalanceDate: '2026-11-27',
    })
    expect(form.props('initialBank')).toEqual(bank)

    form.vm.$emit('submit', { ...form.props('initialData'), nickname: '' })
    await flushPromises()

    expect(api.patch).toHaveBeenCalledWith('/api/v1/accounts/7', {
      bankId: 3,
      accountType: 'savings',
      nickname: null,
      initialBalance: '-R$ 150,00',
      initialBalanceDate: '27/11/2026',
    })
  })

  it('a 404 while loading goes back to the list with "Conta não encontrada"', async () => {
    route.params = { id: '99' }
    api.get.mockRejectedValue(httpError(404, 'Account not found'))
    await mountView()

    // replace: o Voltar do navegador não cai de novo na edição inexistente
    expect(replace).toHaveBeenCalledWith({
      name: 'Accounts',
      state: { notice: 'Conta não encontrada' },
    })
    expect(push).not.toHaveBeenCalled()
  })

  it('does not show a list error left in the store on a fresh form', async () => {
    api.get.mockRejectedValueOnce(new Error('boom'))
    const pinia = createPinia()
    const { useAccountsStore } = await import('@/features/accounts/store/accountsStore')
    setActivePinia(pinia)
    await useAccountsStore().fetchAccounts()
    expect(useAccountsStore().error).toBe('Erro ao carregar contas.')

    const wrapper = mount(AccountUpsertView, { global: { plugins: [pinia] } })
    await flushPromises()

    expect(wrapper.text()).not.toContain('Erro ao carregar contas.')
  })
})
