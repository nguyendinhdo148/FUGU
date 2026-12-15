import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  Clock,
  Eye,
  Hourglass,
  Images,
  Megaphone,
  Newspaper,
  PenLine,
  UserPlus,
  Users,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { BOOKING_STATUS } from "@/lib/roles";
import { cdn } from "@/lib/cdn";
import { cn } from "@/lib/utils";
import { ErrorText, Spinner } from "@/component/admin/ui";
import { RollNumber, animateCards } from "@/component/admin/soft/motion";

const PERIODS = [7, 30, 90];
const WEEKDAYS = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];

const ymdDate = (ymd) => new Date(`${ymd}T00:00:00`);
const ddmm = (ymd) => `${ymd.slice(8, 10)}/${ymd.slice(5, 7)}`;
const longDate = (ymd) => `${WEEKDAYS[ymdDate(ymd).getDay()]}, ${ddmm(ymd)}/${ymd.slice(0, 4)}`;
const num = (n) => n.toLocaleString("vi-VN");

/** % change vs the previous period, or null when there is nothing to compare with. */
const change = (now, before) => (before ? Math.round(((now - before) / before) * 100) : null);

/* ---------- Pieces ---------- */

const Delta = ({ value }) =>
  value === null ? (
    <span className="soft-muted">chưa có kỳ trước để so</span>
  ) : (
    <>
      <span
        className={cn(
          "rounded-md px-1.5 py-0.5 text-xs font-bold",
          value >= 0 ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-red-500/15 text-red-700 dark:text-red-300"
        )}
      >
        {value >= 0 ? "+" : "−"}
        {Math.abs(value)}%
      </span>{" "}
      <span className="soft-muted">so với kỳ trước</span>
    </>
  );

/** The big round dial with the headline number. */
const Dial = ({ label, value, foot }) => (
  <div className="flex flex-col items-center gap-4">
    <div className="soft-card flex h-56 w-56 items-center justify-center rounded-full border border-transparent" style={{ background: "var(--soft-raised-bg)", boxShadow: "var(--soft-frame-shadow)" }}>
      <div className="soft-inset flex h-44 w-44 items-center justify-center rounded-full">
        <div className="soft-raised-sm flex h-36 w-36 flex-col items-center justify-center rounded-full text-center">
          <span className="text-xs font-semibold soft-muted">{label}</span>
          <RollNumber value={value} className="mt-1 text-4xl leading-none soft-ink font-sans font-bold tracking-tight" />
        </div>
      </div>
    </div>
    <p className="text-sm">{foot}</p>
  </div>
);

