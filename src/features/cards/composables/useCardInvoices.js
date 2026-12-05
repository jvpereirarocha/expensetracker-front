import { computed } from 'vue'
import { useCardsStore } from '@/features/cards/store/cardsStore'

export function useCardInvoices() {
  const store = useCardsStore()

  const invoices = computed(() => store.invoices)
  const currentInvoice = computed(() => store.currentInvoice)
  const categories = computed(() => store.categories)

  const loadInvoices = (cardId, year = null) => store.fetchInvoices(cardId, year)
  const loadInvoice = (cardId, invoiceId) => store.fetchInvoice(cardId, invoiceId)
  const loadCategories = () => store.fetchAllCategories()
  const payInvoice = (cardId, invoiceId, paidAt) => store.payInvoice(cardId, invoiceId, paidAt)

  // Sem categoria ou categoria não encontrada → "—"
  const categoryName = (categoryId) => {
    if (categoryId === null || categoryId === undefined) return '—'
    return store.categories.find((c) => c.categoryId === categoryId)?.name ?? '—'
  }

  return {
    invoices,
    currentInvoice,
    categories,
    loadInvoices,
    loadInvoice,
    loadCategories,
    payInvoice,
    categoryName,
  }
}
