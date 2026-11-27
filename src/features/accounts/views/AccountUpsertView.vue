<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAccounts } from '@/features/accounts/composables/useAccounts'
import AccountForm from '@/features/accounts/components/AccountForm.vue'
import { buildAccountPayload, toAccountForm } from '@/features/accounts/utils/accountPayload'
import { extractApiError } from '@/utils/apiError'

const route = useRoute()
const router = useRouter()

const { getAccount, createAccount, updateAccount, clearError, error: saveError } = useAccounts()

const isEditing = computed(() => !!route.params.id)
const isLoading = ref(isEditing.value)
const isSaving = ref(false)
const loadError = ref('')
const initialData = ref({})
const initialBank = ref(null)

onMounted(async () => {
  // Erro de outra tela (ex.: falha ao listar) não pertence a este formulário
  clearError()
  if (!isEditing.value) return
  try {
    const account = await getAccount(route.params.id)
    initialData.value = toAccountForm(account)
    initialBank.value = account.bank
  } catch (err) {
    if (err?.response?.status === 404) {
      // replace: o Voltar do navegador não volta para a edição inexistente
      router.replace({ name: 'Accounts', state: { notice: 'Conta não encontrada' } })
      return
    }
    loadError.value = extractApiError(err, 'Erro ao carregar conta.')
  } finally {
    isLoading.value = false
  }
})

const goToList = () => router.push({ name: 'Accounts' })

const handleSubmit = async (form) => {
  isSaving.value = true
  try {
    const payload = buildAccountPayload(form, { isEditing: isEditing.value })
    if (isEditing.value) {
      await updateAccount(route.params.id, payload)
    } else {
      await createAccount(payload)
    }
    goToList()
  } catch (err) {
    // A mensagem fica no `error` da store; o formulário mantém o que foi digitado
    console.error('Falha ao salvar conta:', err)
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <div class="max-w-3xl mx-auto space-y-6">
    <div class="flex items-center gap-4">
      <button
        type="button"
        aria-label="Voltar"
        @click="goToList"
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
        {{ isEditing ? 'Editar conta' : 'Nova conta' }}
      </h1>
    </div>

    <div
      v-if="loadError"
      class="p-4 bg-red-50 text-red-700 rounded-lg text-sm border border-red-100"
    >
      {{ loadError }}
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

    <AccountForm
      v-else-if="!loadError"
      :initialData="initialData"
      :initialBank="initialBank"
      :isSaving="isSaving"
      :errorMessage="saveError || ''"
      @submit="handleSubmit"
      @cancel="goToList"
    />
  </div>
</template>
