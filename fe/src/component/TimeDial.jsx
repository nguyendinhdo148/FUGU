import { tr } from "@/lib/i18n";
import { useRef, useState } from "react";
import { Moon, Sun, Sunset } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Booking time picker drawn as a watch face.
 * The booking window (from the opening hours set in the admin) is usually under 12 h, so each slot has its own spot on the dial:
 * full hours are shown as 24 h numerals, half hours as small dots. Click a mark, drag the hand
 * (it snaps to the nearest free slot) or use the arrow keys. Quick chips sit beside the dial.
 */

const minutesOf = (slot) => {
  const [h, m] = slot.split(":").map(Number);
  return h * 60 + m;
};
/** Position on a 12-hour face, degrees clockwise from 12 o'clock. */
const faceAngle = (slot) => (minutesOf(slot) % 720) / 2;
const polar = (angle, r, c = 150) => {
  const rad = ((angle - 90) * Math.PI) / 180;
  return [c + r * Math.cos(rad), c + r * Math.sin(rad)];
};
const circularGap = (a, b) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

const PERIODS = [
  { key: "lunch", label: "Lunch", icon: Sun, test: (m) => m < 15 * 60 },
  { key: "afternoon", label: "Afternoon", icon: Sunset, test: (m) => m >= 15 * 60 && m < 18 * 60 },
  { key: "dinner", label: "Dinner", icon: Moon, test: (m) => m >= 18 * 60 },
];
const periodOf = (slot) => PERIODS.find((p) => p.test(minutesOf(slot)));

