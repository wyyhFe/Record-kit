import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

export const root = fileURLToPath(new URL('../', import.meta.url))

/** 发布顺序：依赖在前（当前两个包互相独立，仅为未来内部依赖留好次序） */
export const publicNames = ['utils', 'vue']

export function packages() {
  return readdirSync(join(root, 'packages')).map(dir => ({
    dir,
    ...JSON.parse(readFileSync(join(root, 'packages', dir, 'package.json'), 'utf8'))
  }))
}

export function publicPackages() {
  return packages().filter(pkg => !pkg.private)
}
