import { ref } from 'vue'

export interface UseAsyncTaskOptions {
  /** 失败回调（提示逻辑完全交给调用方：toast/message/notification 任选） */
  onError?: (error: unknown) => void
}

/**
 * 通用异步任务封装：loading 状态 + 错误兜底。
 * 提交类动作（保存/删除/打卡…）统一用它，页面不再散落 try/catch。
 */
export function useAsyncTask<Args extends unknown[]>(
  task: (...args: Args) => Promise<unknown>,
  options: UseAsyncTaskOptions = {}
) {
  const loading = ref(false)

  async function run(...args: Args): Promise<boolean> {
    if (loading.value) {
      return false
    }
    loading.value = true
    try {
      await task(...args)
      return true
    } catch (error) {
      options.onError?.(error)
      return false
    } finally {
      loading.value = false
    }
  }

  return { loading, run }
}
