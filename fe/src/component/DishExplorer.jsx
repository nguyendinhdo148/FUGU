import { pick, tr } from "@/lib/i18n";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarCheck, ChevronLeft, ChevronRight, Clock, X } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import "@/css/admin-soft.css";
import "@/css/dish-explorer.css";
import { useText } from "@/component/hooks/useSiteData";
import { Rich } from "@/component/Rich";
import { cardImage } from "@/lib/blog";

// Right-sized Cloudinary copies: big originals decode slowly and make the turning table stutter.
const plateSrc = (url) => cardImage(url, 720);
const thumbSrc = (url) => cardImage(url, 160);

/*
 * Rotating-table dish explorer.
 * Animation ported from the La Table source (Desktop/nhahang/js/app.js):
 *  - choosing a dish turns the table 90° and brings its plate to the front;
 *  - clicking the plate flies it to the centre, spins it, and the plate grows into the detail panel;
 *  - closing plays the whole sequence backwards and the plate lands back on the table.
 * Dishes come from the admin (Món ăn); the section stays hidden until at least one exists.
 */

const formatPrice = (n) => new Intl.NumberFormat("vi-VN").format(n);
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const usePageSize = () => {
  const get = () => (window.innerWidth <= 600 ? 2 : 4);
  const [size, setSize] = useState(get);
  useEffect(() => {
    const onResize = () => setSize(get());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return size;
};

export const DishExplorer = () => {
  const [dishes, setDishes] = useState(null);
  const { can } = useAuth();

  useEffect(() => {
    api("/dishes")
      .then((d) => setDishes(d.dishes))
      .catch(() => setDishes([]));
  }, []);

  if (!dishes) return null;
  if (dishes.length === 0) return can("content:manage") ? <EmptyTable /> : null;
  return <DishTable dishes={dishes} />;
};

/* Shown only to admin/staff while no dish exists, so they can see where the table lives. */
const EmptyTable = () => (
  <div className="dx">
    <div className="dx-hero">
      <div className="dx-stage">
        <div className="dx-wheel">
          <div className="dx-surface" style={{ cursor: "default" }} />
        </div>
      </div>
      <div className="px-6 text-center">
        <p className="lux-eyebrow">{tr("Bàn xoay món ăn")}</p>
        <p className="mt-2 text-sm text-muted-foreground">
          {tr("Chưa có món nào nên khách chưa thấy phần này. Thêm món để bàn bắt đầu xoay.")}
        </p>
        <Link to="/admin/dishes" className="btn-lux mt-5 inline-flex">
          {tr("Thêm món đầu tiên")} <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  </div>
);

const DishTable = ({ dishes }) => {
  const text = useText();
  const pageSize = usePageSize();
  const pageCount = Math.ceil(dishes.length / pageSize);

  const [selected, setSelected] = useState(0);
  const [turn, setTurn] = useState(0);
  const [plates, setPlates] = useState(() => [0, 1, 2, 3].map((i) => plateSrc(dishes[i % dishes.length].image)));
  const [page, setPage] = useState({ index: 0, dir: null, key: 0 });
  const [changingKey, setChangingKey] = useState(0);
  const [isOpen, setIsOpen] = useState(false);

  const rootRef = useRef(null);
  const wheelRef = useRef(null);
  const plateRefs = useRef([]);
  const dialogRef = useRef(null);
  const flyerRef = useRef(null);
  const flyerImgRef = useRef(null);
  const solidRef = useRef(null);
  const panelRef = useRef(null);
  const scrollRef = useRef(null);
  const closeRef = useRef(null);

  // Mutable animation bookkeeping (kept outside React state on purpose, like the source).
  const anim = useRef({ state: "idle", run: 0, active: [], motion: null, returnFocus: null, overflow: "" });

  const dish = dishes[selected];
  const [name, category, description, time, ingredients] = ["name", "category", "description", "time", "ingredients"].map((f) => pick(dish, f));

  // Warm the cache with every plate image once, so turning to a new dish never waits on a download.
  useEffect(() => {
    const imgs = dishes.map((d) => {
      const img = new Image();
      img.decoding = "async";
      img.src = plateSrc(d.image);
      return img;
    });
    return () => imgs.forEach((img) => (img.src = ""));
  }, [dishes]);

  const currentPage = Math.min(page.index, pageCount - 1);

  // ---------- selection & paging ----------

  const selectDish = (index) => {
    if (anim.current.state !== "idle" || index === selected) return;
    const nextTurn = turn + 1;
    setPlates((list) => list.map((src, i) => (i === nextTurn % 4 ? plateSrc(dishes[index].image) : src)));
    setTurn(nextTurn);
    setSelected(index);
    setChangingKey((k) => k + 1);
  };

  const goToPage = (index, dir) => {
    if (anim.current.state !== "idle") return;
    const next = (index + pageCount) % pageCount;
    if (next === currentPage) return;
    setPage((p) => ({ index: next, dir: dir ?? (next > currentPage ? "next" : "prev"), key: p.key + 1 }));
  };

  // ---------- detail animation ----------

  const runAnimation = (el, keyframes, options) => {
    const a = el.animate(keyframes, { fill: "forwards", ...options });
    anim.current.active.push(a);
    return a.finished;
  };

  const resetDetails = useCallback(() => {
    const st = anim.current;
    if (st.state === "idle") return;
    st.run++;
    st.state = "idle";
    const wheel = wheelRef.current;
    const prevTransition = wheel.style.transition;
    wheel.style.transition = "none";
    setIsOpen(false);
    rootRef.current?.classList.remove("is-open");
    dialogRef.current?.classList.remove("returning");
    void wheel.offsetWidth;
    st.active.forEach((a) => a.cancel());
    st.active = [];
    st.motion = null;
    void wheel.offsetWidth;
    wheel.style.transition = prevTransition;
    document.body.style.overflow = st.overflow;
    plateRefs.current.forEach((img) => img?.classList.remove("lifted"));
    panelRef.current.hidden = true;
    panelRef.current.inert = false;
    panelRef.current.style.visibility = "";
    panelRef.current.classList.remove("forming");
    flyerRef.current.hidden = true;
    if (dialogRef.current.open) dialogRef.current.close();
    if (st.returnFocus?.isConnected) st.returnFocus.focus({ preventScroll: true });
  }, []);

  const openDetails = async () => {
    const st = anim.current;
    if (st.state !== "idle") return;
    st.state = "flying";
    const run = ++st.run;
    st.returnFocus = document.activeElement;
    st.motion = { width: window.innerWidth, height: window.innerHeight };
    wheelRef.current.getAnimations().forEach((a) => a.finish());

    const img = plateRefs.current[turn % 4];
    const rect = img.getBoundingClientRect();
    const resting = getComputedStyle(img);
    st.motion.homeScaleX = parseFloat(resting.width) / rect.width;
    st.motion.homeScaleY = parseFloat(resting.height) / rect.height;

    const flyer = flyerRef.current;
    const photo = flyerImgRef.current;
    const surface = solidRef.current;
    const panel = panelRef.current;
    photo.src = img.src;
    flyer.hidden = false;
    flyer.style.cssText = `left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px`;
    panel.hidden = true;
    panel.inert = true;
    panel.style.visibility = "";
    scrollRef.current.scrollTop = 0;
    panel.classList.remove("forming");

    st.overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current.showModal();
    dialogRef.current.focus({ preventScroll: true });
    img.classList.add("lifted");
    rootRef.current.classList.add("is-open");
    setIsOpen(true);

    try {
      if (!reducedMotion()) {
        const size = Math.min(340, window.innerWidth - 64, window.innerHeight * 0.46);
        const dx = window.innerWidth / 2 - (rect.left + rect.width / 2);
        const dy = window.innerHeight / 2 - (rect.top + rect.height / 2);
        const scale = size / rect.width;
        st.state = "spinning";
        await Promise.all([
          runAnimation(flyer, [{ transform: "translate(0,0) scale(1)" }, { transform: `translate(${dx}px,${dy}px) scale(${scale})` }], {
            duration: 580,
            easing: "cubic-bezier(.22,.7,.2,1)",
          }),
          runAnimation(photo, [{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }], { duration: 1000, easing: "linear" }),
          runAnimation(surface, [{ opacity: 0 }, { opacity: 1 }], { delay: 800, duration: 160, easing: "ease-out" }),
          runAnimation(photo, [{ opacity: 1 }, { opacity: 0 }], { delay: 800, duration: 200, easing: "ease-in-out" }),
        ]);
        if (run !== st.run) return;
        st.motion.flight = st.active.slice();

        // The plate's solid backing grows into the panel's exact box.
        st.state = "expanding";
        panel.classList.add("forming");
        panel.hidden = false;
        panel.style.visibility = "hidden";
        const bounds = panel.getBoundingClientRect();
        const corner = parseFloat(getComputedStyle(panel).borderTopLeftRadius);
        const offsetX = (bounds.left + bounds.width / 2 - window.innerWidth / 2) / scale;
        const offsetY = (bounds.top + bounds.height / 2 - window.innerHeight / 2) / scale;
        await runAnimation(
          surface,
          [
            {
              width: `${rect.width * 0.92}px`,
              height: `${rect.height * 0.92}px`,
              borderRadius: "50%",
              transform: "translate(-50%,-50%)",
              boxShadow: "0 0 0 #13211400",
            },
            {
              width: `${bounds.width / scale}px`,
              height: `${bounds.height / scale}px`,
              borderRadius: `${corner / scale}px`,
              transform: `translate(calc(-50% + ${offsetX}px),calc(-50% + ${offsetY}px))`,
              boxShadow: `0 ${30 / scale}px ${100 / scale}px #1321142a`,
            },
          ],
          { duration: 820, easing: "cubic-bezier(.4,0,.2,1)" }
        );
        if (run !== st.run) return;
        st.motion.surface = st.active[st.active.length - 1];
        panel.style.visibility = "";
        flyer.hidden = true;
        panel.classList.remove("forming");

        st.state = "revealing";
        const contentStart = st.active.length;
        await Promise.all(
          [...panel.children]
            .filter((el) => !el.hidden)
            .map((el) =>
              runAnimation(el, [{ opacity: 0, transform: "translateY(7px)" }, { opacity: 1, transform: "translateY(0)" }], {
                duration: 220,
                easing: "ease-out",
              })
            )
        );
        st.motion.content = st.active.slice(contentStart);
      }
      if (run !== st.run) return;
      flyer.hidden = true;
      panel.hidden = false;
      panel.inert = false;
      st.state = "open";
      closeRef.current?.focus({ preventScroll: true });
    } catch (error) {
      if (run === st.run) {
        console.error("Dish detail transition failed", error);
        resetDetails();
      }
    }
  };

  const closeDetails = async () => {
    const st = anim.current;
    if (st.state === "idle" || st.state.startsWith("closing") || st.state === "returning") return;
    const m = st.motion;
    if (st.state !== "open" || reducedMotion() || !m?.content || m.width !== window.innerWidth || m.height !== window.innerHeight) {
      resetDetails();
      return;
    }
    const run = ++st.run;
    const panel = panelRef.current;
    const flyer = flyerRef.current;
    panel.inert = true;
    dialogRef.current.focus({ preventScroll: true });
    const reverse = (list) =>
      Promise.all(
        list.map((a) => {
          a.reverse();
          return a.finished;
        })
      );
    try {
      st.state = "closing-content";
      await reverse(m.content);
      if (run !== st.run) return;
      st.state = "closing-surface";
      panel.hidden = true;
      flyer.hidden = false;
      await reverse([m.surface]);
      if (run !== st.run) return;

      st.state = "returning";
      dialogRef.current.classList.add("returning");
      const fades = m.flight.filter((a) => a.effect.getKeyframes().some((f) => f.opacity !== undefined));
      fades.forEach((a) => {
        a.currentTime = 1000;
      });
      // The table comes back down while the plate flies home.
      rootRef.current.classList.remove("is-open");
      const plateHome = runAnimation(
        flyer,
        [{ transform: getComputedStyle(flyer).transform }, { transform: `translate(0,0) scale(${m.homeScaleX},${m.homeScaleY})` }],
        { delay: 420, duration: 580, easing: "cubic-bezier(.4,0,.2,1)" }
      );
      await Promise.all([reverse(fades), plateHome]);
      if (run === st.run) resetDetails();
    } catch (error) {
      if (run === st.run) {
        console.error("Dish close transition failed", error);
        resetDetails();
      }
    }
  };

  // Esc / backdrop click / unmount.
  useEffect(() => {
    const dialog = dialogRef.current;
    const onCancel = (e) => {
      e.preventDefault();
      closeDetails();
    };
    dialog.addEventListener("cancel", onCancel);
    return () => dialog.removeEventListener("cancel", onCancel);
  });

  useEffect(() => () => resetDetails(), [resetDetails]);

  // Restart the summary reveal animation whenever the dish changes.
  const detailsRef = useRef(null);
  useLayoutEffect(() => {
    if (!changingKey || !detailsRef.current) return;
    const el = detailsRef.current;
    el.classList.remove("changing");
    void el.offsetWidth;
    el.classList.add("changing");
  }, [changingKey]);

  const pageDishes = useMemo(
    () => dishes.slice(currentPage * pageSize, (currentPage + 1) * pageSize),
    [dishes, currentPage, pageSize]
  );

  return (
    <div ref={rootRef} className="dx admin-soft reveal" style={{ "--dx-columns": pageSize }}>
      <div className="dx-hero soft-raised">
        <section
          className="dx-stage"
          role="button"
          tabIndex={0}
          aria-label={tr("Open details: {name}", { name })}
          aria-haspopup="dialog"
          onClick={(e) => e.target.closest(".dx-wheel") && openDetails()}
          onKeyDown={(e) => {
            if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              openDetails();
            }
          }}
        >
          <div ref={wheelRef} className="dx-wheel" style={{ "--dx-rotation": `${-turn * 90}deg` }}>
            <div className="dx-surface" />
            {plates.map((src, i) => (
              <div key={i} className="dx-plate" style={{ "--angle": `${i * 90}deg` }} aria-hidden="true">
                <img ref={(el) => (plateRefs.current[i] = el)} src={src} alt="" draggable={false} decoding="async" />
              </div>
            ))}
          </div>
        </section>

        <div className="dx-side" aria-hidden={isOpen}>
          <div className="dx-caption">
            <span className="lux-eyebrow !text-[10px]">{text("home.dish.eyebrow")}</span>
            <b>
              <Rich text={text("home.dish.title")} accent="i" />
            </b>
            <p>{text("home.dish.subtitle")}</p>
          </div>
          <div className="dx-hint">
            <button type="button" className="dx-explore" onClick={openDetails} aria-haspopup="dialog">
              <span>
                {tr("Explore")}
                <br />
                {tr("the dish")}
              </span>
              <span className="dx-arrow">
                <ArrowRight className="h-5 w-5" />
              </span>
            </button>
            <p>{tr("Tap the plate to see the dish.")}</p>
          </div>
        </div>

        <section ref={detailsRef} className="dx-details" aria-live="polite" aria-atomic="true">
          {category && <div className="dx-eyebrow">{category}</div>}
          <h3 className="dx-name">{name}</h3>
          {description && <p className="dx-description">{description}</p>}
          <div className="dx-meta">
            <span className="dx-price soft-inset">
              {formatPrice(dish.price)} <small>đ</small>
            </span>
            {time && (
              <span className="dx-prep soft-inset">
                <Clock className="h-3.5 w-3.5" /> {time}
              </span>
            )}
          </div>
          <p className="dx-taphint">{tr("Tap the plate for details")}</p>
          {ingredients?.length > 0 && (
            <div className="dx-tags">
              {ingredients.slice(0, 4).map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
          )}
        </section>

      {dishes.length > 1 && (
        <section className="dx-menu" aria-label={tr("Choose a dish")}>
          <div className="dx-menu-heading">
            <h3>
              {tr("Tonight, what would you")} <b>{tr("like to taste?")}</b>
            </h3>
            {pageCount > 1 && (
              <span className="dx-counter" aria-live="polite">
                {String(currentPage + 1).padStart(2, "0")} / {String(pageCount).padStart(2, "0")}
              </span>
            )}
          </div>
          <div className="dx-carousel">
            <button
              type="button"
              className="dx-arrow-btn soft-raised-sm soft-btn"
              aria-label={tr("Previous dishes")}
              onClick={() => goToPage(currentPage - 1, "prev")}
              disabled={pageCount < 2}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="dx-track-viewport">
              <div key={page.key} className={`dx-track ${page.dir ? `slide-${page.dir}` : ""}`}>
                {pageDishes.map((d, i) => {
                  const index = currentPage * pageSize + i;
                  return (
                    <button
                      key={d.id ?? index}
                      type="button"
                      className={`dx-card soft-btn ${index === selected ? "soft-inset" : "soft-raised-sm"}`}
                      aria-pressed={index === selected}
                      aria-label={`${pick(d, "name")}, ${formatPrice(d.price)} ${tr("đồng")}`}
                      onClick={() => selectDish(index)}
                    >
                      <img src={thumbSrc(d.image)} alt="" draggable={false} loading="lazy" decoding="async" />
                      <span>
                        <strong>{pick(d, "name")}</strong>
                        <span className="dx-card-price">{formatPrice(d.price)} đ</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            <button
              type="button"
              className="dx-arrow-btn soft-raised-sm soft-btn"
              aria-label={tr("Next dishes")}
              onClick={() => goToPage(currentPage + 1, "next")}
              disabled={pageCount < 2}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          {pageCount > 1 && (
            <div className="dx-pager">
              {Array.from({ length: pageCount }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  className={i === currentPage ? "active" : ""}
                  aria-label={tr("Dish page {n}", { n: i + 1 })}
                  aria-current={i === currentPage ? "page" : undefined}
                  onClick={() => goToPage(i)}
                />
              ))}
            </div>
          )}
        </section>
      )}
      </div>

      {/* Detail dialog (plate flight + panel) */}
      <dialog
        ref={dialogRef}
        className="dx-dialog"
        aria-label={name}
        tabIndex={-1}
        onClick={(e) => e.target === dialogRef.current && anim.current.state === "open" && closeDetails()}
      >
        <div className="dx-flight" aria-hidden="true">
          <div ref={flyerRef} className="dx-flyer" hidden>
            <img ref={flyerImgRef} alt="" />
            <span ref={solidRef} className="dx-solid" />
          </div>
        </div>

        <article ref={panelRef} className="dx-panel admin-soft" hidden>
          <button ref={closeRef} type="button" className="dx-close soft-raised-sm soft-btn" aria-label={tr("Close dish details")} onClick={closeDetails}>
            <X className="h-4 w-4" />
          </button>
          <div ref={scrollRef} className="dx-panel-scroll">
            {category && <div className="dx-panel-kicker">{category}</div>}
            <h2>{name}</h2>
            {description && <p className="dx-panel-copy">{description}</p>}

            {ingredients?.length > 0 && (
              <section className="dx-section">
                <h3>{tr("Signature ingredients")}</h3>
                <ul className="dx-ingredients">
                  {ingredients.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </section>
            )}

            <div className="dx-facts">
              <div>
                <small>{tr("Preparation")}</small>
                <strong>{time || tr("Made to order")}</strong>
              </div>
              <div>
                <small>{tr("Portion")}</small>
                <strong>{tr("1 guest")}</strong>
              </div>
            </div>

            <div className="dx-bottom">
              <div className="dx-bottom-price">
                <small>{tr("Price / portion")}</small>
                <strong>
                  {formatPrice(dish.price)} <span className="text-sm font-sans font-medium">đ</span>
                </strong>
              </div>
              <Link to="/booking" className="dx-book soft-primary soft-btn" onClick={resetDetails}>
                <CalendarCheck className="h-4 w-4" /> {tr("Reserve a table")}
              </Link>
            </div>
          </div>
        </article>
      </dialog>
    </div>
  );
};
