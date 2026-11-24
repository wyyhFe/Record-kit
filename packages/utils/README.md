# @wyyhfe/lr-utils

lifeRecord 通用纯函数：金额/日期/时间格式化与树结构工具。**零运行时依赖**，Node 与浏览器均可用。

```sh
npm install @wyyhfe/lr-utils
```

```ts
import { formatAmount, handleTree } from '@wyyhfe/lr-utils'

formatAmount(1234567.891, true) // '1,234,567.89'
handleTree(flatRows)            // { id, parentId } 扁平列表 → 树
```

## API

| 导出 | 说明 |
| --- | --- |
| `formatAmount` / `formatSignedAmount` | 金额（千分位可选 / 带符号） |
| `formatDate` / `formatYearMonth` / `formatDateTime` | Date → 常用字符串 |
| `formatShortDateTime` / `formatTime` / `formatRelativeDate` / `formatMonthDay` / `formatWeekday` / `isToday` | 时间串 → 展示文案 |
| `fallbackText` | 空值兜底 |
| `handleTree` | 扁平列表 → 树（id/parentId/children 字段名可配，提取自 vue-pure-admin，MIT） |
| `buildHierarchyTree` / `deleteChildren` / `getNodeByUniqueId` / `appendFieldByUniqueId` | 树的层级标注与按 uniqueId 操作 |

MIT licensed. 开发与发版见[仓库主页](https://github.com/wyyhFe/lifeRecord-kit)。
