import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ExternalLink, ImagePlus, Languages, Loader2, Plus, Save, Star, Trash2, X } from "lucide-react";
import { api } from "@/lib/api";
import { ABOUT_DEFAULTS } from "@/lib/aboutDefaults";
import { invalidateAbout } from "@/component/hooks/useSiteData";
import { Button, Card, ConfirmModal, ErrorText, Field, IconButton, Input, PageHeader, Spinner, Textarea, useToast } from "@/component/admin/ui";
import { cn } from "@/lib/utils";

const LANG_NAMES = { vi: "Tiếng Việt", en: "English" };
const MAX_IMAGES = 8;
const MAX_CHAPTERS = 10;

const HERO_FIELDS = [
  { key: "eyebrow", label: "Dòng chữ nhỏ phía trên", max: 120 },
  { key: "title", label: "Tiêu đề", max: 120, hint: "Bọc chữ trong dấu sao để tô vàng nghiêng, ví dụ: Câu chuyện *của chúng tôi*" },
  { key: "lead", label: "Lời dẫn", max: 400, area: true },
];
const CHAPTER_FIELDS = [
  { key: "name", label: "Tên chương", max: 120 },
  { key: "year", label: "Giai đoạn", max: 60, hint: "Ví dụ: 2019 – 2022, Khởi đầu" },
  { key: "tagline", label: "Câu khẩu hiệu", max: 160 },
  { key: "lead", label: "Câu mở đầu", max: 400, area: true },
  { key: "description", label: "Nội dung", max: 1500, area: true },
  { key: "highlights", label: "Điểm nổi bật", list: true, hint: "Mỗi dòng là một điểm, tối đa 8 điểm." },
];
const CLOSING_FIELDS = [
  { key: "title", label: "Tiêu đề", max: 160 },
  { key: "body", label: "Nội dung", max: 3000, area: true, hint: "Để trống một dòng để tách đoạn." },
];

const both = () => ({ en: "", vi: "" });
const newChapter = () => ({
  id: `c-${Date.now().toString(36)}`,
  name: both(),
  year: both(),
  tagline: both(),
  lead: both(),
  description: both(),
  highlights: { en: [], vi: [] },
  images: [],
});
const lines = (list) => list.map((s) => s.trim()).filter(Boolean);
const filled = (v) => (Array.isArray(v) ? lines(v).length > 0 : Boolean(v?.trim()));

