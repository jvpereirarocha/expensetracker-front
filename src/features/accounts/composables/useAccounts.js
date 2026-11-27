import { computed } from 'vue'
import { useAccountsStore } from '@/features/accounts/store/accountsStore'

export function useAccounts() {
  const store = useAccountsStore()

  const accounts = computed(() => store.accounts)
  const pagination = computed(() => store.pagination)
  const banks = computed(() => store.banks)
  const allAccounts = computed(() => store.allAccounts)
  const isLoading = computed(() => store.isLoading)
  const error = computed(() => store.error)

  const loadAccounts = async (page = 1) => {
    await store.fetchAccounts(page)
  }

  const nextPage = async () => {
    if (store.pagination.next !== null) {
      await loadAccounts(store.pagination.next)
    }
  }

  const prevPage = async () => {
    if (store.pagination.prev !== null) {
      await loadAccounts(store.pagination.prev)
    }
  }

  const loadAllAccounts = () => store.fetchAllAccounts()
  const getAccount = (id) => store.fetchAccount(id)
  const createAccount = (payload) => store.createAccount(payload)
  const updateAccount = (id, payload) => store.updateAccount(id, payload)
  const deleteAccount = (id) => store.deleteAccount(id)
  const searchBanks = (search) => store.searchBanks(search)
  const clearError = () => store.clearError()

  return {
    accounts,
    pagination,
    banks,
    allAccounts,
    loadAllAccounts,
    isLoading,
    error,
    loadAccounts,
    nextPage,
    prevPage,
    getAccount,
    createAccount,
    updateAccount,
    deleteAccount,
    searchBanks,
    clearError,
  }
}
