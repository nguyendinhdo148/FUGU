import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Eye, ExternalLink, FilePlus2, Pencil, Trash2, X } from "lucide-react";
import { api } from "@/lib/api";
import { POST_STATUS, POST_TYPES, TIMING, cardImage, formatPeriod, formatPostDate } from "@/lib/blog";
import { cn } from "@/lib/utils";
import { Badge, Button, ConfirmModal, IconButton, Modal, PageHeader, Spinner, Textarea, useToast } from "@/component/admin/ui";

const TABS = [
  { key: "", label: "Tất cả" },
  { key: "pending", label: "Chờ duyệt" },
  { key: "published", label: "Đã đăng" },
  { key: "draft", label: "Nháp" },
  { key: "rejected", label: "Cần sửa" },
];

export default function PostsAdmin() {
  const toast = useToast();
  const [tab, setTab] = useState("");
  const [data, setData] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [rejecting, setRejecting] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api(`/posts/manage${tab ? `?status=${tab}` : ""}`)
      .then(setData)
      .catch((e) => toast(e.message, "error"));
  }, [tab, toast]);

  useEffect(load, [load]);

  const review = async (post, action, reviewNote = "") => {
    setBusy(true);
    try {
      await api(`/posts/${post.id}/review`, { method: "PATCH", body: { action, note: reviewNote } });
      toast(action === "approve" ? "Đã duyệt và đăng bài" : action === "reject" ? "Đã trả bài về cho tác giả" : "Đã gỡ bài");
      setRejecting(null);
      setNote("");
      load();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api(`/posts/${deleting.id}`, { method: "DELETE" });
      toast("Đã xoá bài viết");
      setDeleting(null);
      load();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const counts = data?.counts || {};
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <div>
      <PageHeader
        title="Bài viết"
        description={
          data?.canPublish
            ? "Viết bài cho Maxim Journal. Bài của nhân viên cần bạn duyệt trước khi lên trang."
            : "Viết bài cho Maxim Journal. Bài gửi đi sẽ được admin duyệt trước khi lên trang."
        }
        actions={
          <Link to="/admin/posts/new" className="btn-lux !px-5 !py-2.5">
            <FilePlus2 className="h-4 w-4" /> Viết bài mới
          </Link>
        }
      />

      <div className="mb-5 flex flex-wrap gap-2">
        {TABS.map((t) => {
          const n = t.key ? counts[t.key] || 0 : total;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition",
                tab === t.key ? "border-primary bg-primary/10 text-foreground" : "border-border text-muted-foreground hover:text-foreground"
              )}
            >
              {t.label}
              <span
                className={cn(
                  "rounded-full px-2 text-[11px] font-semibold",
                  t.key === "pending" && n ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"
                )}
              >
                {n}
              </span>
            </button>
          );
        })}
      </div>

      {!data ? (
        <Spinner />
      ) : data.posts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-12 text-center text-muted-foreground">
          Chưa có bài viết nào ở mục này.
        </div>
      ) : (
        <div className="grid gap-4">
          {data.posts.map((post) => {
            const status = POST_STATUS[post.status];
            return (
              <article key={post.id} className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 text-left md:flex-row md:items-center">
                <div className="h-28 w-full shrink-0 overflow-hidden rounded-xl bg-secondary md:h-24 md:w-40">
                  {post.cover?.url && <img src={cardImage(post.cover.url, 400)} alt="" className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <Badge tone={status.tone}>{status.label}</Badge>
                    {post.type !== "article" ? (
                      <>
                        <span className="rounded-full border border-primary/30 px-2 py-0.5 text-[11px] font-semibold text-primary">
                          {post.type === "promotion" ? "🏷️" : "🎉"} {POST_TYPES[post.type]?.label}
                        </span>
                        <span className="text-xs text-muted-foreground">{formatPeriod(post.startDate, post.endDate)}</span>
                        {post.timing && (
                          <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", TIMING[post.timing].className)}>
                            {TIMING[post.timing].label}
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-xs text-muted-foreground">{post.category}</span>
                    )}
                  </div>
                  <h3 className="truncate font-serif text-xl font-semibold text-foreground">{post.title}</h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {post.author?.name || "—"} · cập nhật {formatPostDate(post.updatedAt)}
                    {post.status === "published" && ` · ${post.views} lượt xem`}
                  </p>
                  {post.reviewNote && post.status === "rejected" && (
                    <p className="mt-2 rounded-lg bg-red-500/10 px-3 py-1.5 text-xs text-red-700 dark:text-red-300">
                      Ghi chú duyệt: {post.reviewNote}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {data.canPublish && post.status === "pending" && (
                    <>
                      <Button onClick={() => review(post, "approve")} loading={busy} className="!px-4 !py-2">
                        <Check className="h-4 w-4" /> Duyệt
                      </Button>
                      <Button variant="outline" onClick={() => setRejecting(post)} className="!px-4 !py-2">
                        <X className="h-4 w-4" /> Trả về
                      </Button>
                    </>
                  )}
                  {post.status === "published" && (
                    <a href={`/blog/${post.slug}`} target="_blank" rel="noreferrer">
                      <IconButton label="Xem trên trang">
                        <ExternalLink className="h-4 w-4" />
                      </IconButton>
                    </a>
                  )}
                  <Link to={`/admin/posts/${post.id}`}>
                    <IconButton label={data.canPublish && post.status === "pending" ? "Xem bài" : "Sửa"}>
                      {data.canPublish && post.status === "pending" ? <Eye className="h-4 w-4" /> : <Pencil className="h-4 w-4" />}
                    </IconButton>
                  </Link>
                  {(data.canPublish || post.status !== "published") && (
                    <IconButton label="Xoá" onClick={() => setDeleting(post)} className="hover:!border-red-500/50 hover:!text-red-500">
                      <Trash2 className="h-4 w-4" />
                    </IconButton>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(rejecting)}
        onClose={() => setRejecting(null)}
        title="Trả bài về cho tác giả"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setRejecting(null)}>
              Huỷ
            </Button>
            <Button variant="danger" loading={busy} disabled={!note.trim()} onClick={() => review(rejecting, "reject", note.trim())}>
              Gửi ghi chú
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted-foreground">
          Bài <strong className="text-foreground">{rejecting?.title}</strong> sẽ chuyển sang “Cần sửa” và tác giả nhận email kèm ghi chú.
        </p>
        <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Cần sửa gì? (bắt buộc)" autoFocus />
      </Modal>

      <ConfirmModal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        loading={busy}
        title="Xoá bài viết"
        message={`"${deleting?.title ?? ""}" và ảnh/video đã tải lên cho bài sẽ bị xoá vĩnh viễn.`}
      />
    </div>
  );
}
