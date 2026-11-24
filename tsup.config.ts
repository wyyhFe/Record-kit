import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/index.ts', 'src/composables/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  sourcemap: true,
  clean: true,
  target: 'es2020',
  external: ['vue']
})
