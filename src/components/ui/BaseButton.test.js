import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import BaseButton from '@/components/ui/BaseButton.vue'

describe('BaseButton', () => {
  it('is disabled when disabled prop is true', () => {
    const wrapper = mount(BaseButton, { props: { disabled: true } })
    expect(wrapper.find('button').element.disabled).toBe(true)
  })

  it('stays disabled while loading even if disabled is false', () => {
    const wrapper = mount(BaseButton, { props: { isLoading: true, disabled: false } })
    expect(wrapper.find('button').element.disabled).toBe(true)
  })

  it('is enabled by default', () => {
    const wrapper = mount(BaseButton)
    expect(wrapper.find('button').element.disabled).toBe(false)
  })
})
