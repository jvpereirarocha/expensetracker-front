import { describe, it, expect, beforeEach } from 'vitest'
import { consumeHistoryNotice } from '@/utils/historyNotice'

describe('consumeHistoryNotice', () => {
  beforeEach(() => window.history.replaceState({}, ''))

  it('returns the notice and removes only the notice key', () => {
    window.history.replaceState({ back: '/x', notice: 'Cartão não encontrado' }, '')

    expect(consumeHistoryNotice()).toBe('Cartão não encontrado')
    expect(window.history.state).toEqual({ back: '/x' })
  })

  it('returns an empty string without a notice', () => {
    expect(consumeHistoryNotice()).toBe('')
  })
})
