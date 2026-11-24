import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { publicPackages, root } from './packages.mjs'

/**
 * 消费者冒烟（test:consumer）：把每个包装进一个完全隔离的临时项目里
 * （默认装 CI 产出的 .tgz；--registry 时直接装 npmjs 上的 name@version），
 * 验证：运行时导入可用、关键行为正确、严格 TS 下类型可解析。
 */
const registry = process.argv.includes('--registry')
const artifacts = registry
  ? publicPackages().map(pkg => ({ name: pkg.name, version: pkg.version, file: `${pkg.name}@${pkg.version}` }))
  : JSON.parse(readFileSync(join(root, '.artifacts/manifest.json'), 'utf8'))

const dir = mkdtempSync(join(tmpdir(), 'lr-kit-consumer-'))
// 隔离 npm 环境：清掉一切可能带凭据/本地 registry 的变量
const env = {
  ...Object.fromEntries(
    Object.entries(process.env).filter(
      ([key]) => !/^(?:npm_config_|npm_package_|pnpm_|node_auth_token$|npm_token$)/i.test(key)
    )
  ),
  NPM_CONFIG_USERCONFIG: join(dir, '.npmrc'),
  NPM_CONFIG_REGISTRY: 'https://registry.npmjs.org/',
  ...(registry ? { NPM_CONFIG_PREFER_ONLINE: 'true' } : {})
}
delete env.NODE_AUTH_TOKEN
delete env.NPM_TOKEN

writeFileSync(join(dir, '.npmrc'), 'registry=https://registry.npmjs.org/\n@wyyhfe:registry=https://registry.npmjs.org/\n')
writeFileSync(join(dir, 'package.json'), JSON.stringify({ private: true, type: 'module' }))

try {
  execFileSync(
    'npm',
    ['install', '--ignore-scripts', '--no-audit', '--no-fund', ...artifacts.map(p => p.file), 'vue@3.5.13', 'typescript@5.9.3'],
    { cwd: dir, env, stdio: 'inherit', shell: process.platform === 'win32' }
  )

  writeFileSync(
    join(dir, 'smoke.mjs'),
    `
import assert from 'node:assert/strict'
import { formatAmount, formatSignedAmount, handleTree } from '@wyyhfe/lr-utils'
import { usePaging, useAsyncTask, useGreeting } from '@wyyhfe/lr-vue'

assert.equal(formatAmount('abc'), '0.00')
assert.equal(formatAmount(1234567.891, true), '1,234,567.89')
assert.equal(formatSignedAmount(10, true), '+10.00')
const tree = handleTree([{ id: 1, parentId: null }, { id: 2, parentId: 1 }])
assert.equal(tree.length, 1)
assert.equal(tree[0].children.length, 1)

const greeting = useGreeting()
assert.ok(typeof greeting.text.value === 'string')

const task = useAsyncTask(async () => { throw new Error('boom') }, { onError: () => {} })
assert.equal(await task.run(), false)
assert.equal(task.loading.value, false)

const paging = usePaging(async () => ({ list: [1, 2, 3], total: 3 }), { size: 10 })
await new Promise(r => setTimeout(r, 20))
assert.equal(paging.finished.value, true)
assert.deepEqual(paging.items.value, [1, 2, 3])

console.log('Clean consumer: runtime imports and behaviors passed.')
`
  )
  execFileSync(process.execPath, ['smoke.mjs'], { cwd: dir, env, stdio: 'inherit' })

  writeFileSync(
    join(dir, 'types.ts'),
    `
import { formatAmount, handleTree } from '@wyyhfe/lr-utils'
import { usePaging, useGreeting, type PagedResult } from '@wyyhfe/lr-vue'

const consume = (total: number) => {
  const fetchPage = async (page: number, size: number): Promise<PagedResult<number>> => ({
    list: [],
    total
  })
  return [formatAmount(total), handleTree, usePaging, useGreeting, fetchPage] as const
}
void consume
`
  )
  execFileSync(
    process.execPath,
    [
      'node_modules/typescript/bin/tsc',
      '--noEmit',
      '--strict',
      '--skipLibCheck',
      '--module',
      'NodeNext',
      '--moduleResolution',
      'NodeNext',
      '--target',
      'ES2022',
      'types.ts'
    ],
    { cwd: dir, env, stdio: 'inherit' }
  )

  console.log('Clean consumer: declarations passed without private registry credentials.')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
