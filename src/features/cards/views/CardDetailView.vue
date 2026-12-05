<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAccounts } from '@/features/accounts/composables/useAccounts'
import { useCards } from '@/features/cards/composables/useCards'
import { useCardInvoices } from '@/features/cards/composables/useCardInvoices'
import InvoicePanel from '@/features/cards/components/InvoicePanel.vue'
import PayInvoiceModal from '@/features/cards/components/PayInvoiceModal.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { cardDisplayName, cardSchedule } from '@/features/cards/utils/cardDisplay'
import { accountNamesById } from '@/features/cards/utils/accountNames'
import {
  initialSelection,
  invoiceYears,
  invoicesOfYear,
  neighbors,
  pickInvoiceInYear,
} from '@/features/cards/utils/invoiceSelection'
import { extractApiError } from '@/utils/apiError'

const route = useRoute()
const router = useRouter()

const { loadAllAccounts } = useAccounts()
const { getCard } = useCards()
const { loadInvoices, loadInvoice, loadCategories, categoryName, payInvoice } = useCardInvoices()

const cardId = computed(() => route.params.id)

const isLoading = ref(true)
const loadError = ref('')
const card = ref(null)
const accountName = ref('')

// Lista completa (anos do select) e lista do ano escolhido (navegação)
const allInvoices = ref([])
const yearInvoices = ref([])
const selectedYear = ref(null)
const selectedId = ref(null)
const invoiceDetail = ref(null)
const invoiceError = ref('')
const isInvoiceLoading = ref(false)
// Falha ao listar as faturas do cartão (o cabeçalho do cartão continua visível)
const invoicesListError = ref('')

// Trabalho assíncrono que termina depois de sair da página não mexe em rota/URL
let isActive = true
onBeforeUnmount(() => {
  isActive = false
})

const years = computed(() => invoiceYears(allInvoices.value))
const selectedSummary = computed(
  () => yearInvoices.value.find((invoice) => invoice.invoiceId === selectedId.value) ?? null,
)
// Detalhe quando já chegou; senão o resumo da lista
const shownInvoice = computed(() =>
  invoiceDetail.value?.invoiceId === selectedId.value ? invoiceDetail.value : selectedSummary.value,
)
const purchases = computed(() =>
  invoiceDetail.value?.invoiceId === selectedId.value ? invoiceDetail.value.purchases : null,
)
const around = computed(() => neighbors(yearInvoices.value, selectedId.value))

const headerDetails = computed(() => {
  if (!card.value) return ''
  const parts = [cardSchedule(card.value)]
  if (card.value.creditLimit) parts.push(`Limite ${card.value.creditLimit}`)
  return parts.join(' · ')
})

const queryNumber = (value) => {
  const number = Number(value)
  return Number.isInteger(number) && number > 0 ? number : null
}

const yearOf = (invoiceId) =>
  [...yearInvoices.value, ...allInvoices.value].find((invoice) => invoice.invoiceId === invoiceId)
    ?.referenceYear ?? selectedYear.value

const selectInvoice = async (invoiceId) => {
  if (!isActive) return
  selectedId.value = invoiceId
  invoiceError.value = ''
  // Ano da própria fatura: durante uma troca de ano em andamento, não mistura ano novo e fatura antiga
  router.replace({ query: { year: yearOf(invoiceId), invoice: invoiceId } })
  isInvoiceLoading.value = true
  try {
    const detail = await loadInvoice(cardId.value, invoiceId)
    // null = resposta de uma escolha que já foi substituída
    if (detail) invoiceDetail.value = detail
  } catch (err) {
    if (selectedId.value === invoiceId) {
      invoiceError.value = extractApiError(err, 'Erro ao carregar fatura.')
    }
  } finally {
    if (selectedId.value === invoiceId) isInvoiceLoading.value = false
  }
}

const changeYear = async (year) => {
  const previousYear = selectedYear.value
  selectedYear.value = year
  invoiceError.value = ''
  try {
    const list = await loadInvoices(cardId.value, year)
    if (!list || !isActive) return
    yearInvoices.value = list
    const chosen = pickInvoiceInYear(list)
    if (chosen) await selectInvoice(chosen.invoiceId)
  } catch (err) {
    // Volta o select para o ano que o painel e as setas ainda mostram
    if (selectedYear.value === year) selectedYear.value = previousYear
    invoiceError.value = extractApiError(err, 'Erro ao carregar faturas.')
  }
}

const loadAccountName = async (accountId) => {
  try {
    const accounts = await loadAllAccounts()
    accountName.value = accountNamesById(accounts)[accountId] ?? ''
  } catch (err) {
    console.error('Erro ao carregar contas:', err)
  }
}

