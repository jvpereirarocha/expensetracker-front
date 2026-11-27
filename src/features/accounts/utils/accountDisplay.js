import { accountTypeLabels } from '@/features/accounts/constants/accountTypes'

// "<banco> · <tipo>", ex.: "NU PAGAMENTOS · Conta corrente"
export const accountSubtitle = (account) =>
  `${account.bank?.name ?? ''} · ${accountTypeLabels[account.accountType] ?? account.accountType}`

// Apelido da conta; sem apelido, cai para banco + tipo
export const accountDisplayName = (account) => account.nickname || accountSubtitle(account)
