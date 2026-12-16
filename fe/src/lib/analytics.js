/**
 * Conversion events for Google Tag Manager (window.dataLayer). In GTM, add a "Custom Event" trigger
 * with the same name: booking_submitted, phone_click, whatsapp_click, menu_open.
 * Never pass personal details (name, phone, email) here.
 */
export const track = (event, params = {}) => {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...params });
};

/** Every phone and WhatsApp link of the public site, wherever it is. */
export const trackContactClicks = () =>
  document.addEventListener("click", (e) => {
    const href = e.target.closest?.("a[href]")?.getAttribute("href") || "";
    if (window.location.pathname.startsWith("/admin")) return;
    if (href.startsWith("tel:")) track("phone_click", { page_path: window.location.pathname });
    else if (href.includes("wa.me/")) track("whatsapp_click", { page_path: window.location.pathname });
  }, true);
