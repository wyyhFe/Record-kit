import type { Completion } from "@codemirror/autocomplete";

/**
 * 自定义块（容器提示块）的 slash 命令。
 * 语法与 markdown-it-container 对齐：`::: tip ... :::`，预览侧由 customBlockPlugin 渲染。
 */
export const CUSTOM_BLOCK_TYPES = ["tip", "note", "warning", "danger"] as const;

export type CustomBlockType = (typeof CUSTOM_BLOCK_TYPES)[number];

export const CUSTOM_BLOCK_LABELS: Record<CustomBlockType, string> = {
  tip: "提示块",
  note: "说明块",
  warning: "警告块",
  danger: "危险块"
};

/** 生成一段可直接插入的空容器块，光标由调用方落在首行内容处 */
export function customBlockSnippet(type: CustomBlockType): string {
  return `::: ${type}\n内容\n:::\n`;
}

export const customBlockSlashOptions: Completion[] = CUSTOM_BLOCK_TYPES.map(
  type => ({
    label: `Block ${type}`,
    type: "keyword",
    apply: customBlockSnippet(type),
    detail: CUSTOM_BLOCK_LABELS[type]
  })
);
