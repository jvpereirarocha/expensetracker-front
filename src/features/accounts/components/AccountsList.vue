<script setup>
import { accountDisplayName, accountSubtitle } from '@/features/accounts/utils/accountDisplay'
import { isNegativeCurrency } from '@/utils/formatters'

defineProps({
  accounts: { type: Array, required: true },
})

defineEmits(['edit', 'delete'])
</script>

<template>
  <ul class="bg-white rounded-xl shadow-sm border border-slate-100 divide-y divide-slate-100">
    <li
      v-for="account in accounts"
      :key="account.accountId"
      data-test="account-row"
      class="flex items-center gap-4 px-6 py-4"
    >
      <div class="flex-1 min-w-0">
        <p data-test="account-name" class="font-medium text-slate-800 truncate">
          {{ accountDisplayName(account) }}
        </p>
        <p class="text-sm text-slate-500 truncate">{{ accountSubtitle(account) }}</p>
        <!-- Espaço para a spec 2 (cartões vinculados à conta) -->
        <slot name="account-extra" :account="account" />
      </div>

      <span
        data-test="account-balance"
        class="font-semibold whitespace-nowrap"
        :class="isNegativeCurrency(account.currentBalance) ? 'text-red-600' : 'text-slate-800'"
      >
        {{ account.currentBalance }}
      </span>

      <div class="flex items-center gap-1">
        <button
          type="button"
          aria-label="Editar conta"
          class="p-2 text-slate-400 hover:text-indigo-600 transition-colors"
          @click="$emit('edit', account)"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
            ></path>
          </svg>
        </button>
        <button
          type="button"
          aria-label="Excluir conta"
          class="p-2 text-slate-400 hover:text-red-600 transition-colors"
          @click="$emit('delete', account)"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
            ></path>
          </svg>
        </button>
      </div>
    </li>
  </ul>
</template>
