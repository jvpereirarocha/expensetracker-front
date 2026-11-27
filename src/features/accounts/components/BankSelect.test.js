import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import api from '@/app/api'
import BankSelect from '@/features/accounts/components/BankSelect.vue'

vi.mock('@/app/api', () => ({ default: { get: vi.fn() } }))

const itau = { bankId: 3, code: 341, ispb: '1', name: 'ITAÚ UNIBANCO S.A.', fullName: 'ITAÚ' }
const noCode = { bankId: 9, code: null, ispb: '2', name: 'BANCO SEM CÓDIGO', fullName: 'X' }

const mountSelect = (props = {}) => {
  const pinia = createPinia()
  setActivePinia(pinia)
  return mount(BankSelect, {
    props: { modelValue: null, ...props },
    global: { plugins: [pinia] },
    attachTo: document.body,
  })
}

// Digita e espera o debounce + a resposta da API
const typeAndSearch = async (wrapper, text) => {
  await wrapper.find('input').trigger('focus')
  await flushPromises()
  await wrapper.find('input').setValue(text)
  vi.advanceTimersByTime(300)
  await flushPromises()
}

describe('BankSelect', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    api.get.mockReset()
    api.get.mockResolvedValue({ data: [itau, noCode] })
  })

  afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  it('fast typing "i","it","ita" makes a single call with search "ita" after 300 ms', async () => {
    const wrapper = mountSelect()
    const input = wrapper.find('input')
    await input.setValue('i')
    vi.advanceTimersByTime(100)
    await input.setValue('it')
    vi.advanceTimersByTime(100)
    await input.setValue('ita')
    vi.advanceTimersByTime(299)
    expect(api.get).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    await flushPromises()

    expect(api.get).toHaveBeenCalledTimes(1)
    expect(api.get).toHaveBeenCalledWith('/api/v1/banks/', { params: { search: 'ita' } })
  })

  it('clicking a bank emits its bankId and shows "341 — ITAÚ UNIBANCO S.A."', async () => {
    const wrapper = mountSelect()
    await typeAndSearch(wrapper, 'ita')

    await wrapper.findAll('[role="option"]')[0].trigger('mousedown')

    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual([3])
    expect(wrapper.find('input').element.value).toBe('341 — ITAÚ UNIBANCO S.A.')
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)
  })

  it('a bank without code shows only its name', async () => {
    const wrapper = mountSelect()
    await typeAndSearch(wrapper, 'banco')

    expect(wrapper.findAll('[role="option"]')[1].text()).toBe('BANCO SEM CÓDIGO')
  })

  it('shows at most 50 results', async () => {
    const many = Array.from({ length: 60 }, (_, i) => ({ ...itau, bankId: i, code: i }))
    api.get.mockResolvedValue({ data: many })
    const wrapper = mountSelect()
    await typeAndSearch(wrapper, 'b')

    expect(wrapper.findAll('[role="option"]')).toHaveLength(50)
  })

  it('shows "Nenhum banco encontrado" when the search returns nothing', async () => {
    api.get.mockResolvedValue({ data: [] })
    const wrapper = mountSelect()
    await typeAndSearch(wrapper, 'zzz')

    expect(wrapper.text()).toContain('Nenhum banco encontrado')
  })

  it('typing after choosing emits null', async () => {
    const wrapper = mountSelect()
    await typeAndSearch(wrapper, 'ita')
    await wrapper.findAll('[role="option"]')[0].trigger('mousedown')
    await wrapper.setProps({ modelValue: 3 }) // v-model do pai

    await wrapper.find('input').setValue('341 — ITAÚ')

    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual([null])
  })

  it('ArrowDown + Enter chooses the first; Escape closes the list', async () => {
    const wrapper = mountSelect()
    await typeAndSearch(wrapper, 'ita')
    const input = wrapper.find('input')

    await input.trigger('keydown', { key: 'Escape' })
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)

    await input.trigger('keydown', { key: 'ArrowDown' })
    expect(wrapper.find('[role="listbox"]').exists()).toBe(true)
    await input.trigger('keydown', { key: 'Enter' })

    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual([3])
  })

  it('focusing with empty text lists the first banks right away', async () => {
    const wrapper = mountSelect()
    await wrapper.find('input').trigger('focus')
    await flushPromises()

    expect(api.get).toHaveBeenCalledWith('/api/v1/banks/', { params: { search: '' } })
    expect(wrapper.findAll('[role="option"]')).toHaveLength(2)
  })

  it('initialBank shows its label without calling the API', async () => {
    const wrapper = mountSelect({ modelValue: 3, initialBank: itau })
    await flushPromises()

    expect(wrapper.find('input').element.value).toBe('341 — ITAÚ UNIBANCO S.A.')
    expect(api.get).not.toHaveBeenCalled()
  })

  it('blur cancels the pending search and keeps the list closed', async () => {
    const wrapper = mountSelect()
    await typeAndSearch(wrapper, 'it')
    const callsBefore = api.get.mock.calls.length
    const input = wrapper.find('input')
    await input.setValue('ita')
    await input.trigger('blur')
    vi.advanceTimersByTime(300)
    await flushPromises()

    expect(api.get.mock.calls.length).toBe(callsBefore)
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)
  })

  it('a slow response arriving after blur keeps the list closed', async () => {
    let resolve
    api.get.mockReturnValueOnce(new Promise((r) => (resolve = r)))
    const wrapper = mountSelect()
    const input = wrapper.find('input')
    await input.trigger('focus')
    await input.trigger('blur')
    resolve({ data: [itau] })
    await flushPromises()

    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)
  })

  it('while a typed search is pending, the stale list is hidden and Enter does not choose', async () => {
    const wrapper = mountSelect()
    await typeAndSearch(wrapper, 'b')
    const input = wrapper.find('input')
    await input.setValue('ita')

    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)
    await input.trigger('keydown', { key: 'ArrowDown' })
    await input.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })
})
