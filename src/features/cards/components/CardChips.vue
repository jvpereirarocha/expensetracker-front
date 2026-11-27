<script setup>
import { cardDisplayName } from '@/features/cards/utils/cardDisplay'

defineProps({
  cards: { type: Array, default: () => [] },
})
</script>

<template>
  <router-link
    v-for="card in cards"
    :key="card.cardId"
    :to="{ name: 'CardDetail', params: { id: card.cardId } }"
    class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors"
  >
    {{ cardDisplayName(card) }}
  </router-link>
</template>
