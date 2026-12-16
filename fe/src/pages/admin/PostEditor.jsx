import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Check, ExternalLink, ImagePlus, Loader2, Send, Sparkles, Wand2, X } from "lucide-react";
import { api } from "@/lib/api";
import { POST_CATEGORIES, POST_STATUS, POST_TYPES, TIMING, TYPE_CATEGORY, formatPeriod, uploadPostMedia } from "@/lib/blog";
import { cn } from "@/lib/utils";
import { RichEditor } from "@/component/blog/RichEditor";
import { Translation } from "@/component/admin/Translation";
import { cleanTranslation, targetLang } from "@/lib/translation";
import { Badge, Button, Card, ErrorText, Field, Input, Modal, Select, Spinner, Textarea, useToast } from "@/component/admin/ui";

const TONES = [
  ["sang-trong", "Sang trọng"],
  ["than-thien", "Thân thiện"],
  ["vui-tuoi", "Vui tươi"],
  ["chuyen-nghiep", "Chuyên nghiệp"],
];
const LENGTHS = [
  ["short", "Ngắn (~300 chữ)"],
  ["medium", "Vừa (~600 chữ)"],
  ["long", "Dài (~1000 chữ)"],
];

const EMPTY = {
  title: "",
  excerpt: "",
  content: "",
  cover: { url: "", publicId: "" },
  category: POST_CATEGORIES[0],
  tags: [],
  type: "article",
  startDate: "",
  endDate: "",
  offer: "",
  i18n: {},
};
const TRANSLATED_FIELDS = [
  { key: "title", label: "Tiêu đề", max: 160 },
  { key: "excerpt", label: "Tóm tắt", type: "area", max: 400 },
  { key: "tags", label: "Tag", type: "list" },
];
const OFFER_FIELD = { key: "offer", label: "Nội dung ưu đãi (ngắn)", max: 140 };

/** Category follows the post type: dated posts have a fixed one, articles can't take those. */
const pickCategory = (type, suggested, current) => {
  if (TYPE_CATEGORY[type]) return TYPE_CATEGORY[type];
  return suggested && !Object.values(TYPE_CATEGORY).includes(suggested) ? suggested : current;
};

/** Today in Vietnam as YYYY-MM-DD (date inputs' min). */
const todayVN = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());

/** "upcoming" | "ongoing" | "ended" from the form's dates. */
const timingOf = (start, end) => {
  if (!start || !end) return null;
  const t = todayVN();
  return t < start ? "upcoming" : t > end ? "ended" : "ongoing";
};

