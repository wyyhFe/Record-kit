<template>
  <div class="markdown-editor">
    <!-- 视图模式：编辑 / 分栏 / 预览 -->
    <div v-if="!readOnly" class="editor-head">
      <span class="editor-head-hint">Markdown</span>
      <div class="editor-modes">
        <button
          v-for="item in modes"
          :key="item.value"
          :class="{ active: mode === item.value }"
          @click="mode = item.value"
        >
          {{ item.label }}
        </button>
      </div>
    </div>

    <!-- 工具栏 -->
    <div v-if="!readOnly" class="editor-toolbar">
      <template v-for="item in toolbarItems" :key="item.label">
        <!-- 代码块按钮：带语言选择 popover -->
        <el-popover
          v-if="item.type === 'codeBlock'"
          trigger="click"
          placement="bottom-start"
          :width="320"
          :show-arrow="false"
          :offset="4"
        >
          <template #reference>
            <button :title="item.tooltip" class="toolbar-btn">
              <span v-if="item.html" v-html="item.html" />
              <span v-else>{{ item.label }}</span>
            </button>
          </template>
          <div class="code-lang-grid">
            <div class="code-lang-title">选择代码语言</div>
            <button
              v-for="lang in codeLanguages"
              :key="lang.value"
              class="code-lang-item"
              @click="item.onSelect?.(lang.value)"
            >
              <span class="code-lang-name">{{ lang.label }}</span>
              <span class="code-lang-ext">{{ lang.ext }}</span>
            </button>
            <div class="code-lang-custom">
              <input
                v-model="customLang"
                placeholder="输入其他语言..."
                class="code-lang-input"
                @keyup.enter="item.onSelect?.(customLang)"
              />
            </div>
          </div>
        </el-popover>
        <!-- 引用选择器 -->
        <el-popover
          v-else-if="item.type === 'citation'"
          v-model:visible="citationVisible"
          trigger="click"
          placement="bottom-start"
          :width="280"
          :show-arrow="false"
          :offset="4"
          @show="loadCitations"
        >
          <template #reference>
            <button :title="item.tooltip" class="toolbar-btn">
              {{ item.label }}
            </button>
          </template>
          <div class="citation-list">
            <div v-if="citationLoading" class="citation-empty">加载中…</div>
            <div v-else-if="citationItems.length === 0" class="citation-empty">
              暂无可引用内容
            </div>
            <button
              v-for="cite in citationItems"
              :key="cite.value + cite.label"
              class="citation-item"
              @click="insertCitation(cite)"
            >
              <span class="citation-title">{{ cite.label }}</span>
              <span v-if="cite.detail" class="citation-meta">
                {{ cite.detail }}
              </span>
            </button>
          </div>
        </el-popover>
        <!-- 组件插入器：预置块模板 -->
        <el-popover
          v-else-if="item.type === 'inserter'"
          trigger="click"
          placement="bottom-start"
          :width="200"
          :show-arrow="false"
          :offset="4"
        >
          <template #reference>
            <button :title="item.tooltip" class="toolbar-btn">
              {{ item.label }}
            </button>
          </template>
          <div class="inserter-list">
            <button
              v-for="tpl in componentTemplates"
              :key="tpl.label"
              class="inserter-item"
              @click="insertComponent(tpl)"
            >
              {{ tpl.label }}
            </button>
          </div>
        </el-popover>
        <!-- 普通按钮 -->
        <button
          v-else
          :title="item.tooltip"
          :class="{ divider: item.divider }"
          @click="item.action"
        >
          <span v-if="item.html" v-html="item.html" />
          <span v-else>{{ item.label }}</span>
        </button>
      </template>
    </div>
    <!-- 编辑区 + 实时预览 -->
    <div class="editor-body" :class="`is-${mode}`">
      <div v-show="mode !== 'preview'" ref="containerRef" class="cm-editor-wrapper" />
      <div v-if="mode !== 'edit'" class="editor-preview">
        <MarkdownPreview :content="previewContent" />
      </div>
    </div>

    <!-- 隐藏的上传输入，供工具栏「上传图片」触发 -->
    <input
      ref="fileInputRef"
      type="file"
      accept="image/*"
      hidden
      @change="onFilePicked"
    />

    <!-- 浮动格式菜单（选中文字时出现） -->
    <EditorFloatingMenu
      :visible="floatingMenu.isVisible.value"
      :pos="floatingMenu.menuPos.value"
      :active-formats="floatingMenu.activeFormats.value"
      @command="floatingMenu.executeCommand"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch, nextTick } from "vue";
