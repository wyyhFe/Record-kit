import { ref, readonly, type Ref } from "vue";
import MarkdownIt from "markdown-it";
import hljs from "highlight.js";
import container from "markdown-it-container";
import type { MarkdownItConfig, UseMarkdownItReturn } from "./types";

/**
 * 默认配置
 */
const defaultConfig: Required<MarkdownItConfig> = {
  html: true,
  linkify: true,
  typographer: true,
  highlightTheme: "github"
};

/** 自定义块类型与标题 */
const BLOCK_TYPES = ["tip", "note", "warning", "danger"] as const;
const BLOCK_LABELS: Record<(typeof BLOCK_TYPES)[number], string> = {
  tip: "提示",
  note: "说明",
  warning: "警告",
  danger: "危险"
};

/** 简易 HTML 转义（无语言高亮时的兜底） */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * markdown-it 渲染器 composable
 * 封装 markdown-it 的创建、代码高亮与自定义块渲染
 */
export function useMarkdownIt(
  config: MarkdownItConfig = {}
): UseMarkdownItReturn {
  const merged = { ...defaultConfig, ...config };

  const instance = new MarkdownIt({
    html: merged.html,
    linkify: merged.linkify,
    typographer: merged.typographer,
    highlight(str: string, lang: string): string {
      const label = lang || "";
      const langClass = lang ? ` class="hljs language-${lang}"` : "";
      const labelHtml = label
        ? `<span class="code-lang-label">${label}</span>`
        : "";
      if (lang && hljs.getLanguage(lang)) {
        try {
          const highlighted = hljs.highlight(str, { language: lang }).value;
          return `<pre class="hljs">${labelHtml}<code${langClass}>${highlighted}</code></pre>`;
        } catch {
          // 高亮失败，退回转义结果
        }
      }
      return `<pre>${labelHtml}<code${langClass}>${escapeHtml(str)}</code></pre>`;
    }
  });

  // 自定义块：::: tip / note / warning / danger 渲染成带标题的提示块。
  // markdown-it-container 的 d.ts 与 markdown-it 自带类型版本不一致，这里只对 use 的调用签名做收敛。
  const registerPlugin = instance.use.bind(instance) as (
    plugin: unknown,
    name: string,
    options: Record<string, unknown>
  ) => void;
  BLOCK_TYPES.forEach(type => {
    registerPlugin(container as unknown, type, {
      validate: (params: string) => params.trim().startsWith(type),
      render: (tokens: { nesting: number }[], idx: number) => {
        const token = tokens[idx];
        if (token.nesting === 1) {
          const label = BLOCK_LABELS[type];
          return `<div class="lr-block lr-block--${type}"><div class="lr-block-title">${label}</div>\n`;
        }
        return "</div>\n";
      }
    });
  });

  const md: Ref<MarkdownIt> = ref(instance);

  function render(markdown: string): string {
    return md.value.render(markdown);
  }

  return {
    // readonly(md) 在深层只读推断下会与 MarkdownIt 的可变数组字段冲突，这里收敛回对外契约类型
    md: readonly(md) as Readonly<Ref<MarkdownIt>>,
    render
  };
}
