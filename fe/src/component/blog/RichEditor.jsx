import { useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import { Node, getHTMLFromFragment, mergeAttributes } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Youtube from "@tiptap/extension-youtube";
import TextAlign from "@tiptap/extension-text-align";
import Placeholder from "@tiptap/extension-placeholder";
import Highlight from "@tiptap/extension-highlight";
import {
  AlignCenter, AlignLeft, AlignRight, Bold, Clapperboard, Highlighter, Heading2, Heading3, ImagePlus, Italic, Link2, List,
  ListOrdered, Loader2, Minus, Quote, Redo2, Sparkles, Strikethrough, Underline, Undo2, Video,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toEmbedUrl, uploadPostMedia } from "@/lib/blog";
import { api } from "@/lib/api";
import "@/css/blog-content.css";

/** Uploaded video file (Cloudinary) → <video controls>. */
const VideoNode = Node.create({
  name: "video",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes: () => ({ src: { default: null }, poster: { default: null } }),
  parseHTML: () => [{ tag: "video[src]" }],
  renderHTML: ({ HTMLAttributes }) => ["video", mergeAttributes(HTMLAttributes, { controls: "", playsinline: "", preload: "metadata" })],
  addCommands() {
    return { setVideo: (attrs) => ({ commands }) => commands.insertContent({ type: this.name, attrs }) };
  },
});

/** Vimeo / Facebook / TikTok player → <div data-video-embed><iframe/></div>. */
const EmbedNode = Node.create({
  name: "videoEmbed",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes: () => ({ src: { default: null } }),
  parseHTML: () => [{ tag: "div[data-video-embed]", getAttrs: (el) => ({ src: el.querySelector("iframe")?.getAttribute("src") }) }],
  renderHTML: ({ HTMLAttributes }) => [
    "div",
    { "data-video-embed": "", class: "video-embed" },
    ["iframe", { src: HTMLAttributes.src, allowfullscreen: "true", allow: "autoplay; fullscreen; picture-in-picture", frameborder: "0" }],
  ],
  addCommands() {
    return { setVideoEmbed: (attrs) => ({ commands }) => commands.insertContent({ type: this.name, attrs }) };
  },
});

const ToolButton = ({ active, disabled, onClick, label, children }) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    disabled={disabled}
    onMouseDown={(e) => e.preventDefault()}
    onClick={onClick}
    className={cn(
      "flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-primary/10 hover:text-foreground disabled:opacity-40",
      active && "bg-primary/15 text-primary"
    )}
  >
    {children}
  </button>
);

const Divider = () => <span className="mx-1 h-6 w-px bg-border" />;

const AI_MODES = [
  ["improve", "Viết hay hơn"],
  ["shorten", "Rút gọn"],
  ["expand", "Viết dài hơn"],
  ["formal", "Trang trọng hơn"],
  ["friendly", "Thân thiện hơn"],
  ["fix", "Sửa chính tả"],
  ["to-en", "Dịch sang tiếng Anh"],
  ["to-vi", "Dịch sang tiếng Việt"],
];

/**
 * Blog editor. `onChange(html)` on every edit; `onMedia({publicId, resourceType})` for each uploaded file
 * (so the post can delete them later).
 */