import { undo, redo } from "@codemirror/commands";
import { panguMarkdown } from "../utils/pangu";
import { useCodeMirror } from "../composables";
import type { MarkdownEditorConfig } from "../composables";
import { useFloatingMenu } from "../composables/use-floating-menu";
import EditorFloatingMenu from "./EditorFloatingMenu.vue";
import MarkdownPreview from "./MarkdownPreview.vue";

// ========== Props ==========
const props = withDefaults(
  defineProps<{
    modelValue?: string;
    placeholder?: string;
    readOnly?: boolean;
    dark?: boolean;
    onUploadImage?: (file: File) => Promise<string>;
    mentionProvider?: (query: string) => Promise<
      Array<{ label: string; value: string; detail?: string }>
    >;
    /** 引用候选来源：点击「引用」时展示，选中后插入引用块 */
    citationProvider?: (query: string) => Promise<
      Array<{ label: string; value: string; detail?: string }>
    >;
  }>(),
  {
    modelValue: "",
    placeholder: "开始写作...",
    readOnly: false,
    dark: false
  }
);

// ========== Emits ==========
const emit = defineEmits<{
  (e: "update:modelValue", value: string): void;
  (e: "ready", view: import("@codemirror/view").EditorView): void;
}>();

// ========== CM6 实例 ==========
const containerRef = ref<HTMLDivElement | null>(null);
const { view, init, destroy, getValue, setValue, focus, onViewUpdate } =
  useCodeMirror();

// ========== 视图模式与实时预览 ==========
const mode = ref<"edit" | "split" | "preview">("edit");
const modes = [
  { label: "编辑", value: "edit" as const },
  { label: "分栏", value: "split" as const },
  { label: "预览", value: "preview" as const }
] as const;
const previewContent = ref(props.modelValue ?? "");

// 浮动菜单（选中文本时出现）
const floatingMenu = useFloatingMenu({ view, onViewUpdate });

// ========== 工具栏配置 ==========
interface ToolbarItem {
  label: string;
  tooltip: string;
  html?: string;
  divider?: boolean;
  type?: string;
  action?: () => void;
  onSelect?: (lang: string) => void;
}

const customLang = ref("");

const codeLanguages = [
  { label: "Plain Text", value: "text", ext: ".txt" },
  { label: "JavaScript", value: "javascript", ext: ".js" },
  { label: "TypeScript", value: "typescript", ext: ".ts" },
  { label: "Python", value: "python", ext: ".py" },
  { label: "Java", value: "java", ext: ".java" },
  { label: "Go", value: "go", ext: ".go" },
  { label: "Rust", value: "rust", ext: ".rs" },
  { label: "C/C++", value: "cpp", ext: ".cpp" },
  { label: "SQL", value: "sql", ext: ".sql" },
  { label: "JSON", value: "json", ext: ".json" },
  { label: "YAML", value: "yaml", ext: ".yml" },
  { label: "HTML", value: "html", ext: ".html" },
  { label: "CSS", value: "css", ext: ".css" },
  { label: "Shell", value: "bash", ext: ".sh" },
  { label: "Docker", value: "docker", ext: ".dockerfile" },
  { label: "XML", value: "xml", ext: ".xml" }
];

function insertAround(before: string, after: string = before) {
  if (!view.value) return;
  const { from, to } = view.value.state.selection.main;
  const selected = view.value.state.sliceDoc(from, to);
  const insertText = selected || "text";
  const start = from;
  const end = from + before.length + insertText.length + after.length;
  view.value.dispatch({
    changes: { from, to, insert: before + insertText + after },
    selection: {
      anchor: start + before.length,
      head: start + before.length + insertText.length
    }
  });
  focus();
}

function insertAtLineStart(prefix: string) {
  if (!view.value) return;
  const { from } = view.value.state.selection.main;
  const line = view.value.state.doc.lineAt(from);
  view.value.dispatch({ changes: { from: line.from, insert: prefix } });
  focus();
}

function insertSnippet(snippet: string, cursorOffset?: number) {
  if (!view.value) return;
  const { from } = view.value.state.selection.main;
  view.value.dispatch({ changes: { from, insert: snippet } });
  if (cursorOffset) {
    const pos = from + cursorOffset;
    view.value.dispatch({ selection: { anchor: pos, head: pos } });
  }
  focus();
}

