import type {
  CompletionContext,
  CompletionResult
} from "@codemirror/autocomplete";
import { syntaxTree } from "@codemirror/language";

/** 提及候选项：label 展示，value 落成链接地址 */
export interface MentionItem {
  label: string;
  value: string;
  detail?: string;
}

/** 由宿主提供候选数据（例如查标签、查日记、查成员） */
export type MentionProvider = (query: string) => Promise<MentionItem[]>;

/**
 * `@` 提及的补全源。
 * 命中后插入标准 Markdown 链接 `[@label](value)`，渲染侧无需特殊语法即可显示。
 */
export function createMentionSource(provider: MentionProvider) {
  return async (
    context: CompletionContext
  ): Promise<CompletionResult | null> => {
    const { state, pos } = context;
    const line = state.doc.lineAt(pos);
    const textBefore = line.text.slice(0, pos - line.from);
    const match = /(?:^|\s)@([一-龥\w-]*)$/.exec(textBefore);
    if (!match) return null;

    // 代码块 / 行内代码里不触发（和 slash 命令保持一致）
    const node = syntaxTree(state).resolveInner(pos, -1);
    if (/Code|FencedCode|InlineCode/.test(node.name)) return null;

    const query = match[1] ?? "";
    const items = await provider(query);
    if (!items.length) return null;

    return {
      from: pos - query.length - 1,
      options: items.map(item => ({
        label: item.label,
        detail: item.detail,
        apply: `[@${item.label}](${item.value})`
      })),
      // 候选由宿主过滤，本地不再二次过滤
      filter: false
    };
  };
}