onMounted(async () => {
  loadCategories()
  // Faturas em paralelo, mas uma falha nelas não esconde o cartão
  const invoicesRequest = loadInvoices(cardId.value).catch((err) => {
    invoicesListError.value = extractApiError(err, 'Erro ao carregar faturas.')
    return null
  })
  try {
    const loadedCard = await getCard(cardId.value)
    const invoices = await invoicesRequest
    if (!isActive) return
    card.value = loadedCard
    allInvoices.value = invoices ?? []
    loadAccountName(loadedCard.accountId)

    const initial = initialSelection(allInvoices.value, {
      invoiceId: queryNumber(route.query.invoice),
      year: queryNumber(route.query.year),
    })
    if (initial.invoiceId !== null) {
      selectedYear.value = initial.year
      // Mesmos dados de ?year=<ano>; sem requisição extra na abertura
      yearInvoices.value = invoicesOfYear(allInvoices.value, initial.year)
      selectInvoice(initial.invoiceId)
    }
  } catch (err) {
    if (!isActive) return
    if (err?.response?.status === 404) {
      router.replace({ name: 'Cards', state: { notice: 'Cartão não encontrado' } })
      return
    }
    loadError.value = extractApiError(err, 'Erro ao carregar cartão.')
  } finally {
    isLoading.value = false
  }
})

const isPayOpen = ref(false)
const isPaying = ref(false)
const payError = ref('')

const openPay = () => {
  payError.value = ''
  isPayOpen.value = true
}

// Durante o pagamento o modal fica aberto: o resultado (ou o erro) aparece nele
const closePay = () => {
  if (!isPaying.value) isPayOpen.value = false
}

const confirmPay = async (paidAt) => {
  if (isPaying.value) return
  isPaying.value = true
  payError.value = ''
  const invoiceId = selectedId.value
  try {
    const paid = await payInvoice(cardId.value, invoiceId, paidAt)
    isPayOpen.value = false
    // A resposta já é a fatura paga: mostra antes (e mesmo se) o recarregamento falhar
    if (paid?.invoiceId === invoiceId) {
      invoiceDetail.value = paid
      const markPaid = (list) =>
        list.map((invoice) =>
          invoice.invoiceId === invoiceId
            ? { ...invoice, status: paid.status, paidAt: paid.paidAt }
            : invoice,
        )
      allInvoices.value = markPaid(allInvoices.value)
      yearInvoices.value = markPaid(yearInvoices.value)
    }
    // Recarrega a lista (status nos anos/setas) e a fatura atual (status e "Paga em")
    const list = await loadInvoices(cardId.value)
    if (!isActive) return
    if (list) {
      allInvoices.value = list
      yearInvoices.value = invoicesOfYear(list, selectedYear.value)
    }
    await selectInvoice(invoiceId)
  } catch (err) {
    if (isPayOpen.value) payError.value = extractApiError(err, 'Erro ao pagar fatura.')
    else invoiceError.value = extractApiError(err, 'Erro ao carregar faturas.')
  } finally {
    isPaying.value = false
  }
}

const goToEdit = () => router.push({ name: 'CardEdit', params: { id: cardId.value } })
</script>

<template>
  <div class="max-w-4xl mx-auto space-y-6">
    <div
      v-if="loadError"
      class="p-4 bg-red-50 text-red-700 rounded-lg text-sm border border-red-100"
    >
      {{ loadError }}
    </div>

    <div
      v-if="isLoading"
      class="p-12 text-center text-slate-500 bg-white rounded-xl shadow-sm border border-slate-100"
    >
      Carregando cartão...
    </div>

    <template v-else-if="card">
      <div data-test="card-header" class="flex items-start justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900">
            <span data-test="card-name">{{ cardDisplayName(card) }}</span>
            <span v-if="accountName" class="text-slate-500 font-normal"> · {{ accountName }}</span>
          </h1>
          <p class="text-sm text-slate-500 mt-1">{{ headerDetails }}</p>
        </div>
        <div>
          <BaseButton variant="outline" @click="goToEdit">Editar</BaseButton>
        </div>
      </div>

      <div v-if="years.length" class="flex items-center gap-2">
        <label for="invoiceYear" class="text-sm font-medium text-slate-700">Faturas de</label>
        <select
          id="invoiceYear"
          :value="selectedYear"
          class="px-3 py-1.5 border border-slate-300 rounded-lg bg-white text-sm focus:ring-2 focus:ring-indigo-600"
          @change="changeYear(Number($event.target.value))"
        >
          <option v-for="year in years" :key="year" :value="year">{{ year }}</option>
        </select>
      </div>

      <InvoicePanel
        v-if="shownInvoice"
        :invoice="shownInvoice"
        :purchases="purchases"
        :isLoading="isInvoiceLoading"
        :error="invoiceError"
        :hasOlder="around.older !== null"
        :hasNewer="around.newer !== null"
        :categoryName="categoryName"
        @older="selectInvoice(around.older)"
        @newer="selectInvoice(around.newer)"
        @pay="openPay"
      />
      <div
        v-else-if="invoiceError"
        class="p-4 bg-red-50 text-red-700 rounded-lg text-sm border border-red-100"
      >
        {{ invoiceError }}
      </div>

      <div
        v-else-if="invoicesListError"
        class="p-4 bg-red-50 text-red-700 rounded-lg text-sm border border-red-100"
      >
        {{ invoicesListError }}
      </div>

      <div
        v-else-if="!allInvoices.length"
        class="p-12 text-center text-slate-500 bg-white rounded-xl shadow-sm border border-slate-100"
      >
        Nenhuma fatura ainda. As faturas aparecem quando você registrar compras no cartão.
      </div>

      <PayInvoiceModal
        :isOpen="isPayOpen"
        :invoice="shownInvoice"
        :isPaying="isPaying"
        :error="payError"
        @close="closePay"
        @confirm="confirmPay"
      />
    </template>
  </div>
</template>