const StatRow = ({ icon, label, value, hint, to }) => {
  const Icon = icon;
  const inner = (
    <>
      <span className="soft-inset flex h-10 w-10 shrink-0 items-center justify-center rounded-full soft-accent">
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold soft-ink">{label}</span>
        {hint && <span className="mt-0.5 block text-xs soft-muted">{hint}</span>}
      </span>
      <RollNumber value={value} delay={140} className="text-2xl leading-none soft-ink font-sans font-bold tracking-tight" />
      {to && <ArrowRight className="h-4 w-4 shrink-0 soft-muted transition-transform group-hover:translate-x-1" />}
    </>
  );
  const cls = "soft-card group soft-raised-sm flex items-center gap-4 rounded-2xl px-4 py-3.5 text-left";
  return to ? (
    <Link to={to} className={cn(cls, "soft-btn")}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
};

const Panel = ({ title, sub, action, className, children }) => (
  <section className={cn("soft-card soft-raised flex flex-col rounded-[20px] p-5 text-left md:p-[22px]", className)}>
    <header className="mb-4 flex items-start justify-between gap-3">
      <div>
        <h2 className="text-base font-semibold soft-ink">{title}</h2>
        {sub && <p className="mt-0.5 text-xs soft-muted">{sub}</p>}
      </div>
      {action}
    </header>
    {children}
  </section>
);

const PanelLink = ({ to, children }) => (
  <Link to={to} className="soft-raised-sm soft-btn inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold soft-ink">
    {children} <ArrowRight className="h-3.5 w-3.5" />
  </Link>
);

/* ---------- Bookings per day (single series, area + line, crosshair tooltip) ---------- */

const BookingChart = ({ series }) => {
  const wrapRef = useRef(null);
  const [size, setSize] = useState({ width: 640, height: 240 });
  const { width } = size;
  const [hover, setHover] = useState(null);

  useEffect(() => {
    const el = wrapRef.current;
    const ro = new ResizeObserver(([e]) =>
      setSize({ width: Math.max(280, e.contentRect.width), height: Math.max(200, Math.min(380, e.contentRect.height - 16)) })
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const H = size.height;
  const pad = { l: 34, r: 12, t: 14, b: 26 };
  const max = Math.max(4, ...series.map((d) => d.bookings));
  const step = Math.ceil(max / 4);
  const top = step * 4;
  const x = (i) => pad.l + (series.length === 1 ? 0 : (i / (series.length - 1)) * (width - pad.l - pad.r));
  const y = (v) => pad.t + (1 - v / top) * (H - pad.t - pad.b);
  const line = series.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d.bookings).toFixed(1)}`).join("");
  const area = `${line}L${x(series.length - 1)},${y(0)}L${x(0)},${y(0)}Z`;
  const labelEvery = Math.ceil(series.length / Math.max(2, Math.floor(width / 70)));

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * width;
    const i = Math.round(((px - pad.l) / (width - pad.l - pad.r)) * (series.length - 1));
    setHover(Math.min(series.length - 1, Math.max(0, i)));
  };
  const h = hover !== null ? series[hover] : null;

  return (
    <div ref={wrapRef} className="soft-inset relative min-h-[216px] flex-1 rounded-2xl px-1 py-2">
      <svg
        width={width}
        height={H}
        viewBox={`0 0 ${width} ${H}`}
        className="absolute left-1 top-2 block max-w-full touch-none"
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setHover(null)}
        role="img"
        aria-label="Số lượt đặt bàn mỗi ngày"
      >
        <defs>
          <linearGradient id="bk-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--soft-accent)" stopOpacity="0.32" />
            <stop offset="1" stopColor="var(--soft-accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3, 4].map((k) => (
          <g key={k}>
            <line x1={pad.l} x2={width - pad.r} y1={y(k * step)} y2={y(k * step)} stroke="var(--soft-edge-shade)" strokeOpacity="0.35" strokeDasharray={k ? "3 4" : undefined} />
            <text x={pad.l - 8} y={y(k * step) + 4} textAnchor="end" fontSize="11" fill="var(--soft-muted)">
              {k * step}
            </text>
          </g>
        ))}
        {series.map((d, i) =>
          (i % labelEvery === 0 && series.length - 1 - i >= labelEvery / 2) || i === series.length - 1 ? (
            <text key={d.date} x={x(i)} y={H - 6} textAnchor="middle" fontSize="11" fill="var(--soft-muted)">
              {ddmm(d.date)}
            </text>
          ) : null
        )}
        <path key={`a${series.length}${series[0]?.date}`} className="soft-fade-in" d={area} fill="url(#bk-fill)" />
        <path key={`l${series.length}${series[0]?.date}`} className="soft-draw" pathLength="1" d={line} fill="none" stroke="var(--soft-accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {h && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={y(0)} stroke="var(--soft-muted)" strokeOpacity="0.5" />
            <circle cx={x(hover)} cy={y(h.bookings)} r="5" fill="var(--soft-accent)" stroke="var(--soft-face-light)" strokeWidth="2" />
          </g>
        )}
      </svg>
      {h && (
        <div
          className="soft-raised-sm pointer-events-none absolute top-2 rounded-xl px-3 py-2 text-xs"
          style={{ left: Math.min(Math.max(x(hover) - 70, 4), width - 150) }}
        >
          <p className="font-semibold soft-ink">{longDate(h.date)}</p>
          <p className="soft-muted">
            <b className="soft-ink">{h.bookings}</b> lượt đặt · <b className="soft-ink">{h.guests}</b> khách
          </p>
        </div>
      )}
      <table className="sr-only">
        <caption>Lượt đặt bàn mỗi ngày</caption>
        <thead>
          <tr>
            <th>Ngày</th>
            <th>Lượt đặt</th>
            <th>Khách</th>
          </tr>
        </thead>
        <tbody>
          {series.map((d) => (
            <tr key={d.date}>
              <td>{d.date}</td>
              <td>{d.bookings}</td>
              <td>{d.guests}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

/* ---------- Page ---------- */

export default function Dashboard() {
  const { user, can } = useAuth();
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    api(`/stats/overview?days=${days}`)
      .then((d) => alive && (setData(d), setError("")))
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [days]);

  // Cards arrive once, when the first figures come in (the shell animated only the spinner).
  const rootRef = useRef(null);
  const loaded = Boolean(data);
  useEffect(() => {
    if (loaded) animateCards(rootRef.current);
  }, [loaded]);

  const b = data?.bookings;
  const statusRows = useMemo(() => {
    if (!b) return [];
    const total = Object.values(b.byStatus).reduce((s, n) => s + n, 0) || 1;
    return Object.entries(BOOKING_STATUS).map(([key, s]) => ({ key, label: s.vi, n: b.byStatus[key] || 0, share: (b.byStatus[key] || 0) / total }));
  }, [b]);

  if (error) return <ErrorText>{error}</ErrorText>;
  if (!data) return <Spinner />;

  const p = data.posts;
  const firstName = user.name.split(/\s+/).slice(-1)[0];
  const mediaTotal = data.media ? Object.values(data.media).reduce((s, n) => s + n, 0) : 0;

  return (
    <div ref={rootRef} className="@container space-y-6 text-left md:space-y-8">
      {/* Heading */}
      <div className="flex flex-col gap-4 border-b border-[color:var(--soft-rim)] pb-6 @2xl:flex-row @2xl:items-end @2xl:justify-between">
        <div>
          <h1 className="font-serif text-4xl font-semibold soft-ink md:text-5xl">Chào {firstName},</h1>
          <p className="mt-1 text-sm soft-muted">Maxim Saigon · {longDate(data.today)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="soft-inset flex rounded-full p-1" role="group" aria-label="Khoảng thời gian">
            {PERIODS.map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={days === d}
                onClick={() => setDays(d)}
                className={cn("rounded-full px-3.5 py-1.5 text-xs font-semibold transition", days === d ? "soft-raised-sm soft-accent" : "soft-muted")}
              >
                {d} ngày
              </button>
            ))}
          </div>
          {can("bookings:view") ? (
            <Link to="/admin/bookings" className="soft-primary soft-btn inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold">
              <CalendarDays className="h-4 w-4" /> Xem đặt bàn
            </Link>
          ) : (
            can("blog:write") && (
              <Link to="/admin/posts/new" className="soft-primary soft-btn inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold">
                <PenLine className="h-4 w-4" /> Viết bài
              </Link>
            )
          )}
        </div>
      </div>

      {/* Headline + key figures */}
      {b && (
        <div className="grid items-center gap-8 @3xl:grid-cols-[18rem_1fr]">
          <Dial label={`Khách · ${days} ngày`} value={num(b.guests)} foot={<Delta value={change(b.guests, b.previous.guests)} />} />
          <div className="space-y-3">
            <StatRow icon={CalendarCheck} label="Lượt đặt bàn" value={num(b.total)} hint={`${days} ngày qua · ${change(b.total, b.previous.bookings) ?? 0}% so với kỳ trước`} />
            <StatRow icon={Hourglass} label="Chờ xác nhận" value={num(b.pending)} hint="Từ hôm nay trở đi" to="/admin/bookings" />
            <StatRow icon={Users} label="Hôm nay" value={num(b.today.bookings)} hint={`${num(b.today.guests)} khách đã đặt`} />
          </div>
        </div>
      )}

      {/* Chart + tonight */}
      {b && (
        <div className="grid gap-6 @4xl:grid-cols-[1fr_20rem]">
          <Panel title="Lượt đặt bàn theo ngày" sub={`${ddmm(data.from)} – ${ddmm(data.today)} · không tính đơn đã huỷ`}>
            <BookingChart series={b.series} />
          </Panel>

          <section className="soft-card soft-raised flex flex-col overflow-hidden rounded-[20px] text-left">
            <img src={cdn("banner/2.jpg", "f_auto,q_auto,w_700,h_320,c_fill")} alt="" className="h-36 w-full object-cover" />
            <div className="flex flex-1 flex-col p-5">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] soft-accent">
                <Clock className="h-3.5 w-3.5" /> Sắp tới
              </p>
              <p className="mt-1 font-serif text-3xl font-semibold soft-ink">{b.upcoming.length ? `${b.upcoming.length} bàn sắp đến` : "Chưa có bàn nào"}</p>
              <ul className="mt-3 flex-1 space-y-2">
                {b.upcoming.slice(0, 4).map((bk) => (
                  <li key={bk.id} className="soft-inset flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold soft-ink">{bk.name}</span>
                      <span className="block text-xs soft-muted">
                        {bk.date === data.today ? "Hôm nay" : ddmm(bk.date)} · {bk.time} · {bk.guests} khách
                      </span>
                    </span>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold",
                        bk.status === "pending" ? "bg-amber-500/15 text-amber-800 dark:text-amber-200" : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      )}
                    >
                      {BOOKING_STATUS[bk.status].vi}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-4">
                <PanelLink to="/admin/bookings">Tất cả đặt bàn</PanelLink>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Status + content + team */}
      <div className="grid gap-6 @xl:grid-cols-2 @4xl:grid-cols-3">
        {b && (
          <Panel title="Trạng thái đặt bàn" sub={`${days} ngày qua`}>
            <ul className="space-y-3">
              {statusRows.map((r, i) => (
                <li key={r.key}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="soft-ink">{r.label}</span>
                    <span className="font-bold tabular-nums soft-ink">{r.n}</span>
                  </div>
                  <div className="soft-inset h-2.5 overflow-hidden rounded-full">
                    <div key={`${days}-${r.n}`} className="soft-grow h-full rounded-full" style={{ width: `${r.share * 100}%`, background: "var(--soft-accent)", "--grow-delay": `${150 + i * 55}ms` }} />
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        )}

        {p && (
          <Panel title={p.mine ? "Bài viết của bạn" : "Blog & chương trình"} action={<PanelLink to="/admin/posts">Bài viết</PanelLink>}>
            <div className="space-y-3">
              <StatRow icon={Newspaper} label="Đã đăng" value={num(p.published)} />
              <StatRow icon={Hourglass} label={p.mine ? "Đang chờ duyệt" : "Chờ bạn duyệt"} value={num(p.pending)} to={p.pending ? "/admin/posts" : undefined} />
              <StatRow icon={Megaphone} label="Ưu đãi / sự kiện đang chạy" value={num(p.running)} />
              <StatRow icon={Eye} label="Lượt xem" value={num(p.views)} />
            </div>
          </Panel>
        )}

        {(data.users || data.media) && (
          <Panel title={data.users ? "Người dùng & hình ảnh" : "Hình ảnh"}>
            <div className="space-y-3">
              {data.users && (
                <>
                  <StatRow icon={Users} label="Tài khoản" value={num(data.users.total)} hint={`${data.users.staff} quản trị / nhân viên`} to="/admin/users" />
                  <StatRow icon={UserPlus} label="Mới tháng này" value={num(data.users.newThisMonth)} />
                </>
              )}
              {data.media && <StatRow icon={Images} label="Ảnh trên trang" value={num(mediaTotal)} hint={`${data.media.moments || 0} khoảnh khắc`} to="/admin/media" />}
            </div>
          </Panel>
        )}
      </div>
    </div>
  );
}
