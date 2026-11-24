# @wyyhfe/lr-kit

lifeRecord 前端通用工具库：金额/日期格式化、树结构工具、分页加载、异步任务封装。

零运行时依赖；`composables` 子入口依赖 `vue`（peerDependency，可选）。

## 安装

```bash
npm i @wyyhfe/lr-kit
```

## 使用

### 纯函数（入口 `.`）

```ts
import { formatAmount, handleTree } from '@wyyhfe/lr-kit'

formatAmount(1234567.891, true) // '1,234,567.89'
handleTree(flatRows)            // { id, parentId } 扁平列表 → 树
```

### Vue 组合式函数（入口 `./composables`）

```ts
import { useAsyncTask, usePaging } from '@wyyhfe/lr-kit/composables'

// 分页加载（van-list / el-infinite-scroll 配套）
const { items, loading, finished, loadMore, refresh, reset } = usePaging(
  (page, size) => api.fetchList({ page, size })
)

// 异步任务：loading 状态 + 错误兜底（提示逻辑由调用方决定）
const { loading, run } = useAsyncTask(() => api.save(form), {
  onError: err => showFailToast(err.message)
})
```

## API 总览

| 导出 | 说明 |
| --- | --- |
| `formatAmount` / `formatSignedAmount` | 金额（千分位可选 / 带符号） |
| `formatDate` / `formatYearMonth` / `formatDateTime` | Date → 常用字符串 |
| `formatShortDateTime` / `formatTime` / `formatRelativeDate` / `formatMonthDay` / `formatWeekday` / `isToday` | 时间串 → 展示文案 |
| `fallbackText` | 空值兜底 |
| `handleTree` | 扁平列表 → 树（id/parentId/children 字段名可配，提取自 vue-pure-admin，MIT） |
| `buildHierarchyTree` / `deleteChildren` / `getNodeByUniqueId` / `appendFieldByUniqueId` | 树的层级标注与按 uniqueId 操作 |
| `usePaging` | 分页列表加载器 |
| `useAsyncTask` | 异步任务 loading + onError |
| `useGreeting` | 按本地时间返回问候语 |

## 开发

```bash
npm install
npm test        # vitest
npm run build   # tsup → dist/（esm + cjs + dts）
```

## License

MIT
