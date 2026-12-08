(() => {
  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const arrivalKey = path => 'boa-curtain-arrival:' + path;
  const onHome = location.pathname === '/';
  const projectColors = {
    '/egg-tuck/': '#ffc52f',
    '/editorial-design/': '#172942',
    '/great-kitchen/': '#008ec9',
    '/markeat-8/': '#287a55',
    '/calic-bagel/': '#ffa800',
    '/vezzly/': '#35414b',
    '/greating/': '#fcfaf8',
    '/almg-hospitality/': '#242424',
    '/greating-soft/': '#007c59'
  };

  function useDestinationColor(path) {
    root.style.setProperty('--curtain-color', projectColors[path] || '');
  }

  if (onHome) {
    const followOldAboutLink = () => {
      if (location.hash === '#about') location.replace('/about/');
    };
    followOldAboutLink();
    window.addEventListener('hashchange', followOldAboutLink);
  }

  // Carry the cover into the matching destination before its first paint.
  try {
    const key = arrivalKey(location.pathname);
    const started = Number(sessionStorage.getItem(key));
    sessionStorage.removeItem(key);
    if (started && Date.now() - started < 15000 && !reducedMotion.matches) {
      useDestinationColor(location.pathname);
      root.dataset.homeMotion = 'reveal';
    }
  } catch {
    // The link still works when the browser disables session storage.
  }

  document.addEventListener('DOMContentLoaded', () => {
    const curtain = document.querySelector('.home-curtain');

    let activeAnimation;
    let leaving = false;

    async function slide(from, to, duration, endDelay = 0) {
      if (reducedMotion.matches || !curtain.animate) return;
      activeAnimation?.cancel();
      const animation = curtain.animate(
        [{ transform: from }, { transform: to }],
        { duration, endDelay, easing: 'cubic-bezier(.65,0,.35,1)' }
      );
      activeAnimation = animation;
      try {
        await animation.finished;
      } catch {
        // A new navigation can interrupt a reveal.
      } finally {
        if (activeAnimation === animation) activeAnimation = null;
      }
    }

    async function reveal() {
      root.dataset.homeMotion = 'reveal';
      await slide('translateY(0)', 'translateY(-100%)', 380);
      if (root.dataset.homeMotion === 'reveal') delete root.dataset.homeMotion;
    }

    if (root.dataset.homeMotion === 'reveal') reveal();

    document.addEventListener('click', async event => {
      const link = event.target.closest?.('a[href]');
      if (!(link instanceof HTMLAnchorElement) || event.defaultPrevented || event.button !== 0 ||
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
          reducedMotion.matches || !curtain?.animate || link.hasAttribute('download') ||
          (link.target && link.target !== '_self') || link.origin !== location.origin ||
          !link.pathname.endsWith('/')) return;

      const samePage = link.pathname === location.pathname;
      const homeReturn = samePage && onHome && link.matches('header .signature') &&
        (window.scrollY > 0 || location.hash || location.search);
      if (samePage && !homeReturn) return;

      event.preventDefault();
      if (leaving) return;
      leaving = true;
      const from = activeAnimation ? getComputedStyle(curtain).transform : 'translateY(100%)';
      useDestinationColor(link.pathname);
      root.dataset.homeMotion = 'cover';
      await slide(from, 'translateY(0)', 300, 160);

      if (homeReturn) {
        if (location.hash || location.search) history.pushState(null, '', link.href);
        window.scrollTo({ top: 0, behavior: 'instant' });
        link.focus({ preventScroll: true });
        leaving = false;
        await reveal();
        return;
      }

      try {
        sessionStorage.setItem(arrivalKey(link.pathname), String(Date.now()));
      } catch {
        // Navigate normally even when the destination cannot read the arrival flag.
      }
      location.assign(link.href);
    });

    window.addEventListener('pageshow', event => {
      if (!event.persisted) return;
      activeAnimation?.cancel();
      leaving = false;
      delete root.dataset.homeMotion;
    });
  });
})();
