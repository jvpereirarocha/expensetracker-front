// Aviso passado entre telas via `router.replace({ ..., state: { notice } })`.
// Lê e remove do histórico (mantendo as chaves do vue-router) para não reaparecer ao recarregar.
export const consumeHistoryNotice = () => {
  const state = window.history.state
  if (!state?.notice) return ''
  const { notice, ...rest } = state
  window.history.replaceState(rest, '')
  return notice
}
