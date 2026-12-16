import { tr } from "@/lib/i18n";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, ImagePlus, Pause, Play, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useMedia, useText } from "@/component/hooks/useSiteData";
import { Rich } from "@/component/Rich";
import { SectionHeading } from "./SectionHeading";
import "@/css/admin-soft.css";
import "@/css/moments.css";

/**
 * "Moments" – photos of guests and of the restaurant on a curved 3D wall, seen through a glass
 * frame in the middle. Only photos posted by admin/staff in Admin → Khoảnh khắc (media section
 * "moments") are shown; without any, guests do not see the section.
 */

const MIN_CARDS = 20; // photos repeat until the wall is full
const IMAGES_PER_SECOND = 0.3;
const FOLLOW_SPEED = 8;

const NONE = [];

const sized = (url, transform) =>
  url.includes("res.cloudinary.com") ? url.replace("/upload/", `/upload/${transform}/`) : url;
const wallImage = (url) => sized(url, "f_auto,q_auto,c_fill,g_auto,w_660,h_900");
const fullImage = (url) => sized(url, "f_auto,q_auto,c_limit,w_1400");
const quickImage = (url) => sized(url, "f_auto,q_auto:low,c_limit,w_480"); // same shape, tiny: shown first

/** Loads a photo in the background (cached by the browser for later). */
const preload = (url) => {
  const img = new Image();
  img.decoding = "async";
  img.src = url;
  return img;
};

const mod = (n, m) => ((n % m) + m) % m;

/* ---------- Full-size viewer ---------- */

/**
 * One <img> for the whole viewer (never re-created, so switching does not flash): the previous photo
 * stays until the next is ready. A sharp copy that is already cached (neighbours are preloaded) swaps
 * in directly; otherwise a tiny copy of the same shape shows first.
 */
const ViewerImage = ({ item }) => {
  const [shown, setShown] = useState(() => ({ src: quickImage(item.url), sharp: false }));
  useEffect(() => {
    let live = true;
    let sharpReady = false;
    const full = preload(fullImage(item.url));
    full
      .decode()
      .then(() => {
        sharpReady = true;
        if (live) setShown({ src: full.src, sharp: true });
      })
      .catch(() => {});
    // Still loading after a moment: show the tiny copy meanwhile.
    const timer = setTimeout(() => {
      const quick = preload(quickImage(item.url));
      quick
        .decode()
        .then(() => live && !sharpReady && setShown({ src: quick.src, sharp: false }))
        .catch(() => {});
    }, 150);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [item.url]);

  // Size the photo to fit the stage from its shape, so the small and sharp copies fill the same box.
  const stageRef = useRef(null);
  const [box, setBox] = useState(null);
  const [ratio, setRatio] = useState(0.75);
  useEffect(() => {
    const stage = stageRef.current;
    const measure = new ResizeObserver(() => setBox({ w: stage.clientWidth, h: stage.clientHeight }));
    measure.observe(stage);
    return () => measure.disconnect();
  }, []);
  const size = box && (box.w / box.h > ratio ? { width: box.h * ratio, height: box.h } : { width: box.w, height: box.w / ratio });

  return (
    <div ref={stageRef} className="smo-stage">
      {size && (
        <img
          src={shown.src}
          alt={item.alt || tr("A moment at Maxim Saigon")}
          style={size}
          onClick={(e) => e.stopPropagation()}
          onLoad={(e) => e.currentTarget.naturalHeight && setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)}
          className={`smo-view-img ${shown.sharp ? "is-sharp" : ""}`}
        />
      )}
    </div>
  );
};

/* Thumbnail strip: on opening, thumbnails fly in from the left and right edges, one after another
   (same timing as the template "The Window"). */
const THUMB_MS = 240;
const THUMB_STAGGER_MS = 255;
const THUMB_EDGE_PX = 16;

