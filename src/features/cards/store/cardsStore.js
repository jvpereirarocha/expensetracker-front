import { defineStore } from 'pinia'
import api from '@/app/api'
import { extractApiError } from '@/utils/apiError'

const apiCards = '/api/v1/cards'
const apiCategories = '/api/v1/categories'

export const CARDS_PER_PAGE = 10
// Máximo aceito pelo back; usado para carregar todas as categorias e todos os cartões
const ALL_CATEGORIES_PAGE_SIZE = 20
const ALL_CARDS_PAGE_SIZE = 20

// Contadores fora do state: identificam a requisição mais recente de faturas
let latestInvoicesRequest = 0
let latestInvoiceRequest = 0

export const useCardsStore = defineStore('cards', {
  state: () => ({
    cards: [],
    // Todos os cartões (todas as páginas), para selects e nomes; não afeta a lista paginada
    allCards: [],
    pagination: {
      page: 1,
      totalItems: 0,
      totalOfPages: 1,
      itemsPerPage: CARDS_PER_PAGE,
      prev: null,
      next: null,
    },
    currentCard: null,
    invoices: [],
    currentInvoice: null,
    categories: [],
    isLoading: false,
    error: null,
  }),

  actions: {
    clearError() {
      this.error = null
    },

    async fetchCards(page = 1, accountId = null) {
      this.isLoading = true
      this.error = null

      try {
        const params = { page, itemsPerPage: CARDS_PER_PAGE }
        if (accountId !== null && accountId !== undefined) params.accountId = accountId
        const { data } = await api.get(`${apiCards}/`, { params })
        this.cards = data.cards
        this.pagination = {
          page: data.page,
          totalItems: data.totalItems,
          totalOfPages: data.totalOfPages,
          itemsPerPage: data.itemsPerPage,
          prev: data.prev,
          next: data.next,
        }
      } catch (error) {
        this.error = extractApiError(error, 'Erro ao carregar cartões.')
        console.error('Erro na listagem de cartões:', error)
      } finally {
        this.isLoading = false
      }
    },

    async fetchAllCards() {
      const all = []
      let page = 1
      while (page !== null && page !== undefined) {
        const { data } = await api.get(`${apiCards}/`, {
          params: { page, itemsPerPage: ALL_CARDS_PAGE_SIZE },
        })
        all.push(...data.cards)
        page = data.next
      }
      this.allCards = all
      return all
    },

    async fetchCard(id) {
      const { data } = await api.get(`${apiCards}/${id}`)
      this.currentCard = data
      return data
    },

    async createCard(payload) {
      return this.saveCard(() => api.post(`${apiCards}/`, payload))
    },

    async updateCard(id, payload) {
      return this.saveCard(() => api.patch(`${apiCards}/${id}`, payload))
    },

    async saveCard(request) {
      this.isLoading = true
      this.error = null
      try {
        const { data } = await request()
        return data
      } catch (error) {
        this.error = extractApiError(error, 'Erro ao salvar cartão.')
        throw error
      } finally {
        this.isLoading = false
      }
    },

    // Lança o erro original: quem chama decide onde mostrar (ex.: modal de exclusão)
    async deleteCard(id) {
      await api.delete(`${apiCards}/${id}`)

      const page = this.pagination.page
      await this.fetchCards(page)
      if (this.cards.length === 0 && page > 1) {
        await this.fetchCards(page - 1)
      }
    },

    // Resposta de uma requisição que já foi substituída por outra → null, sem alterar o state
    async fetchInvoices(cardId, year = null) {
      const requestId = ++latestInvoicesRequest
      const params = year ? { year } : {}
      try {
        const { data } = await api.get(`${apiCards}/${cardId}/invoices`, { params })
        if (requestId !== latestInvoicesRequest) return null
        this.invoices = data
        return data
      } catch (error) {
        if (requestId !== latestInvoicesRequest) return null
        throw error
      }
    },

    async fetchInvoice(cardId, invoiceId) {
      const requestId = ++latestInvoiceRequest
      try {
        const { data } = await api.get(`${apiCards}/${cardId}/invoices/${invoiceId}`)
        if (requestId !== latestInvoiceRequest) return null
        this.currentInvoice = data
        return data
      } catch (error) {
        if (requestId !== latestInvoiceRequest) return null
        throw error
      }
    },

    // Lança o erro original: quem chama mostra (modal de pagamento)
    async payInvoice(cardId, invoiceId, paidAt) {
      const { data } = await api.post(`${apiCards}/${cardId}/invoices/${invoiceId}/pay`, { paidAt })
      return data
    },

    // Todas as páginas de categorias (transações só carrega a 1ª), para o nome nas compras
    async fetchAllCategories() {
      try {
        const all = []
        let page = 1
        while (page !== null && page !== undefined) {
          const { data } = await api.get(apiCategories, {
            params: { page, itemsPerPage: ALL_CATEGORIES_PAGE_SIZE },
          })
          all.push(...data.results)
          page = data.next
        }
        this.categories = all
      } catch (error) {
        this.categories = []
        console.error('Erro ao buscar categorias:', error)
      }
      return this.categories
    },
  },
})
