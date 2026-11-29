import { toApiCurrency, fromApiCurrency, toApiDate, fromApiDate } from '@/utils/formatters'
import { parseInstallment } from '@/features/transactions/utils/installments'

const ACCOUNT_METHODS = ['cash', 'pix']

// Formulário → corpo de POST/PUT. Sem meio de pagamento, o corpo é o mesmo de antes
// (inclusive os padrões herdados) + os campos novos nulos.
export const buildTransactionPayload = (form) => {
  const method = form.paymentMethod ?? null
  const isCard = method === 'credit_card'

  return {
    description: form.description,
    amount: toApiCurrency(form.amount),
    typeOfTransaction: form.typeOfTransaction || 'expense',
    category: form.category,
    registrationDate: form.registrationDate
      ? toApiDate(form.registrationDate)
      : toApiDate(new Date().toISOString().split('T')[0]),
    // Compra no cartão: o back usa o vencimento e o status da fatura
    dueDate: !isCard && form.dueDate ? toApiDate(form.dueDate) : '',
    status: isCard ? 'not_paid' : form.status || 'NOT_PAID',
    paymentMethod: method,
    accountId: ACCOUNT_METHODS.includes(method) ? (form.accountId ?? null) : null,
    cardId: isCard ? (form.cardId ?? null) : null,
    installments: isCard && form.isInstallment ? Number(form.installments) : 1,
  }
}

// Resposta do GET → dados iniciais do formulário. Parcela abre como a compra inteira.
export const toTransactionForm = (data, categoryName) => {
  const installment = parseInstallment(data.installment)

  return {
    description: data.description,
    amount: fromApiCurrency(installment ? (data.purchaseAmount ?? data.amount) : data.amount),
    typeOfTransaction: data.typeOfTransaction,
    // O back pede o NOME da categoria no POST/PUT
    category: categoryName(data.categoryId),
    registrationDate: fromApiDate(
      installment ? (data.purchaseDate ?? data.registrationDate) : data.registrationDate,
    ),
    dueDate: fromApiDate(data.dueDate),
    status: data.status || 'NOT_PAID',
    paymentMethod: data.paymentMethod ?? null,
    accountId: data.accountId ?? null,
    cardId: data.cardId ?? null,
    isInstallment: installment !== null,
    installments: installment ? installment.total : 2,
  }
}

export const installmentNotice = (data) => {
  const installment = parseInstallment(data.installment)
  if (!installment) return ''
  const { current, total } = installment
  return `Esta é a parcela ${current} de ${total}. Alterar esta compra altera todas as ${total} parcelas.`
}
