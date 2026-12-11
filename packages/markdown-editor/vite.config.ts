import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import dts from "vite-plugin-dts";

/**
 * 库模式构建：Vue SFC 交给 @vitejs/plugin-vue，类型用 vite-plugin-dts 打包成单份 d.ts。
 * 所有运行时依赖（vue / codemirror / markdown-it / highlight.js）都走 peer，不打进产物。
 */
export default defineConfig({
  plugins: [
    vue(),
    dts({
      include: ["src/**/*.ts", "src/**/*.vue"],
      rollupTypes: true,
      insertTypesEntry: true
    })
  ],
  build: {
    lib: {
      entry: fileURLToPath(new URL("./src/index.ts", import.meta.url)),
      formats: ["es"],
      fileName: "index",
      cssFileName: "style"
    },
    rollupOptions: {
      external: [
        /^vue$/,
        /^@vue\//,
        /^@codemirror\//,
        /^@lezer\//,
        /^markdown-it$/,
        /^highlight\.js$/
      ],
      output: {
        assetFileNames: assetInfo =>
          assetInfo.name === "style.css" ? "style.css" : "[name][extname]"
      }
    }
  }
});
