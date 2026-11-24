import type { Ref } from 'vue'
import { ref } from 'vue'

/** 分页数据形状（兼容常见 `list`/`total` 结构，可泛型替换） */
export interface PagedResult<T> {
  list?: T[]
  total: number
}

export interface UsePagingOptions {
  /** 首屏自动加载（默认 true） */
  immediate?: boolean
  /** 每页条数（默认 10） */
  size?: number
}

/**
 * 通用分页列表加载器（van-list / el-infinite-scroll / 手动「加载更多」均可配套）。
 * fetcher 只管按页取数；items/finished/loading/error 由这里维护。
 */
export function usePaging<T>(
  fetcher: (page: number, size: number) => Promise<PagedResult<T>>,
  options: UsePagingOptions = {}
) {
  const items = ref([]) as Ref<T[]>
  const loading = ref(false)
  const finished = ref(false)
  const error = ref(false)
  const refreshing = ref(false)
  const page = ref(0)
  const size = options.size ?? 10

  async function loadMore(): Promise<void> {
    if (loading.value || finished.value) {
      return
    }
    loading.value = true
    error.value = false
    try {
      const next = page.value + 1
      const result = await fetcher(next, size)
      const records = result.list ?? []
      items.value = next === 1 ? records : [...items.value, ...records]
      page.value = next
      // 累计条数达到 total、或本页不足一整页，即到底
      finished.value = items.value.length >= result.total || records.length < size
    } catch {
      error.value = true
    } finally {
      loading.value = false
      refreshing.value = false
    }
  }

  async function refresh(): Promise<void> {
    page.value = 0
    finished.value = false
    await loadMore()
  }

  /** 条件变化（筛选/关键词）后从第一页重拉 */
  function reset(): void {
    items.value = []
    page.value = 0
    finished.value = false
    error.value = false
    void loadMore()
  }

  if (options.immediate !== false) {
    void loadMore()
  }

  return {
    items,
    loading,
    finished,
    error,
    refreshing,
    loadMore,
    refresh,
    reset
  }
}
