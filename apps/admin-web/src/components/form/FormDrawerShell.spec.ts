import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import FormDrawerShell from './FormDrawerShell.vue'

describe('FormDrawerShell', () => {
  it('renders title and emits close when header cancel button is clicked', async () => {
    const wrapper = mount(FormDrawerShell, {
      props: {
        open: true,
        title: '客户新建',
        description: '侧开抽屉承载客户新建表单。',
        loading: false,
        errorMessage: '',
      },
      slots: {
        default: '<div class="inner-body">body</div>',
      },
    })

    expect(wrapper.text()).toContain('客户新建')
    const cancelButtons = wrapper.findAll('.form-drawer__cancel')
    expect(cancelButtons).toHaveLength(1)

    await cancelButtons[0].trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('renders loading and error states inside drawer body', () => {
    const loadingWrapper = mount(FormDrawerShell, {
      props: {
        open: true,
        title: '客户新建',
        description: '',
        loading: true,
        errorMessage: '',
      },
    })
    expect(loadingWrapper.text()).toContain('新建页加载中')

    const errorWrapper = mount(FormDrawerShell, {
      props: {
        open: true,
        title: '客户新建',
        description: '',
        loading: false,
        errorMessage: '请求失败：500',
      },
    })
    expect(errorWrapper.text()).toContain('请求失败：500')
  })

  it('locks page scroll while drawer is open and restores it after unmount', () => {
    const originalOverflow = document.body.style.overflow

    const wrapper = mount(FormDrawerShell, {
      props: {
        open: true,
        title: '客户新建',
        description: '',
        loading: false,
        errorMessage: '',
      },
      slots: {
        default: '<div class="inner-body">body</div>',
      },
    })

    expect(document.body.style.overflow).toBe('hidden')

    wrapper.unmount()

    expect(document.body.style.overflow).toBe(originalOverflow)
  })
})