export const RichEditor = ({ value, onChange, onMedia, onEditor }) => {
  const fileRef = useRef(null);
  const [upload, setUpload] = useState(null); // { kind, progress }
  const [error, setError] = useState("");
  const [aiOpen, setAiOpen] = useState(false);
  const [aiBusy, setAiBusy] = useState("");

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: { openOnClick: false, autolink: true, defaultProtocol: "https" },
      }),
      Image.configure({ HTMLAttributes: { loading: "lazy" } }),
      Youtube.configure({ nocookie: true, modestBranding: true, width: 640, height: 360 }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Highlight,
      Placeholder.configure({ placeholder: "Viết nội dung bài… (chèn ảnh, video, YouTube bằng thanh công cụ)" }),
      VideoNode,
      EmbedNode,
    ],
    content: value || "",
    shouldRerenderOnTransaction: true,
    editorProps: { attributes: { class: "post-content min-h-[420px] px-5 py-4 outline-none" } },
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? "" : e.getHTML()),
    onCreate: ({ editor: e }) => onEditor?.(e),
  });

  if (!editor) return null;

  /** New blocks go after the current selection, so an inserted image/video never replaces a selected one. */
  const after = () => editor.chain().focus().setTextSelection(editor.state.selection.to);

  const pickFile = (kind) => {
    setError("");
    fileRef.current.accept = kind === "video" ? "video/mp4,video/webm,video/quicktime" : "image/*";
    fileRef.current.dataset.kind = kind;
    fileRef.current.click();
  };

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    const kind = e.target.dataset.kind;
    e.target.value = "";
    if (!file) return;
    const limit = kind === "video" ? 100 : 10;
    if (file.size > limit * 1024 * 1024) return setError(`File quá lớn – ${kind === "video" ? "video" : "ảnh"} tối đa ${limit}MB.`);
    setUpload({ kind, progress: 0 });
    try {
      const res = await uploadPostMedia(file, (progress) => setUpload({ kind, progress }));
      onMedia?.({ publicId: res.publicId, resourceType: res.resourceType });
      if (res.resourceType === "video") after().setVideo({ src: res.url, poster: res.poster }).run();
      else after().setImage({ src: res.url, alt: file.name.replace(/\.[^.]+$/, "") }).run();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpload(null);
    }
  };

  const addLink = () => {
    const prev = editor.getAttributes("link").href || "";
    const url = window.prompt("Dán đường link (để trống để bỏ link):", prev);
    if (url === null) return;
    if (!url.trim()) editor.chain().focus().extendMarkRange("link").unsetLink().run();
    else editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  };

  const addEmbed = () => {
    setError("");
    const url = window.prompt("Dán link video YouTube, Vimeo, Facebook hoặc TikTok:");
    if (!url) return;
    if (/youtu\.?be/.test(url)) {
      if (!after().setYoutubeVideo({ src: url.trim() }).run()) setError("Link YouTube không hợp lệ.");
      return;
    }
    const src = toEmbedUrl(url);
    if (!src) return setError("Chưa hỗ trợ link này – dùng YouTube, Vimeo, Facebook hoặc TikTok.");
    after().setVideoEmbed({ src }).run();
  };

  /** AI rewrite of the selection – or of the whole post when nothing is selected. */
  const aiRewrite = async (mode, label) => {
    setAiOpen(false);
    setError("");
    const { from, to, empty } = editor.state.selection;
    const whole = empty;
    if (whole && editor.isEmpty) return setError("Hãy viết hoặc chọn một đoạn trước.");
    if (whole && !window.confirm(`Chưa chọn đoạn nào – AI sẽ "${label.toLowerCase()}" cho cả bài. Tiếp tục?`)) return;
    const html = whole ? editor.getHTML() : getHTMLFromFragment(editor.state.doc.slice(from, to).content, editor.schema);
    setAiBusy(label);
    try {
      const res = await api("/posts/ai", { method: "POST", body: { action: "rewrite", mode, html } });
      if (whole) editor.chain().focus().setContent(res.html).run();
      else editor.chain().focus().insertContentAt({ from, to }, res.html).run();
      onChange(editor.isEmpty ? "" : editor.getHTML());
    } catch (err) {
      setError(err.message);
    } finally {
      setAiBusy("");
    }
  };

  const busy = Boolean(upload);

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-background">
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 border-b border-border bg-card/95 px-2 py-1.5 backdrop-blur">
        <ToolButton label="Hoàn tác" onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()}>
          <Undo2 className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Làm lại" onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()}>
          <Redo2 className="h-4 w-4" />
        </ToolButton>
        <Divider />
        <ToolButton label="Tiêu đề lớn" active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
          <Heading2 className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Tiêu đề nhỏ" active={editor.isActive("heading", { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>
          <Heading3 className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="In đậm" active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}>
          <Bold className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="In nghiêng" active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}>
          <Italic className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Gạch chân" active={editor.isActive("underline")} onClick={() => editor.chain().focus().toggleUnderline().run()}>
          <Underline className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Gạch ngang" active={editor.isActive("strike")} onClick={() => editor.chain().focus().toggleStrike().run()}>
          <Strikethrough className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Tô sáng" active={editor.isActive("highlight")} onClick={() => editor.chain().focus().toggleHighlight().run()}>
          <Highlighter className="h-4 w-4" />
        </ToolButton>
        <Divider />
        <ToolButton label="Danh sách" active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}>
          <List className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Danh sách số" active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
          <ListOrdered className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Trích dẫn" active={editor.isActive("blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
          <Quote className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Đường kẻ" onClick={() => editor.chain().focus().setHorizontalRule().run()}>
          <Minus className="h-4 w-4" />
        </ToolButton>
        <Divider />
        <ToolButton label="Căn trái" active={editor.isActive({ textAlign: "left" })} onClick={() => editor.chain().focus().setTextAlign("left").run()}>
          <AlignLeft className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Căn giữa" active={editor.isActive({ textAlign: "center" })} onClick={() => editor.chain().focus().setTextAlign("center").run()}>
          <AlignCenter className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Căn phải" active={editor.isActive({ textAlign: "right" })} onClick={() => editor.chain().focus().setTextAlign("right").run()}>
          <AlignRight className="h-4 w-4" />
        </ToolButton>
        <Divider />
        <ToolButton label="Chèn link" active={editor.isActive("link")} onClick={addLink}>
          <Link2 className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Chèn ảnh" disabled={busy} onClick={() => pickFile("image")}>
          <ImagePlus className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Tải video lên (tối đa 100MB)" disabled={busy} onClick={() => pickFile("video")}>
          <Video className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Nhúng YouTube / Vimeo / Facebook / TikTok" onClick={addEmbed}>
          <Clapperboard className="h-4 w-4" />
        </ToolButton>
        <Divider />
        <div className="relative">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setAiOpen((v) => !v)}
            disabled={Boolean(aiBusy)}
            className="flex h-9 items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#d9b46a] to-[#a87a2c] px-3 text-xs font-semibold text-white shadow-sm transition hover:opacity-90 disabled:opacity-60"
            title="AI sửa đoạn đang chọn (hoặc cả bài)"
          >
            {aiBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />} AI
          </button>
          {aiOpen && (
            <div className="absolute left-0 top-11 z-20 w-56 overflow-hidden rounded-xl border border-border bg-card p-1 shadow-xl">
              <p className="px-3 py-2 text-[11px] text-muted-foreground">
                {editor.state.selection.empty ? "Áp dụng cho cả bài (chưa chọn đoạn)" : "Áp dụng cho đoạn đang chọn"}
              </p>
              {AI_MODES.map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => aiRewrite(mode, label)}
                  className="block w-full rounded-lg px-3 py-2 text-left text-sm text-foreground hover:bg-primary/10"
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
        {aiBusy && (
          <span className="ml-2 flex items-center gap-2 text-xs text-primary">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> AI đang {aiBusy.toLowerCase()}…
          </span>
        )}
        {upload && (
          <span className="ml-2 flex items-center gap-2 text-xs text-primary">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Đang tải {upload.kind === "video" ? "video" : "ảnh"}… {upload.progress}%
          </span>
        )}
      </div>
      {error && <p className="border-b border-red-500/20 bg-red-500/10 px-4 py-2 text-xs text-red-700 dark:text-red-300">{error}</p>}
      <EditorContent editor={editor} />
      <input ref={fileRef} type="file" hidden onChange={onFile} />
    </div>
  );
};
