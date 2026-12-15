import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  ImagePlus,
  Pencil,
  Trash2,
  UploadCloud,
  RefreshCw,
} from "lucide-react";
import { api } from "@/lib/api";
import {
  Badge,
  Button,
  ConfirmModal,
  ErrorText,
  Field,
  IconButton,
  Input,
  Modal,
  PageHeader,
  Spinner,
  Toggle,
  useToast,
} from "@/component/admin/ui";
import { invalidateMedia } from "@/component/hooks/useSiteData";
import { cn } from "@/lib/utils";

const metaFromForm = (fields, values) =>
  Object.fromEntries(fields.map((f) => [f.key, values[f.key] ?? ""]).filter(([, v]) => v !== ""));

/* ---------- Upload dialog ---------- */

const UploadModal = ({ open, onClose, section, onUploaded }) => {
  const [files, setFiles] = useState([]);
  const [meta, setMeta] = useState({});
  const [alt, setAlt] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);

  const previews = useMemo(() => files.map((f) => ({ file: f, url: URL.createObjectURL(f) })), [files]);
  useEffect(() => () => previews.forEach((p) => URL.revokeObjectURL(p.url)), [previews]);

  useEffect(() => {
    if (!open) {
      setFiles([]);
      setMeta({});
      setAlt("");
      setError("");
    }
  }, [open]);

  const addFiles = (list) => {
    const images = Array.from(list).filter((f) => f.type.startsWith("image/"));
    setFiles((prev) => [...prev, ...images].slice(0, 20));
  };

  const submit = async () => {
    if (!files.length) return setError("Chọn ít nhất một ảnh");
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.append("section", section.key);
      if (alt) form.append("alt", alt);
      const m = metaFromForm(section.fields, meta);
      if (Object.keys(m).length) form.append("meta", JSON.stringify(m));
      files.forEach((f) => form.append("files", f));
      const data = await api("/media", { method: "POST", body: form });
      onUploaded(data.items);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={busy ? () => {} : onClose}
      title={`Tải ảnh lên · ${section?.label ?? ""}`}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Huỷ
          </Button>
          <Button onClick={submit} loading={busy}>
            <UploadCloud className="h-4 w-4" /> Tải lên {files.length ? `(${files.length})` : ""}
          </Button>
        </>
      }
    >
      <ErrorText>{error}</ErrorText>

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          addFiles(e.dataTransfer.files);
        }}
        className={cn(
          "flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors",
          dragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
        )}
      >
        <ImagePlus className="h-8 w-8 text-primary" />
        <span className="text-sm font-medium">Kéo thả ảnh vào đây hoặc bấm để chọn</span>
        <span className="text-xs text-muted-foreground">JPG, PNG, WEBP, AVIF · tối đa 10MB/ảnh · 20 ảnh/lần</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {previews.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
          {previews.map((p, i) => (
            <div key={p.url} className="group relative aspect-square overflow-hidden rounded-xl bg-secondary">
              <img src={p.url} alt="" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => setFiles((f) => f.filter((_, idx) => idx !== i))}
                className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white opacity-0 transition group-hover:opacity-100"
                aria-label="Bỏ ảnh"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {!section?.imageOnly && (
        <Field label="Mô tả ảnh (alt, cho SEO)" hint="Áp dụng cho tất cả ảnh trong lần tải này, có thể sửa từng ảnh sau.">
          <Input value={alt} onChange={(e) => setAlt(e.target.value)} placeholder="VD: Không gian nhà hàng Maxim Saigon" />
        </Field>
      )}
      {section?.fields.map((f) => (
        <Field key={f.key} label={f.label}>
          <Input value={meta[f.key] ?? ""} onChange={(e) => setMeta((m) => ({ ...m, [f.key]: e.target.value }))} />
        </Field>
      ))}
    </Modal>
  );
};

/* ---------- Edit dialog ---------- */

const EditModal = ({ item, section, onClose, onSaved }) => {
  const [form, setForm] = useState(null);
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  useEffect(() => {
    if (item) {
      setForm({ title: item.title || "", alt: item.alt || "", active: item.active, meta: { ...(item.meta || {}) } });
      setFile(null);
      setError("");
    }
  }, [item]);

  if (!item || !form) return null;

  const save = async () => {
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.append("title", form.title);
      body.append("alt", form.alt);
      body.append("active", String(form.active));
      body.append("meta", JSON.stringify(metaFromForm(section.fields, form.meta)));
      if (file) body.append("file", file);
      const data = await api(`/media/${item.id}`, { method: "PATCH", body });
      onSaved(data.item);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={busy ? () => {} : onClose}
      title="Sửa ảnh"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Huỷ
          </Button>
          <Button onClick={save} loading={busy}>
            Lưu thay đổi
          </Button>
        </>
      }
    >
      <ErrorText>{error}</ErrorText>
      <div className="relative overflow-hidden rounded-2xl bg-secondary">
        <img src={preview || item.url} alt={form.alt} className="max-h-72 w-full object-contain" />
        <label className="absolute bottom-3 right-3 inline-flex cursor-pointer items-center gap-2 rounded-full bg-black/70 px-4 py-2 text-xs font-semibold text-white backdrop-blur hover:bg-black/80">
          <RefreshCw className="h-3.5 w-3.5" /> {file ? "Chọn ảnh khác" : "Thay ảnh"}
          <input type="file" accept="image/*" hidden onChange={(e) => setFile(e.target.files?.[0] || null)} />
        </label>
      </div>

      {!section.imageOnly && (
        <>
          <Field label="Tiêu đề">
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </Field>
          <Field label="Mô tả ảnh (alt)">
            <Input value={form.alt} onChange={(e) => setForm({ ...form, alt: e.target.value })} />
          </Field>
        </>
      )}
      {section.fields.map((f) => (
        <Field key={f.key} label={f.label}>
          <Input
            value={form.meta[f.key] ?? ""}
            onChange={(e) => setForm({ ...form, meta: { ...form.meta, [f.key]: e.target.value } })}
          />
        </Field>
      ))}
      <Toggle
        checked={form.active}
        onChange={(active) => setForm({ ...form, active })}
        label={form.active ? "Đang hiển thị trên web" : "Đang ẩn"}
      />
    </Modal>
  );
};

