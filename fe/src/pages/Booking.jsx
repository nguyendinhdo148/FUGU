import { tr } from "@/lib/i18n";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, CalendarCheck, CheckCircle2, Clock, Crown, ListChecks, Loader2, MapPin, Phone, User, Users, X } from "lucide-react";
import "@/css/admin-soft.css";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { VerifyEmailNotice } from "@/component/VerifyEmailNotice";
import { PublicLayout } from "@/component/PublicLayout";
import { ErrorText, Spinner } from "@/component/admin/ui";
import { addDays, formatBookingDate, slotsFor } from "@/lib/bookingSlots";
import { TimeDial } from "@/component/TimeDial";
import { TableMap } from "@/component/tabletab/TableMap";
import { tableData } from "@/component/tabletab/tableData";
import { useTableImages } from "@/component/tabletab/useTableImages";
import { cn } from "@/lib/utils";
import { useContact } from "@/component/hooks/useSiteData";
import { BOOKABLE_TABLES, TABLE_TYPE_LABEL, VIP_LOUNGE_TABLE, tableName } from "@/lib/tables";
import { useSeo } from "@/lib/seo";
import { track } from "@/lib/analytics";

/* ---------- Table preview (photo + select) ---------- */

const TablePreview = ({ table, image, booked, selected, onToggle, onClose }) => (
  <div className="soft-raised mt-3 grid gap-3 rounded-[20px] p-3 md:grid-cols-5 text-left animate-rise">
    <div className="relative overflow-hidden rounded-xl bg-secondary md:col-span-2">
      <img src={image} alt={`Maxim Saigon – ${table.name}`} className="aspect-video h-full w-full object-cover" />
      {booked && (
        <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-xs font-semibold uppercase tracking-[0.3em] text-white">
          {tr("Booked")}
        </span>
      )}
    </div>
    <div className="flex flex-col md:col-span-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="lux-eyebrow">{tr(TABLE_TYPE_LABEL[table.type])}</p>
          <h3 className="mt-0.5 text-xl font-bold">{tr(table.name)}</h3>
          <p className="text-sm text-muted-foreground">{tr(table.capacity)}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
          aria-label={tr("Close preview")}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      {table.description && <p className="mt-2 text-[13px] leading-relaxed soft-muted">{tr(table.description)}</p>}
      <div className="mt-auto pt-3">
        {booked ? (
          <p className="text-sm text-muted-foreground">{tr("This table is already reserved on the selected day.")}</p>
        ) : (
          <button
            type="button"
            onClick={onToggle}
            className={selected ? "sbk-btn soft-raised-sm soft-btn" : "sbk-new soft-primary soft-btn"}
          >
            {selected ? tr("Remove from booking") : tr("Select this table")}
          </button>
        )}
      </div>
    </div>
  </div>
);


const fieldClass = "sbf-input soft-inset";

const Label = ({ icon: Icon, children, required }) => (
  <span className="sbf-label">
    {Icon && <Icon className="h-3.5 w-3.5" />}
    {children}
    {required && <span className="text-red-500" aria-hidden="true">*</span>}
  </span>
);

const PHONE_RE = /^[+0-9 ()-]{8,20}$/;
/** Name and phone are required: we call the guest to confirm. */
const contactErrors = ({ name, phone }) => ({
  ...(name.trim() ? {} : { name: tr("Please enter your name") }),
  ...(!phone.trim() ? { phone: tr("Please enter a phone number") } : PHONE_RE.test(phone.trim()) ? {} : { phone: tr("Phone number looks invalid (8–20 digits)") }),
});

const FieldError = ({ children }) => (children ? <p className="mt-1.5 text-xs font-medium text-red-500">{children}</p> : null);

