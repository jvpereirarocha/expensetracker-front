import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import BaseCurrencyInput from '@/components/ui/BaseCurrencyInput.vue'

// Simula o v-model: repassa cada valor emitido de volta como prop
const mountWithModel = (props = {}) => {
  let wrapper = null
  wrapper = mount(BaseCurrencyInput, {
    props: {
      label: 'Valor',
      id: 'value',
      modelValue: null,
      'onUpdate:modelValue': (value) => wrapper?.setProps({ modelValue: value }),
      ...props,
    },
  })
  return wrapper
}

const lastEmitted = (wrapper) => wrapper.emitted('update:modelValue').at(-1)[0]
const signButton = (wrapper) => wrapper.find('button[aria-label="Alternar sinal"]')

describe('BaseCurrencyInput', () => {
  describe('default props', () => {
    it('typing "15000" emits 150 and shows "150,00"', async () => {
      const wrapper = mountWithModel()
      await wrapper.find('input').setValue('15000')
      expect(lastEmitted(wrapper)).toBe(150)
      expect(wrapper.find('input').element.value).toBe('150,00')
    })

    it('caps at 1.000.000,00', async () => {
      const wrapper = mountWithModel()
      await wrapper.find('input').setValue('999999999')
      expect(lastEmitted(wrapper)).toBe(1000000)
      expect(wrapper.find('input').element.value).toBe('1.000.000,00')
    })

    it('does not render the sign button', () => {
      const wrapper = mountWithModel()
      expect(signButton(wrapper).exists()).toBe(false)
    })
  })

  describe('allowNegative', () => {
    it('clicking the sign with 150 emits -150 and shows "−"', async () => {
      const wrapper = mountWithModel({ allowNegative: true, modelValue: 150 })
      await signButton(wrapper).trigger('click')
      expect(lastEmitted(wrapper)).toBe(-150)
      expect(signButton(wrapper).text()).toBe('−')
      expect(wrapper.find('input').element.value).toBe('150,00')
    })

    it('keeps the sign of a negative value coming from the parent', async () => {
      const wrapper = mountWithModel({ allowNegative: true, modelValue: -150 })
      expect(wrapper.find('input').element.value).toBe('150,00')
      expect(signButton(wrapper).text()).toBe('−')
      await wrapper.find('input').setValue('20000')
      expect(lastEmitted(wrapper)).toBe(-200)
    })

    it('toggling the sign at 0 then typing emits a negative value', async () => {
      const wrapper = mountWithModel({ allowNegative: true, modelValue: 0 })
      await signButton(wrapper).trigger('click')
      expect(signButton(wrapper).text()).toBe('−')
      await wrapper.find('input').setValue('500')
      expect(lastEmitted(wrapper)).toBe(-5)
    })
  })

  describe('max', () => {
    it('accepts and caps at the given max', async () => {
      const wrapper = mountWithModel({ max: 999999999999.99 })
      await wrapper.find('input').setValue('99999999999999')
      expect(lastEmitted(wrapper)).toBe(999999999999.99)
      expect(wrapper.find('input').element.value).toBe('999.999.999.999,99')
      await wrapper.find('input').setValue('999999999999999')
      expect(lastEmitted(wrapper)).toBe(999999999999.99)
    })
  })
})
