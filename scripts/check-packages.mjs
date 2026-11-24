import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync, readFileSync, renameSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { publicPackages, root } from './packages.mjs'

/**
 * 归档质检（check:packages）：对每个公开包做 `pnpm pack`，然后断言
 *  - 归档里的 name/version 与 manifest 一致
 *  - LICENSE / README / 编译后的 dist JS 必须在包内
 *  - 源码、测试、环境文件、构建元数据严禁进包
 *  - 不得残留 workspace:/file:/link: 协议
 *  - 内部依赖必须钉在与公开版本一致的精确版本
 *  - exports/bin 声明的每个目标文件必须真实存在
 * 产物写入 .artifacts/（带 sha256 前缀的不可变文件名）+ manifest.json。
 */
const output = join(root, '.artifacts')
mkdirSync(output, { recursive: true })

// Windows 上 pnpm/npm 是 .cmd shim：无 shell 直接 spawn 会被 Node 拒绝（CVE-2024-27980 加固）
const WINDOWS = process.platform === 'win32'
const spawnOptions = WINDOWS ? { shell: true } : {}

function targets(value) {
  if (typeof value === 'string') return [value]
  return Object.values(value ?? {}).flatMap(targets)
}

const artifacts = []
for (const pkg of publicPackages()) {
  let file = join(
    output,
    `${pkg.name.replace('@', '').replace('/', '-')}-${pkg.version}.tgz`
  )
  execFileSync('pnpm', ['pack', '--out', file], {
    cwd: join(root, 'packages', pkg.dir),
    stdio: 'pipe',
    ...spawnOptions
  })
  const digest = createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 16)
  const immutableFile = file.replace(/\.tgz$/, `-${digest}.tgz`)
  renameSync(file, immutableFile)
  file = immutableFile

  const files = execFileSync('tar', ['-tzf', file], { encoding: 'utf8' })
    .split(/\r?\n/)
    .filter(Boolean)
    .map(f => f.replace(/^package\//, ''))
  const packed = JSON.parse(
    execFileSync('tar', ['-xOzf', file, 'package/package.json'], { encoding: 'utf8' })
  )

  assert.equal(packed.name, pkg.name)
  assert.equal(packed.version, pkg.version)
  assert.ok(
    files.includes('LICENSE') && files.includes('README.md'),
    `${pkg.name}: missing license or README`
  )
  assert.ok(
    files.some(f => f.startsWith('dist/') && f.endsWith('.js')),
    `${pkg.name}: no compiled JS`
  )
  assert.ok(
    !files.some(f =>
      /(?:^|\/)(?:node_modules|src|test|\.env)|\.test\.|\.tsbuildinfo$|\.(?:woff2?|ttf|otf)$/.test(f)
    ),
    `${pkg.name}: source, tests, fonts or build metadata in archive`
  )
  assert.ok(
    !JSON.stringify(packed).includes('workspace:'),
    `${pkg.name}: workspace protocol left in archive`
  )
  for (const section of ['dependencies', 'peerDependencies', 'optionalDependencies']) {
    for (const [name, version] of Object.entries(packed[section] ?? {})) {
      assert.ok(!/^(?:file:|link:)/.test(version), `${pkg.name}: local runtime dependency`)
      if (name.startsWith('@wyyhfe/')) {
        assert.equal(
          version,
          publicPackages().find(p => p.name === name)?.version,
          `${pkg.name}: internal dependency ${name} not pinned to the public version`
        )
      }
    }
  }
  for (const target of [...targets(packed.exports), ...targets(packed.bin)]) {
    if (target.includes('*')) {
      assert.ok(files.some(f => f.startsWith(target.replace('./', '').split('*')[0])))
    } else {
      assert.ok(
        files.includes(target.replace(/^\.\//, '')),
        `${pkg.name}: missing export ${target}`
      )
    }
  }

  artifacts.push({ name: pkg.name, version: pkg.version, file })
  console.log(`${pkg.name}@${pkg.version}: ${files.length} files, exports and manifest passed`)
}

writeFileSync(join(output, 'manifest.json'), JSON.stringify(artifacts, null, 2) + '\n')
