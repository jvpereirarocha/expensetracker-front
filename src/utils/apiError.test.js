import { describe, it, expect } from 'vitest'
import { extractApiError } from '@/utils/apiError'

describe('extractApiError', () => {
  it('uses detail when it is a string', () => {
    const error = {
      response: { data: { detail: 'A conta possui cartões vinculados e não pode ser excluída' } },
    }
    expect(extractApiError(error, 'x')).toBe(
      'A conta possui cartões vinculados e não pode ser excluída',
    )
  })

  it('joins msg entries when detail is a 422 array', () => {
    const error = { response: { data: { detail: [{ msg: 'a' }, { msg: 'b' }] } } }
    expect(extractApiError(error, 'x')).toBe('a; b')
  })

  it('falls back when there is no detail', () => {
    expect(extractApiError(new Error('Servidor offline'), 'Erro ao salvar conta.')).toBe(
      'Erro ao salvar conta.',
    )
  })
})
