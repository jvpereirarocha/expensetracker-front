import { accountDisplayName } from '@/features/accounts/utils/accountDisplay'

// accountId → nome da conta (apelido ou "banco · tipo"), para listas e cabeçalhos de cartão
export const accountNamesById = (accounts) =>
  Object.fromEntries(accounts.map((account) => [account.accountId, accountDisplayName(account)]))
