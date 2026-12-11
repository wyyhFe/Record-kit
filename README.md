# life-record-kit

lifeRecord 三端的共享代码仓库（公开仓库，MIT）：把 H5（Vue3 + Vant）与管理后台（vue-pure-admin）里可复用的
纯函数与 Vue 组合式函数抽成独立 npm 包，官方 registry（npmjs.org）发布、语义化版本管理。

| 包名 | 说明 | 依赖 |
| --- | --- | --- |
| [`@wyyhfe/lr-utils`](packages/utils) | 金额/日期格式化 + 列表转树（handleTree） | 零依赖 |
| [`@wyyhfe/lr-vue`](packages/vue) | usePaging / useAsyncTask / useGreeting | peer: vue ≥ 3.3 |
| [`@wyyhfe/lr-markdown-editor`](packages/markdown-editor) | CodeMirror 6 Markdown 编辑器 + 预览 / 斜杠命令 / 提及 / 引用 / 批注 / lint | peer: vue、@codemirror/*、markdown-it |
| `@wyyhfe/tsconfig`（私有） | 全仓共享 tsconfig 基线，不发布 | — |

## 仓库结构

```text
packages/
  utils/        @wyyhfe/lr-utils —— 零依赖纯函数
  vue/          @wyyhfe/lr-vue  —— Vue 组合式函数（peerDependencies: vue）
  markdown-editor/ @wyyhfe/lr-markdown-editor —— Vue SFC 编辑器，Vite lib 构建（peer: codemirror / markdown-it）
  tsconfig/     私有基线包（base.json），不发布
scripts/        归档质检 / 消费者冒烟 / 发布脚本（node scripts/*.mjs）
.changeset/     版本变更记录（changesets）
docs/           包边界 / 发版 / 验证 流程文档
.github/workflows/  ci.yml（质检）+ publish.yml（自动发布）
```

## 常用命令

```sh
pnpm install            # 安装（frozen-lockfile 由 .npmrc 强制）
pnpm build              # turbo 编排：tsc 产出 ESM + d.ts（先 tsconfig 后业务包）
pnpm lint               # 逐包 tsc --noEmit
pnpm test               # vitest（utils 10 + vue 9 用例）
pnpm clean              # 清理各包 dist
pnpm check:packages     # 逐包 pnpm pack → 归档质检 → .artifacts/*.tgz + manifest.json
pnpm test:consumer      # 隔离临时项目安装 tgz，验证导入/行为/严格 TS 声明
pnpm publish-packages   # 发布 .artifacts 里的已验证归档（幂等，已存在则跳过）
pnpm test:published     # 发布后匿名装 npmjs 验证（含 CDN 传播等待）
pnpm changeset          # 记录一次变更
pnpm version-packages   # 消费变更 → 升版本 + CHANGELOG.md
```

## 发版

日常开发在 `main` 单主干上：

1. 改代码，`pnpm changeset` 记录变更（patch/minor/major + 描述）。
2. 需要发版时 `pnpm version-packages` 并提交。
3. push 后 CI 自动：构建 → lint → 测试 → 归档质检 → 消费者冒烟 → 发布 → 发布后匿名装验证。

发布有仓库级开关：GitHub 仓库变量 `PUBLIC_PACKAGES_PUBLISH_ENABLED=true` 才会执行发布 job
（配 granular 只发布权限的 `NPM_TOKEN` secret）。详见 [docs/releasing.md](docs/releasing.md)。

## 环境要求

Node ≥ 22.22、pnpm ≥ 11（`engine-strict` 强制；`packageManager` 钉 pnpm@11.9.0）。

## License

[MIT](LICENSE)