// 组件插入器：预置块模板
const componentTemplates = [
  { label: "提示块", snippet: "::: tip\n提示内容\n:::\n" },
  { label: "说明块", snippet: "::: note\n说明内容\n:::\n" },
  { label: "警告块", snippet: "::: warning\n警告内容\n:::\n" },
  { label: "待办清单", snippet: "- [ ] 待办一\n- [ ] 待办二\n" }
];

// 引用选择器：打开时拉候选，选中插入引用块
const citationVisible = ref(false);
const citationItems = ref<
  Array<{ label: string; value: string; detail?: string }>
>([]);
const citationLoading = ref(false);

async function loadCitations() {
  if (!props.citationProvider) return;
  citationLoading.value = true;
  try {
    citationItems.value = await props.citationProvider("");
  } finally {
    citationLoading.value = false;
  }
}

function insertCitation(item: { label: string; value: string }) {
  insertSnippet(`> 引用：[${item.label}](${item.value})`);
  citationVisible.value = false;
}

// 段落批注：把当前行写成批注块
function insertAnnotation() {
  insertAtLineStart("> 📝 批注：");
}

function insertComponent(tpl: { label: string; snippet: string }) {
  insertSnippet(tpl.snippet);
}

function insertTable() {
  if (!view.value) return;
  const { from } = view.value.state.selection.main;
  const table =
    "\n| 列1 | 列2 | 列3 |\n| --- | --- | --- |\n| 内容 | 内容 | 内容 |\n";
  view.value.dispatch({ changes: { from, insert: table } });
  focus();
}

function insertTaskItem() {
  insertAtLineStart("- [ ] ");
}

function insertCodeBlock(lang: string) {
  if (!view.value) return;
  const { from, to } = view.value.state.selection.main;
  const selected = view.value.state.sliceDoc(from, to);
  const snippet = "\n```" + lang + "\n" + (selected || "") + "\n```\n";
  view.value.dispatch({ changes: { from, to, insert: snippet } });
  focus();
}

// 撤销 / 重做：直接走 CodeMirror 的 history 命令
function undoLatest() {
  if (view.value) undo(view.value);
  focus();
}

function redoLatest() {
  if (view.value) redo(view.value);
  focus();
}

// 一键中英文空格：整篇处理，保持可撤销
function applyPangu() {
  if (!view.value) return;
  const current = view.value.state.doc.toString();
  const next = panguMarkdown(current);
  if (next === current) {
    focus();
    return;
  }
  view.value.dispatch({ changes: { from: 0, to: current.length, insert: next } });
  focus();
}

// 图片上传：选文件 → 交给宿主的 onUploadImage → 插入 Markdown 图片
const fileInputRef = ref<HTMLInputElement | null>(null);

function pickImage() {
  fileInputRef.value?.click();
}

async function onFilePicked(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file || !props.onUploadImage) return;
  const url = await props.onUploadImage(file);
  if (url) insertSnippet(`![${file.name}](${url})`);
}

const toolbarItems = ref<ToolbarItem[]>([
  {
    label: "B",
    tooltip: "加粗 (Ctrl+B)",
    action: () => insertAround("**", "**")
  },
  {
    label: "I",
    tooltip: "斜体 (Ctrl+I)",
    action: () => insertAround("*", "*")
  },
  { label: "S", tooltip: "删除线", action: () => insertAround("~~", "~~") },
  { label: "", tooltip: "", divider: true, action: () => {} },
  { label: "H1", tooltip: "一级标题", action: () => insertAtLineStart("# ") },
  { label: "H2", tooltip: "二级标题", action: () => insertAtLineStart("## ") },
  { label: "H3", tooltip: "三级标题", action: () => insertAtLineStart("### ") },
  { label: "", tooltip: "", divider: true, action: () => {} },
  {
    label: "🔗",
    tooltip: "链接",
    action: () => {
      if (!view.value) return;
      const { from, to } = view.value.state.selection.main;
      const selected = view.value.state.sliceDoc(from, to);
      const text = selected || "链接文本";
      const snippet = `[${text}](url)`;
      view.value.dispatch({ changes: { from, to, insert: snippet } });
      const urlStart = from + text.length + 3;
      view.value.dispatch({
        selection: { anchor: urlStart, head: urlStart + 3 }
      });
      focus();
    }
  },
  {
    label: "🖼",
    tooltip: "图片",
    action: () => insertSnippet("![alt](url)", 2)
  },
  { label: "", tooltip: "", divider: true, action: () => {} },
  { label: "`", tooltip: "行内代码", action: () => insertAround("`", "`") },
  {
    label: "```",
    tooltip: "代码块",
    type: "codeBlock",
    onSelect: insertCodeBlock
  },
  { label: "⊞", tooltip: "表格", action: insertTable },
  { label: "", tooltip: "", divider: true, action: () => {} },
  { label: "❝", tooltip: "引用", action: () => insertAtLineStart("> ") },
  { label: "•", tooltip: "无序列表", action: () => insertAtLineStart("- ") },
  { label: "1.", tooltip: "有序列表", action: () => insertAtLineStart("1. ") },
  { label: "☑", tooltip: "任务列表", action: insertTaskItem },
  { label: "", tooltip: "", divider: true, action: () => {} },
  { label: "—", tooltip: "分割线", action: () => insertSnippet("\n---\n") },
  { label: "", tooltip: "", divider: true, action: () => {} },
  { label: "↶", tooltip: "撤销 (Ctrl+Z)", action: () => undoLatest() },
  { label: "↷", tooltip: "重做 (Ctrl+Y)", action: () => redoLatest() },
  {
    label: "块",
    tooltip: "插入提示块",
    action: () => insertSnippet("::: tip\n提示内容\n:::\n")
  },
  { label: "@", tooltip: "提及（查日记）", action: () => insertSnippet("@") },
  { label: "引用", tooltip: "插入引用", type: "citation", action: () => {} },
  { label: "批注", tooltip: "插入段落批注", action: () => insertAnnotation() },
  { label: "组件", tooltip: "插入组件块", type: "inserter", action: () => {} },
  { label: "空格", tooltip: "中英文自动空格", action: () => applyPangu() },
  { label: "⬆", tooltip: "上传图片", action: () => pickImage() }
]);