export const TimeDial = ({ value, slots, allSlots = slots, onChange }) => {
  const svgRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const free = new Set(slots);

  // Hands are rotated by the absolute time of day, so moving 19:00 → 21:30 sweeps the minute
  // hand round 2½ turns, like a real watch being wound.
  const total = value ? minutesOf(value) : 10 * 60 + 10; // resting pose 10:10
  const hourAngle = total / 2;
  const minuteAngle = total * 6;

  const pick = (slot) => slot && free.has(slot) && slot !== value && onChange(slot);

  const slotAtPointer = (e) => {
    const box = svgRef.current.getBoundingClientRect();
    const dx = e.clientX - (box.left + box.width / 2);
    const dy = e.clientY - (box.top + box.height / 2);
    const angle = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
    return slots.reduce(
      (best, s) => (!best || circularGap(faceAngle(s), angle) < circularGap(faceAngle(best), angle) ? s : best),
      null
    );
  };

  const onKey = (e) => {
    if (!slots.length) return;
    const i = slots.indexOf(value);
    if (e.key === "ArrowRight" || e.key === "ArrowUp") pick(slots[Math.min(slots.length - 1, i + 1)]);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") pick(slots[Math.max(0, i < 0 ? 0 : i - 1)]);
    else return;
    e.preventDefault();
  };

  const period = value ? periodOf(value) : null;
  const PeriodIcon = period?.icon;
  const ease = dragging ? "duration-150" : "duration-[900ms]";

  return (
    <div className="tdial-grid grid items-center gap-6 md:grid-cols-[minmax(0,300px)_1fr] md:gap-10">
      {/* Watch face */}
      <div className="tdial relative mx-auto w-full max-w-[300px]">
        <div className="absolute -inset-2 rounded-full bg-gradient-to-br from-gold-200/70 via-primary/40 to-gold-300/70 blur-[1px]" />
        <svg
          ref={svgRef}
          viewBox="0 0 300 300"
          role="slider"
          tabIndex={0}
          aria-label={tr("Reservation time")}
          aria-valuetext={value || tr("No time selected")}
          onKeyDown={onKey}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setDragging(true);
            pick(slotAtPointer(e));
          }}
          onPointerMove={(e) => dragging && pick(slotAtPointer(e))}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
          className={cn(
            "relative block w-full cursor-grab touch-none select-none rounded-full outline-none focus-visible:ring-4 focus-visible:ring-primary/40",
            dragging && "cursor-grabbing"
          )}
        >
          <defs>
            <radialGradient id="dial-face" cx="50%" cy="38%" r="70%">
              <stop offset="0%" stopColor="#2a241c" />
              <stop offset="70%" stopColor="#15110c" />
              <stop offset="100%" stopColor="#0b0907" />
            </radialGradient>
            <linearGradient id="dial-gold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f3dfae" />
              <stop offset="55%" stopColor="#c9a35a" />
              <stop offset="100%" stopColor="#8f6b2c" />
            </linearGradient>
          </defs>

          <circle cx="150" cy="150" r="148" fill="url(#dial-face)" />
          <circle cx="150" cy="150" r="141" fill="none" stroke="url(#dial-gold)" strokeOpacity="0.55" strokeWidth="1" />

          {/* minute ticks */}
          {Array.from({ length: 60 }, (_, i) => {
            const major = i % 5 === 0;
            const [x1, y1] = polar(i * 6, major ? 128 : 133);
            const [x2, y2] = polar(i * 6, 138);
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#e9d3a0" strokeOpacity={major ? 0.7 : 0.25} strokeWidth={major ? 1.6 : 0.8} />;
          })}

          {/* bookable marks: numerals on the hour, dots on the half hour */}
          {allSlots.map((slot) => {
            const angle = faceAngle(slot);
            const [x, y] = polar(angle, 106);
            const isFree = free.has(slot);
            const isOn = slot === value;
            const onHour = slot.endsWith(":00");
            return (
              <g key={slot} className={isFree ? "cursor-pointer" : "cursor-not-allowed"}>
                <title>{isFree ? slot : `${slot} · ${tr("unavailable")}`}</title>
                <circle cx={x} cy={y} r={onHour ? 15 : 8} fill={isOn ? "url(#dial-gold)" : "transparent"} className="transition-all duration-300" />
                {onHour ? (
                  <text
                    x={x}
                    y={y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize="15"
                    fontFamily="'Cormorant Garamond', Georgia, serif"
                    fontWeight="600"
                    fill={isOn ? "#15110c" : "#f1e2bd"}
                    fillOpacity={isFree ? 1 : 0.22}
                  >
                    {slot.slice(0, 2)}
                  </text>
                ) : (
                  <circle cx={x} cy={y} r={isOn ? 3.2 : 2.4} fill={isOn ? "#15110c" : "#d9bd7f"} fillOpacity={isFree ? 0.9 : 0.2} />
                )}
              </g>
            );
          })}

          {/* brand + period */}
          <text x="150" y="88" textAnchor="middle" fontSize="8" letterSpacing="3.5" fill="#d9bd7f" fillOpacity="0.8">
            MAXIM SAIGON
          </text>

          {/* hands */}
          <g style={{ transform: `rotate(${hourAngle}deg)`, transformOrigin: "150px 150px" }} className={cn("transition-transform ease-[cubic-bezier(0.22,1,0.36,1)]", ease)}>
            <path d="M150 158 L146.5 150 L150 92 L153.5 150 Z" fill="url(#dial-gold)" />
          </g>
          <g style={{ transform: `rotate(${minuteAngle}deg)`, transformOrigin: "150px 150px" }} className={cn("transition-transform ease-[cubic-bezier(0.22,1,0.36,1)]", ease)}>
            <path d="M150 164 L148 150 L150 52 L152 150 Z" fill="#f3dfae" />
            <circle cx="150" cy="60" r="3" fill="#c9a35a" />
          </g>
          <circle cx="150" cy="150" r="6" fill="url(#dial-gold)" />
          <circle cx="150" cy="150" r="2" fill="#15110c" />

          {/* digital readout */}
          <text
            x="150"
            y="200"
            textAnchor="middle"
            fontSize="26"
            fontFamily="'Cormorant Garamond', Georgia, serif"
            fontWeight="600"
            fill="#f6ead0"
            className="tabular-nums"
          >
            {value || "--:--"}
          </text>
          <text x="150" y="218" textAnchor="middle" fontSize="8" letterSpacing="3" fill="#d9bd7f" fillOpacity="0.85">
            {tr(period ? period.label : "Turn the hand").toUpperCase()}
          </text>
        </svg>
      </div>

      {/* Quick picks by period */}
      <div className="space-y-4">
        {value && PeriodIcon && (
          <p className="flex items-center gap-2 font-serif text-2xl text-foreground">
            <PeriodIcon className="h-5 w-5 text-primary" /> {tr(period.label)} {tr("at")} <span className="text-primary">{value}</span>
          </p>
        )}
        {!value && <p className="text-sm text-muted-foreground">{tr("Turn the hand on the dial, tap an hour, or choose below.")}</p>}
        {PERIODS.map((p) => {
          const items = allSlots.filter((s) => p.test(minutesOf(s)));
          if (!items.length) return null;
          const Icon = p.icon;
          return (
            <div key={p.key}>
              <p className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.25em] text-muted-foreground">
                <Icon className="h-3.5 w-3.5 text-primary/80" /> {tr(p.label)}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {items.map((s) => {
                  const isFree = free.has(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      disabled={!isFree}
                      onClick={() => pick(s)}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-xs tabular-nums transition",
                        s === value
                          ? "border-primary bg-gradient-to-br from-gold-200 to-primary text-onyx shadow-md"
                          : "border-border bg-background/60 hover:border-primary/60",
                        !isFree && "cursor-not-allowed opacity-35 line-through"
                      )}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
