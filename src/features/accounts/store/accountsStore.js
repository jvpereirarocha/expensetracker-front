import { defineStore } from 'pinia'
import api from '@/app/api'
import { extractApiError } from '@/utils/apiError'

const apiAccounts = '/api/v1/accounts'
const apiBanks = '/api/v1/banks/'

export const ITEMS_PER_PAGE = 10
// Máximo aceito pelo back; usado para carregar todas as contas (selects e mapas de nome)
const ALL_ACCOUNTS_PAGE_SIZE = 20

// Contador fora do state: identifica a busca de bancos mais recente
let latestBankSearch = 0

export const useAccountsStore = defineStore('accounts', {
  state: () => ({
    accounts: [],
    pagination: {
      page: 1,
      totalItems: 0,
      totalOfPages: 1,
      itemsPerPage: ITEMS_PER_PAGE,
      prev: null,
      next: null,
    },
    allAccounts: [],
    banks: [],
    isLoading: false,
    error: null,
  }),

  actions: {
    clearError() {
      this.error = null
    },

    async fetchAccounts(page = 1) {
      this.isLoading = true
      this.error = null

      try {
        const { data } = await api.get(`${apiAccounts}/`, {
          params: { page, itemsPerPage: ITEMS_PER_PAGE },
        })
        // `cards` só existe no back a partir da etapa 2
        this.accounts = data.accounts.map((account) => ({ ...account, cards: account.cards ?? [] }))
        this.pagination = {
          page: data.page,
          totalItems: data.totalItems,
          totalOfPages: data.totalOfPages,
          itemsPerPage: data.itemsPerPage,
          prev: data.prev,
          next: data.next,
        }
      } catch (error) {
        this.error = extractApiError(error, 'Erro ao carregar contas.')
        console.error('Erro na listagem de contas:', error)
      } finally {
        this.isLoading = false
      }
    },

    // Todas as páginas de contas; não mexe na lista paginada. Lança o erro original.
    async fetchAllAccounts() {
      const all = []
      let page = 1
      while (page !== null && page !== undefined) {
        const { data } = await api.get(`${apiAccounts}/`, {
          params: { page, itemsPerPage: ALL_ACCOUNTS_PAGE_SIZE },
        })
        all.push(...data.accounts.map((account) => ({ ...account, cards: account.cards ?? [] })))
        page = data.next
      }
      this.allAccounts = all
      return all
    },

    async fetchAccount(id) {
      const { data } = await api.get(`${apiAccounts}/${id}`)
      return data
    },

    async createAccount(payload) {
      return this.saveAccount(() => api.post(`${apiAccounts}/`, payload))
    },

    async updateAccount(id, payload) {
      return this.saveAccount(() => api.patch(`${apiAccounts}/${id}`, payload))
    },

    async saveAccount(request) {
      this.isLoading = true
      this.error = null
      try {
        const { data } = await request()
        return data
      } catch (error) {
        this.error = extractApiError(error, 'Erro ao salvar conta.')
        throw error
      } finally {
        this.isLoading = false
      }
    },

    // Lança o erro original: quem chama decide onde mostrar (ex.: modal de exclusão)
    async deleteAccount(id) {
      await api.delete(`${apiAccounts}/${id}`)

      const page = this.pagination.page
      await this.fetchAccounts(page)
      if (this.accounts.length === 0 && page > 1) {
        await this.fetchAccounts(page - 1)
      }
    },

    async searchBanks(search = '') {
      const requestId = ++latestBankSearch
      try {
        const { data } = await api.get(apiBanks, { params: { search } })
        if (requestId === latestBankSearch) this.banks = data
      } catch (error) {
        if (requestId === latestBankSearch) this.banks = []
        console.error('Erro ao buscar bancos:', error)
      }
    },
  },
})