const Thumbs = ({ items, index, onIndex }) => {
  const stripRef = useRef(null);
  const animations = useRef(new Set());
  const stop = () => {
    animations.current.forEach((a) => a.cancel());
    animations.current.clear();
  };

  // Entrance, once per opening.
  useEffect(() => {
    const strip = stripRef.current;
    const buttons = [...strip.children];
    buttons[index]?.scrollIntoView({ block: "nearest", inline: "center", behavior: "instant" });
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const bounds = strip.getBoundingClientRect();
    const left = Math.max(0, bounds.left);
    const right = Math.min(window.innerWidth, bounds.right);
    const middle = (left + right) / 2;
    const streams = [[], []];
    for (const button of buttons) {
      const r = button.getBoundingClientRect();
      if (r.right <= left || r.left >= right) continue;
      const centre = r.left + r.width / 2;
      const fromLeft = centre < middle;
      streams[fromLeft ? 0 : 1].push({
        button,
        centre,
        travel: fromLeft ? left - r.right - THUMB_EDGE_PX : right - r.left + THUMB_EDGE_PX,
      });
    }
    streams[0].sort((a, b) => b.centre - a.centre); // nearest the middle arrives first
    streams[1].sort((a, b) => a.centre - b.centre);
    const set = animations.current;
    streams.forEach((stream) =>
      stream.forEach(({ button, travel }, rank) => {
        const a = button.animate(
          [
            { transform: `translateX(${travel}px)`, opacity: 0 },
            { transform: "translateX(0px)", opacity: button.getAttribute("aria-pressed") === "true" ? 1 : 0.55 },
          ],
          { duration: THUMB_MS, delay: rank * THUMB_STAGGER_MS, easing: "cubic-bezier(.25,.46,.45,.94)", fill: "backwards" }
        );
        set.add(a);
        a.onfinish = () => set.delete(a);
      })
    );
    return () => {
      set.forEach((a) => a.cancel());
      set.clear();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- only when the viewer opens

  // Keep the current photo's thumbnail in view.
  useEffect(() => {
    stripRef.current.children[index]?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [index]);

  return (
    <div ref={stripRef} className="smo-thumbs" onClick={(e) => e.stopPropagation()} onPointerDown={stop} onWheel={stop}>
      {items.map((it, i) => (
        <button
          key={it.id ?? i}
          type="button"
          aria-label={tr("Photo {n}", { n: i + 1 })}
          aria-pressed={i === index}
          onClick={() => {
            stop();
            onIndex(i);
          }}
          className="smo-thumb"
        >
          <img src={wallImage(it.url)} alt="" draggable={false} />
        </button>
      ))}
    </div>
  );
};

const Viewer = ({ items, index, onIndex, onClose }) => {
  const item = items[index];
  useEffect(() => {
    if (items.length < 2) return;
    preload(fullImage(items[mod(index + 1, items.length)].url));
    preload(fullImage(items[mod(index - 1, items.length)].url));
  }, [index, items]);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") onIndex(mod(index - 1, items.length));
      if (e.key === "ArrowRight") onIndex(mod(index + 1, items.length));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, items.length, onClose, onIndex]);
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.body.classList.add("snav-open"); // hides the floating chat / theme buttons
    return () => {
      document.body.style.overflow = previous;
      document.body.classList.remove("snav-open");
    };
  }, []);

  const many = items.length > 1;
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={tr("Photo")} onClick={onClose} className="admin-soft smo-view">
      <ViewerImage item={item} />
      {many && <Thumbs items={items} index={index} onIndex={onIndex} />}
      <div className="smo-bar soft-raised" onClick={(e) => e.stopPropagation()}>
        {many && (
          <button type="button" aria-label={tr("Previous photo")} onClick={() => onIndex(mod(index - 1, items.length))} className="smo-btn soft-raised-sm soft-btn">
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
        <span className="smo-count soft-inset">
          {String(index + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
        </span>
        {many && (
          <button type="button" aria-label={tr("Next photo")} onClick={() => onIndex(mod(index + 1, items.length))} className="smo-btn soft-raised-sm soft-btn">
            <ChevronRight className="h-4 w-4" />
          </button>
        )}
        <button type="button" autoFocus aria-label={tr("Close")} onClick={onClose} className="smo-btn soft-raised-sm soft-btn">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>,
    document.body
  );
};

/* ---------- 3D wall ---------- */

const Wall = ({ items }) => {
  const stageRef = useRef(null);
  const lensRef = useRef(null);
  // Motion lives outside React state: it changes every frame.
  const motion = useRef({ position: 0, target: 0, drag: null, draggedAt: -1000, hover: false, paused: false });
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [viewing, setViewing] = useState(null);

  const cards = useMemo(() => {
    const copies = Math.ceil(MIN_CARDS / items.length);
    return Array.from({ length: copies * items.length }, (_, i) => items[i % items.length]);
  }, [items]);

  useEffect(() => {
    motion.current.paused = !playing || viewing !== null;
  }, [playing, viewing]);

  useEffect(() => {
    const stage = stageRef.current;
    const lens = lensRef.current;
    const cardEls = [...stage.querySelectorAll(".moment-card")];
    const slideEls = [...lens.querySelectorAll(".moment-slide")];
    const n = cardEls.length;
    const m = motion.current;
    let width = 0;
    let shown = -1;
    let raf = 0;
    let last = 0;

    const draw = () => {
      const w = width;
      const fit = w / 1440;
      const mobile = w <= 700;
      const lensWidth = mobile ? Math.min(230, w * 0.5) : Math.min(320, Math.max(220, w * 0.2));
      const lensHeight = (lensWidth * 300) / 220;
      lens.style.width = `${lensWidth}px`;
      lens.style.height = `${lensHeight}px`;

      // Inside of a cylinder: photos far from the centre come towards the viewer.
      const radius = 650 * fit;
      const perspective = 900 * fit;
      const recess = 260 * fit;
      const wallScale = mobile ? 0.87 * (lensHeight / 1.2 / 390) : 0.74 * Math.min(1.2, Math.max(0.6, fit));
      stage.style.perspective = `${perspective}px`;

      for (let i = 0; i < n; i++) {
        const d = mod(i - m.position + n / 2, n) - n / 2;
        const a = Math.abs(d);
        const theta = mobile ? Math.sign(d) * Math.min(a * 0.14, 1.26) : d * 0.17;
        const visible = a < (mobile ? 9 : 9.2) && Math.abs(theta) < 1.5;
        const card = cardEls[i];
        card.style.visibility = visible ? "visible" : "hidden";
        if (visible) {
          const x = radius * Math.sin(theta);
          const z = radius * (1 - Math.cos(theta)) - recess;
          const projected = (x * perspective) / (perspective - z);
          const edge = Math.min(1, Math.abs(projected) / (w * 0.5));
          const scale = wallScale * (1 + (mobile ? 0.65 : 0.9) * edge ** 3);
          const angle = (-theta * 180) / Math.PI;
          card.style.transform = `translate(-50%,-50%) translateX(${x}px) translateZ(${z}px) rotateY(${angle}deg) scale(${scale})`;
          card.style.zIndex = String(Math.round(a * 100));
        }
        const slide = slideEls[i];
        slide.style.visibility = a < 1.1 ? "visible" : "hidden";
        slide.style.transform = `translateX(${d * 100}%)`;
      }

      const index = mod(Math.round(m.position), n);
      if (index !== shown) {
        shown = index;
        setActive(index);
      }
    };

    const frame = (time) => {
      const dt = Math.min((time - last) / 1000 || 0, 0.05);
      last = time;
      const before = m.position;
      if (!m.drag && !m.hover && !m.paused) m.target += dt * IMAGES_PER_SECOND;
      m.position += (m.target - m.position) * Math.min(1, dt * FOLLOW_SPEED);
      if (Math.abs(m.target - m.position) < 0.0005) m.position = m.target;
      if (before !== m.position) draw();
      raf = requestAnimationFrame(frame);
    };

    const resize = new ResizeObserver(() => {
      width = stage.clientWidth;
      draw();
    });
    resize.observe(stage);
    width = stage.clientWidth;
    draw(); // do not wait for the observer: the wall is invisible until drawn

    // Only animate while the section is on screen.
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      last = 0;
      if (entry.isIntersecting) raf = requestAnimationFrame(frame);
    });
    seen.observe(stage);

    // Window listeners (not pointer capture) so a plain click still reaches the card underneath.
    const onMove = (e) => {
      if (!m.drag) return;
      const dx = e.clientX - m.drag.x;
      if (!m.drag.moved && Math.abs(dx) <= 6) return;
      m.drag.moved = true;
      m.target = m.drag.start - dx / (width < 700 ? 45 : 90);
    };
    const onUp = (e) => {
      if (!m.drag) return;
      if (m.drag.moved) {
        m.target = Math.round(m.target);
        m.draggedAt = e.timeStamp;
      }
      m.drag = null;
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      seen.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [cards]);

  const step = (dir) => {
    motion.current.target = Math.round(motion.current.target) + dir;
    setPlaying(false);
  };
  /** The click that ends a drag must not also select or open a photo. */
  const justDragged = (e) => e.timeStamp - motion.current.draggedAt < 150;
  const centre = (e, i) => {
    if (justDragged(e)) return;
    const m = motion.current;
    const n = cards.length;
    m.target = Math.round(m.position + (mod(i - m.position + n / 2, n) - n / 2));
    setPlaying(false);
  };

  const number = (active % items.length) + 1;
  /** Start loading the photo the lens shows before it is opened. */
  const warm = (i) => {
    preload(quickImage(items[i].url));
    preload(fullImage(items[i].url));
  };

  return (
    <>
      <div
        ref={stageRef}
        role="region"
        aria-roledescription="carousel"
        aria-label={tr("Moments at Maxim Saigon")}
        tabIndex={0}
        className="moments-stage"
        onPointerDown={(e) => {
          if (e.button === 0) motion.current.drag = { x: e.clientX, start: motion.current.target, moved: false };
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") step(-1);
          if (e.key === "ArrowRight") step(1);
        }}
      >
        {cards.map((item, i) => (
          <button key={i} type="button" tabIndex={-1} aria-hidden="true" className="moment-card" onClick={(e) => centre(e, i)}>
            <img src={wallImage(item.url)} alt="" draggable={false} loading="lazy" decoding="async" />
          </button>
        ))}
        <button
          ref={lensRef}
          type="button"
          className="moment-lens"
          aria-label={tr("View photo {n}", { n: number })}
          onClick={(e) => !justDragged(e) && setViewing(active % items.length)}
          onPointerDown={() => warm(active % items.length)}
          onPointerEnter={(e) => {
            if (e.pointerType === "touch") return;
            warm(active % items.length);
            const m = motion.current;
            m.hover = true;
            if (!m.drag) m.target = Math.round(m.target); // settle on a whole photo
          }}
          onPointerLeave={() => {
            motion.current.hover = false;
          }}
        >
          {cards.map((item, i) => (
            <img key={i} src={wallImage(item.url)} alt="" draggable={false} loading="lazy" decoding="async" className="moment-slide" />
          ))}
        </button>
      </div>

      <div className="admin-soft smo-controls">
        <div className="smo-bar soft-raised">
          <button type="button" aria-label={tr("Previous moment")} onClick={() => step(-1)} className="smo-btn soft-raised-sm soft-btn">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="smo-count soft-inset" aria-live="polite">
            {String(number).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
          </span>
          <button type="button" aria-label={tr("Next moment")} onClick={() => step(1)} className="smo-btn soft-raised-sm soft-btn">
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label={playing ? tr("Pause") : tr("Play")}
            onClick={() => setPlaying((v) => !v)}
            className={`smo-btn soft-btn ${playing ? "soft-raised-sm" : "soft-primary"}`}
          >
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {viewing !== null && <Viewer items={items} index={viewing} onIndex={setViewing} onClose={() => setViewing(null)} />}
    </>
  );
};

/* ---------- Section ---------- */

export const Moments = () => {
  const text = useText();
  const { can } = useAuth();
  const items = useMedia("moments", NONE);
  const canPost = can("media:manage");
  if (!items.length && !canPost) return null;

  return (
    <section id="moments" aria-label={tr("Moments at Maxim Saigon")} className="relative scroll-mt-24 overflow-hidden py-6 md:py-8">
      <SectionHeading
        eyebrow={text("home.moments.eyebrow")}
        title={
          <>
            <Rich text={text("home.moments.title")} />
            {canPost && (
              <Link to="/admin/moments" title={tr("Thêm khoảnh khắc")} aria-label={tr("Thêm khoảnh khắc")} className="smo-add">
                <ImagePlus className="h-4 w-4" />
              </Link>
            )}
          </>
        }
        titleClassName="text-3xl md:text-5xl"
        className="mb-2 px-4 md:mb-4"
      />
      {items.length ? (
        <Wall key={`${items.length}-${items[0].id}`} items={items} />
      ) : (
        <p className="mt-8 px-4 text-center text-sm text-muted-foreground">{tr("Chưa có khoảnh khắc nào. Khách chưa thấy mục này cho đến khi bạn đăng ảnh đầu tiên.")}</p>
      )}
    </section>
  );
};
