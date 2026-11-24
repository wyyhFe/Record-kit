import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { publicNames, publicPackages, root } from './packages.mjs'

/**
 * 发布脚本（publish-packages）：只发布经过 check:packages + test:consumer
 * 验证过的那批归档（.artifacts/manifest.json）。
 *  - 有未消费的 changeset → 拒绝发布（先 version-packages 并提交）
 *  - 版本已在 npmjs 存在 → 跳过（版本不可变，可安全续跑）
 *  - CI 中自动附加 --provenance
 */
const pending = readdirSync(join(root, '.changeset')).filter(
  file => file.endsWith('.md') && file !== 'README.md'
)
assert.equal(
  pending.length,
  0,
  'Run pnpm version-packages and commit the resulting versions before publishing.'
)

const artifacts = JSON.parse(readFileSync(join(root, '.artifacts/manifest.json'), 'utf8'))
const packages = publicPackages()
assert.equal(artifacts.length, packages.length)
assert.equal(new Set(artifacts.map(pkg => pkg.name)).size, packages.length)

const order = [...publicNames]
for (const dir of order) {
  const pkg = packages.find(p => p.dir === dir)
  const artifact = artifacts.find(a => a.name === pkg.name)
  assert.equal(artifact?.version, pkg.version)

  const response = await fetch(
    `https://registry.npmjs.org/${encodeURIComponent(pkg.name)}/${pkg.version}`
  )
  if (response.ok) {
    const published = await response.json()
    assert.equal(published.name, pkg.name)
    console.log(`${pkg.name}@${pkg.version} already exists; keeping the immutable published version.`)
    continue
  }
  assert.equal(
    response.status,
    404,
    `Cannot determine publication status for ${pkg.name}: HTTP ${response.status}`
  )

  const args = [
    'publish',
    artifact.file,
    '--access',
    'public',
    '--registry=https://registry.npmjs.org/',
    '--ignore-scripts'
  ]
  if (process.env.GITHUB_ACTIONS === 'true') args.push('--provenance')
  execFileSync('npm', args, {
    cwd: root,
    stdio: 'inherit',
    shell: process.platform === 'win32'
  })
}