/** Text fields of one block in the chosen language, with an AI translation from the other one. */
const TextFields = ({ fields, value, onChange, lang }) => {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const other = lang === "vi" ? "en" : "vi";
  const source = Object.fromEntries(
    fields.filter((f) => filled(value[f.key][other])).map((f) => [f.key, f.list ? lines(value[f.key][other]) : value[f.key][other]])
  );

  const translate = async () => {
    if (fields.some((f) => filled(value[f.key][lang])) && !window.confirm(`Bản ${LANG_NAMES[lang]} của phần này sẽ được thay bằng bản AI dịch. Tiếp tục?`)) return;
    setBusy(true);
    try {
      const data = await api("/about/translate", { method: "POST", body: { target: lang, fields: source } });
      onChange((v) => ({ ...v, ...Object.fromEntries(Object.entries(data).map(([k, t]) => [k, { ...v[k], [lang]: t }])) }));
      toast("AI đã dịch xong, đọc lại rồi bấm Lưu");
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const set = (key, next) => onChange((v) => ({ ...v, [key]: { ...v[key], [lang]: next } }));

  return (
    <div className="space-y-4">
      {fields.map((f) => (
        <Field key={f.key} label={f.label} hint={f.hint}>
          {f.list ? (
            <Textarea value={value[f.key][lang].join("\n")} onChange={(e) => set(f.key, e.target.value.split("\n"))} rows={4} />
          ) : f.area ? (
            <Textarea value={value[f.key][lang]} onChange={(e) => set(f.key, e.target.value)} maxLength={f.max} rows={f.max > 1000 ? 6 : 3} />
          ) : (
            <Input value={value[f.key][lang]} onChange={(e) => set(f.key, e.target.value)} maxLength={f.max} />
          )}
        </Field>
      ))}
      <Button type="button" variant="outline" onClick={translate} loading={busy} disabled={busy || !Object.keys(source).length}>
        {!busy && <Languages className="h-4 w-4" />} {busy ? "AI đang dịch…" : `Dịch bằng AI từ bản ${LANG_NAMES[other]}`}
      </Button>
    </div>
  );
};

/** Photos of a chapter: the first one is the cover. `onChange` takes an updater. */
const Images = ({ images, onChange, onBusy }) => {
  const toast = useToast();
  const input = useRef(null);
  const [uploading, setUploading] = useState(0);

  const upload = async (e) => {
    const picked = [...e.target.files].filter((f) => f.type.startsWith("image/"));
    e.target.value = "";
    const files = picked.slice(0, MAX_IMAGES - images.length);
    if (picked.length > files.length) toast(`Mỗi chương tối đa ${MAX_IMAGES} ảnh`, "error");
    if (!files.length) return;
    onBusy(1);
    setUploading(files.length);
    for (const file of files) {
      try {
        if (file.size > 10 * 1024 * 1024) throw new Error(`${file.name}: ảnh tối đa 10MB`);
        const body = new FormData();
        body.append("file", file);
        const { image } = await api("/about/upload", { method: "POST", body });
        onChange((list) => [...list, image]);
      } catch (err) {
        toast(err.message, "error");
      }
      setUploading((n) => n - 1);
    }
    onBusy(-1);
  };

  return (
    <div>
      <p className="ui-label mb-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Ảnh (dùng chung cho hai ngôn ngữ)</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-2">
        {images.map((image, i) => (
          <div key={image.url} className="relative aspect-[4/3] overflow-hidden rounded-xl bg-secondary">
            <img src={image.url.replace("/image/upload/", "/image/upload/f_auto,q_auto,c_fill,w_400,h_300/")} alt="" className="h-full w-full object-cover" loading="lazy" />
            {i === 0 ? (
              <span className="absolute left-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-semibold text-white">Ảnh chính</span>
            ) : (
              <button
                type="button"
                onClick={() => onChange((list) => [image, ...list.filter((x) => x.url !== image.url)])}
                className="absolute left-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-black/70 text-white"
                aria-label="Đặt làm ảnh chính"
                title="Đặt làm ảnh chính"
              >
                <Star className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onChange((list) => list.filter((x) => x.url !== image.url))}
              className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-black/70 text-white"
              aria-label="Gỡ ảnh"
              title="Gỡ ảnh"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
        {images.length < MAX_IMAGES && (
          <button
            type="button"
            onClick={() => input.current.click()}
            disabled={uploading > 0}
            className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-border text-xs text-muted-foreground transition hover:border-primary"
          >
            {uploading ? <Loader2 className="h-6 w-6 animate-spin" /> : <ImagePlus className="h-6 w-6 text-primary" />}
            {uploading ? `Đang tải ${uploading} ảnh…` : "Thêm ảnh"}
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={upload} />
    </div>
  );
};

export default function AboutAdmin() {
  const toast = useToast();
  const [page, setPage] = useState(null);
  const [saved, setSaved] = useState("");
  const [info, setInfo] = useState(null);
  const [lang, setLang] = useState("vi");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploads, setUploads] = useState(0); // chapters with a photo upload running
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    api("/about/manage")
      .then((d) => {
        const start = d.page || ABOUT_DEFAULTS;
        setPage(start);
        setSaved(JSON.stringify(start));
        setInfo(d);
      })
      .catch((e) => setError(e.message));
  }, []);

  const dirty = Boolean(page) && JSON.stringify(page) !== saved;
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  if (!page) return error ? <ErrorText>{error}</ErrorText> : <Spinner />;

  const setHero = (fn) => setPage((p) => ({ ...p, ...fn(p) }));
  const setClosing = (fn) => setPage((p) => ({ ...p, closing: fn(p.closing) }));
  const setChapter = (id, fn) => setPage((p) => ({ ...p, chapters: p.chapters.map((c) => (c.id === id ? fn(c) : c)) }));
  const move = (i, dir) =>
    setPage((p) => {
      const chapters = [...p.chapters];
      [chapters[i], chapters[i + dir]] = [chapters[i + dir], chapters[i]];
      return { ...p, chapters };
    });

  const save = async () => {
    const unnamed = page.chapters.findIndex((c) => !filled(c.name.vi) && !filled(c.name.en));
    if (unnamed >= 0) return setError(`Hãy đặt tên cho chương ${unnamed + 1}.`);
    setSaving(true);
    setError("");
    try {
      const body = { ...page, chapters: page.chapters.map((c) => ({ ...c, highlights: { en: lines(c.highlights.en), vi: lines(c.highlights.vi) } })) };
      const d = await api("/about", { method: "PUT", body });
      setPage(d.page);
      setSaved(JSON.stringify(d.page));
      invalidateAbout();
      toast("Đã lưu trang Về chúng tôi");
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Về chúng tôi"
        description="Trang About us: lời mở đầu, các chương của câu chuyện và phần kết. Thay đổi lên trang sau khoảng 1 phút."
        actions={
          <a href="/about-us" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
            Xem trang <ExternalLink className="h-3.5 w-3.5" />
          </a>
        }
      />

      <div className="soft-raised sticky top-0 z-20 mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
        <div className="soft-well flex gap-1 rounded-full p-1" role="group" aria-label="Ngôn ngữ đang sửa">
          {["vi", "en"].map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLang(l)}
              aria-pressed={l === lang}
              className={cn("rounded-full px-4 py-1.5 text-sm font-semibold", l === lang ? "soft-primary" : "text-muted-foreground")}
            >
              {LANG_NAMES[l]}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground">
            {dirty ? "Có thay đổi chưa lưu" : info?.updatedBy ? `Sửa lần cuối: ${info.updatedBy}` : ""}
          </span>
          <Button onClick={save} loading={saving} disabled={!dirty || saving || uploads > 0}>
            {!saving && <Save className="h-4 w-4" />} Lưu
          </Button>
        </div>
      </div>
      <ErrorText>{error}</ErrorText>

      <div className="mt-4 space-y-5">
        <Card>
          <h2 className="mb-4 text-lg font-semibold">Mở đầu</h2>
          <TextFields fields={HERO_FIELDS} value={page} onChange={setHero} lang={lang} />
        </Card>

        {page.chapters.map((c, i) => (
          <Card key={c.id}>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="min-w-0 truncate text-lg font-semibold">
                Chương {i + 1}
                {(c.name[lang] || c.name.vi || c.name.en) && `: ${c.name[lang] || c.name.vi || c.name.en}`}
              </h2>
              <div className="flex shrink-0 gap-1.5">
                <IconButton label="Lên trước" onClick={() => move(i, -1)} disabled={i === 0}>
                  <ArrowUp className="h-4 w-4" />
                </IconButton>
                <IconButton label="Xuống sau" onClick={() => move(i, 1)} disabled={i === page.chapters.length - 1}>
                  <ArrowDown className="h-4 w-4" />
                </IconButton>
                <IconButton label="Xoá chương" onClick={() => setDeleting(c)} className="hover:!border-red-500/50 hover:!text-red-500">
                  <Trash2 className="h-4 w-4" />
                </IconButton>
              </div>
            </div>
            <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
              <TextFields fields={CHAPTER_FIELDS} value={c} onChange={(fn) => setChapter(c.id, fn)} lang={lang} />
              <Images
                images={c.images}
                onChange={(fn) => setChapter(c.id, (x) => ({ ...x, images: fn(x.images) }))}
                onBusy={(n) => setUploads((u) => u + n)}
              />
            </div>
          </Card>
        ))}

        {page.chapters.length < MAX_CHAPTERS && (
          <Button variant="outline" className="w-full" onClick={() => setPage((p) => ({ ...p, chapters: [...p.chapters, newChapter()] }))}>
            <Plus className="h-4 w-4" /> Thêm chương
          </Button>
        )}

        <Card>
          <h2 className="mb-4 text-lg font-semibold">Phần kết</h2>
          <TextFields fields={CLOSING_FIELDS} value={page.closing} onChange={setClosing} lang={lang} />
        </Card>
      </div>

      <ConfirmModal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          setPage((p) => ({ ...p, chapters: p.chapters.filter((c) => c.id !== deleting.id) }));
          setDeleting(null);
        }}
        title="Xoá chương này?"
        message={`"${deleting?.name.vi || deleting?.name.en || "Chương mới"}" sẽ bị gỡ khỏi trang khi bạn bấm Lưu.`}
      />
    </>
  );
}