// ========== 初始化 ==========
let isInternalUpdate = false;

onMounted(async () => {
  await nextTick();
  if (!containerRef.value) return;

  const config: MarkdownEditorConfig = {
    initialValue: props.modelValue,
    placeholder: props.placeholder,
    readOnly: props.readOnly,
    dark: props.dark,
    onChange: content => {
      isInternalUpdate = true;
      previewContent.value = content;
      emit("update:modelValue", content);
      nextTick(() => (isInternalUpdate = false));
    },
    onReady: editorView => {
      emit("ready", editorView);
    },
    onUploadImage: props.onUploadImage,
    mentionProvider: props.mentionProvider
  };

  init(containerRef.value, config);
});

// ========== 清理 ==========
onBeforeUnmount(() => {
  destroy();
});

// ========== 外部内容同步 ==========
watch(
  () => props.modelValue,
  newVal => {
    if (isInternalUpdate) return;
    if (!view.value) return;
    previewContent.value = newVal ?? "";
    if (newVal !== view.value.state.doc.toString()) {
      setValue(newVal ?? "");
    }
  }
);

// ========== 深色模式切换 ==========
watch(
  () => props.dark,
  () => {
    if (!view.value) return;
    const content = getValue();
    destroy();
    nextTick(() => {
      if (!containerRef.value) return;
      init(containerRef.value, {
        initialValue: content,
        placeholder: props.placeholder,
        readOnly: props.readOnly,
        dark: props.dark,
        onChange: c => emit("update:modelValue", c),
        onUploadImage: props.onUploadImage,
        mentionProvider: props.mentionProvider
      });
    });
  }
);

// ========== 暴露给父组件 ==========
defineExpose({
  getView: () => view.value,
  getValue,
  setValue,
  focus,
  getSelection: () => {
    if (!view.value) return "";
    const { from, to } = view.value.state.selection.main;
    return view.value.state.sliceDoc(from, to);
  }
});
</script>

<style scoped>
/* 顶部模式切换 */
.citation-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  max-height: 260px;
  overflow-y: auto;
}

.citation-item {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
  padding: 6px 10px;
  font-size: 13px;
  text-align: left;
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 6px;
}

