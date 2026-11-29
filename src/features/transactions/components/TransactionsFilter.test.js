import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import TransactionsFilter from '@/features/transactions/components/TransactionsFilter.vue'

const filters = () => ({
  month: '',
  year: '',
  description: '',
  category: '',
  typeOfTransaction: '',
  status: '',
  paymentMethod: '',
  accountId: '',
  cardId: '',
})
const accounts = [
  { accountId: 3, bank: { name: 'NU PAGAMENTOS' }, accountType: 'checking', nickname: 'Principal' },
]
const cards = [{ cardId: 1, accountId: 3, name: 'Nubank', lastFourDigits: '1234' }]

const mountFilter = (props = {}) =>
  mount(TransactionsFilter, { props: { filters: filters(), accounts, cards, ...props } })
const optionTexts = (wrapper, selector) =>
  wrapper.findAll(`${selector} option`).map((o) => o.text())

describe('TransactionsFilter — payment filters', () => {
  it('offers Todos, Dinheiro, Pix and Cartão de crédito (no "Sem meio")', () => {
    expect(optionTexts(mountFilter(), '#filterPaymentMethod')).toEqual([
      'Todos',
      'Dinheiro',
      'Pix',
      'Cartão de crédito',
    ])
  })

  it('lists all accounts and cards by display name', () => {
    const wrapper = mountFilter()
    expect(optionTexts(wrapper, '#filterAccount')).toEqual(['Todas', 'Principal'])
    expect(optionTexts(wrapper, '#filterCard')).toEqual(['Todos', 'Nubank •••• 1234'])
  })

  it('emits update with the chosen method, account and card ids as numbers', async () => {
    const wrapper = mountFilter()

    await wrapper.find('#filterPaymentMethod').setValue('pix')
    await wrapper.find('#filterAccount').setValue('3')
    await wrapper.find('#filterCard').setValue('1')
    await wrapper.find('#filterCard').setValue('')

    expect(wrapper.emitted('update')).toEqual([
      ['paymentMethod', 'pix'],
      ['accountId', 3],
      ['cardId', 1],
      ['cardId', ''],
    ])
  })

  it('shows the current filter values', () => {
    const wrapper = mountFilter({
      filters: { ...filters(), paymentMethod: 'credit_card', cardId: 1 },
    })
    expect(wrapper.find('#filterPaymentMethod').element.value).toBe('credit_card')
    expect(wrapper.find('#filterCard').element.value).toBe('1')
  })

  it('"Limpar Filtros" emits clear', async () => {
    const wrapper = mountFilter()
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Limpar Filtros')
      .trigger('click')
    expect(wrapper.emitted('clear')).toHaveLength(1)
  })
})
