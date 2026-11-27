import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import CardForm from '@/features/cards/components/CardForm.vue'

const accounts = [
  { accountId: 2, bank: { name: 'NU PAGAMENTOS' }, accountType: 'checking', nickname: 'Principal' },
  { accountId: 3, bank: { name: 'ITAÚ' }, accountType: 'savings', nickname: null },
]
const valid = {
  accountId: 2,
  name: 'Nubank',
  lastFourDigits: '',
  closingDay: 5,
  dueDay: 10,
  creditLimit: 0,
}

const mountForm = (props = {}) => mount(CardForm, { props: { accounts, ...props } })
const saveButton = (wrapper) => wrapper.findAll('button').find((b) => b.text() === 'Salvar')

describe('CardForm', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 10, 27, 10, 0))
  })
  afterEach(() => vi.useRealTimers())

  it('lists the accounts by display name and preselects initialData.accountId', () => {
    const wrapper = mountForm({ initialData: { accountId: 3 } })
    const options = wrapper.findAll('#accountId option').map((o) => o.text())
    expect(options).toContain('Principal')
    expect(options).toContain('ITAÚ · Poupança')
    expect(wrapper.find('#accountId').element.value).toBe('3')
  })

  it('invalid digits block the submit and show "Informe só os 4 últimos dígitos"', async () => {
    const wrapper = mountForm({ initialData: { ...valid, lastFourDigits: '12a' } })

    await wrapper.find('form').trigger('submit')

    expect(wrapper.emitted('submit')).toBeUndefined()
    expect(wrapper.text()).toContain('Informe só os 4 últimos dígitos')
  })

  it('invalid days block the submit with a message', async () => {
    const wrapper = mountForm({ initialData: { ...valid, closingDay: 32 } })

    await wrapper.find('form').trigger('submit')

    expect(wrapper.emitted('submit')).toBeUndefined()
    expect(wrapper.text()).toContain('Informe um dia entre 1 e 31')
  })

  it('a valid form emits submit with the values', async () => {
    const wrapper = mountForm({ initialData: { ...valid, lastFourDigits: '1234' } })

    await wrapper.find('form').trigger('submit')

    expect(wrapper.emitted('submit')[0][0]).toEqual({ ...valid, lastFourDigits: '1234' })
  })

  it('shows the exact cycle phrase for closing 5 and due 10', () => {
    const wrapper = mountForm({ initialData: valid })
    const phrase = wrapper.find('[data-test="cycle-phrase"]').text()
    expect(phrase).toContain(
      'Compra hoje (27/11) entra na fatura de dezembro/2026: fecha 05/12, vence 10/12.',
    )
    expect(phrase).toContain('Compra em 06/12 já entra na fatura de janeiro/2027, que vence 10/01.')
    expect(phrase).not.toContain('meses mais curtos')
  })

  it('updates the phrase when a day changes and adds the short-month note', async () => {
    const wrapper = mountForm({ initialData: valid })
    await wrapper.find('#closingDay').setValue('31')
    expect(wrapper.find('[data-test="cycle-phrase"]').text()).toContain(
      'Em meses mais curtos, o dia vira o último dia do mês.',
    )
  })

  it('hides the phrase while a day is invalid', async () => {
    const wrapper = mountForm({ initialData: valid })
    await wrapper.find('#dueDay').setValue('')
    expect(wrapper.find('[data-test="cycle-phrase"]').exists()).toBe(false)
  })

  it('Salvar is disabled while isSaving', () => {
    const wrapper = mountForm({ initialData: valid, isSaving: true })
    expect(saveButton(wrapper).element.disabled).toBe(true)
  })

  it('shows the edition notice only when editing', () => {
    expect(mountForm({ initialData: valid }).text()).not.toContain(
      'Mudar os dias só afeta faturas novas.',
    )
    expect(mountForm({ initialData: valid, isEditing: true }).text()).toContain(
      'Mudar os dias só afeta faturas novas.',
    )
  })

  it('shows errorMessage and emits cancel', async () => {
    const wrapper = mountForm({ initialData: valid, errorMessage: 'Account with id 2 not found' })
    expect(wrapper.text()).toContain('Account with id 2 not found')
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Cancelar')
      .trigger('click')
    expect(wrapper.emitted('cancel')).toHaveLength(1)
  })
})
