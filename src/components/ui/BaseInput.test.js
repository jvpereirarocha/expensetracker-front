import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import BaseInput from '@/components/ui/BaseInput.vue'

describe('BaseInput', () => {
  it('passes maxlength to the input', () => {
    const wrapper = mount(BaseInput, { props: { label: 'Apelido', id: 'nick', maxlength: 60 } })
    expect(wrapper.find('input').attributes('maxlength')).toBe('60')
  })

  it('has no maxlength by default', () => {
    const wrapper = mount(BaseInput, { props: { label: 'Apelido', id: 'nick' } })
    expect(wrapper.find('input').attributes('maxlength')).toBeUndefined()
  })
})
