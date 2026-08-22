"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyle, Color, FontSize } from "@tiptap/extension-text-style";
import { Mathematics } from "@tiptap/extension-mathematics";
import Placeholder from "@tiptap/extension-placeholder";
import "katex/dist/katex.min.css";

type RichTextEditorProps = {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeightClassName?: string;
  className?: string;
};

type MathDialogState = {
  mode: "inline" | "block";
  latex: string;
  pos?: number;
  isEdit: boolean;
} | null;

const FONT_SIZES = [
  { label: "کوچک", value: "12px" },
  { label: "معمولی", value: "16px" },
  { label: "متوسط", value: "18px" },
  { label: "بزرگ", value: "22px" },
  { label: "خیلی بزرگ", value: "28px" },
];

const TEXT_COLORS = [
  "#111827",
  "#dc2626",
  "#ea580c",
  "#ca8a04",
  "#16a34a",
  "#0891b2",
  "#2563eb",
  "#7c3aed",
  "#db2777",
];

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** متن ساده قدیمی را به HTML قابل‌نمایش در ادیتور تبدیل می‌کند */
export function normalizeRichTextValue(value: string): string {
  const trimmed = (value || "").trim();
  if (!trimmed) return "";
  if (/<[a-z][\s\S]*>/i.test(trimmed)) return value;
  return trimmed
    .split(/\n{2,}/)
    .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

export function isRichTextEmpty(value: string): boolean {
  const normalized = normalizeRichTextValue(value)
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .trim();
  return normalized.length === 0;
}

function ToolbarButton({
  onClick,
  active = false,
  disabled = false,
  title,
  children,
}: {
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  title: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
        active
          ? "bg-primary/15 text-primary"
          : "text-gray-700 hover:bg-gray-100"
      }`}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <span className="mx-0.5 h-5 w-px bg-gray-200" aria-hidden />;
}

function EditorToolbar({
  editor,
  onOpenMath,
}: {
  editor: Editor;
  onOpenMath: (mode: "inline" | "block") => void;
}) {
  const currentFontSize =
    (editor.getAttributes("textStyle").fontSize as string | undefined) || "";

  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-gray-200 bg-gray-50/90 px-2 py-1.5">
      <ToolbarButton
        title="بازگردانی"
        onClick={() => editor.chain().focus().undo().run()}
        disabled={!editor.can().undo()}
      >
        ↶
      </ToolbarButton>
      <ToolbarButton
        title="جلو بردن"
        onClick={() => editor.chain().focus().redo().run()}
        disabled={!editor.can().redo()}
      >
        ↷
      </ToolbarButton>

      <Divider />

      <ToolbarButton
        title="ضخیم"
        active={editor.isActive("bold")}
        onClick={() => editor.chain().focus().toggleBold().run()}
      >
        B
      </ToolbarButton>
      <ToolbarButton
        title="کج"
        active={editor.isActive("italic")}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      >
        <span className="italic">I</span>
      </ToolbarButton>
      <ToolbarButton
        title="زیرخط"
        active={editor.isActive("underline")}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
      >
        <span className="underline">U</span>
      </ToolbarButton>
      <ToolbarButton
        title="خط‌خورده"
        active={editor.isActive("strike")}
        onClick={() => editor.chain().focus().toggleStrike().run()}
      >
        <span className="line-through">S</span>
      </ToolbarButton>

      <Divider />

      <label className="inline-flex items-center gap-1 text-[11px] text-gray-500 px-1">
        اندازه
        <select
          value={currentFontSize}
          onChange={(e) => {
            const size = e.target.value;
            if (!size) {
              editor.chain().focus().unsetFontSize().run();
              return;
            }
            editor.chain().focus().setFontSize(size).run();
          }}
          className="h-8 rounded-lg border border-gray-200 bg-white px-2 text-xs text-gray-700 cursor-pointer"
        >
          <option value="">پیش‌فرض</option>
          {FONT_SIZES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </label>

      <div className="inline-flex items-center gap-1 px-1">
        <span className="text-[11px] text-gray-500">رنگ</span>
        {TEXT_COLORS.map((color) => (
          <button
            key={color}
            type="button"
            title={`رنگ ${color}`}
            aria-label={`رنگ ${color}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => editor.chain().focus().setColor(color).run()}
            className={`h-5 w-5 rounded-full border cursor-pointer ${
              editor.isActive("textStyle", { color })
                ? "ring-2 ring-offset-1 ring-primary border-white"
                : "border-gray-200"
            }`}
            style={{ backgroundColor: color }}
          />
        ))}
        <ToolbarButton
          title="حذف رنگ"
          onClick={() => editor.chain().focus().unsetColor().run()}
        >
          ∅
        </ToolbarButton>
      </div>

      <Divider />

      <ToolbarButton
        title="لیست نقطه‌ای"
        active={editor.isActive("bulletList")}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      >
        ••
      </ToolbarButton>
      <ToolbarButton
        title="لیست شماره‌دار"
        active={editor.isActive("orderedList")}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      >
        1.
      </ToolbarButton>
      <ToolbarButton
        title="نقل‌قول"
        active={editor.isActive("blockquote")}
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
      >
        ”
      </ToolbarButton>

      <Divider />

      <ToolbarButton
        title="تراز راست"
        active={editor.isActive({ textAlign: "right" })}
        onClick={() => editor.chain().focus().setTextAlign("right").run()}
      >
        راست
      </ToolbarButton>
      <ToolbarButton
        title="تراز وسط"
        active={editor.isActive({ textAlign: "center" })}
        onClick={() => editor.chain().focus().setTextAlign("center").run()}
      >
        وسط
      </ToolbarButton>
      <ToolbarButton
        title="تراز چپ"
        active={editor.isActive({ textAlign: "left" })}
        onClick={() => editor.chain().focus().setTextAlign("left").run()}
      >
        چپ
      </ToolbarButton>

      <Divider />

      <ToolbarButton title="فرمول درون‌خطی" onClick={() => onOpenMath("inline")}>
        ∑
      </ToolbarButton>
      <ToolbarButton title="فرمول بلوکی" onClick={() => onOpenMath("block")}>
        ∫
      </ToolbarButton>
    </div>
  );
}

