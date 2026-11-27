export const accountTypeLabels = {
  checking: 'Conta corrente',
  savings: 'Poupança',
  salary: 'Conta salário',
}

export const accountTypeOptions = Object.entries(accountTypeLabels).map(([value, label]) => ({
  value,
  label,
}))
