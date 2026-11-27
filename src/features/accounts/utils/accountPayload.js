import { toApiCurrency, fromApiCurrency, toApiDate, fromApiDate } from '@/utils/formatters'

// Valores do formulário → corpo do POST/PATCH /api/v1/accounts
export const buildAccountPayload = (form, { isEditing }) => {
  const payload = {
    bankId: form.bankId,
    accountType: form.accountType,
    initialBalance: toApiCurrency(form.initialBalance),
  }

  // Apelido vazio: criação omite; edição envia null (apaga no back)
  const nickname = (form.nickname ?? '').trim()
  if (nickname) payload.nickname = nickname
  else if (isEditing) payload.nickname = null

  // Data vazia: omitir (na criação o back usa hoje; null é rejeitado no PATCH)
  if (form.initialBalanceDate) payload.initialBalanceDate = toApiDate(form.initialBalanceDate)

  return payload
}

// Conta vinda da API → valores do formulário
export const toAccountForm = (account) => ({
  bankId: account.bank.bankId,
  accountType: account.accountType,
  nickname: account.nickname ?? '',
  initialBalance: fromApiCurrency(account.initialBalance),
  initialBalanceDate: fromApiDate(account.initialBalanceDate),
})
