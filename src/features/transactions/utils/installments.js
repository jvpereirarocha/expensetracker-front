import { toApiCurrency } from '@/utils/formatters'

export const MIN_INSTALLMENTS = 2
export const MAX_INSTALLMENTS = 96

// Mesma regra do back: cada parcela = total ÷ N arredondado para baixo (centavos);
// a sobra vai na 1ª. Total menor que N centavos → null (o back recusa).
export const splitInstallments = (totalCents, count) => {
  if (totalCents < count) return null
  const base = Math.floor(totalCents / count)
  return [totalCents - base * (count - 1), ...Array(count - 1).fill(base)]
}

const brl = (cents) => toApiCurrency(cents / 100)

export const installmentPreview = (totalCents, count) => {
  if (totalCents <= 0) return ''
  const parts = splitInstallments(totalCents, count)
  if (parts === null) return `Valor pequeno demais para ${count} parcelas`
  const [first, rest = first] = parts
  const text = `${count}x de ${brl(rest)}`
  return first === rest ? text : `${text} (1ª de ${brl(first)})`
}

// "2/10" → { current: 2, total: 10 }
export const parseInstallment = (value) => {
  const match = /^(\d+)\/(\d+)$/.exec(value ?? '')
  if (!match) return null
  return { current: Number(match[1]), total: Number(match[2]) }
}

export const isValidInstallmentCount = (value) => {
  if (value === '' || value === null || value === undefined) return false
  const number = Number(value)
  return Number.isInteger(number) && number >= MIN_INSTALLMENTS && number <= MAX_INSTALLMENTS
}

export const toCents = (amount) => {
  const number = Number(amount)
  return Number.isFinite(number) ? Math.round(number * 100) : 0
}
