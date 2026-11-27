import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import AccountForm from '@/features/accounts/components/AccountForm.vue'

vi.mock('@/app/api', () => ({ default: { get: vi.fn() } }))

const bank = { bankId: 12, code: 260, name: 'NU PAGAMENTOS' }

const mountForm = (props = {}) =>
  mount(AccountForm, { props, global: { plugins: [createPinia()] } })

const saveButton = (wrapper) => wrapper.findAll('button').find((b) => b.text() === 'Salvar')

describe('AccountForm', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 10, 27, 23, 30))
  })
  afterEach(() => vi.useRealTimers())

  it('Salvar is disabled while isSaving is true', () => {
    const wrapper = mountForm({
      initialData: { bankId: 12 },
      initialBank: bank,
      isSaving: true,
    })
    expect(saveButton(wrapper).element.disabled).toBe(true)
  })

  it('Salvar is disabled without a chosen bank', () => {
    const wrapper = mountForm()
    expect(saveButton(wrapper).element.disabled).toBe(true)
  })

  it('defaults to Conta corrente and today (local date)', () => {
    const wrapper = mountForm()
    expect(wrapper.find('select').element.value).toBe('checking')
    expect(wrapper.find('input[type="date"]').element.value).toBe('2026-11-27')
  })

  it('submit emits the filled values, including a negative balance', async () => {
    const wrapper = mountForm({
      initialData: {
        bankId: 12,
        accountType: 'savings',
        nickname: 'Reserva',
        initialBalance: -150,
        initialBalanceDate: '2026-01-05',
      },
      initialBank: bank,
    })
    expect(saveButton(wrapper).element.disabled).toBe(false)

    await wrapper.find('form').trigger('submit')

    expect(wrapper.emitted('submit')[0][0]).toEqual({
      bankId: 12,
      accountType: 'savings',
      nickname: 'Reserva',
      initialBalance: -150,
      initialBalanceDate: '2026-01-05',
    })
  })

  it('shows errorMessage', () => {
    const wrapper = mountForm({ errorMessage: 'Bank with id 99 not found' })
    expect(wrapper.text()).toContain('Bank with id 99 not found')
  })

  it('Cancelar emits cancel', async () => {
    const wrapper = mountForm()
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Cancelar')
      .trigger('click')
    expect(wrapper.emitted('cancel')).toHaveLength(1)
  })
})
