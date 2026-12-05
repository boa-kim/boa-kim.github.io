(() => {
  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const arrivalKey = path => 'boa-curtain-arrival:' + path;
  const onHome = location.pathname === '/';

  if (onHome) {
    const followOldAboutLink = () => {
      if (location.hash === '#about') location.replace('/about/');
    };
    followOldAboutLink();
    window.addEventListener('hashchange', followOldAboutLink);
  }

  // Carry the cover into the matching destination before its first paint.
  if (onHome || location.pathname === '/work/') {
    try {
      const storageKey = arrivalKey(location.pathname);
      const started = Number(sessionStorage.getItem(storageKey));
      sessionStorage.removeItem(storageKey);
      if (Date.now() - started < 15000 && !location.hash && !reducedMotion.matches) {
        root.dataset.homeMotion = 'reveal';
      }
    } catch {
      // The link still works when the browser disables session storage.
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const curtain = document.querySelector('.home-curtain');

    async function slide(from, to, duration, endDelay = 0) {
      if (reducedMotion.matches || !curtain.animate) return;
      const animation = curtain.animate(
        [{ transform: from }, { transform: to }],
        { duration, endDelay, easing: 'cubic-bezier(.65,0,.35,1)' }
      );
      try {
        await animation.finished;
      } catch {
        // Cancellation also completes the navigation.
      }
    }

    async function reveal() {
      root.dataset.homeMotion = 'reveal';
      await slide('translateY(0)', 'translateY(-100%)', 380);
      delete root.dataset.homeMotion;
    }

    if (root.dataset.homeMotion === 'reveal') reveal();

    async function followWithCurtain(event) {
      const link = event.currentTarget;
      if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
          event.ctrlKey || event.shiftKey || event.altKey || reducedMotion.matches ||
          !curtain.animate || (onHome && !location.hash && window.scrollY === 0)) return;

      event.preventDefault();
      if (root.dataset.homeMotion) return;
      root.dataset.homeMotion = 'cover';
      await slide('translateY(100%)', 'translateY(0)', 300, 160);

      if (onHome) {
        if (location.hash || location.search) history.pushState(null, '', link.href);
        window.scrollTo({ top: 0, behavior: 'instant' });
        link.focus({ preventScroll: true });
        await reveal();
      } else {
        try {
          sessionStorage.setItem(arrivalKey(link.pathname), String(Date.now()));
        } catch {
          // Navigation still works when storage is unavailable.
        }
        location.assign(link.href);
      }
    }

    document.querySelector('header .signature').addEventListener('click', followWithCurtain);
    if (document.querySelector('main .casehead')) {
      document.querySelector('header nav a[href="/work/"]').addEventListener('click', followWithCurtain);
    }

    window.addEventListener('pageshow', event => {
      if (event.persisted) delete root.dataset.homeMotion;
    });
  });
})();
