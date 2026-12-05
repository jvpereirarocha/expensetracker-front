<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useTransactions } from '@/features/transactions/composables/useTransactions'
import { useAccounts } from '@/features/accounts/composables/useAccounts'
import { useCards } from '@/features/cards/composables/useCards'
import TransactionForm from '../components/TransactionForm.vue'
import {
  buildTransactionPayload,
  toTransactionForm,
  installmentNotice,
} from '@/features/transactions/utils/transactionPayload'

const route = useRoute()
const router = useRouter()

const {
  categories,
  loadCategories,
  createTransaction,
  getTransactionById,
  updateTransaction,
  getCategoryName,
  error: apiError,
} = useTransactions()
const { allAccounts, loadAllAccounts } = useAccounts()
const { allCards, loadAllCards } = useCards()

const isEditing = computed(() => !!route.params.id)
const isLoading = ref(true)
const isSaving = ref(false)

const initialData = ref({})
const notice = ref('')

// Contas e cartões só alimentam os selects: uma falha não impede o formulário
const accountsLoadFailed = ref(false)
const cardsLoadFailed = ref(false)
const loadOptional = (load, label, failed) =>
  load().catch((err) => {
    failed.value = true
    console.error(`Erro ao carregar ${label}:`, err)
  })

onMounted(async () => {
  isLoading.value = true
  try {
    // Categorias, contas e cartões em paralelo
    await Promise.all([
      loadCategories(),
      loadOptional(loadAllAccounts, 'contas', accountsLoadFailed),
      loadOptional(loadAllCards, 'cartões', cardsLoadFailed),
    ])

    if (isEditing.value) {
      const data = await getTransactionById(route.params.id)
      initialData.value = toTransactionForm(data, getCategoryName)
      notice.value = installmentNotice(data)
    }
  } catch (error) {
    console.error('Erro ao carregar dados:', error)
  } finally {
    isLoading.value = false
  }
})

const handleCancel = () => {
  router.push({ name: 'Transactions' })
}
const handleSubmit = async (payload) => {
  isSaving.value = true
  try {
    const apiPayload = buildTransactionPayload(payload)

    const saved = isEditing.value
      ? await updateTransaction(route.params.id, apiPayload)
      : await createTransaction(apiPayload)

    // Lista de parcelas → avisa na lista de transações
    if (Array.isArray(saved) && saved.length > 1) {
      router.push({
        name: 'Transactions',
        state: { notice: `Compra registrada em ${saved.length} parcelas` },
      })
    } else {
      router.push({ name: 'Transactions' })
    }
  } catch (err) {
    console.error('Falha ao salvar transação:', err)
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <div class="max-w-3xl mx-auto space-y-6">
    <div class="flex items-center gap-4">
      <button
        @click="handleCancel"
        class="p-2 text-slate-400 hover:text-indigo-600 transition-colors bg-white rounded-lg border border-slate-200 shadow-sm"
      >
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M10 19l-7-7m0 0l7-7m-7 7h18"
          ></path>
        </svg>
      </button>
      <h1 class="text-2xl font-bold text-slate-900">
        {{ isEditing ? 'Editar Transação' : 'Nova Transação' }}
      </h1>
    </div>

    <div
      v-if="notice"
      data-test="installment-notice"
      class="p-4 bg-amber-50 text-amber-800 rounded-lg text-sm border border-amber-100"
    >
      {{ notice }}
    </div>

    <div
      v-if="apiError"
      class="p-4 bg-red-50 text-red-700 rounded-lg text-sm border border-red-100"
    >
      {{ apiError }}
    </div>

    <div
      v-if="isLoading"
      class="p-12 text-center text-slate-500 bg-white rounded-xl shadow-sm border border-slate-100"
    >
      <svg
        class="animate-spin h-8 w-8 text-indigo-600 mx-auto mb-4"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
      >
        <circle
          class="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          stroke-width="4"
        ></circle>
        <path
          class="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
        ></path>
      </svg>
      Carregando informações...
    </div>

    <TransactionForm
      v-else
      :initialData="initialData"
      :categories="categories"
      :accounts="allAccounts"
      :cards="allCards"
      :accountsLoadFailed="accountsLoadFailed"
      :cardsLoadFailed="cardsLoadFailed"
      :isSaving="isSaving"
      @submit="handleSubmit"
      @cancel="handleCancel"
    />
  </div>
</template>
