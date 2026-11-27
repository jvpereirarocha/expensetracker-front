import { describe, it, expect } from 'vitest'
import { mount, RouterLinkStub } from '@vue/test-utils'
import CardChips from '@/features/cards/components/CardChips.vue'

describe('CardChips', () => {
  it('renders one link per card to its detail page', () => {
    const wrapper = mount(CardChips, {
      props: {
        cards: [
          { cardId: 1, name: 'Nubank', lastFourDigits: '1234' },
          { cardId: 2, name: 'Inter', lastFourDigits: null },
        ],
      },
      global: { stubs: { RouterLink: RouterLinkStub } },
    })

    const links = wrapper.findAllComponents(RouterLinkStub)
    expect(links.map((l) => l.text())).toEqual(['Nubank •••• 1234', 'Inter'])
    expect(links.map((l) => l.props('to'))).toEqual([
      { name: 'CardDetail', params: { id: 1 } },
      { name: 'CardDetail', params: { id: 2 } },
    ])
  })

  it('renders nothing without cards', () => {
    const wrapper = mount(CardChips, {
      props: { cards: [] },
      global: { stubs: { RouterLink: RouterLinkStub } },
    })
    expect(wrapper.findAllComponents(RouterLinkStub)).toHaveLength(0)
  })
})
