# @wyyhfe/lr-vue

lifeRecord Vue 组合式函数：分页加载、异步任务、时间问候。peer 依赖 `vue >= 3.3`。

```sh
npm install @wyyhfe/lr-vue
```

```ts
import { useAsyncTask, usePaging } from '@wyyhfe/lr-vue'

// 分页加载（van-list / el-infinite-scroll 配套）
const { items, loading, finished, loadMore, refresh, reset } = usePaging(
  (page, size) => api.fetchList({ page, size })
)

// 异步任务：loading 状态 + 错误兜底（提示逻辑由调用方决定）
const { loading, run } = useAsyncTask(() => api.save(form), {
  onError: err => showToast(err.message)
})
```

## API

| 导出 | 说明 |
| --- | --- |
| `usePaging` | 分页列表加载器（返回 `items/loading/finished/error/refreshing/loadMore/refresh/reset`） |
| `useAsyncTask` | 异步任务封装（`loading` + `onError` 回调注入，不绑定任何 UI 库） |
| `useGreeting` | 按本地时间返回问候语 |

MIT licensed. 开发与发版见[仓库主页](https://github.com/wyyhFe/lifeRecord-kit)。
