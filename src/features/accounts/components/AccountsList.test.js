import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import AccountsList from '@/features/accounts/components/AccountsList.vue'

const itau = { bankId: 3, code: 341, name: 'ITAÚ UNIBANCO' }
const nubank = { bankId: 12, code: 260, name: 'NU PAGAMENTOS' }
const accounts = [
  {
    accountId: 1,
    bank: nubank,
    accountType: 'checking',
    nickname: 'Conta principal',
    currentBalance: 'R$ 2.350,00',
    cards: [],
  },
  {
    accountId: 2,
    bank: itau,
    accountType: 'savings',
    nickname: null,
    currentBalance: 'R$ -150,00',
    cards: [],
  },
]

const rows = (wrapper) => wrapper.findAll('[data-test="account-row"]')

describe('AccountsList', () => {
  it('without nickname shows bank · type as the name', () => {
    const wrapper = mount(AccountsList, { props: { accounts } })
    expect(rows(wrapper)[0].find('[data-test="account-name"]').text()).toBe('Conta principal')
    expect(rows(wrapper)[1].find('[data-test="account-name"]').text()).toBe(
      'ITAÚ UNIBANCO · Poupança',
    )
    expect(rows(wrapper)[0].text()).toContain('NU PAGAMENTOS · Conta corrente')
  })

  it('negative balance has text-red-600; positive does not', () => {
    const wrapper = mount(AccountsList, { props: { accounts } })
    const balance = (row) => row.find('[data-test="account-balance"]')
    expect(balance(rows(wrapper)[0]).text()).toBe('R$ 2.350,00')
    expect(balance(rows(wrapper)[0]).classes()).not.toContain('text-red-600')
    expect(balance(rows(wrapper)[1]).text()).toBe('R$ -150,00')
    expect(balance(rows(wrapper)[1]).classes()).toContain('text-red-600')
  })

  it('emits edit and delete with the account', async () => {
    const wrapper = mount(AccountsList, { props: { accounts } })
    await rows(wrapper)[1].find('button[aria-label="Editar conta"]').trigger('click')
    await rows(wrapper)[1].find('button[aria-label="Excluir conta"]').trigger('click')
    expect(wrapper.emitted('edit')[0][0]).toEqual(accounts[1])
    expect(wrapper.emitted('delete')[0][0]).toEqual(accounts[1])
  })

  it('renders the account-extra slot under each row', () => {
    const wrapper = mount(AccountsList, {
      props: { accounts },
      slots: { 'account-extra': '<span class="extra">{{ params.account.accountId }}</span>' },
    })
    expect(wrapper.findAll('.extra').map((el) => el.text())).toEqual(['1', '2'])
  })
})
