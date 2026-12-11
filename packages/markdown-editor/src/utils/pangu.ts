/**
 * 中英文自动空格（pangu 规则的精简实现）。
 *
 * 只在 CJK 与西文字母/数字相邻处补一个空格，不改动标点本身；
 * `panguMarkdown` 会跳过围栏代码块与行内代码，避免破坏代码内容。
 */
const CJK = "\\u4e00-\\u9fa5\\u3040-\\u30ff\\u3400-\\u4dbf";
const CJK_LEFT = new RegExp(`([${CJK}])([A-Za-z0-9])`, "g");
const CJK_RIGHT = new RegExp(`([A-Za-z0-9])([${CJK}])`, "g");
const FENCE = /(^```[\s\S]*?^```$)/gm;
const INLINE_CODE = /(`[^`\n]*`)/g;

function spaceBetween(text: string): string {
  if (!text) return text;
  return text.replace(CJK_LEFT, "$1 $2").replace(CJK_RIGHT, "$1 $2");
}

/** 纯文本版：整段执行 pangu */
export function pangu(text: string): string {
  return spaceBetween(text);
}

/** Markdown 版：跳过围栏代码块与行内代码 */
export function panguMarkdown(markdown: string): string {
  if (!markdown) return markdown;
  // 先按围栏代码块切分，非代码段再按行内代码切分
  return markdown
    .split(FENCE)
    .map(part =>
      part.startsWith("```")
        ? part
        : part
            .split(INLINE_CODE)
            .map(seg =>
              seg.startsWith("`") && seg.endsWith("`") ? seg : spaceBetween(seg)
            )
            .join("")
    )
    .join("");
}