function MathFormulaDialog({
  state,
  onClose,
  onSubmit,
}: {
  state: MathDialogState;
  onClose: () => void;
  onSubmit: (latex: string) => void;
}) {
  const [latex, setLatex] = useState(state?.latex || "");

  useEffect(() => {
    setLatex(state?.latex || "");
  }, [state]);

  if (!state) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/30 backdrop-blur-[1px]">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-gray-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h4 className="text-sm font-bold text-gray-800">
            {state.isEdit ? "ویرایش فرمول ریاضی" : "افزودن فرمول ریاضی"}
          </h4>
          <p className="text-xs text-gray-500 mt-1">
            {state.mode === "inline"
              ? "فرمول درون‌خطی (مثلاً x^2 یا \\frac{a}{b})"
              : "فرمول بلوکی در خط جداگانه"}
          </p>
        </div>
        <div className="px-5 py-4 space-y-3">
          <textarea
            dir="ltr"
            rows={4}
            value={latex}
            onChange={(e) => setLatex(e.target.value)}
            placeholder="مثلاً: \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}"
            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm font-mono focus:ring-2 focus:ring-primary focus:border-transparent"
            autoFocus
          />
          <p className="text-[11px] text-gray-400 leading-5">
            سینتکس LaTeX پشتیبانی می‌شود. برای کسر از{" "}
            <code className="bg-gray-100 px-1 rounded">\frac{"{a}{b}"}</code>{" "}
            استفاده کنید.
          </p>
        </div>
        <div className="px-5 py-3 border-t border-gray-100 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-gray-100 text-gray-700 text-sm cursor-pointer hover:bg-gray-200"
          >
            انصراف
          </button>
          <button
            type="button"
            onClick={() => {
              const next = latex.trim();
              if (!next) return;
              onSubmit(next);
            }}
            className="px-4 py-2 rounded-xl bg-primary text-white text-sm cursor-pointer hover:bg-primary/90"
          >
            تأیید
          </button>
        </div>
      </div>
    </div>
  );
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder = "پاسخ تحلیلی را بنویسید...",
  minHeightClassName = "min-h-[160px]",
  className = "",
}: RichTextEditorProps) {
  const [mathDialog, setMathDialog] = useState<MathDialogState>(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const openMathEditor = useCallback(
    (
      mode: "inline" | "block",
      node?: { attrs?: { latex?: string } },
      pos?: number,
    ) => {
      setMathDialog({
        mode,
        latex: node?.attrs?.latex || "",
        pos,
        isEdit: Boolean(node?.attrs?.latex),
      });
    },
    [],
  );

  const openMathEditorRef = useRef(openMathEditor);
  useEffect(() => {
    openMathEditorRef.current = openMathEditor;
  }, [openMathEditor]);

  const extensions = useMemo(
    () => [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        codeBlock: false,
        link: false,
      }),
      TextStyle,
      Color,
      FontSize,
      TextAlign.configure({
        types: ["heading", "paragraph"],
        alignments: ["left", "center", "right", "justify"],
        defaultAlignment: "right",
      }),
      Placeholder.configure({
        placeholder,
        emptyEditorClass: "is-editor-empty",
      }),
      Mathematics.configure({
        katexOptions: {
          throwOnError: false,
          trust: false,
        },
        inlineOptions: {
          onClick: (node, pos) =>
            openMathEditorRef.current("inline", node, pos),
        },
        blockOptions: {
          onClick: (node, pos) =>
            openMathEditorRef.current("block", node, pos),
        },
      }),
    ],
    [placeholder],
  );

  const editor = useEditor({
    extensions,
    content: normalizeRichTextValue(value),
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: `rich-text-editor-content outline-none px-3 py-2.5 text-sm leading-7 text-gray-800 ${minHeightClassName}`,
        dir: "rtl",
      },
    },
    onUpdate: ({ editor: current }) => {
      if (current.isEmpty) {
        onChangeRef.current("");
        return;
      }
      onChangeRef.current(current.getHTML());
    },
  });

  const [, setToolbarTick] = useState(0);
  useEffect(() => {
    if (!editor) return;
    const refreshToolbar = () => setToolbarTick((tick) => tick + 1);
    editor.on("selectionUpdate", refreshToolbar);
    editor.on("transaction", refreshToolbar);
    return () => {
      editor.off("selectionUpdate", refreshToolbar);
      editor.off("transaction", refreshToolbar);
    };
  }, [editor]);

  useEffect(() => {
    if (!editor) return;
    const next = normalizeRichTextValue(value);
    const current = editor.isEmpty ? "" : editor.getHTML();
    if (next === current) return;
    if (!next && editor.isEmpty) return;
    editor.commands.setContent(next || "", { emitUpdate: false });
  }, [value, editor]);

  const handleMathSubmit = (latex: string) => {
    if (!editor || !mathDialog) return;
    const { mode, pos, isEdit } = mathDialog;

    if (mode === "inline") {
      if (isEdit && typeof pos === "number") {
        editor
          .chain()
          .focus()
          .setNodeSelection(pos)
          .updateInlineMath({ latex, pos })
          .run();
      } else {
        editor.chain().focus().insertInlineMath({ latex }).run();
      }
    } else if (isEdit && typeof pos === "number") {
      editor
        .chain()
        .focus()
        .setNodeSelection(pos)
        .updateBlockMath({ latex, pos })
        .run();
    } else {
      editor.chain().focus().insertBlockMath({ latex }).run();
    }

    setMathDialog(null);
  };

  return (
    <div
      className={`rounded-xl border border-gray-200 overflow-hidden bg-white focus-within:ring-2 focus-within:ring-primary focus-within:border-transparent ${className}`}
      dir="rtl"
    >
      {editor ? (
        <EditorToolbar
          editor={editor}
          onOpenMath={(mode) => openMathEditor(mode)}
        />
      ) : null}
      <EditorContent editor={editor} />
      <MathFormulaDialog
        state={mathDialog}
        onClose={() => setMathDialog(null)}
        onSubmit={handleMathSubmit}
      />
    </div>
  );
}
