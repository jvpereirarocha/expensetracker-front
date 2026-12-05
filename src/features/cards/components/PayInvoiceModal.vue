<script setup>
import { ref, computed, watch } from 'vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { monthName } from '@/features/cards/utils/cardDisplay'
import { todayIso, toApiDate } from '@/utils/formatters'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  invoice: { type: Object, default: null },
  isPaying: { type: Boolean, default: false },
  error: { type: String, default: '' },
})

const emit = defineEmits(['close', 'confirm'])

const paidAt = ref(todayIso())

// Cada abertura começa em hoje (data local)
watch(
  () => props.isOpen,
  (open) => {
    if (open) paidAt.value = todayIso()
  },
)

const title = computed(() =>
  props.invoice
    ? `Pagar fatura de ${monthName(props.invoice.referenceMonth)}/${props.invoice.referenceYear}`
    : '',
)

const confirm = () => {
  if (props.isPaying || !paidAt.value) return
  emit('confirm', toApiDate(paidAt.value))
}
</script>

<template>
  <BaseModal :isOpen="isOpen" :title="title" @close="emit('close')">
    <div class="space-y-4">
      <p class="text-slate-700">Total: {{ invoice?.total }}</p>
      <div class="flex flex-col gap-1">
        <label for="paidAt" class="text-sm font-medium text-slate-700">Data do pagamento</label>
        <input
          id="paidAt"
          v-model="paidAt"
          type="date"
          required
          class="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-600 bg-white"
        />
      </div>
      <div v-if="error" class="p-3 bg-red-50 text-red-700 rounded-lg text-sm border border-red-100">
        {{ error }}
      </div>
    </div>

    <template #footer>
      <BaseButton variant="outline" :disabled="isPaying" @click="emit('close')"
        >Cancelar</BaseButton
      >
      <BaseButton variant="primary" :disabled="isPaying || !paidAt" @click="confirm"
        >Pagar</BaseButton
      >
    </template>
  </BaseModal>
</template>
