import "./styles/blocks.css";

/**
 * @wyyhfe/lr-markdown-editor
 *
 * CodeMirror 6 + markdown-it 的 Markdown 编辑器，供 lifeRecord 各端复用：
 * 组件、composable、主题与扩展统一从这里导出。
 */
export { default as MarkdownEditor } from "./components/MarkdownEditor.vue";
export { default as MarkdownPreview } from "./components/MarkdownPreview.vue";
export { default as EditorFloatingMenu } from "./components/EditorFloatingMenu.vue";

export { useCodeMirror, useMarkdownIt, getThemeExtensions } from "./composables";
export { useFloatingMenu } from "./composables/use-floating-menu";

export type {
  MarkdownEditorConfig,
  MarkdownItConfig,
  UseCodeMirrorReturn,
  UseMarkdownItReturn
} from "./composables/types";

// 工具：中英文自动空格（Markdown 版会跳过代码块）
export { pangu, panguMarkdown } from "./utils/pangu";

// @ 提及：宿主传候选来源，命中后落成标准 Markdown 链接
export { createMentionSource } from "./extensions/mention";
export type { MentionItem, MentionProvider } from "./extensions/mention";

// 自定义块：::: tip / note / warning / danger
export {
  CUSTOM_BLOCK_TYPES,
  CUSTOM_BLOCK_LABELS,
  customBlockSnippet
} from "./extensions/custom-block";
export type { CustomBlockType } from "./extensions/custom-block";

// 本地 Markdown lint（标题跳级 / 空链接 / 连续空行 / 围栏未闭合）
export { markdownLinter } from "./extensions/lint";