export default function PostEditor() {
  const { id } = useParams();
  const isNew = !id || id === "new";
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [post, setPost] = useState(null);
  const [canPublish, setCanPublish] = useState(false);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState("");
  const [error, setError] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [cover, setCover] = useState(null); // upload progress
  const [rejectNote, setRejectNote] = useState("");
  const media = useRef([]);
  const editorRef = useRef(null);
  const [aiDraft, setAiDraft] = useState(null); // modal form, null = closed
  const [aiBusy, setAiBusy] = useState("");
  const [meta, setMeta] = useState(null); // AI suggestions
  const coverInput = useRef(null);

  useEffect(() => {
    if (isNew) {
      // Learn the role from the list endpoint (cheap) so the buttons read right.
      api("/posts/manage?status=draft").then((d) => setCanPublish(d.canPublish)).catch(() => {});
      return;
    }
    api(`/posts/manage/${id}`)
      .then(({ post: p, canPublish: cp }) => {
        setPost(p);
        setCanPublish(cp);
        setForm({
          title: p.title,
          excerpt: p.excerpt,
          content: p.content,
          cover: p.cover || { url: "", publicId: "" },
          category: p.category,
          tags: p.tags || [],
          type: p.type || "article",
          startDate: p.startDate || "",
          endDate: p.endDate || "",
          offer: p.offer || "",
          i18n: p.i18n || {},
        });
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id, isNew]);

  const target = targetLang(`${form.title} ${form.excerpt} ${form.content.replace(/<[^>]+>/g, " ").slice(0, 2000)}`);
  const [translationKey, setTranslationKey] = useState(0); // remounts the translated editor after an AI run

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const addTag = () => {
    const t = tagInput.trim().replace(/^#/, "");
    if (t && !form.tags.includes(t.toLowerCase()) && form.tags.length < 10) setForm((f) => ({ ...f, tags: [...f.tags, t.toLowerCase()] }));
    setTagInput("");
  };

  const onCover = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) return setError("Ảnh bìa tối đa 10MB.");
    setCover(0);
    try {
      const res = await uploadPostMedia(file, setCover);
      setForm((f) => ({ ...f, cover: { url: res.url, publicId: res.publicId } }));
    } catch (err) {
      setError(err.message);
    } finally {
      setCover(null);
    }
  };

  const save = async (submit) => {
    setError("");
    if (form.title.trim().length < 3) return setError("Hãy đặt tiêu đề (ít nhất 3 ký tự).");
    if (submit && !form.content.trim()) return setError("Bài viết chưa có nội dung.");
    setSaving(submit ? "submit" : "draft");
    try {
      if (form.type !== "article" && (!form.startDate || !form.endDate)) {
        setSaving("");
        return setError(`Hãy nhập thời gian ${form.type === "promotion" ? "áp dụng ưu đãi" : "diễn ra sự kiện"} (từ ngày – đến ngày).`);
      }
      const body = {
        ...form,
        i18n: cleanTranslation(target, form.i18n?.[target]),
        startDate: form.type === "article" ? null : form.startDate,
        endDate: form.type === "article" ? null : form.endDate,
        media: media.current,
        submit,
      };
      const { post: saved } = isNew
        ? await api("/posts", { method: "POST", body })
        : await api(`/posts/${id}`, { method: "PUT", body });
      media.current = [];
      setPost(saved);
      toast(
        submit
          ? canPublish
            ? "Đã đăng bài"
            : "Đã gửi bài – chờ admin duyệt"
          : saved.status === "pending"
          ? "Đã lưu – bài vẫn đang chờ duyệt"
          : "Đã lưu nháp"
      );
      if (isNew) navigate(`/admin/posts/${saved.id}`, { replace: true });
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving("");
    }
  };

  const review = async (action) => {
    if (action === "reject" && !rejectNote.trim()) return setError("Hãy ghi lý do để tác giả sửa bài.");
    setSaving(action);
    try {
      const { post: p } = await api(`/posts/${id}/review`, { method: "PATCH", body: { action, note: rejectNote.trim() } });
      setPost(p);
      setRejectNote("");
      toast(action === "approve" ? "Đã duyệt và đăng bài" : action === "reject" ? "Đã trả bài về cho tác giả" : "Đã gỡ bài khỏi trang");
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving("");
    }
  };

  /** Put AI HTML into the editor (undoable with the ↶ button) and the form. */
  const replaceContent = (html) => {
    editorRef.current?.chain().focus().setContent(html).run();
    setForm((f) => ({ ...f, content: html }));
  };

  /** Draft a whole post. keepTitle = the title the writer typed stays as it is. */
  const runDraft = async (body, { keepTitle = false } = {}) => {
    if (form.content.trim() && !window.confirm("Bài đang có nội dung – AI sẽ viết lại toàn bộ nội dung. Tiếp tục?")) return false;
    setAiBusy("draft");
    setError("");
    try {
      const d = await api("/posts/ai", { method: "POST", body: { action: "draft", ...body } });
      replaceContent(d.html);
      setForm((f) => ({
        ...f,
        title: keepTitle && f.title.trim() ? f.title : d.title,
        excerpt: d.excerpt,
        category: pickCategory(f.type, d.category, f.category),
        tags: f.tags.length ? f.tags : d.tags || [],
      }));
      toast("AI đã viết xong – đọc lại và điền những chỗ [cần bổ sung] nếu có");
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      setAiBusy("");
    }
  };

  const writeWithAi = async () => {
    if (aiDraft.topic.trim().length < 3) return;
    if (await runDraft({ ...aiDraft, notes: datedNotes(aiDraft.notes) })) setAiDraft(null);
  };

  /** Real facts the AI must use for promotions/events (type, dates, offer). */
  const datedNotes = (extra = "") => {
    if (form.type === "article") return extra;
    const kind = form.type === "promotion" ? "Chương trình ưu đãi" : "Sự kiện";
    const when = form.startDate && form.endDate ? ` diễn ra ${formatPeriod(form.startDate, form.endDate)}` : "";
    const offer = form.type === "promotion" && form.offer ? `. Ưu đãi: ${form.offer}` : "";
    return `${kind}${when}${offer}. ${extra}`.trim();
  };

  /** Option 1: one click – write the post from the title the writer typed. */
  const writeFromTitle = () => {
    const title = form.title.trim();
    if (title.length < 3) return setError("Gõ tiêu đề trước, AI sẽ viết nội dung dựa trên tiêu đề đó.");
    const language = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(title) ? "vi" : "en";
    runDraft({ topic: title, notes: datedNotes(form.excerpt), tone: "sang-trong", length: "medium", language }, { keepTitle: true });
  };

  /** Option 2: polish the wording and lay the post out nicely (headings, bold, lists, quote, highlight). */
  const beautify = async () => {
    if (!form.content.trim()) return setError("Bài chưa có nội dung để làm đẹp.");
    setAiBusy("beautify");
    setError("");
    try {
      const { html } = await api("/posts/ai", { method: "POST", body: { action: "beautify", title: form.title, html: form.content } });
      replaceContent(html);
      toast("Đã làm đẹp bài viết – bấm ↶ trên thanh công cụ nếu muốn quay lại bản cũ");
    } catch (e) {
      setError(e.message);
    } finally {
      setAiBusy("");
    }
  };

  const suggest = async () => {
    setAiBusy("meta");
    setError("");
    try {
      setMeta(await api("/posts/ai", { method: "POST", body: { action: "meta", title: form.title, html: form.content } }));
    } catch (e) {
      setError(e.message);
    } finally {
      setAiBusy("");
    }
  };

  if (loading) return <Spinner />;

  const status = post ? POST_STATUS[post.status] : null;
  const staffEditingLive = !canPublish && post?.status === "published";

  return (
    <div className="text-left">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link to="/admin/posts" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Tất cả bài viết
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          {status && <Badge tone={status.tone}>{status.label}</Badge>}
          {post?.status === "published" && (
            <a href={`/blog/${post.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
              Xem trên trang <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>

      <h1 className="mb-6 font-serif text-3xl md:text-4xl font-semibold">{isNew ? "Viết bài mới" : "Sửa bài viết"}</h1>

      {post?.status === "rejected" && post.reviewNote && (
        <div className="mb-5 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-800 dark:text-red-200">
          <strong>Admin yêu cầu chỉnh sửa:</strong> {post.reviewNote}
          {post.reviewedBy?.name && <span className="opacity-70"> – {post.reviewedBy.name}</span>}
        </div>
      )}
      {post?.status === "pending" && !canPublish && (
        <div className="mb-5 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm">
          Bài đang chờ admin duyệt. Bạn vẫn có thể sửa; bài sẽ lên trang khi được duyệt.
        </div>
      )}
      {staffEditingLive && (
        <div className="mb-5 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm">
          Bài đang hiển thị trên trang. Nếu bạn lưu thay đổi, bài sẽ được gỡ xuống và chờ admin duyệt lại.
        </div>
      )}

      {canPublish && post?.status === "pending" && (
        <Card className="mb-6 border-primary/40">
          <p className="mb-3 font-semibold">
            Duyệt bài của {post.author?.name} <span className="font-normal text-muted-foreground">– đọc bài bên dưới rồi chọn</span>
          </p>
          <Textarea
            value={rejectNote}
            onChange={(e) => setRejectNote(e.target.value)}
            placeholder="Ghi chú cho tác giả (bắt buộc khi trả về)"
            className="min-h-[80px]"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button onClick={() => review("approve")} loading={saving === "approve"}>
              <Check className="h-4 w-4" /> Duyệt & đăng
            </Button>
            <Button variant="outline" onClick={() => review("reject")} loading={saving === "reject"}>
              <X className="h-4 w-4" /> Trả về để sửa
            </Button>
          </div>
        </Card>
      )}

      <ErrorText>{error}</ErrorText>

      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <Card className="space-y-4">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Loại bài</p>
              <div className="grid gap-2 sm:grid-cols-3">
                {Object.entries(POST_TYPES).map(([key, t]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, type: key, category: TYPE_CATEGORY[key] || (TYPE_CATEGORY[f.type] ? POST_CATEGORIES[0] : f.category) }))}
                    className={cn(
                      "rounded-xl border px-4 py-3 text-left transition",
                      form.type === key ? "border-primary bg-primary/10 ring-2 ring-primary/20" : "border-border hover:border-primary/50"
                    )}
                  >
                    <span className="block text-sm font-semibold text-foreground">
                      {key === "article" ? "📝" : key === "promotion" ? "🏷️" : "🎉"} {t.label}
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">{t.hint}</span>
                  </button>
                ))}
              </div>
            </div>
            {form.type !== "article" && (
              <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <Field label={form.type === "promotion" ? "Áp dụng từ ngày *" : "Diễn ra từ ngày *"}>
                  <Input
                    type="date"
                    value={form.startDate}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, startDate: e.target.value, endDate: f.endDate && f.endDate < e.target.value ? e.target.value : f.endDate || e.target.value }))
                    }
                  />
                </Field>
                <Field label="Đến hết ngày *">
                  <Input type="date" value={form.endDate} min={form.startDate || undefined} onChange={set("endDate")} />
                </Field>
                {timingOf(form.startDate, form.endDate) && (
                  <span className={cn("mb-1 inline-flex h-9 items-center rounded-full px-3 text-xs font-semibold", TIMING[timingOf(form.startDate, form.endDate)].className)}>
                    {TIMING[timingOf(form.startDate, form.endDate)].label}
                  </span>
                )}
                {form.type === "promotion" && (
                  <Field label="Nội dung ưu đãi (ngắn)" hint="Hiện nổi bật trên thẻ bài và chatbot dùng để giới thiệu." className="sm:col-span-3">
                    <Input value={form.offer} onChange={set("offer")} maxLength={140} placeholder="vd: Giảm 15% toàn bộ cocktail từ 20:00–22:30" />
                  </Field>
                )}
              </div>
            )}
          </Card>

          <Input
            value={form.title}
            onChange={set("title")}
            maxLength={160}
            placeholder="Tiêu đề bài viết"
            className="!py-3.5 font-serif !text-2xl md:!text-3xl"
          />

          {/* AI: the two main options right above the content */}
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={writeFromTitle}
              disabled={Boolean(aiBusy)}
              className="group flex items-start gap-3 rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/15 to-transparent p-4 text-left transition hover:border-primary hover:shadow-md disabled:opacity-60"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#d9b46a] to-[#a87a2c] text-white">
                {aiBusy === "draft" ? <Loader2 className="h-5 w-5 animate-spin" /> : <Wand2 className="h-5 w-5" />}
              </span>
              <span className="min-w-0">
                <span className="block font-semibold text-foreground">{aiBusy === "draft" ? "AI đang viết…" : "AI viết từ tiêu đề"}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  Gõ tiêu đề rồi bấm – AI viết cả bài.{" "}
                  <span
                    role="link"
                    tabIndex={0}
                    onClick={(e) => {
                      e.stopPropagation();
                      setAiDraft({ topic: form.title, notes: "", tone: "sang-trong", length: "medium", language: "vi" });
                    }}
                    className="font-semibold text-primary underline-offset-2 hover:underline"
                  >
                    Tuỳ chỉnh…
                  </span>
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={beautify}
              disabled={Boolean(aiBusy) || !form.content.trim()}
              className="group flex items-start gap-3 rounded-2xl border border-primary/30 bg-gradient-to-br from-[#7a1520]/10 to-transparent p-4 text-left transition hover:border-primary hover:shadow-md disabled:opacity-50"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#9b2230] to-[#7a1520] text-white">
                {aiBusy === "beautify" ? <Loader2 className="h-5 w-5 animate-spin" /> : <Sparkles className="h-5 w-5" />}
              </span>
              <span className="min-w-0">
                <span className="block font-semibold text-foreground">{aiBusy === "beautify" ? "AI đang làm đẹp…" : "Làm đẹp nội dung"}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  Câu chữ hay hơn + trình bày lại: tiêu đề mục, in đậm, danh sách, trích dẫn. Giữ nguyên ảnh, video.
                </span>
              </span>
            </button>
          </div>

          <RichEditor
            key={post?.id || "new"}
            value={form.content}
            onChange={(html) => setForm((f) => ({ ...f, content: html }))}
            onMedia={(m) => media.current.push(m)}
            onEditor={(ed) => (editorRef.current = ed)}
          />

          <Translation
            target={target}
            value={form.i18n?.[target]}
            onChange={(value) => setForm((f) => ({ ...f, i18n: { [target]: value } }))}
            onTranslated={() => setTranslationKey((k) => k + 1)}
            fields={form.type === "promotion" ? [...TRANSLATED_FIELDS, OFFER_FIELD] : TRANSLATED_FIELDS}
            endpoint="/posts/ai"
            request={(t) => ({ action: "translate", target: t, title: form.title, excerpt: form.excerpt, offer: form.type === "promotion" ? form.offer : "", tags: form.tags, html: form.content })}
            ready={form.title.trim().length >= 3}
          >
            <div>
              <span className="ui-label mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Nội dung</span>
              <RichEditor
                key={`${post?.id || "new"}-${target}-${translationKey}`}
                value={form.i18n?.[target]?.content || ""}
                onChange={(html) => setForm((f) => ({ ...f, i18n: { [target]: { ...f.i18n?.[target], content: html } } }))}
                onMedia={(m) => media.current.push(m)}
              />
            </div>
          </Translation>
        </div>

        <aside className="space-y-5">
          <Card className="space-y-3 border-primary/30 bg-gradient-to-br from-primary/10 to-transparent">
            <p className="flex items-center gap-2 font-semibold text-foreground">
              <Sparkles className="h-4 w-4 text-primary" /> Trợ lý AI
            </p>
            <Button variant="outline" className="w-full" onClick={suggest} loading={aiBusy === "meta"} disabled={Boolean(aiBusy) || !form.content.trim()}>
              Gợi ý tiêu đề, tóm tắt & tag
            </Button>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Muốn AI sửa riêng một đoạn: bôi đen đoạn đó rồi bấm nút <strong>✨ AI</strong> trên thanh công cụ.
            </p>
            {meta && (
              <div className="space-y-3 rounded-xl border border-border bg-card p-3 text-sm">
                <div>
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Tiêu đề – bấm để dùng</p>
                  {meta.titles.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, title: t }))}
                      className="mb-1 block w-full rounded-lg px-2 py-1.5 text-left hover:bg-primary/10"
                    >
                      {t}
                    </button>
                  ))}
                </div>
                {meta.excerpt && (
                  <button type="button" onClick={() => setForm((f) => ({ ...f, excerpt: meta.excerpt }))} className="block w-full rounded-lg px-2 py-1.5 text-left text-muted-foreground hover:bg-primary/10">
                    <span className="block text-[11px] font-semibold uppercase tracking-wider">Tóm tắt – bấm để dùng</span>
                    {meta.excerpt}
                  </button>
                )}
                <div className="flex flex-wrap gap-1.5">
                  {meta.tags.map((t) => (
                    <span key={t} className="rounded-full bg-primary/12 px-2 py-0.5 text-xs text-primary">
                      #{t}
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="!px-3 !py-1.5 text-[11px]"
                    onClick={() => setForm((f) => ({ ...f, tags: meta.tags, category: pickCategory(f.type, meta.category, f.category) }))}
                  >
                    Dùng tag {meta.category ? `& mục "${meta.category}"` : ""}
                  </Button>
                  <Button variant="ghost" className="!px-3 !py-1.5 text-[11px]" onClick={() => setMeta(null)}>
                    Đóng
                  </Button>
                </div>
              </div>
            )}
          </Card>

          <Card className="space-y-4">
            <Field label="Ảnh bìa">
              <button
                type="button"
                onClick={() => coverInput.current.click()}
                className="relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-border bg-secondary/50 text-muted-foreground transition hover:border-primary"
              >
                {form.cover?.url ? (
                  <img src={form.cover.url} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="flex flex-col items-center gap-1 text-xs">
                    <ImagePlus className="h-6 w-6" /> Chọn ảnh bìa
                  </span>
                )}
                {cover !== null && (
                  <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-sm text-white">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> {cover}%
                  </span>
                )}
              </button>
              <input ref={coverInput} type="file" accept="image/*" hidden onChange={onCover} />
            </Field>
            <Field label="Danh mục" hint={form.type !== "article" ? "Tự động theo loại bài." : undefined}>
              <Select value={form.category} onChange={set("category")} disabled={form.type !== "article"}>
                {(form.type === "article" ? POST_CATEGORIES.filter((c) => !Object.values(TYPE_CATEGORY).includes(c)) : POST_CATEGORIES).map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            </Field>
            <Field label="Tag" hint="Nhấn Enter để thêm (tối đa 10)">
              <div className="mb-2 flex flex-wrap gap-1.5">
                {form.tags.map((t) => (
                  <span key={t} className="inline-flex items-center gap-1 rounded-full bg-primary/12 px-2.5 py-1 text-xs text-primary">
                    #{t}
                    <button type="button" onClick={() => setForm((f) => ({ ...f, tags: f.tags.filter((x) => x !== t) }))} aria-label={`Bỏ ${t}`}>
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
              <Input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === ",") {
                    e.preventDefault();
                    addTag();
                  }
                }}
                onBlur={addTag}
                placeholder="vd: giáng sinh"
              />
            </Field>
            <Field label="Tóm tắt" hint="Hiện trên thẻ bài và khi chia sẻ. Bỏ trống thì tự lấy từ nội dung.">
              <Textarea value={form.excerpt} onChange={set("excerpt")} maxLength={400} className="min-h-[90px]" />
            </Field>
          </Card>

          <Card className="space-y-2">
            <Button className="w-full" onClick={() => save(true)} loading={saving === "submit"} disabled={Boolean(saving) || cover !== null}>
              <Send className="h-4 w-4" /> {canPublish ? (post?.status === "published" ? "Cập nhật bài" : "Đăng bài") : "Gửi duyệt"}
            </Button>
            {!(canPublish && post?.status === "published") && (
              <Button variant="outline" className="w-full" onClick={() => save(false)} loading={saving === "draft"} disabled={Boolean(saving) || cover !== null}>
                Lưu nháp
              </Button>
            )}
            {canPublish && post?.status === "published" && (
              <Button variant="ghost" className="w-full" onClick={() => review("unpublish")} loading={saving === "unpublish"}>
                Gỡ bài khỏi trang
              </Button>
            )}
            <p className="pt-1 text-center text-[11px] text-muted-foreground">
              {canPublish ? "Bạn là admin: bài đăng lên ngay." : "Bài của nhân viên cần admin duyệt trước khi hiển thị."}
            </p>
          </Card>
        </aside>
      </div>

      <Modal
        open={Boolean(aiDraft)}
        onClose={() => !aiBusy && setAiDraft(null)}
        title="Viết bài bằng AI"
        footer={
          <>
            <Button variant="ghost" onClick={() => setAiDraft(null)} disabled={Boolean(aiBusy)}>
              Huỷ
            </Button>
            <Button onClick={writeWithAi} loading={aiBusy === "draft"} disabled={!aiDraft || aiDraft.topic.trim().length < 3}>
              <Sparkles className="h-4 w-4" /> {aiBusy === "draft" ? "AI đang viết…" : "Viết bài"}
            </Button>
          </>
        }
      >
        {aiDraft && (
          <>
            <Field label="Chủ đề *">
              <Input
                autoFocus
                value={aiDraft.topic}
                onChange={(e) => setAiDraft({ ...aiDraft, topic: e.target.value })}
                placeholder="vd: Đêm nhạc Jazz cuối tuần tại Maxim Saigon"
              />
            </Field>
            <Field label="Thông tin thật cần đưa vào" hint="Ngày giờ, giá, món, ưu đãi… AI chỉ dùng những gì bạn ghi ở đây, chỗ thiếu sẽ ghi [cần bổ sung].">
              <Textarea
                value={aiDraft.notes}
                onChange={(e) => setAiDraft({ ...aiDraft, notes: e.target.value })}
                placeholder="vd: Tối thứ 6 & thứ 7, 20:00–22:30, ban nhạc The Blue Notes, giảm 15% cocktail…"
                className="min-h-[110px]"
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Giọng văn">
                <Select value={aiDraft.tone} onChange={(e) => setAiDraft({ ...aiDraft, tone: e.target.value })}>
                  {TONES.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Độ dài">
                <Select value={aiDraft.length} onChange={(e) => setAiDraft({ ...aiDraft, length: e.target.value })}>
                  {LENGTHS.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Ngôn ngữ">
                <Select value={aiDraft.language} onChange={(e) => setAiDraft({ ...aiDraft, language: e.target.value })}>
                  <option value="vi">Tiếng Việt</option>
                  <option value="en">English</option>
                </Select>
              </Field>
            </div>
            <p className="text-xs text-muted-foreground">AI biết sẵn địa chỉ, giờ mở cửa, phòng VIP và các món đang có trong mục Món ăn.</p>
          </>
        )}
      </Modal>
    </div>
  );
}
