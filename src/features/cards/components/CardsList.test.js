import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import CardsList from '@/features/cards/components/CardsList.vue'

const cards = [
  {
    cardId: 1,
    accountId: 2,
    name: 'Nubank',
    lastFourDigits: '1234',
    closingDay: 5,
    dueDay: 10,
    creditLimit: 'R$ 5.000,00',
  },
  {
    cardId: 2,
    accountId: 99,
    name: 'Inter',
    lastFourDigits: null,
    closingDay: 25,
    dueDay: 5,
    creditLimit: null,
  },
]
const accountNames = { 2: 'Conta principal' }
const rows = (wrapper) => wrapper.findAll('[data-test="card-row"]')

describe('CardsList', () => {
  it('shows name, account · schedule and the limit', () => {
    const wrapper = mount(CardsList, { props: { cards, accountNames } })
    const first = rows(wrapper)[0]
    expect(first.text()).toContain('Nubank •••• 1234')
    expect(first.text()).toContain('Conta principal · Fecha dia 5 · vence dia 10')
    expect(first.text()).toContain('Limite R$ 5.000,00')
  })

  it('without a limit does not show "Limite"', () => {
    const wrapper = mount(CardsList, { props: { cards, accountNames } })
    expect(rows(wrapper)[1].text()).not.toContain('Limite')
  })

  it('an account missing from the map shows only the schedule', () => {
    const wrapper = mount(CardsList, { props: { cards, accountNames } })
    const subtitle = rows(wrapper)[1].find('[data-test="card-subtitle"]').text()
    expect(subtitle).toBe('Fecha dia 25 · vence dia 5')
  })

  it('clicking the row emits open; edit and delete do not', async () => {
    const wrapper = mount(CardsList, { props: { cards, accountNames } })
    await rows(wrapper)[0].trigger('click')
    await rows(wrapper)[0].find('button[aria-label="Editar cartão"]').trigger('click')
    await rows(wrapper)[0].find('button[aria-label="Excluir cartão"]').trigger('click')

    expect(wrapper.emitted('open')).toEqual([[cards[0]]])
    expect(wrapper.emitted('edit')).toEqual([[cards[0]]])
    expect(wrapper.emitted('delete')).toEqual([[cards[0]]])
  })
})
