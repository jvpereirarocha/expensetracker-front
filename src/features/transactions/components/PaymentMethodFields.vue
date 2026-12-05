<script setup>
import { computed } from 'vue'
import { paymentMethodLabels } from '@/features/transactions/constants/paymentMethods'
import {
  MIN_INSTALLMENTS,
  MAX_INSTALLMENTS,
  installmentPreview,
  isValidInstallmentCount,
  splitInstallments,
  toCents,
} from '@/features/transactions/utils/installments'
import { cardDisplayName } from '@/features/cards/utils/cardDisplay'
import { accountDisplayName } from '@/features/accounts/utils/accountDisplay'

const paymentMethod = defineModel('paymentMethod', { default: null })
const accountId = defineModel('accountId', { default: null })
const cardId = defineModel('cardId', { default: null })
const isInstallment = defineModel('isInstallment', { default: false })
const installments = defineModel('installments', { default: MIN_INSTALLMENTS })

const props = defineProps({
  isIncome: { type: Boolean, default: false },
  amount: { type: [Number, String], default: '' },
  accounts: { type: Array, default: () => [] },
  cards: { type: Array, default: () => [] },
  // Mensagem de validação vinda do formulário (conta/cartão não escolhido)
  error: { type: String, default: '' },
  // Falha ao carregar as listas: não é o mesmo que "nenhuma cadastrada"
  accountsLoadFailed: { type: Boolean, default: false },
  cardsLoadFailed: { type: Boolean, default: false },
})

const methodOptions = computed(() =>
  Object.entries(paymentMethodLabels).filter(([key]) => !props.isIncome || key !== 'credit_card'),
)
const needsAccount = computed(() => ['cash', 'pix'].includes(paymentMethod.value))
const isCard = computed(() => paymentMethod.value === 'credit_card')

const countIsValid = computed(() => isValidInstallmentCount(installments.value))
const totalCents = computed(() => toCents(props.amount))
const preview = computed(() => {
  if (!countIsValid.value) return `Informe de ${MIN_INSTALLMENTS} a ${MAX_INSTALLMENTS} parcelas`
  return installmentPreview(totalCents.value, Number(installments.value))
})
const previewIsError = computed(
  () =>
    !countIsValid.value ||
    (totalCents.value > 0 &&
      splitInstallments(totalCents.value, Number(installments.value)) === null),
)
</script>

<template>
  <div class="flex flex-col gap-1">
    <label for="paymentMethod" class="text-sm font-medium text-slate-700">Meio de pagamento</label>
    <select
      id="paymentMethod"
      v-model="paymentMethod"
      class="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-600 bg-white"
    >
      <option :value="null">Nenhum</option>
      <option v-for="[key, label] in methodOptions" :key="key" :value="key">{{ label }}</option>
    </select>
  </div>

  <div v-if="needsAccount" class="flex flex-col gap-1">
    <template v-if="accounts.length">
      <label for="account" class="text-sm font-medium text-slate-700">Conta</label>
      <select
        id="account"
        v-model="accountId"
        class="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-600 bg-white"
      >
        <option :value="null" disabled>Selecione...</option>
        <option v-for="account in accounts" :key="account.accountId" :value="account.accountId">
          {{ accountDisplayName(account) }}
        </option>
      </select>
    </template>
    <p v-else-if="accountsLoadFailed" class="text-sm text-red-600 pt-6">
      Não foi possível carregar as contas. Recarregue a página para tentar de novo.
    </p>
    <p v-else class="text-sm text-slate-500 pt-6">
      Nenhuma conta cadastrada ·
      <RouterLink
        :to="{ name: 'AccountCreate' }"
        class="font-semibold text-indigo-600 hover:text-indigo-700"
        >+ cadastrar conta</RouterLink
      >
    </p>
    <p v-if="error" class="text-xs text-red-600">{{ error }}</p>
  </div>

  <div v-if="isCard" class="flex flex-col gap-1">
    <template v-if="cards.length">
      <div class="flex justify-between items-center">
        <label for="card" class="text-sm font-medium text-slate-700">Cartão</label>
        <RouterLink
          :to="{ name: 'CardCreate' }"
          class="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >+ cadastrar cartão</RouterLink
        >
      </div>
      <select
        id="card"
        v-model="cardId"
        class="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-600 bg-white"
      >
        <option :value="null" disabled>Selecione...</option>
        <option v-for="card in cards" :key="card.cardId" :value="card.cardId">
          {{ cardDisplayName(card) }}
        </option>
      </select>
    </template>
    <p v-else-if="cardsLoadFailed" class="text-sm text-red-600 pt-6">
      Não foi possível carregar os cartões. Recarregue a página para tentar de novo.
    </p>
    <p v-else class="text-sm text-slate-500 pt-6">
      Nenhum cartão cadastrado ·
      <RouterLink
        :to="{ name: 'CardCreate' }"
        class="font-semibold text-indigo-600 hover:text-indigo-700"
        >+ cadastrar cartão</RouterLink
      >
    </p>
    <p v-if="error" class="text-xs text-red-600">{{ error }}</p>
  </div>

  <div v-if="isCard" class="md:col-span-2 space-y-3">
    <label class="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
      <input
        id="isInstallment"
        v-model="isInstallment"
        type="checkbox"
        class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
      />
      Parcelar compra
    </label>

    <div v-if="isInstallment" class="flex items-center gap-3">
      <label for="installments" class="text-sm font-medium text-slate-700">Parcelas</label>
      <input
        id="installments"
        v-model="installments"
        type="number"
        :min="MIN_INSTALLMENTS"
        :max="MAX_INSTALLMENTS"
        step="1"
        class="w-24 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-600"
      />
      <span
        v-if="preview"
        data-test="installment-preview"
        class="text-sm"
        :class="previewIsError ? 'text-red-600' : 'text-slate-600'"
      >
        {{ preview }}
      </span>
    </div>

    <p class="text-sm text-slate-500">Vencimento e status seguem a fatura do cartão.</p>
  </div>
</template>
