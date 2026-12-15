import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Check, CheckCheck, Search, Trash2, X } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { BOOKING_STATUS } from "@/lib/roles";
import { formatBookingDate } from "@/lib/bookingSlots";
import {
  Badge,
  ConfirmModal,
  ErrorText,
  IconButton,
  Input,
  PageHeader,
  Spinner,
  useToast,
} from "@/component/admin/ui";
import { cn } from "@/lib/utils";
import { tableName } from "@/lib/tables";

const AREA_LABELS = {
  any: "Không yêu cầu",
  ground: "Tầng trệt",
  "vip-lounge": "VIP Lounge",
  "private-room": "Phòng riêng",
};

const vnToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());

export default function BookingsAdmin() {
  const { can } = useAuth();
  const canManage = can("bookings:manage");
  const toast = useToast();
  // ?q=… comes from the admin quick search: look through every date.
  const [params] = useSearchParams();
  const urlQ = params.get("q") || "";
  const [filters, setFilters] = useState({ status: "", from: urlQ ? "" : vnToday(), to: "", q: urlQ });
  const [seenQ, setSeenQ] = useState(urlQ);
  if (seenQ !== urlQ) {
    setSeenQ(urlQ);
    if (urlQ) setFilters({ status: "", from: "", to: "", q: urlQ });
  }
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const load = useCallback(async () => {
    setError("");
    const params = new URLSearchParams(Object.entries(filters).filter(([, v]) => v));
    try {
      const data = await api(`/bookings?${params}`);
      setBookings(data.bookings);
    } catch (e) {
      setError(e.message);
      setBookings([]);
    }
  }, [filters]);

  useEffect(() => {
    const t = setTimeout(load, filters.q ? 300 : 0);
    return () => clearTimeout(t);
  }, [load, filters.q]);

  const setStatus = async (booking, status) => {
    setBusyId(booking.id);
    try {
      const data = await api(`/bookings/${booking.id}/status`, { method: "PATCH", body: { status } });
      setBookings((list) => list.map((b) => (b.id === booking.id ? data.booking : b)));
      const emailed = ["confirmed", "cancelled"].includes(status) && booking.status !== status && booking.email;
      toast(`Đã chuyển sang "${BOOKING_STATUS[status].vi}"${emailed ? " · đã gửi email cho khách" : ""}`);
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    try {
      await api(`/bookings/${deleting.id}`, { method: "DELETE" });
      setBookings((list) => list.filter((b) => b.id !== deleting.id));
      toast("Đã xoá đặt bàn");
      setDeleting(null);
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const counts = (bookings || []).reduce((acc, b) => ({ ...acc, [b.status]: (acc[b.status] || 0) + 1 }), {});

  return (
    <>
      <PageHeader
        title="Đặt bàn"
        description={
          canManage
            ? "Xác nhận, hoàn thành hoặc huỷ yêu cầu đặt bàn của khách."
            : "Danh sách đặt bàn (chỉ xem). Liên hệ quản trị viên để xác nhận hoặc huỷ."
        }
      />

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {[["", "Tất cả"], ...Object.entries(BOOKING_STATUS).map(([k, v]) => [k, v.vi])].map(([key, label]) => (
            <button
              key={key || "all"}
              onClick={() => setFilters((f) => ({ ...f, status: key }))}
              className={cn(
                "shrink-0 rounded-full border px-4 py-2 text-sm transition-colors",
                filters.status === key
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-muted-foreground hover:text-foreground"
              )}
            >
              {label}
              {key && counts[key] ? ` (${counts[key]})` : ""}
            </button>
          ))}
        </div>
        <div className="flex flex-1 flex-wrap gap-2 lg:justify-end">
          <Input
            type="date"
            className="!w-auto"
            value={filters.from}
            onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value }))}
            aria-label="Từ ngày"
          />
          <Input
            type="date"
            className="!w-auto"
            value={filters.to}
            onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value }))}
            aria-label="Đến ngày"
          />
          <div className="relative min-w-[200px] flex-1 lg:max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="!pl-10"
              placeholder="Tên, SĐT, email, mã…"
              value={filters.q}
              onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
            />
          </div>
        </div>
      </div>

      <ErrorText>{error}</ErrorText>

      {!bookings ? (
        <Spinner />
      ) : bookings.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-border px-6 py-16 text-center text-muted-foreground">
          Không có đặt bàn nào khớp bộ lọc.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-border text-xs uppercase tracking-[0.12em] text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-semibold">Thời gian</th>
                <th className="px-4 py-3 font-semibold">Khách</th>
                <th className="px-4 py-3 font-semibold">Số khách / Bàn</th>
                <th className="px-4 py-3 font-semibold">Ghi chú</th>
                <th className="px-4 py-3 font-semibold">Trạng thái</th>
                {canManage && <th className="px-4 py-3" />}
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => {
                const status = BOOKING_STATUS[b.status];
                return (
                  <tr key={b.id} className="border-b border-border last:border-0 align-top">
                    <td className="px-4 py-3.5">
                      <p className="font-serif text-xl leading-none text-primary tabular-nums">{b.time}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{formatBookingDate(b.date, "vi-VN")}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium">{b.name}</p>
                      <a href={`tel:${b.phone}`} className="text-xs text-primary hover:underline">
                        {b.phone}
                      </a>
                      <p className="text-xs text-muted-foreground">{b.code}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p>{b.guests} khách</p>
                      <p className="text-xs text-muted-foreground">
                        {b.tables?.length ? (
                          <span className="font-semibold text-primary">{b.tables.map(tableName).join(", ")}</span>
                        ) : (
                          AREA_LABELS[b.area]
                        )}
                      </p>
                    </td>
                    <td className="max-w-[220px] px-4 py-3.5 text-xs text-muted-foreground">{b.note || "—"}</td>
                    <td className="px-4 py-3.5">
                      <Badge tone={status.tone}>{status.vi}</Badge>
                      {b.handledBy?.name && (
                        <p className="mt-1 text-[11px] text-muted-foreground">bởi {b.handledBy.name}</p>
                      )}
                      {b.cancelledBy === "customer" && (
                        <p className="mt-1 text-[11px] text-muted-foreground">khách tự huỷ</p>
                      )}
                    </td>
                    {canManage && (
                      <td className="px-4 py-3.5">
                        <div className="flex justify-end gap-1.5">
                          {b.status === "pending" && (
                            <IconButton label="Xác nhận" disabled={busyId === b.id} onClick={() => setStatus(b, "confirmed")}>
                              <Check className="h-4 w-4" />
                            </IconButton>
                          )}
                          {b.status === "confirmed" && (
                            <IconButton label="Hoàn thành" disabled={busyId === b.id} onClick={() => setStatus(b, "completed")}>
                              <CheckCheck className="h-4 w-4" />
                            </IconButton>
                          )}
                          {["pending", "confirmed"].includes(b.status) && (
                            <IconButton label="Huỷ" disabled={busyId === b.id} onClick={() => setStatus(b, "cancelled")}>
                              <X className="h-4 w-4" />
                            </IconButton>
                          )}
                          <IconButton
                            label="Xoá"
                            onClick={() => setDeleting(b)}
                            className="hover:!border-red-500/50 hover:!text-red-500"
                          >
                            <Trash2 className="h-4 w-4" />
                          </IconButton>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title="Xoá đặt bàn?"
        message={`Đặt bàn ${deleting?.code ?? ""} của ${deleting?.name ?? ""} sẽ bị xoá vĩnh viễn.`}
      />
    </>
  );
}
