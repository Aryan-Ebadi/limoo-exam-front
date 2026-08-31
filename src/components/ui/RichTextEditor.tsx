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
import Image from "@tiptap/extension-image";
import toast from "react-hot-toast";
import { uploadQuestionImage } from "@/lib/api/questions";
import "katex/dist/katex.min.css";

type ImageAlign = "left" | "center" | "right";

const AlignedImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      align: {
        default: "center" as ImageAlign,
        parseHTML: (element) => {
          const align = element.getAttribute("data-align");
          if (align === "left" || align === "center" || align === "right") {
            return align;
          }
          return "center";
        },
        renderHTML: (attributes) => {
          const align =
            attributes.align === "left" ||
            attributes.align === "right" ||
            attributes.align === "center"
              ? attributes.align
              : "center";
          return { "data-align": align };
        },
      },
    };
  },
});

function setContentAlignment(editor: Editor, alignment: ImageAlign) {
  if (editor.isActive("image")) {
    editor.chain().focus().updateAttributes("image", { align: alignment }).run();
    return;
  }
  editor.chain().focus().setTextAlign(alignment).run();
}

function isAlignmentActive(editor: Editor, alignment: ImageAlign) {
  if (editor.isActive("image")) {
    return editor.isActive("image", { align: alignment });
  }
  return editor.isActive({ textAlign: alignment });
}

type RichTextEditorProps = {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeightClassName?: string;
  className?: string;
  fillHeight?: boolean;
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
  const html = normalizeRichTextValue(value);
  if (/<img\b/i.test(html)) return false;
  const normalized = html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .trim();
  return normalized.length === 0;
}

type RichTextPreviewProps = {
  value: string;
  className?: string;
  emptyLabel?: string;
};

export function RichTextPreview({
  value,
  className = "",
  emptyLabel = "پاسخ تحلیلی وارد نشده",
}: RichTextPreviewProps) {
  if (isRichTextEmpty(value)) {
    return (
      <p className={`text-sm text-gray-400 italic ${className}`.trim()}>
        {emptyLabel}
      </p>
    );
  }

  return (
    <div
      className={`rich-text-editor-content text-sm leading-7 text-gray-800 ${className}`.trim()}
      dir="rtl"
      dangerouslySetInnerHTML={{
        __html: normalizeRichTextValue(value),
      }}
    />
  );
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
  onInsertImage,
  uploadingImage,
}: {
  editor: Editor;
  onOpenMath: (mode: "inline" | "block") => void;
  onInsertImage: (file: File) => void;
  uploadingImage: boolean;
}) {
  const imageInputRef = useRef<HTMLInputElement>(null);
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
        active={isAlignmentActive(editor, "right")}
        onClick={() => setContentAlignment(editor, "right")}
      >
        راست
      </ToolbarButton>
      <ToolbarButton
        title="تراز وسط"
        active={isAlignmentActive(editor, "center")}
        onClick={() => setContentAlignment(editor, "center")}
      >
        وسط
      </ToolbarButton>
      <ToolbarButton
        title="تراز چپ"
        active={isAlignmentActive(editor, "left")}
        onClick={() => setContentAlignment(editor, "left")}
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

      <Divider />

      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onInsertImage(file);
          e.target.value = "";
        }}
      />
      <ToolbarButton
        title={uploadingImage ? "در حال آپلود تصویر..." : "درج تصویر"}
        disabled={uploadingImage}
        onClick={() => imageInputRef.current?.click()}
      >
        {uploadingImage ? "…" : "عکس"}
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
  fillHeight = false,
}: RichTextEditorProps) {
  const [mathDialog, setMathDialog] = useState<MathDialogState>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const onChangeRef = useRef(onChange);
  const uploadingImageRef = useRef(false);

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

  const insertImageFileRef = useRef<(file: File) => Promise<void>>(
    async () => undefined,
  );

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
      AlignedImage.configure({
        inline: false,
        allowBase64: false,
        HTMLAttributes: {
          class: "rich-text-image",
        },
        resize: {
          enabled: true,
          directions: ["top-left", "top-right", "bottom-left", "bottom-right"],
          minWidth: 48,
          minHeight: 48,
          alwaysPreserveAspectRatio: true,
        },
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
        class: `rich-text-editor-content outline-none px-3 py-2.5 text-sm leading-7 text-gray-800 ${
          fillHeight ? "min-h-full" : minHeightClassName
        }`,
        dir: "rtl",
      },
      handlePaste: (_view, event) => {
        const files = event.clipboardData?.files;
        if (!files?.length) return false;
        const imageFiles = Array.from(files).filter((file) =>
          file.type.startsWith("image/"),
        );
        if (!imageFiles.length) return false;
        event.preventDefault();
        void insertImageFileRef.current(imageFiles[0]);
        return true;
      },
      handleDrop: (_view, event) => {
        const files = event.dataTransfer?.files;
        if (!files?.length) return false;
        const imageFiles = Array.from(files).filter((file) =>
          file.type.startsWith("image/"),
        );
        if (!imageFiles.length) return false;
        event.preventDefault();
        void insertImageFileRef.current(imageFiles[0]);
        return true;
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

  const insertImageFile = useCallback(
    async (file: File) => {
      if (!editor) return;
      if (!file.type.startsWith("image/")) {
        toast.error("فقط فایل تصویری مجاز است");
        return;
      }
      if (uploadingImageRef.current) return;

      uploadingImageRef.current = true;
      setUploadingImage(true);
      try {
        const media = await uploadQuestionImage(file);
        const src =
          media.urls.large || media.urls.medium || media.urls.original;
        if (!src) {
          throw new Error("آدرس تصویر پس از آپلود دریافت نشد");
        }
        editor
          .chain()
          .focus()
          .setImage({
            src,
            alt: file.name.replace(/\.[^.]+$/, "") || "تصویر",
            width: 480,
          })
          .run();
        toast.success("تصویر به پاسخ اضافه شد");
      } catch (error) {
        if (error instanceof Error && error.message.includes("401")) {
          toast.error("برای آپلود تصویر باید وارد حساب کاربری شوید");
        } else if (error instanceof Error && error.message.trim()) {
          toast.error(error.message);
        } else {
          toast.error("آپلود تصویر ناموفق بود");
        }
      } finally {
        uploadingImageRef.current = false;
        setUploadingImage(false);
      }
    },
    [editor],
  );

  useEffect(() => {
    insertImageFileRef.current = insertImageFile;
  }, [insertImageFile]);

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
      className={`rounded-xl border border-gray-200 overflow-hidden bg-white focus-within:ring-2 focus-within:ring-primary focus-within:border-transparent ${
        fillHeight ? "h-full flex flex-col min-h-0" : ""
      } ${className}`}
      dir="rtl"
    >
      {editor ? (
        <EditorToolbar
          editor={editor}
          onOpenMath={(mode) => openMathEditor(mode)}
          onInsertImage={(file) => {
            void insertImageFile(file);
          }}
          uploadingImage={uploadingImage}
        />
      ) : null}
      {fillHeight ? (
        <div className="flex-1 min-h-0 overflow-y-auto [&_.tiptap]:min-h-full">
          <EditorContent editor={editor} />
        </div>
      ) : (
        <EditorContent editor={editor} />
      )}
      <MathFormulaDialog
        state={mathDialog}
        onClose={() => setMathDialog(null)}
        onSubmit={handleMathSubmit}
      />
    </div>
  );
}