export default function Booking() {
  const contact = useContact();
  const { user, can } = useAuth();
  const unverified = user?.emailVerified === false;
  const [config, setConfig] = useState(null);
  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    date: "",
    time: "",
    guests: 2,
    note: "",
  });
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(null);
  const [selected, setSelected] = useState(() => {
    // /booking?table=VIP1 (private events page) opens with that room chosen
    const asked = new URLSearchParams(window.location.search).get("table");
    return new Set(tableData.some((t) => t.id === asked) || asked === "VIP_LOUNGE" ? [asked] : []);
  });
  const [booked, setBooked] = useState(() => new Set());
  const [loadingAvailability, setLoadingAvailability] = useState(false);
  const [preview, setPreview] = useState(null);
  const { images: tableImages } = useTableImages();

  useSeo({ title: tr("Reserve a table"), noindex: true });

  useEffect(() => {
    api("/bookings/config")
      .then((data) => {
        setConfig(data);
        setForm((f) => ({ ...f, date: f.date || data.today }));
      })
      .catch((e) => setError(e.message));
  }, []);

  // Tables already taken on the chosen day.
  useEffect(() => {
    if (!form.date) return undefined;
    let cancelled = false;
    setLoadingAvailability(true);
    api(`/bookings/availability?date=${form.date}`)
      .then((data) => {
        if (cancelled) return;
        const taken = new Set(data.booked);
        setBooked(taken);
        setSelected((prev) => new Set([...prev].filter((id) => !taken.has(id))));
      })
      .catch(() => !cancelled && setBooked(new Set()))
      .finally(() => !cancelled && setLoadingAvailability(false));
    return () => {
      cancelled = true;
    };
  }, [form.date, created]);

  const toggleTable = (id) => {
    if (booked.has(id)) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else if (next.size < (config?.rules.maxTablesPerBooking ?? 5)) next.add(id);
      return next;
    });
  };

  const slots = useMemo(() => slotsFor(config?.rules, config?.today, form.date), [config, form.date]);
  const time = slots.includes(form.time) ? form.time : "";
  // Every slot of the day (earlier ones today are shown greyed out on the dial).
  const daySlots = useMemo(() => slotsFor(config?.rules, null, form.date), [config, form.date]);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (fieldErrors[key]) setFieldErrors((errs) => ({ ...errs, [key]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    // Mark name/phone straight away, even if the time or table is still missing.
    const invalid = contactErrors(form);
    setFieldErrors(invalid);
    if (!time) return setError(tr("Please choose a time"));
    if (selected.size === 0) return setError(tr("Please choose a table on the floor plan"));
    if (Object.keys(invalid).length) {
      document.getElementById(invalid.name ? "booking-name" : "booking-phone")?.focus();
      return setError(tr("Please fill in your name and phone number"));
    }
    setError("");
    setBusy(true);
    try {
      const data = await api("/bookings", {
        method: "POST",
        body: { ...form, name: form.name.trim(), phone: form.phone.trim(), time, guests: Number(form.guests), tables: [...selected] },
      });
      setCreated(data.booking);
      track("booking_submitted", { guests: data.booking.guests, tables: data.booking.tables.length });
      window.scrollTo({ top: 0, behavior: "smooth" });
      setSelected(new Set());
      setPreview(null);
    } catch (err) {
      setError(err.message);
      const taken = err.details?.[0]?.tables;
      if (taken?.length) {
        setBooked((prev) => new Set([...prev, ...taken]));
        setSelected((prev) => new Set([...prev].filter((id) => !taken.includes(id))));
      }
    } finally {
      setBusy(false);
    }
  };

  if (!can("bookings:create")) {
    return (
      <PublicLayout>
        <div className="admin-soft sbk">
        <div className="sbk-empty soft-raised mx-auto max-w-lg">
          <h1 className="sbk-empty-title">{tr("Staff account")}</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            {tr("Staff and admin accounts manage reservations from the dashboard. Use a customer account to book a table.")}
          </p>
          <Link to="/admin/bookings" className="sbk-new soft-primary soft-btn">
            {tr("Open reservations")}
          </Link>
        </div>
        </div>
      </PublicLayout>
    );
  }

  if (created) {
    return (
      <PublicLayout>
        <div className="admin-soft sbk">
        <div className="sbk-empty soft-raised mx-auto max-w-lg">
          <span className="sbk-empty-icon soft-inset"><CheckCircle2 size={26} /></span>
          <p className="sbf-label !mb-0">{tr("Request received")}</p>
          <h1 className="text-2xl font-bold">{tr("Thank you,")} {created.name.split(" ").slice(-1)[0]}</h1>
          <p className="text-[13px] leading-relaxed soft-muted">
            {tr("Your reservation for")} <strong className="text-foreground">{created.guests} {tr("guests")}</strong> {tr("on")}{" "}
            <strong className="soft-ink">
              {formatBookingDate(created.date)} {tr("at")} {created.time}
            </strong>{" "}
            {tr("at::place")} <strong className="text-foreground">{created.tables.map(tableName).join(", ")}</strong> {tr("is pending. We will call")} {created.phone} {tr("to confirm.")}
          </p>
          <p className="sbk-code soft-inset">{created.code}</p>
          <div className="mt-2 flex flex-col sm:flex-row justify-center gap-3">
            <Link to="/my-bookings" className="sbk-new soft-primary soft-btn">
              {tr("My bookings")}
            </Link>
            <button
              onClick={() => {
                setCreated(null);
                setForm((f) => ({ ...f, time: "", note: "" }));
              }}
              className="sbk-btn soft-raised-sm soft-btn !h-11"
            >
              {tr("Book another")}
            </button>
          </div>
        </div>
        </div>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <div className="admin-soft sbk sbk-wide">
        <header className="sbk-head sbk-head-row soft-raised">
          <div className="sbk-hello">
            <span className="sbk-avatar"><CalendarCheck size={24} /></span>
            <span>
              <small>{tr("Reservations")}</small>
              <h1>{tr("Reserve a table")}</h1>
            </span>
          </div>
          <Link to="/my-bookings" className="sbk-btn soft-raised-sm soft-btn">
            <ListChecks size={15} /> {tr("My bookings")}
          </Link>
          <p className="sbk-sub">
            {tr("We confirm every request by phone. Parties over")} {config?.rules.maxGuests ?? 50} {tr("guests, please call")}{" "}
            <a href={contact.tel}>{contact.phone}</a>.
          </p>
        </header>

        {!config ? (
          error ? <ErrorText>{error}</ErrorText> : <Spinner />
        ) : (
          <>
          {unverified && <VerifyEmailNotice className="mt-3" />}
          <form onSubmit={submit} noValidate className="sbf soft-raised">
            {error && (
              <div className="md:col-span-2">
                <ErrorText>{error}</ErrorText>
              </div>
            )}

            <label className="sbf-half">
              <Label icon={CalendarDays}>{tr("Date")}</Label>
              <input
                type="date"
                required
                className={fieldClass}
                min={config.today}
                max={addDays(config.today, config.rules.maxDaysAhead)}
                value={form.date}
                onChange={set("date")}
              />
            </label>

            <label className="sbf-half">
              <Label icon={Users}>{tr("Guests")}</Label>
              <input
                type="number"
                required
                min={1}
                max={config.rules.maxGuests}
                className={fieldClass}
                value={form.guests}
                onChange={set(tr("guests"))}
              />
            </label>

            <div className="md:col-span-2">
              <Label icon={Clock} required>
                {tr("Time")}
              </Label>
              {slots.length === 0 ? (
                <p className="sbf-input soft-inset soft-muted">
                  {tr("No more times available on this day. Please pick another date.")}
                </p>
              ) : (
                <TimeDial value={time} slots={slots} allSlots={daySlots} onChange={(slot) => {
                    setForm((f) => ({ ...f, time: slot }));
                    setError("");
                  }}
                />
              )}
            </div>

            <div className="md:col-span-2">
              <div className="mb-2 flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
                <Label icon={MapPin}>{tr("Choose your table ·")} {formatBookingDate(form.date)}</Label>
                <div className="mb-1.5 flex flex-wrap items-center gap-3 text-[11.5px] soft-muted">
                  <span className="flex items-center gap-1.5">
                    <span className="h-3.5 w-3.5 rounded-full border-2 border-gold-400 bg-white" /> {tr("Available")}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-3.5 w-3.5 rounded-full bg-gradient-to-br from-gold-200 to-gold-600" /> {tr("Selected")}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-3.5 w-3.5 rounded-full bg-neutral-900" /> {tr("Booked")}
                  </span>
                </div>
              </div>

              <div className={`relative transition-opacity ${loadingAvailability ? "opacity-60" : ""}`}>
                <TableMap
                  tableData={tableData}
                  selectedTable={preview}
                  hoveredTable={null}
                  handleTableClick={(table) => setPreview(table)}
                  bookedIds={booked}
                  selectedIds={selected}
                  compact
                />
                {loadingAvailability && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                )}
              </div>

              {/* 2F lounge is not on the ground-floor plan */}
              <button
                type="button"
                onClick={() => setPreview(VIP_LOUNGE_TABLE)}
                className={`sbf-lounge soft-btn ${
                  booked.has("VIP_LOUNGE") ? "is-booked soft-inset" : selected.has("VIP_LOUNGE") ? "is-selected soft-inset" : "soft-raised-sm"
                }`}
              >
                <img
                  src={tableImages.VIP_LOUNGE}
                  alt=""
                  className={`h-12 w-16 rounded-lg object-cover ${booked.has("VIP_LOUNGE") ? "grayscale" : ""}`}
                />
                <span className="flex-1">
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    <Crown className="h-4 w-4 soft-accent" /> {tr("VIP Lounge · 2nd floor")}
                  </span>
                  <span className="text-xs soft-muted">
                    {tr("Whole private lounge, 20–30 guests ·")}{" "}
                    {booked.has("VIP_LOUNGE") ? tr("Booked") : selected.has("VIP_LOUNGE") ? tr("Selected") : tr("Available")}
                  </span>
                </span>
              </button>

              {preview && (
                <TablePreview
                  table={preview}
                  image={tableImages[preview.id] || "/tables/default.jpg"}
                  booked={booked.has(preview.id)}
                  selected={selected.has(preview.id)}
                  onToggle={() => toggleTable(preview.id)}
                  onClose={() => setPreview(null)}
                />
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-xs soft-muted">
                  {tr("Your tables (")}{selected.size}/{config.rules.maxTablesPerBooking}):
                </span>
                {selected.size === 0 ? (
                  <span className="text-xs italic soft-muted">{tr("tap a table on the plan")}</span>
                ) : (
                  BOOKABLE_TABLES.filter((t) => selected.has(t.id)).map((t) => (
                    <button
                      type="button"
                      key={t.id}
                      onClick={() => toggleTable(t.id)}
                      className="soft-primary soft-btn inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold"
                      aria-label={tr("Remove {name}", { name: tr(t.name) })}
                    >
                      {tr(t.name)} <X className="h-3 w-3" />
                    </button>
                  ))
                )}
              </div>
            </div>

            <label className="sbf-half">
              <Label icon={User} required>
                {tr("Name")}
              </Label>
              <input
                id="booking-name"
                required
                maxLength={80}
                autoComplete="name"
                placeholder={tr("Your full name")}
                aria-invalid={Boolean(fieldErrors.name)}
                className={cn(fieldClass, fieldErrors.name && "!border-red-500 focus:!ring-red-500/20")}
                value={form.name}
                onChange={set("name")}
              />
              <FieldError>{fieldErrors.name}</FieldError>
            </label>

            <label className="sbf-half">
              <Label icon={Phone} required>
                {tr("Phone")}
              </Label>
              <input
                id="booking-phone"
                type="tel"
                required
                inputMode="tel"
                autoComplete="tel"
                placeholder="090 123 4567"
                aria-invalid={Boolean(fieldErrors.phone)}
                className={cn(fieldClass, fieldErrors.phone && "!border-red-500 focus:!ring-red-500/20")}
                value={form.phone}
                onChange={set("phone")}
              />
              {fieldErrors.phone ? (
                <FieldError>{fieldErrors.phone}</FieldError>
              ) : (
                !user?.phone && <p className="mt-1 text-xs soft-muted">{tr("We call this number to confirm your table.")}</p>
              )}
            </label>

            <label className="md:col-span-2">
              <Label>{tr("Special requests (optional)")}</Label>
              <textarea
                rows={2}
                maxLength={1000}
                className={fieldClass}
                value={form.note}
                onChange={set("note")}
                placeholder={tr("Birthday, anniversary, allergies, high chair…")}
              />
            </label>

            <div className="md:col-span-2 flex flex-col-reverse sm:flex-row items-center justify-between gap-3">
              <p className="text-xs soft-muted">{tr("Signed in as")} {user.email}</p>
              <button
                type="submit"
                disabled={busy || unverified}
                title={unverified ? tr("Verify your email to book") : undefined}
                className="sbk-new soft-primary soft-btn w-full sm:w-auto min-w-[220px] disabled:opacity-60"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {unverified ? tr("Verify your email to book") : tr("Request reservation")}
              </button>
            </div>
          </form>
          </>
        )}
      </div>
    </PublicLayout>
  );
}
