<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAccounts } from '@/features/accounts/composables/useAccounts'
import { useCards } from '@/features/cards/composables/useCards'
import CardForm from '@/features/cards/components/CardForm.vue'
import { buildCardPayload, toCardForm } from '@/features/cards/utils/cardPayload'
import { extractApiError } from '@/utils/apiError'

const route = useRoute()
const router = useRouter()

const { loadAllAccounts } = useAccounts()
const { getCard, createCard, updateCard, clearError, error: saveError } = useCards()

const isEditing = computed(() => !!route.params.id)
const isLoading = ref(true)
const isSaving = ref(false)
const loadError = ref('')
const accounts = ref([])
const initialData = ref({})
// Conta de ?accountId= que existe entre as contas do usuário
const fromAccountId = ref(null)

// Destino de Salvar e Cancelar
const backTarget = computed(() => {
  if (isEditing.value) return { name: 'CardDetail', params: { id: route.params.id } }
  if (fromAccountId.value !== null) return { name: 'Accounts' }
  return { name: 'Cards' }
})

onMounted(async () => {
  clearError()
  try {
    const [allAccounts, card] = await Promise.all([
      loadAllAccounts(),
      isEditing.value ? getCard(route.params.id) : null,
    ])
    accounts.value = allAccounts

    if (card) {
      initialData.value = toCardForm(card)
    } else {
      const queryId = Number(route.query.accountId)
      if (allAccounts.some((account) => account.accountId === queryId)) {
        fromAccountId.value = queryId
        initialData.value = { accountId: queryId }
      }
    }
  } catch (err) {
    if (err?.response?.status === 404 && isEditing.value) {
      // replace: o Voltar do navegador não volta para a edição inexistente
      router.replace({ name: 'Cards', state: { notice: 'Cartão não encontrado' } })
      return
    }
    loadError.value = extractApiError(err, 'Erro ao carregar dados do cartão.')
  } finally {
    isLoading.value = false
  }
})

const goBack = () => router.push(backTarget.value)

const handleSubmit = async (form) => {
  isSaving.value = true
  try {
    const payload = buildCardPayload(form, { isEditing: isEditing.value })
    if (isEditing.value) {
      await updateCard(route.params.id, payload)
    } else {
      await createCard(payload)
    }
    goBack()
  } catch (err) {
    // A mensagem fica no `error` da store; o formulário mantém o que foi digitado
    console.error('Falha ao salvar cartão:', err)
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
        @click="goBack"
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
        {{ isEditing ? 'Editar cartão' : 'Novo cartão' }}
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
      Carregando informações...
    </div>

    <div
      v-else-if="!loadError && !accounts.length"
      class="p-12 text-center bg-white rounded-xl shadow-sm border border-slate-100 space-y-4"
    >
      <p class="text-slate-500">Cadastre uma conta antes de cadastrar um cartão</p>
      <router-link
        :to="{ name: 'AccountCreate' }"
        class="inline-block text-sm font-medium text-indigo-600 hover:text-indigo-700"
      >
        Cadastrar conta
      </router-link>
    </div>

    <CardForm
      v-else-if="!loadError"
      :initialData="initialData"
      :accounts="accounts"
      :isEditing="isEditing"
      :isSaving="isSaving"
      :errorMessage="saveError || ''"
      @submit="handleSubmit"
      @cancel="goBack"
    />
  </div>
</template>
