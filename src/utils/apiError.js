// Extrai a mensagem de erro do back: 400/404 → { detail: string }; 422 → { detail: [{ msg }] }
export const extractApiError = (error, fallback) => {
  const detail = error?.response?.data?.detail
  if (typeof detail === 'string' && detail) return detail
  if (Array.isArray(detail) && detail.length) {
    return (
      detail
        .map((item) => item?.msg)
        .filter(Boolean)
        .join('; ') || fallback
    )
  }
  return fallback
}
