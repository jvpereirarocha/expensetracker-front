<script setup>
import { ref, computed } from 'vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseCurrencyInput from '@/components/ui/BaseCurrencyInput.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { accountDisplayName } from '@/features/accounts/utils/accountDisplay'
import { cyclePhrase } from '@/features/cards/utils/cyclePhrase'
import { isValidDay, validateCardForm } from '@/features/cards/utils/cardPayload'

const MAX_LIMIT = 999999999999.99

const props = defineProps({
  initialData: { type: Object, default: () => ({}) },
  accounts: { type: Array, default: () => [] },
  isEditing: { type: Boolean, default: false },
  isSaving: { type: Boolean, default: false },
  errorMessage: { type: String, default: '' },
})

const emit = defineEmits(['submit', 'cancel'])

const accountId = ref(props.initialData.accountId ?? null)
const name = ref(props.initialData.name ?? '')
const lastFourDigits = ref(props.initialData.lastFourDigits ?? '')
const closingDay = ref(props.initialData.closingDay ?? '')
const dueDay = ref(props.initialData.dueDay ?? '')
const creditLimit = ref(props.initialData.creditLimit ?? 0)

// Erros aparecem depois da 1ª tentativa de envio; os dígitos também ao sair do campo
const submitted = ref(false)
const digitsTouched = ref(false)

const form = computed(() => ({
  accountId: accountId.value,
  name: name.value,
  lastFourDigits: lastFourDigits.value,
  closingDay: closingDay.value,
  dueDay: dueDay.value,
  creditLimit: Number(creditLimit.value) || 0,
}))

const errors = computed(() => validateCardForm(form.value))
const visibleErrors = computed(() => {
  if (submitted.value) return errors.value
  return digitsTouched.value ? { lastFourDigits: errors.value.lastFourDigits } : {}
})

const phrase = computed(() => {
  if (!isValidDay(closingDay.value) || !isValidDay(dueDay.value)) return []
  return cyclePhrase(new Date(), Number(closingDay.value), Number(dueDay.value))
})

const onSubmit = () => {
  submitted.value = true
  if (props.isSaving || Object.keys(errors.value).length) return
  emit('submit', form.value)
}
</script>

<template>
  <form
    novalidate
    @submit.prevent="onSubmit"
    class="space-y-6 bg-white p-6 rounded-xl shadow-sm border border-slate-100"
  >
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div class="flex flex-col gap-1 md:col-span-2">
        <label for="accountId" class="text-sm font-medium text-slate-700">Conta</label>
        <select
          id="accountId"
          v-model="accountId"
          class="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-600 bg-white"
        >
          <option :value="null" disabled>Selecione a conta</option>
          <option v-for="account in accounts" :key="account.accountId" :value="account.accountId">
            {{ accountDisplayName(account) }}
          </option>
        </select>
        <p v-if="visibleErrors.accountId" class="text-sm text-red-600">
          {{ visibleErrors.accountId }}
        </p>
      </div>

      <div class="flex flex-col gap-1">
        <BaseInput
          id="name"
          label="Nome"
          v-model="name"
          :maxlength="60"
          placeholder="Ex.: Nubank"
        />
        <p v-if="visibleErrors.name" class="text-sm text-red-600">{{ visibleErrors.name }}</p>
      </div>

      <div class="flex flex-col gap-1" @focusout="digitsTouched = true">
        <BaseInput
          id="lastFourDigits"
          label="4 últimos dígitos (opcional)"
          v-model="lastFourDigits"
          :maxlength="4"
          placeholder="1234"
        />
        <p v-if="visibleErrors.lastFourDigits" class="text-sm text-red-600">
          {{ visibleErrors.lastFourDigits }}
        </p>
      </div>

      <div class="flex flex-col gap-1">
        <label for="closingDay" class="text-sm font-medium text-slate-700">Dia de fechamento</label>
        <input
          id="closingDay"
          type="number"
          min="1"
          max="31"
          step="1"
          v-model="closingDay"
          class="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-shadow"
        />
        <p v-if="visibleErrors.closingDay" class="text-sm text-red-600">
          {{ visibleErrors.closingDay }}
        </p>
      </div>

      <div class="flex flex-col gap-1">
        <label for="dueDay" class="text-sm font-medium text-slate-700">Dia de vencimento</label>
        <input
          id="dueDay"
          type="number"
          min="1"
          max="31"
          step="1"
          v-model="dueDay"
          class="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-shadow"
        />
        <p v-if="visibleErrors.dueDay" class="text-sm text-red-600">{{ visibleErrors.dueDay }}</p>
      </div>

      <div
        v-if="phrase.length"
        data-test="cycle-phrase"
        class="md:col-span-2 p-4 bg-indigo-50 text-indigo-800 rounded-lg text-sm space-y-1"
      >
        <p v-for="line in phrase" :key="line">{{ line }}</p>
      </div>

      <p v-if="isEditing" class="md:col-span-2 text-sm text-slate-500">
        Mudar os dias só afeta faturas novas.
      </p>

      <BaseCurrencyInput
        id="creditLimit"
        label="Limite (opcional)"
        v-model="creditLimit"
        :max="MAX_LIMIT"
      />
    </div>

    <div
      v-if="errorMessage"
      class="p-4 bg-red-50 text-red-700 rounded-lg text-sm border border-red-100"
    >
      {{ errorMessage }}
    </div>

    <div class="flex justify-end gap-3 pt-4 border-t border-slate-100">
      <BaseButton type="button" variant="outline" @click="$emit('cancel')">Cancelar</BaseButton>
      <BaseButton type="submit" variant="primary" :isLoading="isSaving">Salvar</BaseButton>
    </div>
  </form>
</template>
