/* Maxim Saigon – sign-in / sign-up against /api/auth.
 * The sleigh popup stays up while the request runs (at least `feedback.loadingMs`);
 * success redirects, a failure opens the Santa-hat popup with a friendly message. */
(() => {
  'use strict';

  const loading = document.getElementById('auth-loading-dialog');
  const error = document.getElementById('auth-error-dialog');
  const retry = document.getElementById('auth-error-retry');
  const close = document.getElementById('auth-error-close');
  const errorTitle = document.getElementById('auth-error-title');
  const errorText = document.getElementById('auth-error-description');
  const loadingTitle = document.getElementById('auth-loading-title');
  const settings = window.OKLOGIN_SETTINGS.feedback;
  let pendingForm = null;

  // Only same-site paths are accepted as a return address.
  const requested = new URLSearchParams(location.search).get('next');
  const next = requested && /^\/(?!\/|auth)/.test(requested) ? requested : null;
  const destinationFor = user =>
    next || (user?.permissions?.includes('dashboard:view') ? '/admin' : '/my-bookings');

  if (next === '/booking') {
    document.getElementById('login-subtitle').textContent = 'Vui lòng đăng nhập để đặt bàn.';
  }

  // Inside the main site (iframe popup): talk to the parent window instead of navigating.
  const embedded = window.parent !== window;
  const tell = (type, extra = {}) => window.parent.postMessage({ source: 'maxim-auth', type, ...extra }, location.origin);
  window.maximAuthClose = () => (embedded ? tell('close') : location.assign('/'));
  // Main-site navigation from the frame menu: the popup closes and the main site goes there.
  window.maximAuthGo = to => (embedded ? tell('navigate', { to }) : location.assign(to));

  if (embedded) {
    // Desktop: clip the full-page Christmas scene to the frame, so only the frame shows over the main site.
    const scene = document.querySelector('.page-winter-scene');
    const frame = document.getElementById('auth-layout');
    const desktop = matchMedia('(min-width: 851px)');
    const clipScene = () => {
      const r = frame.getBoundingClientRect();
      const radius = desktop.matches ? parseFloat(getComputedStyle(frame).borderTopLeftRadius) || 0 : 26;
      const zoom = r.width / (frame.offsetWidth || r.width) || 1;
      const clip = `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round ${radius * zoom}px)`;
      if (desktop.matches) {
        scene.style.clipPath = clip;
        document.body.style.removeProperty('--embed-clip');
      } else {
        // Mobile: the full sign-in page as designed (the template clips its own scene).
        scene.style.clipPath = '';
        document.body.style.removeProperty('--embed-clip');
      }
    };
    new ResizeObserver(clipScene).observe(frame);
    addEventListener('resize', clipScene);
    addEventListener('scroll', clipScene, { passive: true });
    desktop.addEventListener('change', clipScene);
    clipScene();

    // The close button sits beside the frame on desktop and in the red header (next to MENU) on mobile.
    const closeButton = document.getElementById('embed-close');
    const shell = document.querySelector('.auth-shell');
    const header = document.querySelector('.banner > .hotel-brand');
    const placeClose = () => {
      if (desktop.matches) { if (closeButton.parentElement !== shell) shell.prepend(closeButton); }
      else if (closeButton.parentElement !== header) header.append(closeButton);
    };
    desktop.addEventListener('change', placeClose);
    placeClose();
    closeButton.addEventListener('click', () => tell('close'));
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !document.querySelector('dialog[open]')) tell('close');
    });
    // Clicking the empty space around the frame closes the popup (desktop, where only the frame shows).
    document.addEventListener('click', event => {
      if (matchMedia('(min-width: 851px)').matches && !event.target.closest('.auth-layout, .embed-close, dialog')) tell('close');
    });
  } else {
    // Standalone page: already signed in → no need to stay here.
    fetch('/api/auth/me', { credentials: 'include' })
      .then(res => (res.ok ? res.json() : null))
      .then(data => { if (data?.user) location.replace(destinationFor(data.user)); })
      .catch(() => {});
  }

  const friendly = (status, message) => {
    if (status === 0) return 'Không kết nối được máy chủ. Vui lòng thử lại sau ít phút.';
    if (status === 401) return settings.errorMessage;
    if (status === 403) return 'Tài khoản này đã bị khoá. Vui lòng liên hệ nhà hàng.';
    if (status === 409) return 'Email này đã có tài khoản. Bạn hãy đăng nhập.';
    if (status === 429) return 'Bạn thử quá nhiều lần. Vui lòng đợi vài phút rồi thử lại.';
    return message || 'Đã có lỗi xảy ra, vui lòng thử lại.';
  };

  async function request(form) {
    const data = Object.fromEntries(new FormData(form));
    const registering = form.id === 'register-form';
    const body = registering
      ? { name: data.name.trim(), email: data.email.trim(), phone: data.phone.trim(), password: data.password }
      : { email: data.email.trim(), password: data.password };
    let res;
    try {
      res = await fetch(`/api/auth/${registering ? 'register' : 'login'}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
    } catch {
      throw { status: 0 };
    }
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw { status: res.status, message: json.message };
    return json.user;
  }

  loading.querySelector('.auth-sleigh-sprite img')?.decode?.().catch(() => {});

  window.showAuthFeedback = async (form, customRequest) => {
    if (pendingForm || loading.open || error.open) return;
    pendingForm = form;
    const registering = form.id === 'register-form';
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    form.setAttribute('aria-busy', 'true');
    loadingTitle.textContent = registering ? 'Đang tạo tài khoản…' : 'Đang đăng nhập…';
    window.popupMotion.show(loading);

    const minimum = new Promise(resolve => setTimeout(resolve, settings.loadingMs));
    let user = null, failure = null;
    try { user = await (customRequest ? customRequest() : request(form)); } catch (e) { failure = e; }
    await minimum;

    if (!failure) {
      if (embedded) {
        tell('success', { user, next });
        return;
      }
      loadingTitle.textContent = 'Thành công! Đang chuyển trang…';
      location.replace(destinationFor(user));
      return;
    }

    if (!await window.popupMotion.hide(loading)) return;
    submit.disabled = false;
    form.removeAttribute('aria-busy');
    errorTitle.textContent = registering ? 'Chưa thể đăng ký' : 'Chưa thể đăng nhập';
    errorText.textContent = friendly(failure.status, failure.message);
    window.popupMotion.show(error);
    retry.focus({ preventScroll: true });
  };

  // ---------- Sign in with Google (Google Identity Services) ----------
  const googleBox = document.getElementById('google-signin');
  const postGoogle = async credential => {
    let res;
    try {
      res = await fetch('/api/auth/google', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ credential })
      });
    } catch { throw { status: 0 }; }
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw { status: res.status === 401 ? 400 : res.status, message: json.message };
    return json.user;
  };
  fetch('/api/auth/google/config')
    .then(res => (res.ok ? res.json() : {}))
    .then(({ clientId }) => {
      if (!clientId || !googleBox) return;
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.onload = () => {
        const loginForm = document.getElementById('login-form');
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: ({ credential }) => window.showAuthFeedback(loginForm, () => postGoogle(credential)),
          ux_mode: 'popup',
          use_fedcm_for_button: true,
        });
        const target = googleBox.querySelector('.google-button');
        window.google.accounts.id.renderButton(target, {
          theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', locale: 'vi',
          width: Math.min(400, Math.max(220, Math.round(target.getBoundingClientRect().width || 320)))
        });
        googleBox.hidden = false;
      };
      document.head.append(script);
    })
    .catch(() => {});

  loading.addEventListener('cancel', event => event.preventDefault());
  retry.addEventListener('click', () => { window.popupMotion.hide(error); });
  close.addEventListener('click', () => { window.popupMotion.hide(error); });
  error.addEventListener('click', event => {
    if (event.target !== error) return;
    const bounds = error.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) window.popupMotion.hide(error);
  });
  error.addEventListener('close', () => {
    const email = pendingForm?.querySelector('input[type="email"]');
    pendingForm = null;
    email?.focus({ preventScroll: true });
  });
})();
