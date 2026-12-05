import { paymentMethodLabels } from '@/features/transactions/constants/paymentMethods'

// Texto da coluna "Pagamento": "—", "Pix", "Nubank 2/10"
export const paymentLabel = (transaction, cardNames) => {
  const method = transaction.paymentMethod
  if (!method) return '—'
  if (method !== 'credit_card') return paymentMethodLabels[method] ?? method
  const name = cardNames[transaction.cardId] ?? paymentMethodLabels.credit_card
  return transaction.installment ? `${name} ${transaction.installment}` : name
}