.citation-item:hover {
  background: var(--el-fill-color-light, #f5f7fa);
}

.citation-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.citation-meta {
  flex: 0 0 auto;
  font-size: 11px;
  color: var(--el-text-color-secondary, #909399);
}

.citation-empty {
  padding: 8px 10px;
  font-size: 12px;
  color: var(--el-text-color-secondary, #909399);
}

.inserter-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.inserter-item {
  padding: 6px 10px;
  font-size: 13px;
  color: var(--el-text-color-regular, #606266);
  text-align: left;
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 6px;
}

.inserter-item:hover {
  background: var(--el-fill-color-light, #f5f7fa);
}

.editor-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  border-bottom: 1px solid var(--el-border-color-lighter, #ebeef5);
}

.editor-head-hint {
  font-size: 12px;
  color: var(--el-text-color-secondary, #909399);
}

.editor-modes {
  display: flex;
  gap: 4px;
}

.editor-modes button {
  padding: 2px 10px;
  font-size: 12px;
  color: var(--el-text-color-regular, #606266);
  cursor: pointer;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 999px;
}

.editor-modes button:hover {
  background: var(--el-fill-color-light, #f5f7fa);
}

.editor-modes button.active {
  color: var(--el-color-primary, #409eff);
  background: var(--el-color-primary-light-9, #ecf5ff);
  border-color: var(--el-color-primary-light-7, #a0cfff);
}

/* 编辑 / 分栏 / 预览三态布局 */
.editor-body {
  display: flex;
  min-height: 320px;
}

.editor-body.is-edit .cm-editor-wrapper,
.editor-body.is-split .cm-editor-wrapper {
  flex: 1 1 50%;
  min-width: 0;
}

.editor-preview {
  flex: 1 1 50%;
  min-width: 0;
  max-height: 560px;
  padding: 4px 18px;
  overflow-y: auto;
  border-left: 1px solid var(--el-border-color-lighter, #ebeef5);
}

.editor-body.is-preview .editor-preview {
  max-height: none;
}
.markdown-editor {
  display: flex;
  flex-direction: column;
  height: 100%;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  overflow: hidden;
}

.editor-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 2px;
  padding: 6px 8px;
  background: #fafbfc;
  border-bottom: 1px solid #ebeef5;
  flex-shrink: 0;
}

.editor-toolbar button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 30px;
  height: 30px;
  padding: 0 6px;
  border: none;
  background: transparent;
  cursor: pointer;
  border-radius: 4px;
  font-size: 13px;
  color: #606266;
  transition: all 0.15s;
  font-family: inherit;
}

.editor-toolbar button:hover {
  background: #ecf5ff;
  color: #409eff;
}

.editor-toolbar button.divider {
  width: 1px;
  min-width: 1px;
  height: 18px;
  padding: 0;
  background: #dcdfe6;
  cursor: default;
  margin: 0 4px;
  pointer-events: none;
}

.cm-editor-wrapper {
  flex: 1;
  min-height: 0;
}

.cm-editor-wrapper :deep(.cm-editor) {
  height: 100%;
}

.cm-editor-wrapper :deep(.cm-scroller) {
  overflow: auto;
}

/* 滚动条 */
.cm-editor-wrapper :deep(.cm-scroller::-webkit-scrollbar) {
  width: 6px;
  height: 6px;
}

.cm-editor-wrapper :deep(.cm-scroller::-webkit-scrollbar-thumb) {
  background: #c0c4cc;
  border-radius: 3px;
}

.cm-editor-wrapper :deep(.cm-scroller::-webkit-scrollbar-thumb:hover) {
  background: #909399;
}

/* ===== 工具栏按钮（替代原有 button 样式）===== */
.toolbar-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 30px;
  height: 30px;
  padding: 0 6px;
  border: none;
  background: transparent;
  cursor: pointer;
  border-radius: 4px;
  font-size: 13px;
  color: #606266;
  transition: all 0.15s;
  font-family: inherit;
}

.toolbar-btn:hover {
  background: #ecf5ff;
  color: #409eff;
}

/* ===== 代码语言选择 ===== */
.code-lang-grid {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.code-lang-title {
  font-size: 12px;
  color: #909399;
  padding: 4px 8px;
  margin-bottom: 4px;
  border-bottom: 1px solid #ebeef5;
}

.code-lang-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 10px;
  border: none;
  background: transparent;
  cursor: pointer;
  border-radius: 4px;
  font-size: 13px;
  color: #303133;
  width: 100%;
  text-align: left;
  transition: background 0.15s;
}

.code-lang-item:hover {
  background: #ecf5ff;
  color: #409eff;
}

.code-lang-ext {
  font-size: 11px;
  color: #909399;
}

.code-lang-custom {
  padding: 6px 8px 2px;
  border-top: 1px solid #ebeef5;
  margin-top: 4px;
}

.code-lang-input {
  width: 100%;
  padding: 5px 8px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  font-size: 13px;
  outline: none;
  box-sizing: border-box;
}

.code-lang-input:focus {
  border-color: #409eff;
}
</style>

<!-- Slash 空行提示（非 scoped） -->
<style>
.cm-slash-hint-line::before {
  content: "输入 / 查看可用命令";
  color: #c0c4cc;
  font-size: 13px;
  font-style: italic;
  pointer-events: none;
  user-select: none;
}
</style>
