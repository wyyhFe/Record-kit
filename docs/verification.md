# 验证体系

发布前每个包要过五道闸（ci.yml 与 publish.yml 都会执行）：

| 闸 | 命令 | 验什么 |
| --- | --- | --- |
| 构建 | `pnpm build` | tsc 无错；产出 ESM + d.ts；turbo 保证 tsconfig 包先构建 |
| 静态检查 | `pnpm lint` | 逐包 `tsc --noEmit`（strict 全开） |
| 单元测试 | `pnpm test` | vitest：utils 10 用例 + vue 9 用例 |
| 归档质检 | `pnpm check:packages` | 见下 |
| 消费者冒烟 | `pnpm test:consumer` | 见下 |

## check:packages（归档质检）

对每个公开包 `pnpm pack`，断言：

- 归档内 `package.json` 的 name/version 与工作区一致；
- `LICENSE`、`README.md`、编译后的 `dist/*.js` 在包内；
- `src/`、`test/`、`node_modules/`、`.env*`、字体、`.tsbuildinfo`、`*.test.*` 不在包内；
- 无 `workspace:` / `file:` / `link:` 协议残留；
- 内部依赖（`@wyyhfe/*` 互相依赖）钉在与公开版本一致的精确版本；
- `exports` / `bin` 声明的每个文件真实存在。

产出 `.artifacts/<pkg>-<version>-<sha256前16位>.tgz`（内容寻址，不可变）+ `manifest.json`。

## test:consumer（消费者冒烟）

在系统临时目录建全新 npm 项目，安装上述 tgz（**scrub 掉一切 npm/pnpm 凭据与本地 registry
环境变量**，强制 npmjs 官方源），然后：

1. Node 直跑 smoke 脚本：导入每个包的公开入口、断言关键行为（格式化、树转换、composables）；
2. `tsc --strict --module NodeNext` 编译引用全部公开 API 的 types.ts：验证 d.ts 可解析。

这一步证明"陌生项目装上就能用"，而不只是仓库内自测通过。

## test:published（发布后验证）

`verify-published.mjs` 先经 `registry-propagation.mjs` 轮询（最多 12 次 × 10s）等待
npmjs CDN 传播出精确版本，再以 `--registry` 模式跑同一套消费者冒烟——完全匿名（无 token）
安装刚发布的版本并验证。任何"发了但装不上"都会在这里暴露。
