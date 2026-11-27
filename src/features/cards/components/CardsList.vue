<script setup>
import { cardDisplayName, cardSchedule } from '@/features/cards/utils/cardDisplay'

defineProps({
  cards: { type: Array, required: true },
  // accountId → nome da conta; conta ausente → sem nome
  accountNames: { type: Object, default: () => ({}) },
})

defineEmits(['open', 'edit', 'delete'])

const subtitle = (card, accountNames) =>
  [accountNames[card.accountId], cardSchedule(card)].filter(Boolean).join(' · ')
</script>

<template>
  <ul class="bg-white rounded-xl shadow-sm border border-slate-100 divide-y divide-slate-100">
    <li
      v-for="card in cards"
      :key="card.cardId"
      data-test="card-row"
      class="flex items-center gap-4 px-6 py-4 cursor-pointer hover:bg-slate-50 transition-colors"
      @click="$emit('open', card)"
    >
      <div class="flex-1 min-w-0">
        <p class="font-medium text-slate-800 truncate">{{ cardDisplayName(card) }}</p>
        <p data-test="card-subtitle" class="text-sm text-slate-500 truncate">
          {{ subtitle(card, accountNames) }}
        </p>
      </div>

      <span v-if="card.creditLimit" class="text-sm text-slate-600 whitespace-nowrap">
        Limite {{ card.creditLimit }}
      </span>

      <div class="flex items-center gap-1">
        <button
          type="button"
          aria-label="Editar cartão"
          class="p-2 text-slate-400 hover:text-indigo-600 transition-colors"
          @click.stop="$emit('edit', card)"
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
          aria-label="Excluir cartão"
          class="p-2 text-slate-400 hover:text-red-600 transition-colors"
          @click.stop="$emit('delete', card)"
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