/* ---------- Page ---------- */

/** `only`: manage a single section on its own page (e.g. Khoảnh khắc); it is then left out of the tabs here. */
const OWN_PAGE = ["moments"];

export default function MediaManager({ only }) {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [sections, setSections] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const tabs = sections.filter((s) => !OWN_PAGE.includes(s.key));
  const sectionKey = only || params.get("section") || tabs[0]?.key;
  const section = sections.find((s) => s.key === sectionKey);

  useEffect(() => {
    api("/media/sections")
      .then((d) => setSections(d.sections))
      .catch((e) => setError(e.message));
  }, []);

  const load = useCallback(async () => {
    if (!sectionKey) return;
    setLoading(true);
    setError("");
    try {
      const data = await api(`/media/manage?section=${sectionKey}`);
      setItems(data.items);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [sectionKey]);

  useEffect(() => {
    load();
  }, [load]);

  // Public pages refetch this section after it has been edited here.
  useEffect(() => () => invalidateMedia(sectionKey), [sectionKey]);

  const replaceItem = (updated) => setItems((list) => list.map((i) => (i.id === updated.id ? updated : i)));

  const toggleActive = async (item) => {
    try {
      const data = await api(`/media/${item.id}`, { method: "PATCH", body: { active: !item.active } });
      replaceItem(data.item);
      toast(data.item.active ? "Đã hiện ảnh" : "Đã ẩn ảnh");
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const move = async (index, dir) => {
    const next = [...items];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setItems(next);
    try {
      await api("/media/reorder", { method: "PUT", body: { section: sectionKey, ids: next.map((i) => i.id) } });
    } catch (e) {
      toast(e.message, "error");
      load();
    }
  };

  const confirmDelete = async () => {
    setDeleteBusy(true);
    try {
      await api(`/media/${deleting.id}`, { method: "DELETE" });
      setItems((list) => list.filter((i) => i.id !== deleting.id));
      toast("Đã xoá ảnh");
      setDeleting(null);
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title={only ? "Khoảnh khắc" : "Hình ảnh"}
        description={
          only
            ? "Ảnh ở mục Shared at Maxim trên trang chủ. Chưa có ảnh nào thì mục này tự ẩn với khách."
            : "Thêm, sửa, xoá và sắp xếp ảnh hiển thị trên trang web. Thay đổi có hiệu lực sau khoảng 1 phút."
        }
        actions={
          section && (
            <Button onClick={() => setUploadOpen(true)}>
              <ImagePlus className="h-4 w-4" /> Tải ảnh lên
            </Button>
          )
        }
      />

      {/* Section tabs */}
      <div className={cn("mb-6 flex gap-2 overflow-x-auto pb-1", only && "hidden")}>
        {tabs.map((s) => (
          <button
            key={s.key}
            onClick={() => setParams({ section: s.key })}
            className={cn(
              "shrink-0 rounded-full border px-4 py-2 text-sm transition-colors",
              s.key === sectionKey
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-muted-foreground hover:text-foreground hover:border-primary/40"
            )}
          >
            {s.label}
          </button>
        ))}
      </div>

      <ErrorText>{error}</ErrorText>

      {loading ? (
        <Spinner />
      ) : items.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-border px-6 py-16 text-center">
          <ImagePlus className="mx-auto mb-3 h-10 w-10 text-primary/60" />
          <p className="font-serif text-2xl">Chưa có ảnh nào</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {only ? "Tải ảnh đầu tiên lên để mục này xuất hiện trên trang chủ." : "Trang web đang dùng ảnh mặc định cho mục này. Tải ảnh lên để thay thế."}
          </p>
          {section && (
            <Button className="mt-5" onClick={() => setUploadOpen(true)}>
              Tải ảnh lên
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {items.map((item, index) => (
            <article
              key={item.id}
              className={cn(
                "overflow-hidden rounded-2xl border border-border bg-card text-left shadow-sm transition",
                !item.active && "opacity-60"
              )}
            >
              <div className="relative aspect-[4/3] bg-secondary">
                <img src={item.url} alt={item.alt} className="h-full w-full object-cover" loading="lazy" />
                <div className="absolute left-3 top-3 flex gap-1.5">
                  <Badge tone="neutral">#{index + 1}</Badge>
                  {!item.active && <Badge tone="red">Đang ẩn</Badge>}
                  {!item.publicId && <Badge tone="gold">Ảnh gốc</Badge>}
                </div>
              </div>
              <div className="p-4">
                {!section?.imageOnly && (
                  <>
                    <p className="truncate font-medium">{item.title || "Không có tiêu đề"}</p>
                    <p className="truncate text-xs text-muted-foreground">{item.alt || "Chưa có mô tả alt"}</p>
                  </>
                )}
                {section?.fields.map((f) =>
                  item.meta?.[f.key] ? (
                    <p key={f.key} className="mt-1 text-sm text-primary">
                      {item.meta[f.key]}
                    </p>
                  ) : null
                )}
                <div className={cn("flex items-center justify-between", !section?.imageOnly && "mt-3")}>
                  <div className="flex gap-1.5">
                    <IconButton label="Lên trước" onClick={() => move(index, -1)} disabled={index === 0}>
                      <ArrowUp className="h-4 w-4" />
                    </IconButton>
                    <IconButton label="Xuống sau" onClick={() => move(index, 1)} disabled={index === items.length - 1}>
                      <ArrowDown className="h-4 w-4" />
                    </IconButton>
                  </div>
                  <div className="flex gap-1.5">
                    <IconButton label={item.active ? "Ẩn" : "Hiện"} onClick={() => toggleActive(item)}>
                      {item.active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </IconButton>
                    <IconButton label="Sửa" onClick={() => setEditing(item)}>
                      <Pencil className="h-4 w-4" />
                    </IconButton>
                    <IconButton
                      label="Xoá"
                      onClick={() => setDeleting(item)}
                      className="hover:!border-red-500/50 hover:!text-red-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </IconButton>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {section && (
        <UploadModal
          open={uploadOpen}
          onClose={() => setUploadOpen(false)}
          section={section}
          onUploaded={(created) => {
            setItems((list) => [...list, ...created]);
            toast(`Đã tải lên ${created.length} ảnh`);
          }}
        />
      )}

      {editing && section && (
        <EditModal
          item={editing}
          section={section}
          onClose={() => setEditing(null)}
          onSaved={(updated) => {
            replaceItem(updated);
            toast("Đã lưu thay đổi");
          }}
        />
      )}

      <ConfirmModal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        loading={deleteBusy}
        title="Xoá ảnh này?"
        message="Ảnh sẽ bị gỡ khỏi trang web và xoá khỏi kho lưu trữ. Không thể hoàn tác."
      />
    </>
  );
}
