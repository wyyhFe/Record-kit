import { linter, type Diagnostic } from "@codemirror/lint";
import type { EditorView } from "@codemirror/view";

/**
 * Markdown 本地 lint：不依赖网络，检查常见的书写问题。
 *
 * 规则：
 * - 标题跳级（H1 直接到 H3 等）
 * - 链接地址为空
 * - 连续 3 行以上空行
 * - 代码围栏未闭合
 */
export function markdownLinter() {
  return linter(
    (view: EditorView): Diagnostic[] => {
      const doc = view.state.doc;
      const diagnostics: Diagnostic[] = [];
      let lastHeading = 0;
      let blankRun = 0;
      let fenceOpen = false;
      let fenceStart = 0;

      for (let i = 1; i <= doc.lines; i += 1) {
        const line = doc.line(i);
        const text = line.text;

        // 代码围栏：成对切换，块内不做其他检查
        if (/^\s*```/.test(text)) {
          fenceOpen = !fenceOpen;
          if (fenceOpen) fenceStart = line.from;
          continue;
        }
        if (fenceOpen) continue;

        // 标题跳级
        const heading = /^(#{1,6})\s+/.exec(text);
        if (heading) {
          const level = heading[1].length;
          if (lastHeading > 0 && level > lastHeading + 1) {
            diagnostics.push({
              from: line.from,
              to: line.from + level,
              severity: "warning",
              message: `标题层级跳级：H${lastHeading} → H${level}`
            });
          }
          lastHeading = level;
        }

        // 空链接
        const emptyLink = /\]\(\s*\)/.exec(text);
        if (emptyLink) {
          diagnostics.push({
            from: line.from + emptyLink.index,
            to: line.from + emptyLink.index + emptyLink[0].length,
            severity: "error",
            message: "链接地址为空"
          });
        }

        // 连续空行
        if (!text.trim()) {
          blankRun += 1;
          if (blankRun === 3) {
            diagnostics.push({
              from: line.from,
              to: line.from + text.length,
              severity: "info",
              message: "连续多余空行，可以删减"
            });
          }
        } else {
          blankRun = 0;
        }
      }

      if (fenceOpen) {
        const last = doc.line(doc.lines);
        diagnostics.push({
          from: fenceStart,
          to: last.to,
          severity: "error",
          message: "代码块未闭合"
        });
      }

      return diagnostics;
    },
    { delay: 600 }
  );
}
