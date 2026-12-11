# @wyyhfe/lr-markdown-editor

lifeRecord 的 Markdown 编辑器：**CodeMirror 6 + markdown-it**，Vue 3 组件 + 组合式函数，随包附带样式。
不是所见即所得编辑器——写作时看到的是 Markdown 源码，右侧可实时预览。

## 安装

```sh
pnpm add @wyyhfe/lr-markdown-editor
```

以下为 **peerDependencies**，宿主需要自己装（避免重复打包）：

```sh
pnpm add vue @codemirror/state @codemirror/view @codemirror/language @codemirror/commands \
  @codemirror/search @codemirror/autocomplete @codemirror/lint @codemirror/lang-markdown \
  @codemirror/language-data @codemirror/theme-one-dark @lezer/markdown @lezer/highlight \
  markdown-it markdown-it-container highlight.js
```

样式需要显式引入一次（Element Plus 的变量会被复用，建议放在 Element Plus 样式之后）：

```ts
import "@wyyhfe/lr-markdown-editor/style.css";
```

## 基本用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { MarkdownEditor } from "@wyyhfe/lr-markdown-editor";

const content = ref("");
</script>

<template>
  <MarkdownEditor v-model="content" :dark="false" placeholder="写点什么…" />
</template>
```

## 能力

| 能力 | 说明 |
| --- | --- |
| 视图模式 | 编辑 / 分栏 / 预览三态，分栏右侧实时渲染 |
| 工具栏 | 加粗、斜体、删除线、H1–H3、链接、图片、行内代码、代码块（16 种语言）、表格、引用、列表、任务列表、分割线、撤销、重做 |
| 斜杠命令 | `/` 触发：标题、代码块、表格、任务列表、自定义块等 |
| @ 提及 | 需传 `mentionProvider`，命中后插入 `[@label](value)` |
| 引用选择器 | 需传 `citationProvider`，选中后插入 `> 引用：[标题](url)` |
| 段落批注 | 工具栏「批注」在当前行插入 `> 📝 批注：` |
| 组件插入器 | 预置提示块 / 说明块 / 警告块 / 待办清单 |
| 自定义块 | `::: tip / note / warning / danger`，带配色卡片（含深色模式） |
| 行内 lint | 标题跳级、空链接、连续空行、代码围栏未闭合（本地规则，不联网） |
| 中英文空格 | 工具栏「空格」一键补空（跳过代码块与行内代码） |
| 图片上传 | 需传 `onUploadImage`，支持粘贴/拖拽与工具栏上传 |
| 选中浮动菜单 | 选中文字浮出加粗 / 斜体 / 删除线 / 行内代码 |

## Props

| Prop | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `modelValue` | `string` | `""` | Markdown 内容（`v-model`） |
| `placeholder` | `string` | `开始写作...` | 占位文案 |
| `readOnly` | `boolean` | `false` | 只读模式（隐藏工具栏与模式切换） |
| `dark` | `boolean` | `false` | 深色主题 |
| `onUploadImage` | `(file: File) => Promise<string>` | — | 图片上传，返回可访问 URL |
| `mentionProvider` | `(query: string) => Promise<MentionItem[]>` | — | `@` 提及候选 |
| `citationProvider` | `(query: string) => Promise<MentionItem[]>` | — | 引用候选 |

```ts
interface MentionItem {
  label: string;
  value: string;
  detail?: string;
}
```

事件：`update:modelValue`、`ready(view)`。

## 导出的工具

```ts
import {
  pangu,           // 纯文本中英文空格
  panguMarkdown,   // 跳过代码块 / 行内代码的 Markdown 版
  createMentionSource,
  markdownLinter,
  CUSTOM_BLOCK_TYPES,
  CUSTOM_BLOCK_LABELS,
  customBlockSnippet
} from "@wyyhfe/lr-markdown-editor";
```

## 开发

```sh
pnpm --filter @wyyhfe/lr-markdown-editor build   # vite lib 模式，产出 dist/{index.js,style.css,index.d.ts}
pnpm --filter @wyyhfe/lr-markdown-editor lint    # vue-tsc 严格检查
```

本地联调另一个仓库时，用 `link:` 而不是 `file:`——`file:` 会把包拷贝进 pnpm store，改完看不到新产物。

## License

MIT
