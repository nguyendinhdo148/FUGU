import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, ImagePlus, Loader2, Pencil, Plus, Sparkles, Trash2, Undo2, X } from "lucide-react";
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
  Textarea,
  Toggle,
  useToast,
} from "@/component/admin/ui";
import { cn } from "@/lib/utils";
import { Translation } from "@/component/admin/Translation";
import { cleanTranslation, targetLang } from "@/lib/translation";

const TRANSLATED_FIELDS = [
  { key: "name", label: "Tên món", max: 120 },
  { key: "category", label: "Nhóm / mô tả ngắn", max: 120 },
  { key: "description", label: "Mô tả", type: "area", max: 1500 },
  { key: "ingredients", label: "Nguyên liệu nổi bật", type: "list" },
  { key: "time", label: "Thời gian chuẩn bị", max: 40 },
];

const formatPrice = (n) => new Intl.NumberFormat("vi-VN").format(n);
const empty = { name: "", category: "", price: "", time: "", description: "", ingredients: [], active: true, i18n: {} };

/* ---------- Ingredient chips input ---------- */

const ChipsInput = ({ value, onChange, placeholder }) => {
  const [text, setText] = useState("");
  const add = () => {
    const parts = text
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length) onChange([...new Set([...value, ...parts])].slice(0, 12));
    setText("");
  };
  return (
    <div className="rounded-xl border border-border bg-background px-2 py-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
      <div className="flex flex-wrap gap-1.5">
        {value.map((chip) => (
          <span key={chip} className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 text-xs text-foreground">
            {chip}
            <button type="button" onClick={() => onChange(value.filter((c) => c !== chip))} aria-label={`Bỏ ${chip}`}>
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add();
            } else if (e.key === "Backspace" && !text && value.length) {
              onChange(value.slice(0, -1));
            }
          }}
          onBlur={add}
          placeholder={value.length ? "" : placeholder}
          className="min-w-[140px] flex-1 bg-transparent px-2 py-1 text-sm outline-none"
        />
      </div>
    </div>
  );
};

/* ---------- AI helper ---------- */

const AI_FIELDS = ["category", "description", "ingredients", "time"];

