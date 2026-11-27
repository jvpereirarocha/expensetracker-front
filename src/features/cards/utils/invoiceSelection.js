// Regras de escolha de fatura na tela do cartão.
// Listas sempre na ordem do back: da mais recente para a mais antiga (ano/mês de referência).

export const invoiceYears = (invoices) => [
  ...new Set(invoices.map((invoice) => invoice.referenceYear)),
]

// `open` mais antiga (na etapa 3, parcelas criam faturas futuras também `open`); sem `open`, a
// mais recente
export const pickInvoiceInYear = (invoices) => {
  const open = invoices.filter((invoice) => invoice.status === 'open')
  return open.at(-1) ?? invoices[0] ?? null
}

const ofYear = (invoices, year) => invoices.filter((invoice) => invoice.referenceYear === year)

// Seleção inicial a partir da lista completa e dos parâmetros da URL (?year=, ?invoice=)
export const initialSelection = (all, { invoiceId = null, year = null } = {}) => {
  if (!all.length) return { year: null, invoiceId: null }

  const fromQuery = all.find((invoice) => invoice.invoiceId === invoiceId) ?? null

  if (invoiceYears(all).includes(year)) {
    if (fromQuery?.referenceYear === year) return { year, invoiceId: fromQuery.invoiceId }
    return { year, invoiceId: pickInvoiceInYear(ofYear(all, year)).invoiceId }
  }

  const chosen = fromQuery ?? pickInvoiceInYear(all)
  return { year: chosen.referenceYear, invoiceId: chosen.invoiceId }
}

// Setas: ‹ = mais antiga (próximo item), › = mais recente (item anterior)
export const neighbors = (invoices, invoiceId) => {
  const index = invoices.findIndex((invoice) => invoice.invoiceId === invoiceId)
  if (index === -1) return { older: null, newer: null }
  return {
    older: invoices[index + 1]?.invoiceId ?? null,
    newer: invoices[index - 1]?.invoiceId ?? null,
  }
}

export { ofYear as invoicesOfYear }
