<script setup>
import { ref } from 'vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseCurrencyInput from '@/components/ui/BaseCurrencyInput.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BankSelect from '@/features/accounts/components/BankSelect.vue'
import { accountTypeOptions } from '@/features/accounts/constants/accountTypes'
import { todayIso } from '@/utils/formatters'

const MAX_BALANCE = 999999999999.99

const props = defineProps({
  initialData: { type: Object, default: () => ({}) },
  initialBank: { type: Object, default: null },
  isSaving: { type: Boolean, default: false },
  errorMessage: { type: String, default: '' },
})

const emit = defineEmits(['submit', 'cancel'])

const bankId = ref(props.initialData.bankId ?? null)
const accountType = ref(props.initialData.accountType || 'checking')
const nickname = ref(props.initialData.nickname || '')
const initialBalance = ref(props.initialData.initialBalance ?? 0)
const initialBalanceDate = ref(props.initialData.initialBalanceDate ?? todayIso())

const onSubmit = () => {
  if (!bankId.value || props.isSaving) return
  emit('submit', {
    bankId: bankId.value,
    accountType: accountType.value,
    nickname: nickname.value,
    initialBalance: Number(initialBalance.value) || 0,
    initialBalanceDate: initialBalanceDate.value,
  })
}
</script>

<template>
  <form
    @submit.prevent="onSubmit"
    class="space-y-6 bg-white p-6 rounded-xl shadow-sm border border-slate-100"
  >
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <BankSelect v-model="bankId" :initialBank="initialBank" class="md:col-span-2" />

      <div class="flex flex-col gap-1">
        <label for="accountType" class="text-sm font-medium text-slate-700">Tipo</label>
        <select
          id="accountType"
          v-model="accountType"
          required
          class="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-600 bg-white"
        >
          <option v-for="option in accountTypeOptions" :key="option.value" :value="option.value">
            {{ option.label }}
          </option>
        </select>
      </div>

      <BaseInput
        id="nickname"
        label="Apelido (opcional)"
        v-model="nickname"
        :maxlength="60"
        placeholder="Ex.: Conta principal"
      />

      <BaseCurrencyInput
        id="initialBalance"
        label="Saldo inicial"
        v-model="initialBalance"
        allowNegative
        :max="MAX_BALANCE"
        required
      />

      <div class="flex flex-col gap-1">
        <label for="initialBalanceDate" class="text-sm font-medium text-slate-700">
          Data do saldo (opcional)
        </label>
        <input
          id="initialBalanceDate"
          type="date"
          v-model="initialBalanceDate"
          class="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-shadow"
        />
      </div>
    </div>

    <div
      v-if="errorMessage"
      class="p-4 bg-red-50 text-red-700 rounded-lg text-sm border border-red-100"
    >
      {{ errorMessage }}
    </div>

    <div class="flex justify-end gap-3 pt-4 border-t border-slate-100">
      <BaseButton type="button" variant="outline" @click="$emit('cancel')">Cancelar</BaseButton>
      <BaseButton type="submit" variant="primary" :isLoading="isSaving" :disabled="!bankId">
        Salvar
      </BaseButton>
    </div>
  </form>
</template>
