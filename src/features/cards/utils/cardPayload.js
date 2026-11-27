import { toApiCurrency, fromApiCurrency } from '@/utils/formatters'

const MAX_NAME_LENGTH = 60
const FOUR_DIGITS = /^\d{4}$/

export const isValidDay = (value) => {
  if (value === null || value === undefined || String(value).trim() === '') return false
  const day = Number(value)
  return Number.isInteger(day) && day >= 1 && day <= 31
}

// Erros por campo; objeto vazio = formulário válido
export const validateCardForm = (form) => {
  const errors = {}
  if (!form.accountId) errors.accountId = 'Escolha a conta'

  const name = (form.name ?? '').trim()
  if (!name) errors.name = 'Informe o nome'
  else if (name.length > MAX_NAME_LENGTH) errors.name = 'Máximo de 60 caracteres'

  const digits = (form.lastFourDigits ?? '').trim()
  if (digits && !FOUR_DIGITS.test(digits)) errors.lastFourDigits = 'Informe só os 4 últimos dígitos'

  if (!isValidDay(form.closingDay)) errors.closingDay = 'Informe um dia entre 1 e 31'
  if (!isValidDay(form.dueDay)) errors.dueDay = 'Informe um dia entre 1 e 31'
  return errors
}

// Valores do formulário → corpo do POST/PATCH /api/v1/cards
export const buildCardPayload = (form, { isEditing }) => {
  const payload = {
    accountId: form.accountId,
    name: form.name.trim(),
    closingDay: Number(form.closingDay),
    dueDay: Number(form.dueDay),
  }

  // Dígitos/limite vazios: criação omite; edição envia null (apaga no back)
  const digits = (form.lastFourDigits ?? '').trim()
  if (digits) payload.lastFourDigits = digits
  else if (isEditing) payload.lastFourDigits = null

  // Limite 0 = sem limite (o back rejeita valor ≤ 0)
  const limit = Number(form.creditLimit) || 0
  if (limit > 0) payload.creditLimit = toApiCurrency(limit)
  else if (isEditing) payload.creditLimit = null

  return payload
}

// Cartão vindo da API → valores do formulário
export const toCardForm = (card) => ({
  accountId: card.accountId,
  name: card.name,
  lastFourDigits: card.lastFourDigits ?? '',
  closingDay: card.closingDay,
  dueDay: card.dueDay,
  creditLimit: card.creditLimit ? fromApiCurrency(card.creditLimit) : 0,
})
