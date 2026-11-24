# 发版流程

## 概念

- **changeset**：一次变更的记录（哪些包、semver 等级、描述），落在 `.changeset/*.md`。
- `version-packages`：消费所有 changeset，改各包 `package.json` 版本并写 `CHANGELOG.md`。
- **发布单位是"验证过的归档"**：`check:packages` 产出 `.artifacts/<name>-<version>-<sha256>.tgz`
  （文件名含内容哈希，不可变），`publish-packages` 只发布这批文件——保证"发布的就是测过的"。

## 日常步骤

```sh
# 1. 改代码后记录变更
pnpm changeset          # 选包 → 选 patch/minor/major → 写描述

# 2. 攒够一批后升版本
pnpm version-packages   # 改版本号 + 生成 CHANGELOG.md
git add -A && git commit && git push
```

## 自动发布（push main）

publish workflow 前置条件（两者缺一不发）：

- `github.ref == refs/heads/main`
- 仓库变量 `PUBLIC_PACKAGES_PUBLISH_ENABLED == 'true'`
  （Settings → Secrets and variables → Actions → Variables 新建；设为 `false`/删除即关闭自动发布）

执行链：`pnpm install --frozen-lockfile → build → lint → test → check:packages → test:consumer
→ publish-packages（NODE_AUTH_TOKEN + provenance）→ test:published（匿名装验证）`。

## 幂等与安全

- `publish-packages` 查 npmjs：版本已存在 → 跳过（版本不可变，job 重跑安全）。
- 有未消费的 changeset → 拒绝发布（防止"改了代码没记变更就发出去"）。
- npm registry 写权限只来自 `NPM_TOKEN` secret（建议 granular token，仅 `@wyyhfe` scope、
  仅 publish 权限），不使用长期个人 token。
- CI 里自动加 `--provenance`（npm 包出处证明，npmjs 页面显示 Provenance 徽章）。

## 手动首版（还没有 NPM_TOKEN 时）

CI 跑完后从 run 的 artifacts 下载 `.artifacts/*.tgz`，本机：

```sh
npm login               # 浏览器 OAuth 登录（scope @wyyhfe 需要 npm 用户名/组织为 wyyhFe）
npm publish wyyhfe-lr-utils-0.1.0-<sha>.tgz --access public --registry https://registry.npmjs.org
npm publish wyyhfe-lr-vue-0.1.0-<sha>.tgz --access public --registry https://registry.npmjs.org
```

之后配好 Variable + Secret，走全自动链路。
