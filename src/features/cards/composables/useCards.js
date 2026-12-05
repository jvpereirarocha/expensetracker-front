import { computed } from 'vue'
import { useCardsStore } from '@/features/cards/store/cardsStore'

export function useCards() {
  const store = useCardsStore()

  const cards = computed(() => store.cards)
  const allCards = computed(() => store.allCards)
  const pagination = computed(() => store.pagination)
  const isLoading = computed(() => store.isLoading)
  const error = computed(() => store.error)

  const loadCards = async (page = 1, accountId = null) => {
    await store.fetchCards(page, accountId)
  }

  const nextPage = async () => {
    if (store.pagination.next !== null) await loadCards(store.pagination.next)
  }

  const prevPage = async () => {
    if (store.pagination.prev !== null) await loadCards(store.pagination.prev)
  }

  const loadAllCards = () => store.fetchAllCards()
  const getCard = (id) => store.fetchCard(id)
  const createCard = (payload) => store.createCard(payload)
  const updateCard = (id, payload) => store.updateCard(id, payload)
  const deleteCard = (id) => store.deleteCard(id)
  const clearError = () => store.clearError()

  return {
    cards,
    allCards,
    loadAllCards,
    pagination,
    isLoading,
    error,
    loadCards,
    nextPage,
    prevPage,
    getCard,
    createCard,
    updateCard,
    deleteCard,
    clearError,
  }
}
