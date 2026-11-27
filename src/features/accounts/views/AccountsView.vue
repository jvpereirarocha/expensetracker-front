<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAccounts } from '@/features/accounts/composables/useAccounts'
import AccountsList from '@/features/accounts/components/AccountsList.vue'
import CardChips from '@/features/cards/components/CardChips.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import { accountDisplayName } from '@/features/accounts/utils/accountDisplay'
import { extractApiError } from '@/utils/apiError'
import { consumeHistoryNotice } from '@/utils/historyNotice'

const router = useRouter()
const { accounts, pagination, isLoading, error, loadAccounts, nextPage, prevPage, deleteAccount } =
  useAccounts()

// Aviso vindo de outra tela (ex.: "Conta não encontrada"); separado do `error` da store
const notice = ref('')

const accountToDelete = ref(null)
const deleteError = ref('')
const isDeleting = ref(false)

onMounted(async () => {
  notice.value = consumeHistoryNotice()
  await loadAccounts()
})

const goToNewAccount = () => router.push({ name: 'AccountCreate' })
const goToEdit = (account) =>
  router.push({ name: 'AccountEdit', params: { id: account.accountId } })

const askDelete = (account) => {
  accountToDelete.value = account
  deleteError.value = ''
}

const closeDeleteModal = () => {
  if (isDeleting.value) return
  accountToDelete.value = null
  deleteError.value = ''
}

const confirmDelete = async () => {
  isDeleting.value = true
  deleteError.value = ''
  try {
    await deleteAccount(accountToDelete.value.accountId)
    accountToDelete.value = null
  } catch (err) {
    deleteError.value = extractApiError(err, 'Erro ao excluir conta.')
  } finally {
    isDeleting.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-bold text-slate-800">Contas</h1>
      <div>
        <BaseButton variant="primary" @click="goToNewAccount">Nova conta</BaseButton>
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
      v-if="isLoading && !accounts.length"
      class="p-12 text-center text-slate-500 bg-white rounded-xl shadow-sm border border-slate-100"
    >
      Carregando contas...
    </div>

    <div
      v-else-if="!accounts.length && !error"
      class="p-12 text-center bg-white rounded-xl shadow-sm border border-slate-100 space-y-4"
    >
      <p class="text-slate-500">Nenhuma conta cadastrada</p>
      <div class="inline-block">
        <BaseButton variant="primary" @click="goToNewAccount">Nova conta</BaseButton>
      </div>
    </div>

    <template v-else-if="accounts.length">
      <AccountsList :accounts="accounts" @edit="goToEdit" @delete="askDelete">
        <template #account-extra="{ account }">
          <div class="flex flex-wrap items-center gap-2 mt-2">
            <CardChips :cards="account.cards ?? []" />
            <router-link
              :to="{ name: 'CardCreate', query: { accountId: account.accountId } }"
              class="text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              + cadastrar cartão
            </router-link>
          </div>
        </template>
      </AccountsList>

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
      :isOpen="!!accountToDelete"
      title="Excluir conta"
      data-test="delete-modal"
      @close="closeDeleteModal"
    >
      <p v-if="accountToDelete">
        Tem certeza que deseja excluir a conta {{ accountDisplayName(accountToDelete) }}?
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
