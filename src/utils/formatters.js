// Conversões entre o formato da API (BRL "R$ 1.234,56", datas "DD/MM/YYYY")
// e o formato dos inputs (número, datas "YYYY-MM-DD").

const brlNumber = (value) =>
  value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// number → "R$ 1.234,56" / "-R$ 150,00" (a API aceita o sinal antes do R$)
export const toApiCurrency = (value) => {
  if (!value) return 'R$ 0,00'
  const number = parseFloat(String(value).replace(',', '.'))
  if (isNaN(number) || number === 0) return 'R$ 0,00'
  const formatted = `R$ ${brlNumber(Math.abs(number))}`
  return number < 0 ? `-${formatted}` : formatted
}

// "R$ 1.234,56" | "R$ -150,00" | "-R$ 150,00" → number. Vazio → '' (comportamento herdado
// do formulário de transações).
export const fromApiCurrency = (value) => {
  if (!value) return ''
  const str = String(value)
  const number = parseFloat(str.replace(/[^\d,]/g, '').replace(',', '.')) || 0
  if (number === 0) return 0
  return str.includes('-') ? -number : number
}

export const isNegativeCurrency = (value) => {
  if (!value) return false
  const number = fromApiCurrency(value)
  return typeof number === 'number' && number < 0
}

// "YYYY-MM-DD" → "DD/MM/YYYY"
export const toApiDate = (isoDate) => {
  if (!isoDate) return ''
  if (isoDate.includes('/')) return isoDate
  const [year, month, day] = isoDate.split('-')
  return `${day}/${month}/${year}`
}

// "DD/MM/YYYY" → "YYYY-MM-DD"
export const fromApiDate = (brDate) => {
  if (!brDate) return ''
  const parts = brDate.split('/')
  if (parts.length !== 3) return brDate
  const [day, month, year] = parts
  return `${year}-${month}-${day}`
}

// Data de hoje no fuso local do navegador, em "YYYY-MM-DD"
export const todayIso = () => {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}
