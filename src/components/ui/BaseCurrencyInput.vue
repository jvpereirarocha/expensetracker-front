<script setup>
import { ref, computed, watch } from 'vue'

const props = defineProps({
  modelValue: { type: [Number, String], default: null },
  label: { type: String, required: true },
  id: { type: String, required: true },
  required: { type: Boolean, default: false },
  placeholder: { type: String, default: '0,00' },
  // Mostra um botão de sinal (+/−) e permite emitir valores negativos
  allowNegative: { type: Boolean, default: false },
  // Valor máximo em reais (em módulo)
  max: { type: Number, default: 1000000 },
})

const emit = defineEmits(['update:modelValue'])
const displayValue = ref('')
// Sinal é estado separado dos dígitos; só usado com allowNegative
const isNegative = ref(false)
const maxCents = computed(() => Math.round(props.max * 100))
const currentValue = ref(0)

const signed = (value) => (props.allowNegative && isNegative.value && value !== 0 ? -value : value)

const formatCurrency = (value) => {
  if (value === null || value === undefined) return ''

  // Remove tudo que não for dígito
  let numericValue = value.toString().replace(/\D/g, '')
  if (!numericValue) {
    currentValue.value = 0
    emit('update:modelValue', 0)
    return ''
  }

  // Limita ao valor máximo (em centavos)
  if (parseInt(numericValue) > maxCents.value) {
    numericValue = String(maxCents.value)
  }

  // Converte para decimal (float)
  const floatValue = parseInt(numericValue) / 100
  currentValue.value = floatValue

  // Emite o valor numérico limpo para o pai
  emit('update:modelValue', signed(floatValue))

  // Retorna a string formatada visualmente (pt-BR)
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(floatValue)
}

// Sincroniza caso o valor venha preenchido do backend (modo edição)
watch(
  () => props.modelValue,
  (newVal) => {
    if (newVal !== null && newVal !== undefined) {
      const number = Number(newVal)
      // Em 0 o sinal não muda: preserva a escolha do usuário antes de digitar
      if (props.allowNegative && number !== 0) {
        isNegative.value = number < 0
      }
      // Transforma "2050.5" em "205050" para a função formatar corretamente
      const stringVal = Math.abs(number).toFixed(2).replace('.', '')
      const formatted = formatCurrency(stringVal)
      if (displayValue.value !== formatted) {
        displayValue.value = formatted
      }
    }
  },
  { immediate: true },
)

const onInput = (event) => {
  displayValue.value = formatCurrency(event.target.value)
}

const toggleSign = () => {
  isNegative.value = !isNegative.value
  emit('update:modelValue', signed(currentValue.value))
}
</script>

<template>
  <div class="flex flex-col gap-1">
    <label :for="id" class="text-sm font-medium text-slate-700">{{ label }}</label>
    <div class="relative">
      <button
        v-if="allowNegative"
        type="button"
        aria-label="Alternar sinal"
        class="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-md border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 transition-colors"
        :class="{ 'text-red-600 border-red-300': isNegative }"
        @click="toggleSign"
      >
        {{ isNegative ? '−' : '+' }}
      </button>
      <span
        class="absolute top-1/2 -translate-y-1/2 text-slate-500 font-medium"
        :class="allowNegative ? 'left-11' : 'left-4'"
        >R$</span
      >
      <input
        :id="id"
        type="text"
        :value="displayValue"
        :placeholder="placeholder"
        :required="required"
        class="w-full pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-shadow"
        :class="allowNegative ? 'pl-18' : 'pl-11'"
        @input="onInput"
      />
    </div>
  </div>
</template>
