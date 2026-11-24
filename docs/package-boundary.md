# 包边界

## 公开包

| 包 | 内容 | 规则 |
| --- | --- | --- |
| `@wyyhfe/lr-utils` | `format.ts`（金额/日期格式化）、`tree.ts`（列表转树） | **零依赖**。禁止 import vue、禁止 import 任何业务包 |
| `@wyyhfe/lr-vue` | `usePaging`、`useAsyncTask`、`useGreeting` | 只依赖 `vue`（peerDependencies `>=3.3 <4`）。禁止依赖 Vant/Element Plus/路由/store |

## 不进包的内容（与业务仓的边界）

- **UI 组件**（H5 `components/ui/*`、admin 全部业务组件）：耦合设计令牌与组件库，留在原仓。
- **HTTP / 认证 / 打印**（admin `utils/http` 等）：绑定 vue-pure-admin 的 store/router 单例。
- **业务类型**：包只暴露自己的泛型接口（如 `PagedResult<T>`），不 import 业务仓的 API 类型。

## 判定标准（抽包三问）

1. 离开业务仓还能跑吗？（纯函数/组合式函数 = 能；绑 store/路由/组件库 = 不能）
2. 换个项目还用得上吗？（金额格式化、树转换 = 用得上；报表页面 = 用不上）
3. 依赖能注入吗？（toast、请求函数通过 options 回调注入，不硬编码组件库）

## 技术约定

- ESM-only；`tsc` 直接产出（`module: NodeNext`），**相对导入必须带 `.js` 后缀**。
- 内部依赖（如未来 lr-vue 依赖 lr-utils）必须钉精确公开版本（check-packages 断言）。
- 公开包必须带 `LICENSE`、`README.md`、`publishConfig`、`repository.directory`。
