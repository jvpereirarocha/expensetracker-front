import { invoiceCycleFor, formatDayMonth } from '@/features/cards/utils/invoiceCycle'
import { monthName } from '@/features/cards/utils/cardDisplay'

const SHORT_MONTH_NOTE = 'Em meses mais curtos, o dia vira o último dia do mês.'

const invoiceLabel = (cycle) => `${monthName(cycle.referenceMonth)}/${cycle.referenceYear}`

// Exemplo do ciclo para os dias escolhidos, a partir de hoje (data local)
export const cyclePhrase = (today, closingDay, dueDay) => {
  const current = invoiceCycleFor(today, closingDay, dueDay)
  const closing = current.closingDate
  const dayAfterClosing = new Date(closing.getFullYear(), closing.getMonth(), closing.getDate() + 1)
  const next = invoiceCycleFor(dayAfterClosing, closingDay, dueDay)

  const lines = [
    `Compra hoje (${formatDayMonth(today)}) entra na fatura de ${invoiceLabel(current)}: ` +
      `fecha ${formatDayMonth(current.closingDate)}, vence ${formatDayMonth(current.dueDate)}.`,
    `Compra em ${formatDayMonth(dayAfterClosing)} já entra na fatura de ${invoiceLabel(next)}, ` +
      `que vence ${formatDayMonth(next.dueDate)}.`,
  ]
  if (closingDay > 28 || dueDay > 28) lines.push(SHORT_MONTH_NOTE)
  return lines
}
