import { describe, it, expect, vi } from 'vitest'
import { mount, RouterLinkStub } from '@vue/test-utils'
import { createPinia } from 'pinia'
import TransactionForm from '@/features/transactions/components/TransactionForm.vue'

vi.mock('@/app/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

const accounts = [
  { accountId: 3, bank: { name: 'NU PAGAMENTOS' }, accountType: 'checking', nickname: 'Principal' },
]
const cards = [{ cardId: 1, accountId: 3, name: 'Nubank', lastFourDigits: '1234' }]
const categories = [{ categoryId: 4, name: 'Eletrônicos' }]
const base = {
  description: 'Notebook',
  amount: 4500,
  typeOfTransaction: 'expense',
  category: 'Eletrônicos',
  registrationDate: '2026-11-06',
  dueDate: '2026-11-10',
  status: 'not_paid',
}

const mountForm = (initialData = base, props = {}) =>
  mount(TransactionForm, {
    props: { initialData, categories, accounts, cards, ...props },
    global: { plugins: [createPinia()], stubs: { RouterLink: RouterLinkStub } },
  })
const saveButton = (wrapper) => wrapper.findAll('button').find((b) => b.text() === 'Salvar')
const submit = (wrapper) => wrapper.find('form').trigger('submit')
const optionTexts = (wrapper, selector) =>
  wrapper.findAll(`${selector} option`).map((o) => o.text())
const chooseCard = async (wrapper, { installments } = {}) => {
  await wrapper.find('#paymentMethod').setValue('credit_card')
  await wrapper.find('#card').setValue(1)
  if (installments !== undefined) {
    await wrapper.find('#isInstallment').setValue(true)
    await wrapper.find('#installments').setValue(installments)
  }
}

describe('TransactionForm — payment method', () => {
  it('lists Nenhum, Dinheiro, Pix and Cartão de crédito, starting at Nenhum', () => {
    const wrapper = mountForm()
    expect(optionTexts(wrapper, '#paymentMethod')).toEqual([
      'Nenhum',
      'Dinheiro',
      'Pix',
      'Cartão de crédito',
    ])
    expect(wrapper.find('#account').exists()).toBe(false)
    expect(wrapper.find('#card').exists()).toBe(false)
  })

  it('shows "Parcelar compra" only with Cartão de crédito', async () => {
    const wrapper = mountForm()
    expect(wrapper.find('#isInstallment').exists()).toBe(false)
    await wrapper.find('#paymentMethod').setValue('pix')
    expect(wrapper.find('#isInstallment').exists()).toBe(false)
    await wrapper.find('#paymentMethod').setValue('credit_card')
    expect(wrapper.find('#isInstallment').exists()).toBe(true)
    expect(wrapper.text()).toContain('Parcelar compra')
  })

  it('income hides the card option and resets the method to Nenhum', async () => {
    const wrapper = mountForm()
    await chooseCard(wrapper, { installments: 10 })

    await wrapper.find('#type').setValue('income')

    expect(optionTexts(wrapper, '#paymentMethod')).not.toContain('Cartão de crédito')
    expect(wrapper.find('#card').exists()).toBe(false)
    await submit(wrapper)
    expect(wrapper.emitted('submit')[0][0]).toMatchObject({
      paymentMethod: null,
      cardId: null,
      isInstallment: false,
    })
  })

  it('pix without account does not submit and shows "Selecione a conta"', async () => {
    const wrapper = mountForm()
    await wrapper.find('#paymentMethod').setValue('pix')

    await submit(wrapper)

    expect(wrapper.emitted('submit')).toBeUndefined()
    expect(wrapper.text()).toContain('Selecione a conta')
  })

  it('pix with an account submits the account id', async () => {
    const wrapper = mountForm()
    await wrapper.find('#paymentMethod').setValue('pix')
    expect(optionTexts(wrapper, '#account')).toContain('Principal')
    await wrapper.find('#account').setValue(3)

    await submit(wrapper)

    expect(wrapper.emitted('submit')[0][0]).toMatchObject({ paymentMethod: 'pix', accountId: 3 })
  })

  it('card without a card does not submit and shows "Selecione o cartão"', async () => {
    const wrapper = mountForm()
    await wrapper.find('#paymentMethod').setValue('credit_card')

    await submit(wrapper)

    expect(wrapper.emitted('submit')).toBeUndefined()
    expect(wrapper.text()).toContain('Selecione o cartão')
  })

  it('with a card hides due date and status and shows the invoice line', async () => {
    const wrapper = mountForm()
    expect(wrapper.find('#due_date').exists()).toBe(true)
    expect(wrapper.find('#status').exists()).toBe(true)

    await chooseCard(wrapper)

    expect(wrapper.find('#due_date').exists()).toBe(false)
    expect(wrapper.find('#status').exists()).toBe(false)
    expect(wrapper.text()).toContain('Vencimento e status seguem a fatura do cartão.')
    expect(optionTexts(wrapper, '#card')).toContain('Nubank •••• 1234')
  })

  it('card in 10x of 4.500,00 previews "10x de R$ 450,00" and submits 10 installments', async () => {
    const wrapper = mountForm()
    await chooseCard(wrapper, { installments: 10 })

    expect(wrapper.text()).toContain('10x de R$ 450,00')
    await submit(wrapper)
    expect(wrapper.emitted('submit')[0][0]).toMatchObject({
      paymentMethod: 'credit_card',
      cardId: 1,
      isInstallment: true,
      installments: 10,
    })
  })

  it('checking "Parcelar compra" starts at 2 installments', async () => {
    const wrapper = mountForm()
    await chooseCard(wrapper)
    await wrapper.find('#isInstallment').setValue(true)
    expect(wrapper.find('#installments').element.value).toBe('2')
    expect(wrapper.text()).toContain('2x de R$ 2.250,00')
  })

  it('0,05 in 10x shows "Valor pequeno demais para 10 parcelas" and disables Salvar', async () => {
    const wrapper = mountForm({ ...base, amount: 0.05 })
    await chooseCard(wrapper, { installments: 10 })

    expect(wrapper.text()).toContain('Valor pequeno demais para 10 parcelas')
    expect(saveButton(wrapper).attributes('disabled')).toBeDefined()
  })

  it.each(['', '1', '97', '2.5'])(
    'installments %j show "Informe de 2 a 96 parcelas" and disable Salvar',
    async (value) => {
      const wrapper = mountForm()
      await chooseCard(wrapper, { installments: value })

      expect(wrapper.text()).toContain('Informe de 2 a 96 parcelas')
      expect(wrapper.text()).not.toMatch(/\dx de R\$/)
      expect(saveButton(wrapper).attributes('disabled')).toBeDefined()
    },
  )

  it('empty amount with "Parcelar compra" shows no preview and keeps Salvar enabled', async () => {
    const wrapper = mountForm({ ...base, amount: '' })
    await chooseCard(wrapper, { installments: 3 })

    expect(wrapper.text()).not.toMatch(/\dx de R\$/)
    expect(wrapper.text()).not.toContain('pequeno demais')
    expect(wrapper.text()).not.toContain('NaN')
    expect(saveButton(wrapper).attributes('disabled')).toBeUndefined()
  })

  it('amount label becomes "Valor total da compra (R$)" with installments', async () => {
    const wrapper = mountForm()
    expect(wrapper.find('label[for="amount"]').text()).toBe('Valor (R$)')
    await chooseCard(wrapper, { installments: 3 })
    expect(wrapper.find('label[for="amount"]').text()).toBe('Valor total da compra (R$)')
  })

  it('without accounts shows "+ cadastrar conta" to AccountCreate', async () => {
    const wrapper = mountForm(base, { accounts: [] })
    await wrapper.find('#paymentMethod').setValue('cash')

    expect(wrapper.text()).toContain('Nenhuma conta cadastrada')
    const link = wrapper
      .findAllComponents(RouterLinkStub)
      .find((l) => l.text() === '+ cadastrar conta')
    expect(link.props('to')).toEqual({ name: 'AccountCreate' })
  })

  it('without cards shows "+ cadastrar cartão" to CardCreate', async () => {
    const wrapper = mountForm(base, { cards: [] })
    await wrapper.find('#paymentMethod').setValue('credit_card')

    expect(wrapper.text()).toContain('Nenhum cartão cadastrado')
    const link = wrapper
      .findAllComponents(RouterLinkStub)
      .find((l) => l.text() === '+ cadastrar cartão')
    expect(link.props('to')).toEqual({ name: 'CardCreate' })
  })

  it('without payment method emits the current fields plus paymentMethod null', async () => {
    const wrapper = mountForm()

    await submit(wrapper)

    expect(wrapper.emitted('submit')[0][0]).toEqual({
      ...base,
      paymentMethod: null,
      accountId: null,
      cardId: null,
      isInstallment: false,
      installments: 2,
    })
  })

  it('opens an installment with "Parcelar compra" checked and 10 installments', () => {
    const wrapper = mountForm({
      ...base,
      paymentMethod: 'credit_card',
      cardId: 1,
      isInstallment: true,
      installments: 10,
    })

    expect(wrapper.find('#card').element.value).toBe('1')
    expect(wrapper.find('#isInstallment').element.checked).toBe(true)
    expect(wrapper.find('#installments').element.value).toBe('10')
    expect(wrapper.text()).toContain('10x de R$ 450,00')
  })
})
