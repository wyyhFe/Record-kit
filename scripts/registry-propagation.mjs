import assert from 'node:assert/strict'

const ATTEMPTS = 12
const INTERVAL_MS = 10_000

/** npmjs CDN 传播有延迟：查不到精确版本时视为尚未可见 */
export async function isVersionVisible(name, version) {
  const response = await fetch(
    `https://registry.npmjs.org/${encodeURIComponent(name)}/${version}`
  )
  if (response.status === 404) return false
  assert.equal(
    response.status,
    200,
    `Cannot determine publication status for ${name}@${version}: HTTP ${response.status}`
  )
  const published = await response.json()
  assert.equal(published.name, name)
  return published.version === version
}

/**
 * 发布后复核：轮询直到所有包的精确版本在 npmjs 可见（最多 12 次 × 10s），
 * 然后执行验证函数（消费者冒烟 --registry 模式）。其他错误立即失败。
 */
export async function verifyAfterPublication(run, packages) {
  for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
    const missing = []
    for (const pkg of packages) {
      if (!(await isVersionVisible(pkg.name, pkg.version))) {
        missing.push(`${pkg.name}@${pkg.version}`)
      }
    }
    if (missing.length === 0) break
    if (attempt === ATTEMPTS) {
      throw new Error(
        `Registry did not expose released versions after ${ATTEMPTS} attempts: ${missing.join(', ')}`
      )
    }
    console.log(
      `Waiting for registry propagation (${attempt}/${ATTEMPTS}): missing ${missing.join(', ')}`
    )
    await new Promise(resolve => setTimeout(resolve, INTERVAL_MS))
  }
  return run()
}