/** Writes category line, description, ingredients and prep time from the dish name. */
const DishAi = ({ form, dishId, onApply, onUndo, canUndo }) => {
  const [notes, setNotes] = useState("");
  const [showNotes, setShowNotes] = useState(false);
  const [language, setLanguage] = useState("en");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ready = form.name.trim().length >= 2;

  const run = async () => {
    setBusy(true);
    setError("");
    try {
      const data = await api("/dishes/ai", {
        method: "POST",
        body: { name: form.name.trim(), notes: notes.trim(), language, ...(dishId ? { dishId } : {}) },
      });
      onApply(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/10 to-transparent p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" onClick={run} disabled={!ready || busy} className="!px-4 !py-2">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {busy ? "AI đang viết…" : "AI viết nội dung từ tên món"}
        </Button>
        <div className="flex overflow-hidden rounded-full border border-border text-xs font-semibold">
          {[
            ["en", "English"],
            ["vi", "Tiếng Việt"],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setLanguage(key)}
              className={cn("px-3 py-1.5 transition", language === key ? "bg-primary text-primary-foreground" : "hover:bg-secondary")}
            >
              {label}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setShowNotes((v) => !v)} className="text-xs font-semibold text-primary hover:underline">
          {showNotes ? "Ẩn ghi chú" : "+ Ghi chú cho AI"}
        </button>
        {canUndo && (
          <button type="button" onClick={onUndo} className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground">
            <Undo2 className="h-3.5 w-3.5" /> Hoàn tác
          </button>
        )}
      </div>
      {showNotes && (
        <Input
          className="mt-3"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={600}
          placeholder="VD: bò Úc nướng than, sốt tiêu đen, ăn kèm khoai tây nghiền"
        />
      )}
      <p className="mt-2 text-[11px] text-muted-foreground">
        {ready
          ? "AI điền Nhóm, Mô tả, Nguyên liệu và Thời gian chuẩn bị – bạn sửa lại tuỳ ý. Giá luôn do bạn nhập."
          : "Nhập tên món (ít nhất 2 ký tự) để dùng AI."}
      </p>
      {error && <p className="mt-2 text-xs font-medium text-red-500">{error}</p>}
    </div>
  );
};

/* ---------- Add / edit dialog ---------- */

const DishModal = ({ open, dish, onClose, onSaved }) => {
  const [form, setForm] = useState(empty);
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [beforeAi, setBeforeAi] = useState(null); // fields before the last AI fill, for undo
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  useEffect(() => {
    if (!open) return;
    setForm(dish ? { ...empty, ...dish, price: String(dish.price) } : empty);
    setFile(null);
    setError("");
    setBeforeAi(null);
  }, [open, dish]);

  const applyAi = (data) => {
    setBeforeAi(Object.fromEntries(AI_FIELDS.map((k) => [k, form[k]])));
    setForm((f) => ({
      ...f,
      ...Object.fromEntries(AI_FIELDS.filter((k) => (Array.isArray(data[k]) ? data[k].length : data[k])).map((k) => [k, data[k]])),
    }));
  };
  const undoAi = () => {
    setForm((f) => ({ ...f, ...beforeAi }));
    setBeforeAi(null);
  };

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const image = preview || dish?.image;
  const target = targetLang(`${form.name} ${form.category} ${form.description}`);

  const save = async () => {
    if (!form.name.trim()) return setError("Nhập tên món");
    if (form.price === "" || Number.isNaN(Number(form.price))) return setError("Nhập giá (số)");
    if (!image) return setError("Chọn ảnh món ăn");
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      ["name", "category", "time", "description"].forEach((k) => body.append(k, form[k] ?? ""));
      body.append("price", String(Math.round(Number(form.price))));
      body.append("ingredients", JSON.stringify(form.ingredients));
      body.append("active", String(form.active));
      body.append("i18n", JSON.stringify(cleanTranslation(target, form.i18n?.[target])));
      if (file) body.append("image", file);
      const data = dish
        ? await api(`/dishes/${dish.id}`, { method: "PATCH", body })
        : await api("/dishes", { method: "POST", body });
      onSaved(data.dish, Boolean(dish));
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
      title={dish ? "Sửa món" : "Thêm món"}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Huỷ
          </Button>
          <Button onClick={save} loading={busy}>
            {dish ? "Lưu thay đổi" : "Thêm món"}
          </Button>
        </>
      }
    >
      <ErrorText>{error}</ErrorText>

      <div className="grid gap-5 md:grid-cols-[220px_1fr]">
        {/* Plate photo */}
        <div>
          <label className="group relative flex aspect-square cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-border bg-secondary/50 transition hover:border-primary/60">
            {image ? (
              <img src={image} alt="" className="h-full w-full object-contain drop-shadow-lg" />
            ) : (
              <span className="flex flex-col items-center gap-2 text-xs text-muted-foreground">
                <ImagePlus className="h-7 w-7 text-primary" /> Chọn ảnh
              </span>
            )}
            {image && (
              <span className="absolute inset-x-0 bottom-0 bg-black/60 py-1.5 text-center text-[11px] font-semibold text-white opacity-0 transition group-hover:opacity-100">
                Đổi ảnh
              </span>
            )}
            <input type="file" accept="image/*" hidden onChange={(e) => setFile(e.target.files?.[0] || null)} />
          </label>
          <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
            Đẹp nhất: ảnh <b>chụp từ trên xuống</b>, đĩa tròn nằm giữa, <b>nền trong suốt (PNG)</b>, khoảng 800×800px.
          </p>
        </div>

        <div className="space-y-4">
          <Field label="Tên món">
            <Input value={form.name} onChange={set("name")} placeholder="Wagyu A5 Teppanyaki" />
          </Field>
          <Field label="Nhóm / mô tả ngắn" hint="Hiển thị nhỏ phía trên tên món, ví dụ: Main course · Rich & hearty">
            <Input value={form.category} onChange={set("category")} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Giá (VNĐ)">
              <Input type="number" min={0} step={1000} value={form.price} onChange={set("price")} placeholder="890000" />
            </Field>
            <Field label="Thời gian chuẩn bị">
              <Input value={form.time} onChange={set("time")} placeholder="20–25 min" />
            </Field>
          </div>
        </div>
      </div>

      <DishAi form={form} dishId={dish?.id} onApply={applyAi} onUndo={undoAi} canUndo={Boolean(beforeAi)} />

      <Field label="Mô tả">
        <Textarea value={form.description} onChange={set("description")} maxLength={1500} />
      </Field>
      <Field label="Nguyên liệu nổi bật" hint="Gõ rồi nhấn Enter hoặc dấu phẩy. 4 nguyên liệu đầu hiện dưới tên món.">
        <ChipsInput
          value={form.ingredients}
          onChange={(ingredients) => setForm((f) => ({ ...f, ingredients }))}
          placeholder="Wagyu, Truffle, Garlic butter…"
        />
      </Field>
      <Translation
        target={target}
        value={form.i18n?.[target]}
        onChange={(value) => setForm((f) => ({ ...f, i18n: { [target]: value } }))}
        fields={TRANSLATED_FIELDS}
        endpoint="/dishes/ai/translate"
        request={(t) => ({ target: t, ...Object.fromEntries(TRANSLATED_FIELDS.map(({ key }) => [key, form[key]])) })}
        ready={form.name.trim().length >= 2}
      />
      <Toggle
        checked={form.active}
        onChange={(active) => setForm((f) => ({ ...f, active }))}
        label={form.active ? "Đang hiển thị trên bàn xoay" : "Đang ẩn"}
      />
    </Modal>
  );
};

/* ---------- Page ---------- */

export default function DishesAdmin() {
  const toast = useToast();
  const [dishes, setDishes] = useState(null);
  const [error, setError] = useState("");
  const [modal, setModal] = useState({ open: false, dish: null });
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    api("/dishes/manage")
      .then((d) => setDishes(d.dishes))
      .catch((e) => {
        setError(e.message);
        setDishes([]);
      });
  }, []);

  const replace = (dish) => setDishes((list) => list.map((d) => (d.id === dish.id ? dish : d)));

  const toggle = async (dish) => {
    try {
      const data = await api(`/dishes/${dish.id}`, { method: "PATCH", body: { active: !dish.active } });
      replace(data.dish);
      toast(data.dish.active ? "Đã hiện món" : "Đã ẩn món");
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const move = async (index, dir) => {
    const next = [...dishes];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setDishes(next);
    try {
      await api("/dishes/reorder", { method: "PUT", body: { ids: next.map((d) => d.id) } });
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const confirmDelete = async () => {
    try {
      await api(`/dishes/${deleting.id}`, { method: "DELETE" });
      setDishes((list) => list.filter((d) => d.id !== deleting.id));
      toast("Đã xoá món");
      setDeleting(null);
    } catch (e) {
      toast(e.message, "error");
    }
  };

  return (
    <>
      <PageHeader
        title="Món ăn"
        description="Các món hiển thị trên bàn xoay ở mục Menu của trang chủ. Thứ tự ở đây là thứ tự trên trang. Chưa có món nào thì mục này tự ẩn."
        actions={
          <Button onClick={() => setModal({ open: true, dish: null })}>
            <Plus className="h-4 w-4" /> Thêm món
          </Button>
        }
      />
      <ErrorText>{error}</ErrorText>

      {!dishes ? (
        <Spinner />
      ) : dishes.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-border px-6 py-16 text-center">
          <ImagePlus className="mx-auto mb-3 h-10 w-10 text-primary/60" />
          <p className="font-serif text-2xl">Chưa có món nào</p>
          <p className="mt-1 text-sm text-muted-foreground">Thêm món đầu tiên để bàn xoay xuất hiện trên trang chủ.</p>
          <Button className="mt-5" onClick={() => setModal({ open: true, dish: null })}>
            <Plus className="h-4 w-4" /> Thêm món
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {dishes.map((d, index) => (
            <article
              key={d.id}
              className={cn("rounded-2xl border border-border bg-card p-4 text-left shadow-sm", !d.active && "opacity-60")}
            >
              <div className="flex gap-4">
                <div className="relative h-24 w-24 shrink-0 rounded-full bg-secondary/60">
                  <img src={d.image} alt={d.name} className="h-full w-full object-contain drop-shadow-md" loading="lazy" />
                  <span className="absolute -left-1 -top-1">
                    <Badge>#{index + 1}</Badge>
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-serif text-xl font-semibold">{d.name}</p>
                  {d.category && <p className="truncate text-xs text-muted-foreground">{d.category}</p>}
                  <p className="mt-1 font-serif text-lg text-primary">{formatPrice(d.price)} đ</p>
                  {!d.active && <Badge tone="red">Đang ẩn</Badge>}
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <div className="flex gap-1.5">
                  <IconButton label="Lên trước" onClick={() => move(index, -1)} disabled={index === 0}>
                    <ArrowUp className="h-4 w-4" />
                  </IconButton>
                  <IconButton label="Xuống sau" onClick={() => move(index, 1)} disabled={index === dishes.length - 1}>
                    <ArrowDown className="h-4 w-4" />
                  </IconButton>
                </div>
                <div className="flex gap-1.5">
                  <IconButton label={d.active ? "Ẩn" : "Hiện"} onClick={() => toggle(d)}>
                    {d.active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </IconButton>
                  <IconButton label="Sửa" onClick={() => setModal({ open: true, dish: d })}>
                    <Pencil className="h-4 w-4" />
                  </IconButton>
                  <IconButton label="Xoá" onClick={() => setDeleting(d)} className="hover:!border-red-500/50 hover:!text-red-500">
                    <Trash2 className="h-4 w-4" />
                  </IconButton>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <DishModal
        open={modal.open}
        dish={modal.dish}
        onClose={() => setModal({ open: false, dish: null })}
        onSaved={(dish, edited) => {
          setDishes((list) => (edited ? list.map((d) => (d.id === dish.id ? dish : d)) : [...list, dish]));
          toast(edited ? "Đã lưu món" : "Đã thêm món");
        }}
      />
      <ConfirmModal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title="Xoá món này?"
        message={`"${deleting?.name ?? ""}" sẽ bị gỡ khỏi bàn xoay và xoá ảnh. Muốn tạm thời ẩn thì dùng nút ẩn.`}
      />
    </>
  );
}
