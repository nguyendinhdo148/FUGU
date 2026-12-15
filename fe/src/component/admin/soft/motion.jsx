/* eslint-disable react-refresh/only-export-components */
// Motion of the soft admin (after the template's motion.js): page arrival, staggered cards,
// table rows sliding in, rolling numbers, chart drawing and button ripples.

const ease = "cubic-bezier(.2,.8,.2,1)";
export const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const play = (el, frames, options) => {
  const animation = el.animate(frames, { fill: "both", easing: ease, ...options });
  // Drop the fill once done so no transform is left behind (fixed modals inside stay fixed).
  animation.finished.then(() => animation.cancel()).catch(() => {});
  return animation;
};

/** Arrival of a page: the host fades up, then its top-level cards and table rows follow. */
export const mountPage = (host) => {
  if (!host || reducedMotion() || document.hidden || typeof host.animate !== "function") return;
  play(host, [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 240 });
  animateCards(host);
};

export const animateCards = (host) => {
  if (!host || reducedMotion() || typeof host.animate !== "function") return;
  const cards = [...host.querySelectorAll(".soft-card, .admin-card")].filter(
    (card) => !card.parentElement?.closest(".soft-card, .admin-card")
  );
  cards.forEach((card, i) =>
    play(card, [{ opacity: 0, transform: "translateY(13px) scale(.985)" }, { opacity: 1, transform: "none" }], {
      duration: 350,
      delay: Math.min(i, 7) * 34,
    })
  );
  [...host.querySelectorAll("tbody > tr")].slice(0, 12).forEach((row, i) =>
    play(row, [{ opacity: 0, transform: "translateX(6px)" }, { opacity: 1, transform: "none" }], {
      duration: 240,
      delay: 90 + Math.min(i, 7) * 22,
    })
  );
};

/** Ripple from the pointer on soft buttons, submenu items and menu actions. */
export const ripple = (event) => {
  if (reducedMotion() || event.button !== 0) return;
  const button = event.target.closest?.(".soft-btn, .sx-sub-item, .sx-account-action, .sx-search-option");
  if (!button || button.disabled || typeof button.animate !== "function") return;
  const rect = button.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height) * 1.8;
  const drop = document.createElement("span");
  drop.className = "soft-ripple";
  drop.setAttribute("aria-hidden", "true");
  Object.assign(drop.style, {
    width: `${size}px`,
    height: `${size}px`,
    left: `${event.clientX - rect.left - size / 2}px`,
    top: `${event.clientY - rect.top - size / 2}px`,
  });
  button.append(drop);
  drop
    .animate([{ transform: "scale(.08)", opacity: 0.6 }, { transform: "scale(1)", opacity: 0 }], { duration: 480, easing: ease })
    .finished.finally(() => drop.remove())
    .catch(() => {});
};

/**
 * A number whose digits roll into place like counter reels.
 * Re-rolls whenever `value` changes (keyed by the text).
 */
export const RollNumber = ({ value, delay = 80, className }) => {
  const text = String(value);
  let digitIndex = 0;
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" key={text}>
        {Array.from(text, (char, i) => {
          if (!/\d/.test(char)) return <span key={i}>{char}</span>;
          const steps = Number(char) || 10;
          const stagger = Math.min(digitIndex++, 7) * 16;
          return (
            <span key={i} className="soft-roll-digit">
              <span
                className="soft-roll-reel"
                style={{ "--roll-steps": steps, "--roll-delay": `${delay + stagger}ms`, "--roll-duration": `${560 - stagger}ms` }}
              >
                {char}
                <span className="soft-roll-trail">
                  {Array.from({ length: steps }, (_, d) => (
                    <span key={d}>{d}</span>
                  ))}
                </span>
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
};
