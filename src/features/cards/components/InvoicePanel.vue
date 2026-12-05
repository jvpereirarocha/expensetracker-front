<script setup>
import { computed } from 'vue'
import { invoiceStatus } from '@/features/cards/constants/invoiceStatus'
import { monthName } from '@/features/cards/utils/cardDisplay'

const props = defineProps({
  // Resumo (lista) ou detalhe (com `purchases`) da fatura escolhida
  invoice: { type: Object, required: true },
  purchases: { type: Array, default: null },
  isLoading: { type: Boolean, default: false },
  error: { type: String, default: '' },
  hasOlder: { type: Boolean, default: false },
  hasNewer: { type: Boolean, default: false },
  categoryName: { type: Function, required: true },
})

defineEmits(['older', 'newer', 'pay'])

// Mês da fatura = mês de referência (vencimento)
const title = computed(
  () => `Fatura de ${monthName(props.invoice.referenceMonth)}/${props.invoice.referenceYear}`,
)
const status = computed(() => invoiceStatus[props.invoice.status])
// Pagar só fatura aberta ou fechada (o back recusa a já paga)
const canPay = computed(() => ['open', 'closed'].includes(props.invoice.status))
</script>

<template>
  <section
    data-test="invoice-panel"
    class="bg-white rounded-xl shadow-sm border border-slate-100 p-6 space-y-4"
  >
    <div class="flex items-center justify-between gap-4">
      <div class="flex items-center gap-2">
        <button
          type="button"
          aria-label="Fatura anterior"
          :disabled="!hasOlder"
          class="p-2 rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          @click="$emit('older')"
        >
          ‹
        </button>
        <h2 data-test="invoice-title" class="text-lg font-semibold text-slate-800">
          {{ title }}
        </h2>
        <button
          type="button"
          aria-label="Próxima fatura"
          :disabled="!hasNewer"
          class="p-2 rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          @click="$emit('newer')"
        >
          ›
        </button>
      </div>
      <div class="flex items-center gap-3">
        <span
          v-if="status"
          data-test="invoice-status"
          class="px-2.5 py-1 rounded-full text-xs font-medium"
          :class="status.classes"
        >
          {{ status.label }}
        </span>
        <button
          v-if="canPay"
          type="button"
          class="px-3 py-1.5 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
          @click="$emit('pay')"
        >
          Pagar fatura
        </button>
      </div>
    </div>

    <p class="text-sm text-slate-500">
      Fecha {{ invoice.closingDate }} · Vence {{ invoice.dueDate }}
      <span v-if="invoice.paidAt"> · Paga em {{ invoice.paidAt }}</span>
    </p>

    <p class="text-slate-700">
      Total <span class="text-xl font-bold text-slate-900">{{ invoice.total }}</span>
    </p>

    <div v-if="error" class="p-3 bg-red-50 text-red-700 rounded-lg text-sm border border-red-100">
      {{ error }}
    </div>

    <p v-else-if="isLoading || purchases === null" class="text-sm text-slate-500">
      Carregando compras...
    </p>

    <p v-else-if="!purchases.length" class="text-sm text-slate-500 border-t border-slate-100 pt-4">
      Nenhuma compra nesta fatura
    </p>

    <ul v-else class="divide-y divide-slate-100 border-t border-slate-100">
      <li
        v-for="purchase in purchases"
        :key="purchase.transactionId"
        data-test="purchase-row"
        class="grid grid-cols-[auto_1fr_auto_auto] gap-4 py-3 text-sm"
      >
        <span class="text-slate-500">{{ purchase.registrationDate }}</span>
        <span class="flex items-center gap-1.5 min-w-0">
          <span data-test="purchase-description" class="text-slate-800 truncate">{{
            purchase.description
          }}</span>
          <span
            v-if="purchase.installment"
            data-test="purchase-installment"
            class="shrink-0 px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-xs"
            >{{ purchase.installment }}</span
          >
        </span>
        <span class="text-slate-500">{{ categoryName(purchase.categoryId) }}</span>
        <span class="text-slate-800 font-medium text-right">
          {{ purchase.amount }}
          <span v-if="purchase.purchaseAmount" class="block text-xs font-normal text-slate-500">
            de {{ purchase.purchaseAmount }}
          </span>
        </span>
      </li>
    </ul>
  </section>
</template>
