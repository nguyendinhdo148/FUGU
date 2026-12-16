import { dateLocale, tr } from "@/lib/i18n";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarPlus, CalendarX2, Clock, Hash, Loader2, MessageSquareText, Users, Armchair } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { PublicLayout } from "@/component/PublicLayout";
import { ErrorText, Spinner } from "@/component/admin/ui";
import { BOOKING_STATUS } from "@/lib/roles";
import { formatBookingDate } from "@/lib/bookingSlots";
import { tableName } from "@/lib/tables";
import { UserAvatar } from "@/component/UserAvatar";
import "@/css/admin-soft.css";
import { useSeo } from "@/lib/seo";

const AREA_LABELS = {
  any: "No preference",
  ground: "Ground floor",
  "vip-lounge": "VIP Lounge",
  "private-room": "Private room",
};

const ACTIVE = ["pending", "confirmed"];
const todayIso = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); // Vietnam date
const isUpcoming = (b) => ACTIVE.includes(b.status) && b.date >= todayIso();

const dayParts = (iso) => {
  const d = new Date(`${iso}T00:00:00`);
  return {
    day: d.getDate(),
    month: d.toLocaleString(dateLocale(), { month: "short" }),
    weekday: d.toLocaleString(dateLocale(), { weekday: "short" }),
  };
};

const BookingCard = ({ booking: b, index, cancelling, onCancel }) => {
  const [confirming, setConfirming] = useState(false);
  const status = BOOKING_STATUS[b.status] || { label: b.status };
  const { day, month, weekday } = dayParts(b.date);
  const canCancel = isUpcoming(b);

  return (
    <li className="sbk-card soft-raised" style={{ "--i": index }}>
      <div className="sbk-date soft-primary">
        <small>{weekday}</small>
        <b>{day}</b>
        <small>{month}</small>
      </div>

      <div className="sbk-main">
        <div className="sbk-top">
          <span className="sbk-time">
            <Clock size={15} /> {b.time}
          </span>
          <span className={`sbk-status is-${b.status}`}>{tr(status.label)}</span>
        </div>
        <p className="sbk-when">{formatBookingDate(b.date)}</p>
        <div className="sbk-meta">
          <span>
            <Users size={14} /> {tr(b.guests > 1 ? "{n} guests" : "{n} guest", { n: b.guests })}
          </span>
          <span>
            <Armchair size={14} /> {b.tables?.length ? b.tables.map(tableName).join(", ") : tr(AREA_LABELS[b.area])}
          </span>
          <span>
            <Hash size={14} /> {b.code}
          </span>
        </div>
        {b.note && (
          <p className="sbk-note soft-inset">
            <MessageSquareText size={14} /> {b.note}
          </p>
        )}
      </div>

      {canCancel && (
        <div className="sbk-actions">
          {confirming ? (
            <>
              <button type="button" className="sbk-btn is-danger soft-raised-sm soft-btn" disabled={cancelling} onClick={() => onCancel(b)}>
                {cancelling && <Loader2 size={14} className="animate-spin" />} {tr("Yes, cancel")}
              </button>
              <button type="button" className="sbk-btn soft-raised-sm soft-btn" disabled={cancelling} onClick={() => setConfirming(false)}>
                {tr("Keep")}
              </button>
            </>
          ) : (
            <button type="button" className="sbk-btn soft-raised-sm soft-btn" onClick={() => setConfirming(true)}>
              <CalendarX2 size={14} /> {tr("Cancel")}
            </button>
          )}
        </div>
      )}
    </li>
  );
};

export default function MyBookings() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(null);
  const [tab, setTab] = useState("upcoming");

  useSeo({ title: tr("My bookings"), noindex: true });

  useEffect(() => {
    api("/bookings/mine")
      .then((d) => setBookings(d.bookings))
      .catch((e) => setError(e.message));
  }, []);

  const cancel = async (booking) => {
    setCancelling(booking.id);
    setError("");
    try {
      const data = await api(`/bookings/${booking.id}/cancel`, { method: "PATCH" });
      setBookings((list) => list.map((b) => (b.id === booking.id ? data.booking : b)));
    } catch (e) {
      setError(e.message);
    } finally {
      setCancelling(null);
    }
  };

  const groups = useMemo(() => {
    const list = bookings || [];
    const upcoming = list.filter(isUpcoming).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    const past = list.filter((b) => !isUpcoming(b));
    return {
      upcoming,
      past,
      stats: [
        { label: tr("Upcoming"), value: upcoming.length },
        { label: tr("Confirmed"), value: upcoming.filter((b) => b.status === "confirmed").length },
        { label: tr("All time"), value: list.filter((b) => b.status !== "cancelled").length },
      ],
    };
  }, [bookings]);

  const shown = groups[tab];

  return (
    <PublicLayout>
      <div className="admin-soft sbk">
        <header className="sbk-head soft-raised">
          <div className="sbk-hello">
            <span className="sbk-avatar"><UserAvatar user={user} /></span>
            <span>
              <small>{tr("Hello,")} {user.name}</small>
              <h1>{tr("My bookings")}</h1>
            </span>
          </div>
          <Link to="/booking" className="sbk-new soft-primary soft-btn">
            <CalendarPlus size={16} /> {tr("New booking")}
          </Link>

          <div className="sbk-stats">
            {groups.stats.map((s) => (
              <div key={s.label} className="sbk-stat soft-inset">
                <b>{bookings ? s.value : "–"}</b>
                <small>{tr(s.label)}</small>
              </div>
            ))}
          </div>
        </header>

        <div className="sbk-tabs soft-well" role="tablist">
          {[
            ["upcoming", tr("Upcoming")],
            ["past", tr("Past & cancelled")],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              className={`sbk-tab ${tab === key ? "is-active soft-raised-sm" : ""}`}
              onClick={() => setTab(key)}
            >
              {tr(label)}
              {bookings && <span className="sbk-count">{groups[key].length}</span>}
            </button>
          ))}
        </div>

        <ErrorText>{error}</ErrorText>

        {!bookings ? (
          !error && <Spinner />
        ) : shown.length === 0 ? (
          <div className="sbk-empty soft-raised">
            <span className="sbk-empty-icon soft-inset">
              <CalendarPlus size={22} />
            </span>
            <p className="sbk-empty-title">{tab === "upcoming" ? tr("No upcoming reservations") : tr("Nothing here yet")}</p>
            <p className="sbk-empty-text">
              {tab === "upcoming" ? tr("Reserve a table and it will show up here.") : tr("Past and cancelled bookings will appear here.")}
            </p>
            {tab === "upcoming" && (
              <Link to="/booking" className="sbk-new soft-primary soft-btn">
                <CalendarPlus size={16} /> {tr("Reserve a table")}
              </Link>
            )}
          </div>
        ) : (
          <ul className="sbk-list">
            {shown.map((b, i) => (
              <BookingCard key={b.id} booking={b} index={i} cancelling={cancelling === b.id} onCancel={cancel} />
            ))}
          </ul>
        )}
      </div>
    </PublicLayout>
  );
}
