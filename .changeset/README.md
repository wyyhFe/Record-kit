# Changesets

本目录由 [@changesets/cli](https://github.com/changesets/changesets) 管理。

## 发版流程

```sh
pnpm changeset          # 交互式记录一次变更（选包、选 semver 等级、写描述）
pnpm version-packages   # 消费 changeset → 改 package.json 版本 + 生成 CHANGELOG.md
git add -A && git commit && git push
```

push 到 main 且仓库变量 `PUBLIC_PACKAGES_PUBLISH_ENABLED=true` 时，publish workflow 会
自动发布。有未消费的 changeset 时发布会被脚本拒绝（先 version-packages）。

详细说明见 [docs/releasing.md](../docs/releasing.md)。
