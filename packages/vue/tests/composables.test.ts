import { describe, expect, it } from 'vitest'

import { useAsyncTask, useGreeting, usePaging } from '../src'

describe('useGreeting', () => {
  it('返回问候文案', () => {
    const { text } = useGreeting()
    expect(typeof text.value).toBe('string')
    expect(text.value.length).toBeGreaterThan(0)
  })
})

describe('useAsyncTask', () => {
  it('成功时返回 true，loading 复位', async () => {
    const { loading, run } = useAsyncTask(async () => 1)
    expect(await run()).toBe(true)
    expect(loading.value).toBe(false)
  })

  it('失败时走 onError 并返回 false', async () => {
    let captured: unknown
    const { run } = useAsyncTask(async () => {
      throw new Error('boom')
    }, { onError: e => { captured = e } })
    expect(await run()).toBe(false)
    expect((captured as Error).message).toBe('boom')
  })

  it('重入保护：loading 中再次 run 返回 false', async () => {
    let release!: () => void
    const gate = new Promise<void>(r => { release = r })
    const { loading, run } = useAsyncTask(() => gate)
    const first = run()
    expect(await run()).toBe(false)
    release()
    expect(await first).toBe(true)
    expect(loading.value).toBe(false)
  })
})

describe('usePaging', () => {
  it('首屏加载、到底判定与 reset', async () => {
    let calls = 0
    const paging = usePaging(async () => {
      calls += 1
      return { list: [1, 2, 3], total: 3 }
    }, { size: 10 })
    // immediate 默认 true，等待首屏异步完成
    await new Promise(r => setTimeout(r, 10))
    expect(calls).toBe(1)
    expect(paging.items.value).toEqual([1, 2, 3])
    expect(paging.finished.value).toBe(true)

    paging.reset()
    await new Promise(r => setTimeout(r, 10))
    expect(calls).toBe(2)
    expect(paging.items.value).toEqual([1, 2, 3])
    expect(paging.error.value).toBe(false)
  })

  it('分页累积与加载失败标记 error', async () => {
    const paging = usePaging(async (page: number) => {
      if (page === 1) return { list: ['a'], total: 3 }
      throw new Error('network')
    }, { size: 1 })
    await new Promise(r => setTimeout(r, 10))
    expect(paging.items.value).toEqual(['a'])
    expect(paging.finished.value).toBe(false)
    expect(paging.loadMore()).resolves.toBeUndefined()
    await new Promise(r => setTimeout(r, 10))
    expect(paging.error.value).toBe(true)
  })
})
