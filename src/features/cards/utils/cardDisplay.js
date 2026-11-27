const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
]

export const monthName = (month) => MONTHS[month - 1] ?? ''

// "Nubank •••• 1234"; sem dígitos → "Nubank"
export const cardDisplayName = (card) =>
  card.lastFourDigits ? `${card.name} •••• ${card.lastFourDigits}` : card.name

export const cardSchedule = (card) => `Fecha dia ${card.closingDay} · vence dia ${card.dueDay}`
