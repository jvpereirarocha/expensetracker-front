// Regra do ciclo da fatura — cópia da regra do back (`invoice_cycle_for`).
// Se o back mudar a regra, atualizar aqui e nos testes.
// Datas sempre locais (ano/mês/dia), nunca toISOString().

const lastDayOfMonth = (year, monthIndex) => new Date(year, monthIndex + 1, 0).getDate()

// Data (ano, mês, dia) com o dia limitado ao último dia do mês; aceita mês fora de 0..11
const clamp = (year, monthIndex, day) => {
  const first = new Date(year, monthIndex, 1)
  const y = first.getFullYear()
  const m = first.getMonth()
  return new Date(y, m, Math.min(day, lastDayOfMonth(y, m)))
}

const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())

export const invoiceCycleFor = (purchase, closingDay, dueDay) => {
  const day = startOfDay(purchase)

  let closingDate = clamp(day.getFullYear(), day.getMonth(), closingDay)
  // Compra no dia do fechamento ainda entra nesta fatura
  if (day > closingDate) {
    closingDate = clamp(closingDate.getFullYear(), closingDate.getMonth() + 1, closingDay)
  }

  const dueMonthOffset = dueDay > closingDay ? 0 : 1
  const dueDate = clamp(closingDate.getFullYear(), closingDate.getMonth() + dueMonthOffset, dueDay)

  // Mês de referência = mês do vencimento
  return {
    referenceYear: dueDate.getFullYear(),
    referenceMonth: dueDate.getMonth() + 1,
    closingDate,
    dueDate,
  }
}

const pad = (n) => String(n).padStart(2, '0')

export const formatDayMonth = (date) => `${pad(date.getDate())}/${pad(date.getMonth() + 1)}`

export const formatBrDate = (date) => `${formatDayMonth(date)}/${date.getFullYear()}`
