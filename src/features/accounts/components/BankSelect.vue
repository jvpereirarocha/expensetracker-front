<script setup>
import { ref, computed, watch } from 'vue'
import { useDebounceFn } from '@vueuse/core'
import { useAccounts } from '@/features/accounts/composables/useAccounts'

const MAX_RESULTS = 50

const props = defineProps({
  modelValue: { type: Number, default: null },
  // Banco atual da conta (edição): mostra o nome sem buscar
  initialBank: { type: Object, default: null },
  id: { type: String, default: 'bank' },
  label: { type: String, default: 'Banco' },
})

const emit = defineEmits(['update:modelValue'])

const { banks, searchBanks } = useAccounts()

const text = ref('')
const isOpen = ref(false)
const hasSearched = ref(false)
const highlighted = ref(-1)

const bankLabel = (bank) =>
  bank.code !== null && bank.code !== undefined ? `${bank.code} — ${bank.name}` : bank.name

const results = computed(() => banks.value.slice(0, MAX_RESULTS))
const listboxId = computed(() => `${props.id}-listbox`)

watch(
  () => props.initialBank,
  (bank) => {
    if (bank && bank.bankId === props.modelValue) text.value = bankLabel(bank)
  },
  { immediate: true },
)

const runSearch = async (search) => {
  await searchBanks(search)
  hasSearched.value = true
  highlighted.value = -1
  isOpen.value = true
}

const debouncedSearch = useDebounceFn(runSearch, 300)

const onInput = (event) => {
  text.value = event.target.value
  // Digitar depois de escolher desfaz a escolha
  if (props.modelValue !== null) emit('update:modelValue', null)
  debouncedSearch(text.value.trim())
}

const onFocus = () => {
  if (!text.value.trim()) {
    runSearch('')
  } else if (props.modelValue === null && hasSearched.value) {
    isOpen.value = true
  }
}

const choose = (bank) => {
  text.value = bankLabel(bank)
  isOpen.value = false
  highlighted.value = -1
  emit('update:modelValue', bank.bankId)
}

const onKeydown = (event) => {
  if (event.key === 'Escape') {
    isOpen.value = false
    return
  }
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    if (!results.value.length) return
    isOpen.value = true
    const step = event.key === 'ArrowDown' ? 1 : -1
    const last = results.value.length - 1
    highlighted.value = Math.min(Math.max(highlighted.value + step, 0), last)
    return
  }
  if (event.key === 'Enter' && isOpen.value) {
    // Não submete o formulário enquanto a lista está aberta
    event.preventDefault()
    const bank = results.value[highlighted.value]
    if (bank) choose(bank)
  }
}
</script>

<template>
  <div class="flex flex-col gap-1">
    <label :for="id" class="text-sm font-medium text-slate-700">{{ label }}</label>
    <div class="relative">
      <input
        :id="id"
        type="text"
        role="combobox"
        autocomplete="off"
        placeholder="Busque pelo nome ou código"
        :value="text"
        :aria-expanded="isOpen"
        :aria-controls="listboxId"
        :aria-activedescendant="highlighted >= 0 ? `${id}-option-${highlighted}` : undefined"
        class="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-shadow"
        @input="onInput"
        @focus="onFocus"
        @blur="isOpen = false"
        @keydown="onKeydown"
      />

      <ul
        v-if="isOpen && results.length"
        :id="listboxId"
        role="listbox"
        class="absolute z-10 mt-1 w-full max-h-64 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-lg text-sm"
      >
        <li
          v-for="(bank, index) in results"
          :id="`${id}-option-${index}`"
          :key="bank.bankId"
          role="option"
          :aria-selected="bank.bankId === modelValue"
          class="px-4 py-2 cursor-pointer"
          :class="index === highlighted ? 'bg-indigo-50 text-indigo-700' : 'hover:bg-slate-50'"
          @mousedown.prevent="choose(bank)"
        >
          {{ bankLabel(bank) }}
        </li>
      </ul>

      <div
        v-else-if="isOpen && hasSearched"
        class="absolute z-10 mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg px-4 py-2 text-sm text-slate-500"
      >
        Nenhum banco encontrado
      </div>
    </div>
  </div>
</template>
