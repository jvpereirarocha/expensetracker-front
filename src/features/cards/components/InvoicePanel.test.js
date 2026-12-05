import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import InvoicePanel from '@/features/cards/components/InvoicePanel.vue'

const invoice = (status) => ({
  invoiceId: 7,
  cardId: 1,
  referenceYear: 2026,
  referenceMonth: 11,
  closingDate: '05/11/2026',
  dueDate: '10/11/2026',
  paidAt: status === 'paid' ? '08/11/2026' : null,
  status,
  total: 'R$ 762,00',
})
const purchases = [
  {
    transactionId: 10,
    description: 'Notebook',
    amount: 'R$ 450,00',
    registrationDate: '06/11/2026',
    categoryId: null,
    installment: '2/10',
    purchaseAmount: 'R$ 4.500,00',
  },
  {
    transactionId: 11,
    description: 'Café',
    amount: 'R$ 12,00',
    registrationDate: '07/11/2026',
    categoryId: null,
  },
]

const mountPanel = (status = 'closed') =>
  mount(InvoicePanel, {
    props: { invoice: invoice(status), purchases, categoryName: () => '—' },
  })
const rowOf = (wrapper, description) =>
  wrapper.findAll('[data-test="purchase-row"]').find((r) => r.text().includes(description))
const payButton = (wrapper) => wrapper.findAll('button').find((b) => b.text() === 'Pagar fatura')

describe('InvoicePanel', () => {
  it('an installment shows the "2/10" badge and the purchase total', () => {
    const row = rowOf(mountPanel(), 'Notebook')
    expect(row.find('[data-test="purchase-installment"]').text()).toBe('2/10')
    expect(row.text()).toContain('de R$ 4.500,00')
  })

  it('the badge stays outside the truncated description so it is never cut off', () => {
    const row = rowOf(mountPanel(), 'Notebook')
    const description = row.find('[data-test="purchase-description"]')
    expect(description.text()).toBe('Notebook')
    expect(description.classes()).toContain('truncate')
    expect(description.find('[data-test="purchase-installment"]').exists()).toBe(false)
    expect(row.find('[data-test="purchase-installment"]').classes()).toContain('shrink-0')
  })

  it('a purchase without installment shows no badge and no total', () => {
    const row = rowOf(mountPanel(), 'Café')
    expect(row.find('[data-test="purchase-installment"]').exists()).toBe(false)
    expect(row.text()).not.toContain('de R$')
  })

  it.each(['open', 'closed'])(
    '"Pagar fatura" shows for %s invoices and emits pay',
    async (status) => {
      const wrapper = mountPanel(status)
      await payButton(wrapper).trigger('click')
      expect(wrapper.emitted('pay')).toHaveLength(1)
    },
  )

  it('"Pagar fatura" is hidden for paid invoices', () => {
    expect(payButton(mountPanel('paid'))).toBeUndefined()
  })
})
