import { computed } from 'vue'

/**
 * 按本地时间返回问候语（首页 hero 区常用）。
 * 注意：hour 在 composable 创建时取值，非响应式——整页生命周期内不变足够用。
 */
export function useGreeting() {
  const hour = new Date().getHours()
  const text = computed(() => {
    if (hour < 5) return '夜深了'
    if (hour < 9) return '早上好'
    if (hour < 12) return '上午好'
    if (hour < 14) return '中午好'
    if (hour < 18) return '下午好'
    if (hour < 23) return '晚上好'
    return '夜深了'
  })
  return { text, hour }
}
