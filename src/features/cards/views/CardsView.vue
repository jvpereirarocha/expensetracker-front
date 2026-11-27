<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAccounts } from '@/features/accounts/composables/useAccounts'
import { useCards } from '@/features/cards/composables/useCards'
import CardsList from '@/features/cards/components/CardsList.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import { cardDisplayName } from '@/features/cards/utils/cardDisplay'
import { accountNamesById } from '@/features/cards/utils/accountNames'
import { extractApiError } from '@/utils/apiError'
import { consumeHistoryNotice } from '@/utils/historyNotice'

const router = useRouter()
const { loadAllAccounts } = useAccounts()
const { cards, pagination, isLoading, error, loadCards, nextPage, prevPage, deleteCard } =
  useCards()

// Aviso vindo de outra tela (ex.: "Cartão não encontrado"); separado do `error` da store
const notice = ref('')
const accounts = ref([])
// null = contas não carregaram (não dá para afirmar que o usuário não tem contas)
const hasAccounts = ref(null)
const accountNames = computed(() => accountNamesById(accounts.value))

const cardToDelete = ref(null)
const deleteError = ref('')
const isDeleting = ref(false)

const loadAccountsForNames = async () => {
  try {
    accounts.value = await loadAllAccounts()
    hasAccounts.value = accounts.value.length > 0
  } catch (err) {
    console.error('Erro ao carregar contas:', err)
  }
}

onMounted(async () => {
  notice.value = consumeHistoryNotice()
  await Promise.all([loadCards(), loadAccountsForNames()])
})

const goToNewCard = () => router.push({ name: 'CardCreate' })
const goToDetail = (card) => router.push({ name: 'CardDetail', params: { id: card.cardId } })
const goToEdit = (card) => router.push({ name: 'CardEdit', params: { id: card.cardId } })

const askDelete = (card) => {
  cardToDelete.value = card
  deleteError.value = ''
}

const closeDeleteModal = () => {
  if (isDeleting.value) return
  cardToDelete.value = null
  deleteError.value = ''
}

const confirmDelete = async () => {
  isDeleting.value = true
  deleteError.value = ''
  try {
    await deleteCard(cardToDelete.value.cardId)
    cardToDelete.value = null
  } catch (err) {
    deleteError.value = extractApiError(err, 'Erro ao excluir cartão.')
  } finally {
    isDeleting.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-bold text-slate-800">Cartões</h1>
      <div>
        <BaseButton variant="primary" @click="goToNewCard">Novo cartão</BaseButton>
      </div>
    </div>

    <div
      v-if="notice"
      class="p-4 bg-amber-50 text-amber-800 rounded-lg text-sm border border-amber-100"
    >
      {{ notice }}
    </div>

    <div v-if="error" class="p-4 bg-red-50 text-red-700 rounded-lg text-sm">
      {{ error }}
    </div>

    <div
      v-if="isLoading && !cards.length"
      class="p-12 text-center text-slate-500 bg-white rounded-xl shadow-sm border border-slate-100"
    >
      Carregando cartões...
    </div>

    <div
      v-else-if="!cards.length && !error && hasAccounts === false"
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

    <div
      v-else-if="!cards.length && !error"
      class="p-12 text-center bg-white rounded-xl shadow-sm border border-slate-100 space-y-4"
    >
      <p class="text-slate-500">Nenhum cartão cadastrado</p>
      <div class="inline-block">
        <BaseButton variant="primary" @click="goToNewCard">Novo cartão</BaseButton>
      </div>
    </div>

    <template v-else-if="cards.length">
      <CardsList
        :cards="cards"
        :accountNames="accountNames"
        @open="goToDetail"
        @edit="goToEdit"
        @delete="askDelete"
      />

      <div
        class="flex items-center justify-between bg-white px-6 py-3 rounded-xl shadow-sm border border-slate-100"
      >
        <span class="text-sm text-slate-500">
          Página {{ pagination.page }} de {{ pagination.totalOfPages }}
        </span>
        <span class="text-sm text-slate-500">
          Tam. página: {{ pagination.itemsPerPage }} | Tot. itens:
          {{ pagination.totalItems }}
        </span>
        <div class="flex gap-2">
          <button
            type="button"
            :disabled="pagination.prev === null || isLoading"
            @click="prevPage"
            class="px-3 py-1.5 text-sm font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Anterior
          </button>
          <button
            type="button"
            :disabled="pagination.next === null || isLoading"
            @click="nextPage"
            class="px-3 py-1.5 text-sm font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Próxima
          </button>
        </div>
      </div>
    </template>

    <BaseModal
      :isOpen="!!cardToDelete"
      title="Excluir cartão"
      data-test="delete-modal"
      @close="closeDeleteModal"
    >
      <p v-if="cardToDelete">
        Tem certeza que deseja excluir o cartão {{ cardDisplayName(cardToDelete) }}?
      </p>
      <p
        v-if="deleteError"
        class="mt-4 p-3 bg-red-50 text-red-700 rounded-lg border border-red-100"
      >
        {{ deleteError }}
      </p>

      <template #footer>
        <div>
          <BaseButton variant="outline" :disabled="isDeleting" @click="closeDeleteModal">
            Cancelar
          </BaseButton>
        </div>
        <div>
          <BaseButton variant="danger" :isLoading="isDeleting" @click="confirmDelete">
            Excluir
          </BaseButton>
        </div>
      </template>
    </BaseModal>
  </div>
</template>
